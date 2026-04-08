---
name: cocos-scene
description: "Operate scenes and prefab tabs in the running Cocos Creator editor. Use when you need to: (1) Query the current opened scene or prefab, (2) Open, close, save, create, or reload a scene, (3) Switch scenes without keeping unwanted unsaved changes."
---

# cocos scene

Operate scene-level actions through the current Cocos Creator editor bridge.

## Usage

```bash
cocos scene <subcommand> --project-path <path> [options]
```

## Subcommands

| Subcommand | Description |
|-----------|-------------|
| `query-current` | Query the current opened scene or prefab |
| `open` | Open a scene or prefab by URL or UUID |
| `close` | Close the current scene or prefab |
| `save` | Save the current scene or prefab |
| `create` | Create a new empty scene |
| `reload` | Reload the current scene or prefab |

## Examples

```bash
cocos scene query-current --project-path /path/to/project --json
cocos scene open --project-path /path/to/project --url db://assets/scenes/main.scene --json
cocos scene save --project-path /path/to/project --json
cocos scene reload --project-path /path/to/project --json
```

## Notes

- `open` `close` `create` `reload` は既定で現在の未保存変更を破棄してから実行する
- 保存ダイアログを許容するなら `--skip-discard` を使う
- bridge 接続が必要
