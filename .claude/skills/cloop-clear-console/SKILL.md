---
name: cocos-clear-console
description: "Clear console logs in the Cocos Creator editor. Use when: clearing console before tests, starting fresh debugging session. Key options: --add-confirmation-message."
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
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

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

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | 操作が成功したかどうか |
| `clearedCount` | number | クリアされたログエントリ数 |

## Related Commands

- `cocos get-logs` — コンソールログを取得する

## Notes

- ログバッファ、totalCount、IDカウンターがすべてリセットされる
- `--add-confirmation-message` を付けると、クリア後にメインプロセスログへ "[cloop] Console cleared" エントリが追加される