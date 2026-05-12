---
name: cloop-play-mode
description: "Control Cocos Creator editor play mode (start/stop preview). Use when: starting play mode for testing, stopping preview, toggling play state. Key options: --action (play/stop), --no-clear-console, --no-refresh-assets."
---

# cloop play-mode

Start or stop the Cocos Creator editor play mode (preview).

## Usage

```bash
cloop play-mode --project-path <path> --action <action> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--action <action>` | string | - | Action to perform: `play` or `stop` (required) |
| `--no-clear-console` | flag | clear on play | Skip clearing the console before `play`. Default: コンソールを自動でクリアしてから play する（`stop` 時は無効） |
| `--no-refresh-assets` | flag | refresh on play | Skip refreshing `db://assets` before `play`. Default: スクリプト・画像・シェーダ等の編集を取り込むため play 前に asset refresh する（`stop` 時は無効） |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cloop-bridge.json`. |
| `--json` | Output result as JSON |

## Examples

```bash
# Start play mode
cloop play-mode --project-path /path/to/project --action play

# Stop play mode
cloop play-mode --project-path /path/to/project --action stop

# JSON output
cloop play-mode --project-path /path/to/project --action play --json
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | 操作が成功したかどうか |
| `action` | string | 実行されたアクション（`play` または `stop`） |
| `message` | string | 結果メッセージ |

## Related Commands

- `cloop execute-script` — プレイモード中にゲームコードを実行する

## Notes

- `play` でプレビュー開始、`stop` でプレビュー停止
- `play` 実行時はコンソールを自動でクリアする（clear on play）。前回のログ残りを避けるため。スキップしたい場合は `--no-clear-console`
- `play` 実行時は `db://assets` 全体を自動で refresh する。スクリプト・画像・シェーダ等の編集を取り込むため。手動で `cloop asset refresh` を呼ばなくて済む。スキップしたい場合は `--no-refresh-assets`
- Unity の uloop と異なり `pause` アクションは存在しない
- タイムアウトは `play` が30秒、`stop` が10秒