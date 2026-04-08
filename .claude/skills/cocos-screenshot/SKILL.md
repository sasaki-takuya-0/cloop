---
name: cocos-screenshot
description: "Capture a screenshot of the Cocos Creator editor window. Use when you need to: (1) Screenshot the editor for visual debugging, (2) Capture current visual state, (3) Save editor window as image."
---

# cocos screenshot

Take a screenshot of the Cocos Creator editor window and save as PNG.

## Usage

```bash
cocos screenshot --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--window-name <name>` | string | - | Filter window by title (partial match, case-insensitive) |
| `--resolution-scale <scale>` | number | `1.0` | Scale factor for resolution (0.1 to 1.0) |
| `--output-directory <path>` | string | - | Directory to save the screenshot |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required) |
| `--json` | Output as JSON |

## Examples

```bash
# Take a screenshot of the editor window
cocos screenshot --project-path /path/to/project

# Capture with specific window name filter
cocos screenshot --project-path /path/to/project --window-name "Scene"

# Save to specific directory with lower resolution
cocos screenshot --project-path /path/to/project --resolution-scale 0.5 --output-directory /tmp/screenshots

# JSON output
cocos screenshot --project-path /path/to/project --json
```

## Output

Returns JSON with:
- `imagePath`: Absolute path to the saved PNG file
- `width`: Captured image width in pixels
- `height`: Captured image height in pixels
- `fileSizeBytes`: Size of the saved file in bytes
- `windowTitle`: Title of the captured window

## Notes

- Use `cocos focus-window` first to bring the editor to front if needed
- The editor window must be open and visible