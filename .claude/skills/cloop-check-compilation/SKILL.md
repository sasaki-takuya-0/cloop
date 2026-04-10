---
name: cocos-check-compilation
description: "Run TypeScript compilation check on the Cocos Creator project. Use when: verifying code compiles after edits, checking for type errors."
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
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

## Examples

```bash
# Check compilation
cocos check-compilation --project-path /path/to/project

# JSON output
cocos check-compilation --project-path /path/to/project --json
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | コンパイルがエラーなしで通ったかどうか |
| `errorCount` | number | コンパイルエラー数 |
| `warningCount` | number | コンパイル警告数 |
| `diagnostics` | Diagnostic[] | 診断エントリの配列 |
| `diagnostics[].file` | string | ファイルパス |
| `diagnostics[].line` | number | 行番号 |
| `diagnostics[].column` | number | 列番号 |
| `diagnostics[].code` | string | エラーコード |
| `diagnostics[].message` | string | エラーメッセージ |
| `diagnostics[].severity` | string | `"error"` または `"warning"` |
| `durationMs` | number | コンパイル所要時間（ミリ秒） |

## Related Commands

- `cocos get-logs` — コンパイル後のランタイムエラーをコンソールログで確認する

## Notes

- TypeScriptコンパイラ（`tsc`）をプロジェクトに対して実行する
- コンパイル失敗時は終了コード1を返す
- タイムアウトは60秒