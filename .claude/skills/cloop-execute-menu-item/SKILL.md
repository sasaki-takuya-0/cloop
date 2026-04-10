---
name: cocos-execute-menu-item
description: "Execute a menu item in the Cocos Creator editor by path. Use when: triggering editor menu commands, automating menu actions. Key options: --menu-item-path (required)."
---

# cocos execute-menu-item

Execute a menu item in the Cocos Creator editor by its path.

## Usage

```bash
cocos execute-menu-item --project-path <path> --menu-item-path <menuPath> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--menu-item-path <path>` | string | - | Menu item path to execute (required), e.g. `"File/Save Scene"` |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

## Examples

```bash
# Save the current scene
cocos execute-menu-item --project-path /path/to/project --menu-item-path "File/Save Scene"

# Refresh assets
cocos execute-menu-item --project-path /path/to/project --menu-item-path "Developer/Refresh"

# JSON output
cocos execute-menu-item --project-path /path/to/project --menu-item-path "File/Save Scene" --json
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | メニュー項目が実行されたかどうか |
| `menuItemPath` | string | 実行されたメニュー項目のパス |
| `label` | string | メニュー項目の表示ラベル |

## Related Commands

- `cocos get-menu-items` — 利用可能なメニューパスを検索・一覧する

## Notes

- メニュー項目が存在し、かつ有効（enabled）でないと実行は失敗する
- パスは `cocos get-menu-items` で取得できる `path` フィールドの値をそのまま使う
- タイムアウトは10秒