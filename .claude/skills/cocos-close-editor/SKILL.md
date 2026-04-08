---
name: cocos-close-editor
description: "Close Cocos Creator editor for a project. Use when you need to: (1) Gracefully shut down the editor, (2) Force kill a stuck editor process, (3) Stop the editor before relaunching with different settings."
---

# cocos close-editor

Close (terminate) the Cocos Creator editor process for a specific project.

## Usage

```bash
cocos close-editor --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path <path>` | string | **(required)** | Path to the Cocos project |
| `--force` | boolean | false | Force kill the editor process (SIGKILL instead of SIGTERM) |
| `--skip-discard` | boolean | false | Skip discarding current unsaved scene changes before closing |
| `--json` | boolean | false | Output result as JSON |

## Examples

```bash
# Discard current unsaved scene changes, then close the editor
cocos close-editor --project-path /path/to/project

# Force kill the editor
cocos close-editor --project-path /path/to/project --force

# Skip pre-close discard if you intentionally want the native save prompt risk
cocos close-editor --project-path /path/to/project --skip-discard

# JSON output
cocos close-editor --project-path /path/to/project --json
```

## Output

Reports whether the editor was closed successfully. JSON output includes `success`, `message`, and `preCloseCleanup`.

## Notes

- By default this command asks the bridge to discard current unsaved scene/prefab changes before sending SIGTERM
- Default behavior sends SIGTERM for graceful shutdown
- `--force` skips pre-close cleanup and sends SIGKILL
- `--skip-discard` keeps the old behavior and may trigger the native save prompt
- Use `--force` to send SIGKILL if the editor is unresponsive
- macOS only
