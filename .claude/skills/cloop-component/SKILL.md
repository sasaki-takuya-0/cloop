---
name: cloop-component
description: "Manage components on scene nodes in Cocos Creator. Use when: listing component types, querying/adding/removing/updating components. Key subcommands: list-types, query, add, remove, update."
---

# cloop component

Operate components on nodes in the current Cocos Creator scene.

## Usage

```bash
cloop component <subcommand> [options]
```

## Subcommands

| Subcommand | Description |
|------------|-------------|
| `list-types` | List all available component types |
| `query` | Query component details on a node |
| `add` | Add a component to a node |
| `remove` | Remove a component from a node |
| `update` | Update component properties |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cloop-bridge.json`. |
| `--json` | Output result as JSON |

### Subcommand: list-types

```bash
cloop component list-types --project-path <path>
```

#### Parameters

サブコマンド固有のパラメータなし。

### Subcommand: query

```bash
cloop component query --project-path <path> --path <nodePath> --type <componentType> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path (required, e.g. `Canvas/Button`) |
| `--type <componentType>` | Component type (required, e.g. `cc.Sprite`) |
| `--index <n>` | Component index when multiple of same type exist (0-based) |

### Subcommand: add

```bash
cloop component add --project-path <path> --path <nodePath> --type <componentType>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path (required) |
| `--type <componentType>` | Component type to add (required, e.g. `cc.Sprite`) |

### Subcommand: remove

```bash
cloop component remove --project-path <path> --path <nodePath> --type <componentType> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path (required) |
| `--type <componentType>` | Component type to remove (required) |
| `--index <n>` | Component index when multiple of same type exist (0-based) |

### Subcommand: update

```bash
cloop component update --project-path <path> --path <nodePath> --type <componentType> --props <json> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path (required) |
| `--type <componentType>` | Component type (required) |
| `--props <json>` | Properties to update as JSON string (required, e.g. `'{"grayscale":true}'`)。アセット参照はUUID文字列で指定可能（例: `'{"spriteFrame":"uuid@f9941"}'`） |
| `--index <n>` | Component index when multiple of same type exist (0-based) |

## Examples

```bash
cloop component list-types --project-path /path/to/project --json
cloop component query --project-path /path/to/project --path "Main Camera" --type "cc.Camera" --json
cloop component add --project-path /path/to/project --path "Canvas/Button" --type "cc.Sprite" --json
cloop component update --project-path /path/to/project --path "Canvas/Button" --type "cc.Sprite" --props '{"grayscale":true}' --json
cloop component update --project-path /path/to/project --path "Canvas/Bg" --type "cc.SpriteRenderer" --props '{"spriteFrame":"08f74a73-4149-4c0c-9a3e-aeb58e457890@f9941"}' --json
cloop component remove --project-path /path/to/project --path "Canvas/Button" --type "cc.Sprite" --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `result` (object): Operation-specific data (component properties, type list, etc.)
- `durationMs` (number): Execution time in milliseconds

## Related Commands

- `cloop node` -- ノード操作（ノードの作成・更新・削除）
- `cloop bridge-status` -- ブリッジ接続の確認

## Notes

- `--type` は `cc.Sprite` でも `Sprite` でもどちらでも指定可能
- `update` の `--props` は JSON 文字列。シェルのクォーティングに注意
- `update` でアセット参照プロパティ（`spriteFrame` 等）を設定する場合、値にアセットのUUID文字列を渡す。内部で `cc.assetManager.loadAny` による非同期ロード→代入を行う
- `--index` は同一型のコンポーネントが複数ある場合に 0-based で指定する
- bridge 接続が必要。接続状態は `cloop bridge-status` で確認できる