---
name: cocos-node
description: "Operate scene nodes in the running Cocos Creator editor. Use when you need to: (1) Query node trees, (2) Create or instantiate nodes, (3) Update or delete nodes in the current scene."
---

# cocos node

Operate node-level actions in the current Cocos Creator scene.

## Usage

```bash
cocos node <subcommand> --project-path <path> [options]
```

## Subcommands

| Subcommand | Description |
|-----------|-------------|
| `query` | Query node details by path |
| `create` | Create an empty node |
| `create-from-asset` | Instantiate a node from an asset UUID |
| `update` | Update node properties |
| `delete` | Delete a node |

## Examples

```bash
cocos node query --project-path /path/to/project --path "Canvas/Button" --components --json
cocos node create --project-path /path/to/project --parent "Canvas" --name "Enemy" --position "10,20,0" --json
cocos node create-from-asset --project-path /path/to/project --asset-uuid 1234-5678 --parent "Canvas" --json
cocos node update --project-path /path/to/project --path "Canvas/Enemy" --active false --position "0,0,0" --json
cocos node delete --project-path /path/to/project --path "Canvas/Enemy" --json
```

## Notes

- ベクトルは `x,y,z` 形式
- `query` は `--no-children` と `--components` を切り替えられる
- bridge 接続が必要
