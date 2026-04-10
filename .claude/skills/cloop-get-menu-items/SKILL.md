---
name: cloop-get-menu-items
description: "List menu items in the Cocos Creator editor. Use when: discovering available menu commands, finding menu paths for automation. Key options: --filter-text."
---

# cloop get-menu-items

List menu items registered in the Cocos Creator editor.

## Usage

```bash
cloop get-menu-items --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--filter-text <text>` | string | - | Filter menu items by text (case-insensitive) |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cloop-bridge.json`. |
| `--json` | Output result as JSON |

## Examples

```bash
# List all menu items
cloop get-menu-items --project-path /path/to/project

# Filter by text
cloop get-menu-items --project-path /path/to/project --filter-text "scene"

# JSON output
cloop get-menu-items --project-path /path/to/project --json
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `items` | MenuItem[] | メニュー項目の配列 |
| `items[].path` | string | メニューパス（例: `"File/Save Scene"`） |
| `items[].enabled` | boolean | メニュー項目が有効かどうか |
| `items[].visible` | boolean | メニュー項目が可視かどうか |
| `items[].type` | string | メニュー項目の種類 |
| `totalCount` | number | メニュー項目の総数 |

## Related Commands

- `cloop execute-menu-item` — 取得したメニューパスを使ってメニュー項目を実行する

## Notes

- `path` フィールドの値をそのまま `cloop execute-menu-item --menu-item-path` に渡せる
- `--filter-text` は大文字小文字を区別しない部分一致検索