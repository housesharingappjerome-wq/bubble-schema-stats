#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { formatReport, parseAndAnalyzeBubbleJson } from "./analyzer.js";

const VERSION = "0.1.0";

const USAGE = [
  "Usage: bubble-schema-stats <path-to-app.bubble> [--json] [--help] [--version]",
  "",
  "Options:",
  "  --json       Output machine-readable JSON",
  "  -h, --help   Show this help message",
  "  -v, --version Show package version",
].join("\n");

function main(): void {
  let values: { json?: boolean; help?: boolean; version?: boolean };
  let positionals: string[];

  try {
    const parsed = parseArgs({
      args: process.argv.slice(2),
      allowPositionals: true,
      options: {
        json: { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
        version: { type: "boolean", short: "v", default: false },
      },
    });
    values = parsed.values;
    positionals = parsed.positionals;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Error: ${message}\n\n${USAGE}`);
    process.exit(1);
  }

  if (values.help) {
    console.log(USAGE);
    process.exit(0);
  }

  if (values.version) {
    console.log(VERSION);
    process.exit(0);
  }

  const targetFile = positionals[0];
  if (!targetFile) {
    console.error(`Error: Missing input .bubble file path.\n\n${USAGE}`);
    process.exit(1);
  }

  const resolvedPath = resolve(targetFile);
  let rawText: string;
  try {
    rawText = readFileSync(resolvedPath, "utf8");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Error reading file "${targetFile}": ${message}`);
    process.exit(1);
  }

  try {
    const stats = parseAndAnalyzeBubbleJson(rawText, targetFile);
    if (values.json) {
      console.log(JSON.stringify(stats, null, 2));
    } else {
      console.log(formatReport(stats));
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Error parsing "${targetFile}": ${message}`);
    process.exit(1);
  }
}

main();
