---
name: cocos-check-compilation
description: "Run TypeScript compilation check on the Cocos Creator project. Use when you need to: (1) Verify code compiles after TypeScript edits, (2) Check for compile errors before testing, (3) Get diagnostic details for compilation failures."
---

# cocos check-compilation

Run TypeScript compilation check on the Cocos Creator project.

## Usage

```bash
cocos check-compilation --project-path <path> [options]
```

## Parameters

No additional parameters — only global options.

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required) |
| `--json` | Output as JSON |

## Examples

```bash
# Check compilation
cocos check-compilation --project-path /path/to/project

# JSON output
cocos check-compilation --project-path /path/to/project --json
```

## Output

Returns JSON with:
- `success`: Whether compilation passed without errors
- `errorCount`: Number of compilation errors
- `warningCount`: Number of compilation warnings
- `diagnostics`: Array of diagnostic entries, each with `file`, `line`, `column`, `code`, `message`, `severity`
- `durationMs`: Compilation duration in milliseconds

## Notes

- This runs the TypeScript compiler (`tsc`) on the project
- Exit code is 1 if compilation fails
- Timeout is 60 seconds