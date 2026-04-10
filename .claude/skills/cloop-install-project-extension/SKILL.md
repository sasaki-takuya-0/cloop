---
name: cocos-install-project-extension
description: "Install the cocos-cli-bridge extension into a target Cocos project by copy. Use when: setting up the bridge extension in a new project. Key options: --force."
---

# cocos install-project-extension

Copy `cocos-cli-bridge` into a target Cocos project.

## Usage

```bash
cocos install-project-extension --project-path <path> [options]
```

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. |
| `--json` | Output result as JSON |

## Parameters

| Option | Description |
|--------|-------------|
| `--source-path <path>` | Source `cocos-cli-bridge` directory (default: cloop extension path) |
| `--force` | Replace an existing target extension |

## Examples

```bash
cocos install-project-extension --project-path /path/to/project
cocos install-project-extension --project-path /path/to/project --force
cocos install-project-extension --project-path /path/to/project --force --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `sourceDir` (string): Source extension directory path
- `targetDir` (string): Target extension directory path
- `changed` (boolean): Whether files were actually written
- `message` (string): Human-readable result description

## Related Commands

- `cocos refresh-project-extension` -- ビルド + コピーを一括実行

## Notes

- 配置先は `<project>/extensions/cocos-cli-bridge`
- install は copy のみ
- 既存 symlink がある project も `--force` で copy に置き換えられる
- extension 更新後は target project の Cocos Editor 再起動が必要