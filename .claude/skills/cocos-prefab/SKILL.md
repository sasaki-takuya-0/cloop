---
name: cocos-prefab
description: "Manage prefabs in Cocos Creator. Use when: querying prefab info, creating/applying/reverting/unpacking prefabs. Key subcommands: query-info, create, apply, revert, unpack."
---

# cocos prefab

Operate prefab-related actions in the current Cocos Creator scene.

## Usage

```bash
cocos prefab <subcommand> [options]
```

## Subcommands

| Subcommand | Description |
|------------|-------------|
| `query-info` | Query prefab info for a node |
| `create` | Create a prefab asset from a node |
| `apply` | Apply prefab changes |
| `revert` | Revert a prefab instance to original |
| `unpack` | Unpack a prefab instance |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

### Subcommand: query-info

```bash
cocos prefab query-info --project-path <path> --path <nodePath>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path to query (required) |

### Subcommand: create

```bash
cocos prefab create --project-path <path> --node-path <path> --save-path <url>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--node-path <path>` | Node path in scene (required) |
| `--save-path <url>` | Save path for the prefab asset (required, e.g. `db://assets/prefabs/Item.prefab`) |

### Subcommand: apply

```bash
cocos prefab apply --project-path <path> --path <nodePath>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path of the prefab instance (required) |

### Subcommand: revert

```bash
cocos prefab revert --project-path <path> --path <nodePath>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path of the prefab instance (required) |

### Subcommand: unpack

```bash
cocos prefab unpack --project-path <path> --path <nodePath> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path of the prefab instance (required) |
| `--recursive` | Unpack nested prefabs recursively |

## Examples

```bash
cocos prefab query-info --project-path /path/to/project --path "Canvas/Item" --json
cocos prefab create --project-path /path/to/project --node-path "Canvas/Item" --save-path "db://assets/Item.prefab" --json
cocos prefab apply --project-path /path/to/project --path "Canvas/Item" --json
cocos prefab revert --project-path /path/to/project --path "Canvas/Item" --json
cocos prefab unpack --project-path /path/to/project --path "Canvas/Item" --recursive --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `result` (object): Operation-specific data (prefab info, created asset UUID, etc.)
- `durationMs` (number): Execution time in milliseconds

## Related Commands

- `cocos node` -- ノード操作（Prefab インスタンスのノード作成は `cocos node create-from-asset`）
- `cocos asset` -- アセット操作（Prefab アセットの情報取得など）
- `cocos bridge-status` -- ブリッジ接続の確認

## Notes

- `create` は作成された Prefab アセットの UUID を返す
- `apply`, `revert`, `unpack` は Prefab インスタンスの node path が必要
- 3.8.3 では scene message ではなく `cce.Prefab` を scene script から直接呼び出す実装になっている
- `apply` は戻り値が `false` でも実際には適用されているケースがある
- bridge 接続が必要。接続状態は `cocos bridge-status` で確認できる