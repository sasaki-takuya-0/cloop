---
name: cocos-focus-window
description: "Bring Cocos Creator editor window to front. Use when you need to: (1) Focus the editor before capturing a screenshot, (2) Bring the editor window to foreground, (3) Activate a specific Cocos project window."
---

# cocos focus-window

Bring a Cocos Creator editor window to the front (OS-level).

## Usage

```bash
cocos focus-window [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path <path>` | string | - | Filter by project path (matches window title) |

## Examples

```bash
# Focus the Cocos Creator window
cocos focus-window

# Focus window for a specific project
cocos focus-window --project-path /path/to/project
```

## Output

Prints a success or failure message indicating whether the window was brought to front.

## Notes

- This command does not use the bridge; it works at the OS level
- On macOS, uses AppleScript to activate the window
- `--project-path` is optional — filters by matching the window title