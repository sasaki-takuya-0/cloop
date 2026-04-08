---
name: cocos-play-mode
description: "Control Cocos Creator editor play mode (start/stop preview). Use when you need to: (1) Start play mode to test game behavior, (2) Stop play mode after testing, (3) Toggle preview state for debugging."
---

# cocos play-mode

Start or stop the Cocos Creator editor play mode (preview).

## Usage

```bash
cocos play-mode --project-path <path> --action <action> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--action <action>` | string | - | Action to perform: `play` or `stop` (required) |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required) |
| `--json` | Output as JSON |

## Examples

```bash
# Start play mode
cocos play-mode --project-path /path/to/project --action play

# Stop play mode
cocos play-mode --project-path /path/to/project --action stop

# JSON output
cocos play-mode --project-path /path/to/project --action play --json
```

## Output

Returns JSON with:
- `success`: Whether the operation succeeded
- `action`: The action that was performed (`play` or `stop`)
- `message`: Human-readable result message

## Notes

- `play` starts the preview; `stop` stops it
- Unlike Unity's uloop, there is no `pause` action
- Play mode timeout is 30 seconds; stop timeout is 10 seconds