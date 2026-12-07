# bubble-schema-stats

A fast, zero-dependency, local-only CLI tool for Bubble.io developers. Pass an exported `.bubble` JSON schema file and get an immediate breakdown of your app's data types, option sets, pages, reusable elements, workflows, and a deterministic Cloudflare D1 migration complexity estimate.

Everything runs 100% locally on your machine with zero network calls.

## What It Measures

- **Data types (tables) and fields**: Counts active custom data types and their fields while ignoring soft-deleted entries.
- **Option sets**: Counts active option sets defined in the schema.
- **Pages and reusable elements**: Counts active pages and reusable element definitions.
- **Frontend and backend workflows**: Sums page/reusable workflows separately from backend API workflows (`api`).
- **Cloudflare D1 migration complexity**: Outputs a deterministic `Low`, `Medium`, or `High` complexity rating based on table and workflow counts.

## Installation

Run directly with `npx`:

```bash
npx bubble-schema-stats app.bubble
```

Or install globally:

```bash
npm install -g bubble-schema-stats
bubble-schema-stats app.bubble
```

Requires Node.js 18 or newer.

## Usage

```bash
bubble-schema-stats <path-to-app.bubble> [--json] [--help] [--version]
```

### Options

- `--json`: Output machine-readable JSON instead of the formatted terminal report.
- `-h`, `--help`: Show usage information and exit.
- `-v`, `--version`: Print the package version and exit.

### Examples

Terminal report:

```bash
npx bubble-schema-stats ./exports/my-app.bubble
```

JSON output for scripts or CI:

```bash
npx bubble-schema-stats ./exports/my-app.bubble --json
```

## Sample Output

```text
Bubble Schema Stats
-------------------
File:                test/fixtures/sample.bubble
Data types (tables): 2
Fields:              5
Option sets:         2
Pages:               2
Reusable elements:   1
Frontend workflows:  4
Backend workflows:   2
Total workflows:     6

Cloudflare D1 Migration Complexity: Low
  2 data types and 6 total workflows fit a straightforward D1 schema and Worker port.

Local analysis complete (0 network calls).
```

## Complexity Thresholds

The Cloudflare D1 Migration Complexity rating is deterministic based on active (non-deleted) data types and total workflows:

- `Low`: 10 or fewer data types and 25 or fewer total workflows.
- `Medium`: 30 or fewer data types and 100 or fewer total workflows (when above Low).
- `High`: More than 30 data types or more than 100 total workflows.

## Programmatic API

```ts
import { readFileSync } from "node:fs";
import { parseAndAnalyzeBubbleJson } from "bubble-schema-stats";

const raw = readFileSync("app.bubble", "utf8");
const stats = parseAndAnalyzeBubbleJson(raw, "app.bubble");
console.log(stats.d1MigrationComplexity.level);
```

## License

MIT

---

Built by [Red Center Studio](https://redcenterstudio.com/migrator/).
