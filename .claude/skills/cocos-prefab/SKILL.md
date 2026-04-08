---
name: cocos-prefab
description: "Operate prefabs from the Cocos Creator scene. Use when you need to: (1) Create a prefab asset from a node, (2) Query prefab info for a node, (3) Apply, revert, or unpack prefab instances."
---

# cocos prefab

Operate prefab-related actions in the current Cocos Creator scene.

## Usage

```bash
cocos prefab <subcommand> --project-path <path> [options]
```

## Subcommands

| Subcommand | Description |
|-----------|-------------|
| `query-info` | Query prefab info for a node |
| `create` | Create a prefab asset from a node |
| `apply` | Apply prefab changes |
| `revert` | Revert a prefab instance |
| `unpack` | Unpack a prefab instance |

## Examples

```bash
cocos prefab query-info --project-path /path/to/project --path "Canvas/Item" --json
cocos prefab create --project-path /path/to/project --node-path "Canvas/Item" --save-path "db://assets/Item.prefab" --json
cocos prefab apply --project-path /path/to/project --path "Canvas/Item" --json
cocos prefab revert --project-path /path/to/project --path "Canvas/Item" --json
cocos prefab unpack --project-path /path/to/project --path "Canvas/Item" --recursive --json
```

## Notes

- `create` は prefab asset UUID を返す
- `apply` `revert` `unpack` は prefab instance の node path が必要
- 3.8.3 では scene message ではなく `cce.Prefab` を scene script から直接叩く
- 拡張コードを変えた後はエディタ再起動が必要
