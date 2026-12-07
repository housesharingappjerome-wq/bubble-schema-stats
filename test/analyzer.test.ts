import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  analyzeBubbleSchema,
  assessD1Complexity,
  formatReport,
  parseAndAnalyzeBubbleJson,
} from "../src/index.js";

const FIXTURES_DIR = resolve("test/fixtures");
const CLI_ENTRY = resolve("dist/cli.js");

describe("bubble-schema-stats analyzer", () => {
  it("parses a realistic .bubble sample fixture and excludes deleted items", () => {
    const raw = readFileSync(resolve(FIXTURES_DIR, "sample.bubble"), "utf8");
    const stats = parseAndAnalyzeBubbleJson(raw, "sample.bubble");

    assert.equal(stats.file, "sample.bubble");
    assert.equal(stats.dataTypes, 2);
    assert.equal(stats.fields, 5);
    assert.equal(stats.optionSets, 2);
    assert.equal(stats.pages, 2);
    assert.equal(stats.reusableElements, 1);
    assert.equal(stats.frontendWorkflows, 4);
    assert.equal(stats.backendWorkflows, 2);
    assert.equal(stats.totalWorkflows, 6);
    assert.equal(stats.d1MigrationComplexity.level, "Low");
  });

  it("handles an empty .bubble schema", () => {
    const raw = readFileSync(resolve(FIXTURES_DIR, "empty.bubble"), "utf8");
    const stats = parseAndAnalyzeBubbleJson(raw);

    assert.equal(stats.dataTypes, 0);
    assert.equal(stats.fields, 0);
    assert.equal(stats.optionSets, 0);
    assert.equal(stats.pages, 0);
    assert.equal(stats.reusableElements, 0);
    assert.equal(stats.frontendWorkflows, 0);
    assert.equal(stats.backendWorkflows, 0);
    assert.equal(stats.totalWorkflows, 0);
    assert.equal(stats.d1MigrationComplexity.level, "Low");
  });

  it("throws a clear error on malformed JSON and non-object schemas", () => {
    const malformed = readFileSync(resolve(FIXTURES_DIR, "malformed.bubble"), "utf8");
    assert.throws(() => parseAndAnalyzeBubbleJson(malformed), /Malformed JSON:/);
    assert.throws(
      () => analyzeBubbleSchema(["not", "an", "object"]),
      /top-level JSON value must be an object/
    );
  });

  it("computes deterministic Cloudflare D1 migration complexity levels", () => {
    assert.equal(assessD1Complexity(10, 25).level, "Low");
    assert.equal(assessD1Complexity(11, 25).level, "Medium");
    assert.equal(assessD1Complexity(10, 26).level, "Medium");
    assert.equal(assessD1Complexity(30, 100).level, "Medium");
    assert.equal(assessD1Complexity(31, 10).level, "High");
    assert.equal(assessD1Complexity(5, 101).level, "High");
  });

  it("formats a clean terminal report without network calls", () => {
    const raw = readFileSync(resolve(FIXTURES_DIR, "sample.bubble"), "utf8");
    const stats = parseAndAnalyzeBubbleJson(raw, "sample.bubble");
    const report = formatReport(stats);

    assert.match(report, /Data types \(tables\): 2/);
    assert.match(report, /Cloudflare D1 Migration Complexity: Low/);
    assert.match(report, /0 network calls/);
  });

  it("runs the compiled CLI binary for --json, default output, and error cases", () => {
    const samplePath = resolve(FIXTURES_DIR, "sample.bubble");
    const jsonOut = execFileSync(process.execPath, [CLI_ENTRY, samplePath, "--json"], {
      encoding: "utf8",
    });
    const parsed = JSON.parse(jsonOut) as { dataTypes: number; totalWorkflows: number };
    assert.equal(parsed.dataTypes, 2);
    assert.equal(parsed.totalWorkflows, 6);

    const textOut = execFileSync(process.execPath, [CLI_ENTRY, samplePath], {
      encoding: "utf8",
    });
    assert.match(textOut, /Bubble Schema Stats/);

    assert.throws(
      () =>
        execFileSync(process.execPath, [CLI_ENTRY, resolve(FIXTURES_DIR, "missing.bubble")], {
          stdio: "pipe",
        }),
      (err: unknown) => {
        const execErr = err as { status?: number; stderr?: Buffer };
        return execErr.status !== 0 && String(execErr.stderr).includes("Error reading file");
      }
    );
  });
});
