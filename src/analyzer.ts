export type ComplexityLevel = "Low" | "Medium" | "High";

export interface D1MigrationSummary {
  level: ComplexityLevel;
  reason: string;
}

export interface SchemaStats {
  file?: string;
  dataTypes: number;
  fields: number;
  optionSets: number;
  pages: number;
  reusableElements: number;
  frontendWorkflows: number;
  backendWorkflows: number;
  totalWorkflows: number;
  d1MigrationComplexity: D1MigrationSummary;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function activeEntries(value: unknown): Record<string, unknown>[] {
  if (!isRecord(value)) {
    return [];
  }
  const results: Record<string, unknown>[] = [];
  for (const item of Object.values(value)) {
    if (isRecord(item) && item.deleted !== true) {
      results.push(item);
    }
  }
  return results;
}

function countWorkflowsInContainers(containers: Record<string, unknown>[]): number {
  let total = 0;
  for (const container of containers) {
    total += activeEntries(container.workflows).length;
  }
  return total;
}

export function assessD1Complexity(
  dataTypes: number,
  totalWorkflows: number
): D1MigrationSummary {
  if (dataTypes <= 10 && totalWorkflows <= 25) {
    return {
      level: "Low",
      reason: `${dataTypes} data types and ${totalWorkflows} total workflows fit a straightforward D1 schema and Worker port.`,
    };
  }
  if (dataTypes <= 30 && totalWorkflows <= 100) {
    return {
      level: "Medium",
      reason: `${dataTypes} data types and ${totalWorkflows} total workflows require moderate D1 relational modeling and workflow decomposition.`,
    };
  }
  return {
    level: "High",
    reason: `${dataTypes} data types and ${totalWorkflows} total workflows indicate a complex schema requiring phased D1 migration and queue-backed workflows.`,
  };
}

export function analyzeBubbleSchema(raw: unknown, filePath?: string): SchemaStats {
  if (!isRecord(raw)) {
    throw new Error("Invalid .bubble schema: top-level JSON value must be an object.");
  }

  const dataTypeRecords = activeEntries(raw.user_types);
  const fields = dataTypeRecords.reduce(
    (sum, dt) => sum + activeEntries(dt.fields).length,
    0
  );
  const optionSets = activeEntries(raw.option_sets).length;
  const pageRecords = activeEntries(raw.pages);
  const reusableRecords = activeEntries(raw.element_definitions);

  const frontendWorkflows =
    countWorkflowsInContainers(pageRecords) +
    countWorkflowsInContainers(reusableRecords);
  const backendWorkflows = activeEntries(raw.api).length;
  const totalWorkflows = frontendWorkflows + backendWorkflows;
  const dataTypes = dataTypeRecords.length;

  const stats: SchemaStats = {
    dataTypes,
    fields,
    optionSets,
    pages: pageRecords.length,
    reusableElements: reusableRecords.length,
    frontendWorkflows,
    backendWorkflows,
    totalWorkflows,
    d1MigrationComplexity: assessD1Complexity(dataTypes, totalWorkflows),
  };

  if (filePath !== undefined) {
    stats.file = filePath;
  }

  return stats;
}

export function parseAndAnalyzeBubbleJson(
  jsonText: string,
  filePath?: string
): SchemaStats {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Malformed JSON: ${message}`);
  }
  return analyzeBubbleSchema(parsed, filePath);
}

export function formatReport(stats: SchemaStats): string {
  const lines: string[] = ["Bubble Schema Stats", "-------------------"];
  if (stats.file !== undefined) {
    lines.push(`File:                ${stats.file}`);
  }
  lines.push(
    `Data types (tables): ${stats.dataTypes}`,
    `Fields:              ${stats.fields}`,
    `Option sets:         ${stats.optionSets}`,
    `Pages:               ${stats.pages}`,
    `Reusable elements:   ${stats.reusableElements}`,
    `Frontend workflows:  ${stats.frontendWorkflows}`,
    `Backend workflows:   ${stats.backendWorkflows}`,
    `Total workflows:     ${stats.totalWorkflows}`,
    "",
    `Cloudflare D1 Migration Complexity: ${stats.d1MigrationComplexity.level}`,
    `  ${stats.d1MigrationComplexity.reason}`,
    "",
    "Local analysis complete (0 network calls)."
  );
  return lines.join("\n");
}
