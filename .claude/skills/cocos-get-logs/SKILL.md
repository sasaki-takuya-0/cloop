---
name: cocos-get-logs
description: "Retrieve console logs from Cocos Creator editor with filtering and search. Use when: checking logs, debugging errors, investigating failures. Key options: --log-level (debug/log/info/warn/error), --max-count, --search-text, --source (preview/renderer/main/all)."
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
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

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

| Field | Type | Description |
|-------|------|-------------|
| `totalCount` | number | 起動以降に受信したログ総数 |
| `bufferedCount` | number | バッファ内のエントリ数 |
| `displayedCount` | number | フィルタ後に返されたエントリ数 |
| `logLevel` | string | 適用されたログレベルフィルタ |
| `maxCount` | number | 適用された最大件数制限 |
| `searchText` | string | 適用された検索テキスト |
| `logs` | LogEntry[] | ログエントリの配列 |

### LogEntry

| Field | Type | Description |
|-------|------|-------------|
| `id` | number | エントリの連番 ID |
| `timestamp` | string | ISO 8601 タイムスタンプ |
| `level` | string | ログレベル（`debug`, `log`, `info`, `warn`, `error`） |
| `message` | string | ログメッセージ本文 |
| `source` | string | ログソース（`main`, `renderer`, `preview`） |

## Cross-references

- `cocos clear-console` — ログバッファをリセットする

## Notes

- `preview` ソースはゲームプレビュー（webContents）のログをキャプチャする
- `renderer` ソースはエディタ renderer プロセスのログをキャプチャする
- `main` ソースはエディタ main プロセスのログをキャプチャする（拡張の console.log 等）
- ログはメモリ内バッファに保持される（最大1000件）。バッファが満杯になると古いエントリから破棄される
- `cocos clear-console` でバッファをリセットできる
- `--log-level` は最小レベルの指定。`warn` を指定すると `warn` と `error` が返る