---
name: cloop-asset
description: "Manage assets in Cocos Creator asset database. Use when: querying asset info/meta/uuid/path/url, creating/saving/deleting/renaming/moving/importing/refreshing assets, reading/updating userData. Key subcommands: query, query-meta, query-uuid, query-path, query-url, create, save, delete, rename, move, import, reimport, refresh."
---

# cloop asset

Operate asset-related actions through the current Cocos Creator editor bridge.

## Usage

```bash
cloop asset <subcommand> [options]
```

## Query Subcommands

| Subcommand | Description |
|------------|-------------|
| `query` | Query asset info by URL, UUID, or path |
| `query-meta` | Query asset meta by URL, UUID, or path |
| `query-uuid` | Query UUID by URL or path |
| `query-path` | Query file path by URL or UUID |
| `query-url` | Query URL by UUID |
| `query-user-data` | Query asset userData |

## Mutation Subcommands

| Subcommand | Description |
|------------|-------------|
| `create` | Create a new asset |
| `save` | Save asset content |
| `delete` | Delete an asset |
| `rename` | Rename an asset |
| `move` | Move an asset |
| `import` | Import an external file as asset |
| `reimport` | Reimport an asset |
| `refresh` | Refresh asset database |
| `update-user-data` | Update asset userData |
| `update-default-user-data` | Update default asset userData |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cloop-bridge.json`. |
| `--json` | Output result as JSON |

### Subcommand: query / query-meta / query-uuid / query-path

```bash
cloop asset query --project-path <path> --url <url>
cloop asset query-meta --project-path <path> --url <url>
cloop asset query-uuid --project-path <path> --url <url>
cloop asset query-path --project-path <path> --url <url>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Asset URL, UUID, or path (required, e.g. `db://assets/resources`) |

### Subcommand: query-url

```bash
cloop asset query-url --project-path <path> --uuid <uuid>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--uuid <uuid>` | Asset UUID (required) |

### Subcommand: query-user-data

```bash
cloop asset query-user-data --project-path <path> --url <url>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Asset URL (required) |

### Subcommand: create

```bash
cloop asset create --project-path <path> --url <url> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Asset URL (required, e.g. `db://assets/scripts/MyScript.ts`) |
| `--content <text>` | Initial content (optional) |

### Subcommand: save

```bash
cloop asset save --project-path <path> --url <url> --content <text>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Asset URL (required) |
| `--content <text>` | Content to save (required) |

### Subcommand: delete

```bash
cloop asset delete --project-path <path> --url <url>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Asset URL (required) |

### Subcommand: rename

```bash
cloop asset rename --project-path <path> --source <url> --new-name <name>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--source <url>` | Source asset URL (required) |
| `--new-name <name>` | New name (required, e.g. `new-file.ts`). CLI が内部でソースURLのディレクトリと結合してフルURLを構築する。 |

### Subcommand: move

```bash
cloop asset move --project-path <path> --source <url> --target <url>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--source <url>` | Source asset URL (required) |
| `--target <url>` | Target asset URL (required) |

### Subcommand: import

```bash
cloop asset import --project-path <path> --source <filepath> --target <url> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--source <filepath>` | Source file path on disk (required) |
| `--target <url>` | Target asset URL (required, e.g. `db://assets/textures/bg.png`) |
| `--type <type>` | 画像タイプ（`sprite-frame`, `texture`, `normal-map`）。指定時はインポート後に `userData.type` を設定し reimport する |

### Subcommand: reimport

```bash
cloop asset reimport --project-path <path> --url <url>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Asset URL (required) |

### Subcommand: refresh

```bash
cloop asset refresh --project-path <path> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Asset URL to refresh. Default: `db://assets` (full refresh) |

### Subcommand: update-user-data

```bash
cloop asset update-user-data --project-path <path> --url <url> --data-path <path> --value <json>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Asset URL (required) |
| `--data-path <path>` | Data path within userData (required) |
| `--value <json>` | Value as JSON (required) |

### Subcommand: update-default-user-data

```bash
cloop asset update-default-user-data --project-path <path> --handler <handler> --data-path <path> --value <json>
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--handler <handler>` | Handler name (required) |
| `--data-path <path>` | Data path (required) |
| `--value <json>` | Value as JSON (required) |

## Examples

```bash
cloop asset query --project-path /path/to/project --url db://assets/resources --json
cloop asset query-url --project-path /path/to/project --uuid 1234-5678 --json
cloop asset create --project-path /path/to/project --url db://assets/scripts/Hello.ts --content "console.log('hello')" --json
cloop asset rename --project-path /path/to/project --source db://assets/old.ts --new-name new.ts --json
cloop asset refresh --project-path /path/to/project --json
cloop asset update-user-data --project-path /path/to/project --url db://assets/resources --data-path priority --value 8 --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `data` (object): Operation-specific data (asset info, meta, UUID, etc.)
- `durationMs` (number): Execution time in milliseconds

## Related Commands

- `cloop node` -- ノード操作（アセットからノードを作成する場合は `cloop node create-from-asset`）
- `cloop bridge-status` -- ブリッジ接続の確認

## Notes

- `refresh` は `--url` 省略時に `db://assets` で全体リフレッシュを行う
- userData 読み取りは `query-user-data` または `query-meta` の戻り値の `userData` フィールドを使う
- `update-default-user-data` は戻り値が `null` でも bridge 到達済みのことがある（`acknowledged: null`）
- `query-create-map` は 3.8.x bridge では未対応
- bridge 接続が必要。接続状態は `cloop bridge-status` で確認できる