---
name: cocos-install-project-extension
description: "Install the cocos-cli-bridge extension into a target Cocos project by copy. Use when you need to: (1) Copy the current bridge extension into another project, (2) Replace an existing project-local bridge install, (3) Convert an old symlink install into copied files."
---

# cocos install-project-extension

Copy `cocos-cli-bridge` into a target Cocos project.

## Usage

```bash
cocos install-project-extension --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path <path>` | string | **(required)** | Target Cocos project path |
| `--source-path <path>` | string | cloop extension path | Source `cocos-cli-bridge` directory |
| `--force` | boolean | false | Replace an existing target extension |
| `--json` | boolean | false | Output result as JSON |

## Examples

```bash
cocos install-project-extension --project-path /path/to/project
cocos install-project-extension --project-path /path/to/project --force --json
```

## Notes

- 配置先は `<project>/extensions/cocos-cli-bridge`
- install は copy のみ
- 既存 symlink がある project も `--force` で copy に置き換えられる
- extension 更新後は target project の Cocos Editor 再起動が必要
