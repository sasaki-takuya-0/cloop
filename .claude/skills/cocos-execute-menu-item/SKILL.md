---
name: cocos-execute-menu-item
description: "Execute a menu item in the Cocos Creator editor by path. Use when you need to: (1) Trigger editor menu commands programmatically, (2) Automate editor actions like save or build, (3) Execute custom extension menu items."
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
| `--project-path <path>` | Target Cocos Creator project (required) |
| `--json` | Output as JSON |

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

Returns JSON with:
- `success`: Whether the menu item was executed
- `menuItemPath`: The path of the executed menu item
- `label`: Display label of the menu item

## Notes

- Use `cocos get-menu-items` to discover available menu item paths
- The menu item must exist and be enabled for execution to succeed