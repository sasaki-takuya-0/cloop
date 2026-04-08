---
name: cocos-refresh-project-extension
description: "Build the local cocos-cli-bridge extension and copy it into a target Cocos project in one step. Use when you need to: (1) Reflect recent bridge source changes into another project, (2) Replace an existing copied extension after rebuild, (3) Run the standard local extension refresh flow with one command."
---

# cocos refresh-project-extension

Build `cocos-cli-bridge` and copy it into a target Cocos project.

## Usage

```bash
cocos refresh-project-extension --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path <path>` | string | **(required)** | Target Cocos project path |
| `--source-path <path>` | string | cloop extension path | Source `cocos-cli-bridge` directory |
| `--json` | boolean | false | Output result as JSON |

## Examples

```bash
cocos refresh-project-extension --project-path /path/to/project
cocos refresh-project-extension --project-path /path/to/project --json
```

## Notes

- 内部で `npx tsc -p extensions/cocos-cli-bridge/tsconfig.json` を実行する
- その後 `install-project-extension --force` 相当の copy を行う
- ローカル開発中はこれを使うのが基本
