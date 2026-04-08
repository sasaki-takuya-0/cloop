---
name: cocos-launch-editor
description: "Launch Cocos Creator editor for a project. Use when you need to: (1) Open a Cocos project in the editor, (2) Start Cocos Creator with a specific project path, (3) Ensure the editor is running before performing editor operations."
---

# cocos launch-editor

Launch Cocos Creator editor for a specific project. If the editor is already running, focuses the existing window instead.

## Usage

```bash
cocos launch-editor --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path <path>` | string | **(required)** | Path to the Cocos project |
| `--editor-path <path>` | string | auto-detected | Path to CocosCreator.app |
| `--json` | boolean | false | Output result as JSON |

## Examples

```bash
# Launch editor for a project (auto-detects editor version from package.json)
cocos launch-editor --project-path /path/to/project

# Launch with a specific editor version
cocos launch-editor --project-path /path/to/project --editor-path /Applications/Cocos/Creator/3.8.6/CocosCreator.app

# JSON output
cocos launch-editor --project-path /path/to/project --json
```

## Output

Reports whether the editor was launched or was already running. JSON output includes `success`, `message`, and optional `pid`.

## Notes

- This command does not use the bridge; it works at the OS level
- Editor path is auto-detected from `package.json` → `creator.version`
- If the editor is already running for the project, it focuses the window instead
- macOS only