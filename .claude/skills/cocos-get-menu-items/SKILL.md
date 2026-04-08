---
name: cocos-get-menu-items
description: "List menu items in the Cocos Creator editor. Use when you need to: (1) Discover available menu commands, (2) Find a specific menu item path before executing it, (3) Search menu items by text."
---

# cocos get-menu-items

List menu items registered in the Cocos Creator editor.

## Usage

```bash
cocos get-menu-items --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--filter-text <text>` | string | - | Filter menu items by text (case-insensitive) |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required) |
| `--json` | Output as JSON |

## Examples

```bash
# List all menu items
cocos get-menu-items --project-path /path/to/project

# Filter by text
cocos get-menu-items --project-path /path/to/project --filter-text "scene"

# JSON output
cocos get-menu-items --project-path /path/to/project --json
```

## Output

Returns JSON with:
- `items`: Array of menu item objects, each with `path`, `enabled`, `visible`, `type`
- `totalCount`: Total number of menu items

## Notes

- Use this to discover available menu commands before calling `cocos execute-menu-item`
- The `path` field is used as the argument for `cocos execute-menu-item --menu-item-path`