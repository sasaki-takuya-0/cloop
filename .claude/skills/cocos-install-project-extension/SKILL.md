---
name: cocos-install-project-extension
description: "Install the cocos-cli-bridge extension into a target Cocos project. Use when you need to: (1) Link the local bridge extension into another project, (2) Copy the extension for a standalone project setup, (3) Replace an existing project-local bridge install."
---

# cocos install-project-extension

Install `cocos-cli-bridge` into a target Cocos project.

## Usage

```bash
cocos install-project-extension --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path <path>` | string | **(required)** | Target Cocos project path |
| `--source-path <path>` | string | cloop extension path | Source `cocos-cli-bridge` directory |
| `--mode <mode>` | string | `symlink` | Install mode: `symlink` or `copy` |
| `--force` | boolean | false | Replace existing target extension if it differs |
| `--json` | boolean | false | Output result as JSON |

## Examples

```bash
cocos install-project-extension --project-path /path/to/project
cocos install-project-extension --project-path /path/to/project --mode copy
cocos install-project-extension --project-path /path/to/project --force --json
```

## Notes

- ローカル運用では `symlink` が基本
- 配置先は `<project>/extensions/cocos-cli-bridge`
- extension 更新後は target project の Cocos Editor 再起動が必要
