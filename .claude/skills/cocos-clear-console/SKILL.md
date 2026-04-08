---
name: cocos-clear-console
description: "Clear console logs in the Cocos Creator editor. Use when you need to: (1) Clear console before running tests or compilation, (2) Start a fresh debugging session, (3) Remove noisy logs to isolate specific output."
---

# cocos clear-console

Clear all console log entries in the Cocos Creator editor.

## Usage

```bash
cocos clear-console --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--add-confirmation-message` | boolean | `false` | Add confirmation message after clearing |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required) |
| `--json` | Output as JSON |

## Examples

```bash
# Clear console
cocos clear-console --project-path /path/to/project

# Clear with confirmation message
cocos clear-console --project-path /path/to/project --add-confirmation-message

# JSON output
cocos clear-console --project-path /path/to/project --json
```

## Output

Returns JSON with:
- `success`: Whether the operation succeeded
- `clearedCount`: Number of log entries that were cleared

## Notes

- This resets the log buffer, totalCount, and ID counter
- Use `--add-confirmation-message` to leave a "[cloop] Console cleared" entry in the main process logs after clearing