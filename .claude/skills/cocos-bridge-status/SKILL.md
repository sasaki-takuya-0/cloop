---
name: cocos-bridge-status
description: "Check whether the Cocos CLI bridge is reachable. Use when you need to: (1) Confirm the editor bridge is up before scene or asset operations, (2) Inspect the resolved port and PID, (3) Troubleshoot connection issues after editor restart."
---

# cocos bridge-status

Check the status of the Cocos Creator bridge server.

## Usage

```bash
cocos bridge-status --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path <path>` | string | **(required)** | Path to the Cocos project |
| `--port <number>` | number | auto-resolved | Direct port override |

## Examples

```bash
cocos bridge-status --project-path /path/to/project
cocos bridge-status --project-path /path/to/project --port 19527
```

## Notes

- まずこれで bridge 接続を確認してから scene/asset/component/prefab 系を叩く
- 出力は port と PID と latency を含む
