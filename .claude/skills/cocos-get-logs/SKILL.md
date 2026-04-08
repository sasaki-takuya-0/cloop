---
name: cocos-get-logs
description: "Retrieve console logs from Cocos Creator editor with filtering and search. Use when you need to: (1) Check for errors or warnings after compilation or play mode, (2) Debug issues by searching log messages, (3) Investigate failures by filtering log source and level."
---

# cocos get-logs

Retrieve console logs from the Cocos Creator editor.

## Usage

```bash
cocos get-logs --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--log-level <level>` | string | `log` | Minimum log level: `debug`, `log`, `info`, `warn`, `error` |
| `--max-count <n>` | integer | `100` | Maximum number of log entries to return |
| `--search-text <text>` | string | - | Filter logs by text |
| `--use-regex` | boolean | `false` | Treat search-text as a regular expression |
| `--source <source>` | string | `preview` | Log source filter: `preview`, `renderer`, `main`, `all` |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required) |
| `--json` | Output as JSON |

## Examples

```bash
# Get recent preview logs
cocos get-logs --project-path /path/to/project

# Get only errors
cocos get-logs --project-path /path/to/project --log-level error

# Search for specific text
cocos get-logs --project-path /path/to/project --search-text "TypeError"

# Regex search across all sources
cocos get-logs --project-path /path/to/project --search-text "Missing.*component" --use-regex --source all

# JSON output
cocos get-logs --project-path /path/to/project --json
```

## Output

Returns JSON with:
- `totalCount`: Total number of log entries received since start
- `bufferedCount`: Number of entries currently in buffer
- `displayedCount`: Number of entries returned (after filtering)
- `logLevel`: Applied log level filter
- `maxCount`: Applied max count limit
- `searchText`: Applied search text
- `logs`: Array of log entries, each with `id`, `timestamp`, `level`, `message`, `source`

## Notes

- Source `preview` captures logs from the game preview (webContents)
- Source `renderer` captures logs from the editor renderer process
- Source `main` captures logs from the editor main process (console.log in extensions)
- Logs are buffered in memory (max 1000 entries); oldest entries are dropped when full
- Use `cocos clear-console` to reset the buffer