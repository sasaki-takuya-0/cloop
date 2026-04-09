---
name: cocos-play-mode
description: "Control Cocos Creator editor play mode (start/stop preview). Use when: starting play mode for testing, stopping preview, toggling play state. Key options: --action (play/stop)."
---

# cocos play-mode

Start or stop the Cocos Creator editor play mode (preview).

## Usage

```bash
cocos play-mode --project-path <path> --action <action> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--action <action>` | string | - | Action to perform: `play` or `stop` (required) |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

## Examples

```bash
# Start play mode
cocos play-mode --project-path /path/to/project --action play

# Stop play mode
cocos play-mode --project-path /path/to/project --action stop

# JSON output
cocos play-mode --project-path /path/to/project --action play --json
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | 操作が成功したかどうか |
| `action` | string | 実行されたアクション（`play` または `stop`） |
| `message` | string | 結果メッセージ |

## Related Commands

- `cocos execute-script` — プレイモード中にゲームコードを実行する

## Notes

- `play` でプレビュー開始、`stop` でプレビュー停止
- Unity の uloop と異なり `pause` アクションは存在しない
- タイムアウトは `play` が30秒、`stop` が10秒