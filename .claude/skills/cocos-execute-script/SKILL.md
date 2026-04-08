---
name: cocos-execute-script
description: "Execute JavaScript code in Cocos Creator context (play mode or edit mode). Use when you need to: (1) Run code in the preview context to inspect game state (play mode), (2) Run scene scripts to manipulate the editor scene (edit mode), (3) Automate editor tasks via scripting."
---

# cocos execute-script

Execute JavaScript code in the Cocos Creator editor context.

## Usage

```bash
cocos execute-script --project-path <path> --code '<code>' [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--code <code>` | string | - | JavaScript code to execute (required) |
| `--mode <mode>` | string | `play` | Execution mode: `play` (preview webContents) or `edit` (scene script) |
| `--timeout <ms>` | integer | `30000` | Execution timeout in milliseconds (play mode only) |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required) |
| `--json` | Output as JSON |

## Execution Modes

| Mode | Context | Available Globals | Description |
|------|---------|-------------------|-------------|
| `play` | Preview webContents | `cc` (Cocos engine) | Executes in the running game preview. Play mode must be active. |
| `edit` | Scene script (main process) | `cce` (editor scene API) | Executes in the editor's scene context. Works without play mode. |

## Examples

```bash
# Get current scene name (play mode)
cocos execute-script --project-path /path/to/project --code 'cc.director.getScene().name'

# List all nodes in scene (play mode)
cocos execute-script --project-path /path/to/project --code 'cc.director.getScene().children.map(n => n.name)'

# Get node count via scene script (edit mode)
cocos execute-script --project-path /path/to/project --mode edit --code 'cce.Node.query("db://assets").length'

# With custom timeout
cocos execute-script --project-path /path/to/project --code 'heavyComputation()' --timeout 60000

# JSON output
cocos execute-script --project-path /path/to/project --code 'cc.director.getScene().name' --json
```

## Output

Returns JSON with:
- `success`: Whether execution succeeded
- `result`: Return value of the code (string or null)
- `logs`: Array of console.log outputs during execution
- `error`: Error message if execution failed (string or null)
- `durationMs`: Execution duration in milliseconds

## Notes

- In `play` mode, the preview must be running (use `cocos play-mode --action play` first)
- In `edit` mode, the `cce` object provides access to editor scene APIs
- Shell quoting: use single quotes around `--code` to avoid shell expansion issues
- The code is evaluated as an expression; the last expression's value is returned as `result`