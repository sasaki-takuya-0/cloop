---
name: cloop-prefab
description: "Manage prefabs in Cocos Creator. Use when: querying prefab info, opening/creating/applying/reverting/unpacking prefabs. Key subcommands: open, query-info, create, apply, revert, unpack."
---

# cloop prefab

Operate prefab-related actions in the current Cocos Creator scene.

## Usage

```bash
cloop prefab <subcommand> [options]
```

## Subcommands

| Subcommand | Description |
|------------|-------------|
| `open` | Open a prefab for editing |
| `query-info` | Query prefab info for a node |
| `create` | Create a prefab asset from a node |
| `apply` | Apply prefab changes |
| `revert` | Revert a prefab instance to original |
| `unpack` | Unpack a prefab instance |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cloop-bridge.json`. |
| `--json` | Output result as JSON |

### Subcommand: open

```bash
cloop prefab open --project-path <path> --url <url> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Prefab URL (required, e.g. `db://assets/prefabs/Item.prefab`) or UUID |
| `--skip-discard` | 未保存変更がある場合に操作を中止する（デフォルトでは自動破棄） |

### Subcommand: query-info

```bash
cloop prefab query-info --project-path <path> --path <nodePath>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path to query (required) |

### Subcommand: create

```bash
cloop prefab create --project-path <path> --node-path <path> --save-path <url>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--node-path <path>` | Node path in scene (required) |
| `--save-path <url>` | Save path for the prefab asset (required, e.g. `db://assets/prefabs/Item.prefab`) |

### Subcommand: apply

```bash
cloop prefab apply --project-path <path> --path <nodePath>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path of the prefab instance (required) |

### Subcommand: revert

```bash
cloop prefab revert --project-path <path> --path <nodePath>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path of the prefab instance (required) |

### Subcommand: unpack

```bash
cloop prefab unpack --project-path <path> --path <nodePath> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path of the prefab instance (required) |
| `--recursive` | Unpack nested prefabs recursively |

## Examples

```bash
cloop prefab open --project-path /path/to/project --url "db://assets/prefabs/Item.prefab" --json
cloop prefab query-info --project-path /path/to/project --path "Canvas/Item" --json
cloop prefab create --project-path /path/to/project --node-path "Canvas/Item" --save-path "db://assets/Item.prefab" --json
cloop prefab apply --project-path /path/to/project --path "Canvas/Item" --json
cloop prefab revert --project-path /path/to/project --path "Canvas/Item" --json
cloop prefab unpack --project-path /path/to/project --path "Canvas/Item" --recursive --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `result` (object): Operation-specific data (prefab info, created asset UUID, etc.)
- `durationMs` (number): Execution time in milliseconds

## Related Commands

- `cloop node` -- ノード操作（Prefab インスタンスのノード作成は `cloop node create-from-asset`）
- `cloop asset` -- アセット操作（Prefab アセットの情報取得など）
- `cloop bridge-status` -- ブリッジ接続の確認

## Notes

- `open` は Prefab を編集モードで開く。`scene open` に `.prefab` を渡すと連鎖障害が発生するため、Prefab は必ずこのコマンドで開くこと
- `open` 後は `cloop node query` / `cloop component query` で Prefab 内のノード・コンポーネントを操作できる
- `create` は作成された Prefab アセットの UUID を返す
- `apply`, `revert`, `unpack` は Prefab インスタンスの node path が必要
- 3.8.3 では scene message ではなく `cce.Prefab` を scene script から直接呼び出す実装になっている
- `apply` は戻り値が `false` でも実際には適用されているケースがある
- bridge 接続が必要。接続状態は `cloop bridge-status` で確認できる