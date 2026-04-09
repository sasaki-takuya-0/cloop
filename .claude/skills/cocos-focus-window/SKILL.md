---
name: cocos-focus-window
description: "Bring Cocos Creator editor window to front. Use when: focusing editor before screenshots, bringing editor to foreground. Key options: --project-path."
---

# cocos focus-window

Bring a Cocos Creator editor window to the front (OS-level).

## Usage

```bash
cocos focus-window [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path <path>` | string | - | Filter by project path (matches window title). Optional. |

## Examples

```bash
# Focus the Cocos Creator window
cocos focus-window

# Focus window for a specific project
cocos focus-window --project-path /path/to/project
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | ウィンドウを前面に持ってこれたかどうか |
| `message` | string | 結果メッセージ |

## Related Commands

- `cocos screenshot` — エディタウィンドウのスクリーンショットを撮影する

## Notes

- ブリッジを使わず OS レベルで動作する（macOS では AppleScript を使用）
- 現在 macOS のみサポート
- `--project-path` は省略可能。省略時は最初に見つかった Cocos Creator ウィンドウをフォーカスする
- `--project-path` 指定時はプロセスの PID を特定してからフォーカスする