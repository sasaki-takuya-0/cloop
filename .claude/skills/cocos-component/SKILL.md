---
name: cocos-component
description: "Operate Cocos Creator components on scene nodes. Use when you need to: (1) List available component types, (2) Add or remove a component on a node, (3) Query or update component properties."
---

# cocos component

Operate components on nodes in the current Cocos Creator scene.

## Usage

```bash
cocos component <subcommand> --project-path <path> [options]
```

## Subcommands

| Subcommand | Description |
|-----------|-------------|
| `list-types` | List all available component types |
| `query` | Query component details on a node |
| `add` | Add a component to a node |
| `remove` | Remove a component from a node |
| `update` | Update component properties |

## Examples

```bash
cocos component list-types --project-path /path/to/project --json
cocos component query --project-path /path/to/project --path "Main Camera" --type "cc.Camera" --json
cocos component add --project-path /path/to/project --path "Canvas/Button" --type "cc.Sprite" --json
cocos component update --project-path /path/to/project --path "Canvas/Button" --type "cc.Sprite" --props '{"grayscale":true}' --json
cocos component remove --project-path /path/to/project --path "Canvas/Button" --type "cc.Sprite" --json
```

## Notes

- `--type` は `cc.Sprite` と `Sprite` のどちらでもよい
- `update` の `--props` は JSON
- 拡張コードを変えた後はエディタ再起動が必要
