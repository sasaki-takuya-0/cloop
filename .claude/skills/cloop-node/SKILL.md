---
name: cocos-node
description: "Manage scene nodes in Cocos Creator. Use when: querying scene hierarchy, creating/deleting nodes, updating node properties. Key subcommands: query, create, create-from-asset, update, delete."
---

# cocos node

Operate node-level actions in the current Cocos Creator scene.

## Usage

```bash
cocos node <subcommand> [options]
```

## Subcommands

| Subcommand | Description |
|------------|-------------|
| `query` | Query node details by path |
| `create` | Create an empty node |
| `create-from-asset` | Instantiate a node from an asset UUID (e.g. Prefab) |
| `update` | Update node properties (name, active, position, rotation, scale, layer) |
| `delete` | Delete a node |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

### Subcommand: query

```bash
cocos node query --project-path <path> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path to query (e.g. `Canvas/Button`). Default: `/` (scene root) |
| `--no-children` | Do not include children nodes |
| `--components` | Include component details |

### Subcommand: create

```bash
cocos node create --project-path <path> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--parent <path>` | Parent node path. Default: scene root |
| `--name <name>` | Name for the new node |
| `--position <x,y,z>` | Initial position (e.g. `10,20,0`) |

### Subcommand: create-from-asset

```bash
cocos node create-from-asset --project-path <path> --asset-uuid <uuid> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--asset-uuid <uuid>` | UUID of the asset to instantiate (required) |
| `--parent <path>` | Parent node path. Default: scene root |
| `--name <name>` | Name for the new node |
| `--position <x,y,z>` | Initial position (e.g. `10,20,0`) |

### Subcommand: update

```bash
cocos node update --project-path <path> --path <nodePath> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path to update (required) |
| `--name <name>` | New name |
| `--active <bool>` | Set active state (`true`/`false`) |
| `--position <x,y,z>` | Set position (e.g. `10,20,0`) |
| `--rotation <x,y,z>` | Set rotation in euler angles (e.g. `0,90,0`) |
| `--scale <x,y,z>` | Set scale (e.g. `2,2,2`) |
| `--layer <number>` | Set layer value |

### Subcommand: delete

```bash
cocos node delete --project-path <path> --path <nodePath>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path to delete (required) |

## Examples

```bash
cocos node query --project-path /path/to/project --path "Canvas/Button" --components --json
cocos node create --project-path /path/to/project --parent "Canvas" --name "Enemy" --position "10,20,0" --json
cocos node create-from-asset --project-path /path/to/project --asset-uuid 1234-5678 --parent "Canvas" --json
cocos node update --project-path /path/to/project --path "Canvas/Enemy" --active false --position "0,0,0" --json
cocos node delete --project-path /path/to/project --path "Canvas/Enemy" --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `result` (object): Operation-specific data (node info, created node details, etc.)
- `durationMs` (number): Execution time in milliseconds

## Related Commands

- `cocos component` -- コンポーネント操作（ノード上のコンポーネント追加・更新・削除）
- `cocos bridge-status` -- ブリッジ接続の確認

## Notes

- ベクトルは `x,y,z` 形式（カンマ区切り、スペースなし）
- `query` は `--no-children` で子ノードを省略、`--components` でコンポーネント詳細を含めることができる
- `create-from-asset` は Prefab 等のアセットからノードをインスタンス化する。非同期ロードを内部で処理する
- bridge 接続が必要。接続状態は `cocos bridge-status` で確認できる