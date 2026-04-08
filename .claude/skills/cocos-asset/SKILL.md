---
name: cocos-asset
description: "Operate project assets from the running Cocos Creator editor. Use when you need to: (1) Query asset info/meta/uuid/path/url, (2) Create, save, move, rename, delete, import, reimport, or refresh assets, (3) Read or update asset userData."
---

# cocos asset

Operate asset-related actions through the current Cocos Creator editor bridge.

## Usage

```bash
cocos asset <subcommand> --project-path <path> [options]
```

## Query subcommands

| Subcommand | Description |
|-----------|-------------|
| `query` | Query asset info by URL, UUID, or path |
| `query-meta` | Query asset meta by URL, UUID, or path |
| `query-uuid` | Query UUID by URL or path |
| `query-path` | Query file path by URL or UUID |
| `query-url` | Query URL by UUID |
| `query-user-data` | Query asset userData |

## Mutation subcommands

| Subcommand | Description |
|-----------|-------------|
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

## Examples

```bash
cocos asset query --project-path /path/to/project --url db://assets/resources --json
cocos asset query-url --project-path /path/to/project --uuid 1234-5678 --json
cocos asset refresh --project-path /path/to/project --json
cocos asset update-user-data --project-path /path/to/project --url db://assets/resources --data-path priority --value 8 --json
```

## Notes

- `refresh` は `--url` 省略時に `db://assets` を使う
- userData 読み取りは meta の `userData` を返す
- `update-default-user-data` は `acknowledged: null` でも bridge 到達済みのことがある
- `query-create-map` は 3.8.x bridge では未対応
- 拡張コードを変えた後はエディタ再起動が必要
