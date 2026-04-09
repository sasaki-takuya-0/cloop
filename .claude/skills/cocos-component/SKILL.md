---
name: cocos-component
description: "Manage components on scene nodes in Cocos Creator. Use when: listing component types, querying/adding/removing/updating components. Key subcommands: list-types, query, add, remove, update."
---

# cocos component

Operate components on nodes in the current Cocos Creator scene.

## Usage

```bash
cocos component <subcommand> [options]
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
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

### Subcommand: list-types

```bash
cocos component list-types --project-path <path>
```

#### Parameters

サブコマンド固有のパラメータなし。

### Subcommand: query

```bash
cocos component query --project-path <path> --path <nodePath> --type <componentType> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path (required, e.g. `Canvas/Button`) |
| `--type <componentType>` | Component type (required, e.g. `cc.Sprite`) |
| `--index <n>` | Component index when multiple of same type exist (0-based) |

### Subcommand: add

```bash
cocos component add --project-path <path> --path <nodePath> --type <componentType>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path (required) |
| `--type <componentType>` | Component type to add (required, e.g. `cc.Sprite`) |

### Subcommand: remove

```bash
cocos component remove --project-path <path> --path <nodePath> --type <componentType> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path (required) |
| `--type <componentType>` | Component type to remove (required) |
| `--index <n>` | Component index when multiple of same type exist (0-based) |

### Subcommand: update

```bash
cocos component update --project-path <path> --path <nodePath> --type <componentType> --props <json> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--path <nodePath>` | Node path (required) |
| `--type <componentType>` | Component type (required) |
| `--props <json>` | Properties to update as JSON string (required, e.g. `'{"grayscale":true}'`) |
| `--index <n>` | Component index when multiple of same type exist (0-based) |

## Examples

```bash
cocos component list-types --project-path /path/to/project --json
cocos component query --project-path /path/to/project --path "Main Camera" --type "cc.Camera" --json
cocos component add --project-path /path/to/project --path "Canvas/Button" --type "cc.Sprite" --json
cocos component update --project-path /path/to/project --path "Canvas/Button" --type "cc.Sprite" --props '{"grayscale":true}' --json
cocos component remove --project-path /path/to/project --path "Canvas/Button" --type "cc.Sprite" --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `result` (object): Operation-specific data (component properties, type list, etc.)
- `durationMs` (number): Execution time in milliseconds

## Related Commands

- `cocos node` -- ノード操作（ノードの作成・更新・削除）
- `cocos bridge-status` -- ブリッジ接続の確認

## Notes

- `--type` は `cc.Sprite` でも `Sprite` でもどちらでも指定可能
- `update` の `--props` は JSON 文字列。シェルのクォーティングに注意
- `--index` は同一型のコンポーネントが複数ある場合に 0-based で指定する
- bridge 接続が必要。接続状態は `cocos bridge-status` で確認できる