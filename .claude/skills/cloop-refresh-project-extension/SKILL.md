---
name: cloop-refresh-project-extension
description: "Build the local cloop-bridge extension and copy it into a target Cocos project in one step. Use when: updating the extension after source changes, syncing latest bridge code."
---

# cloop refresh-project-extension

Build `cloop-bridge` and copy it into a target Cocos project.

## Usage

```bash
cloop refresh-project-extension --project-path <path> [options]
```

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. |
| `--json` | Output result as JSON |

## Parameters

| Option | Description |
|--------|-------------|
| `--source-path <path>` | Source `cloop-bridge` directory (default: cloop extension path) |

## Examples

```bash
cloop refresh-project-extension --project-path /path/to/project
cloop refresh-project-extension --project-path /path/to/project --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `build.success` (boolean): Whether the TypeScript build succeeded
- `build.command` (string): The build command that was executed
- `install.success` (boolean): Whether the copy succeeded
- `install.sourceDir` (string): Source extension directory path
- `install.targetDir` (string): Target extension directory path
- `install.changed` (boolean): Whether files were actually written
- `install.message` (string): Human-readable result description

## Related Commands

- `cloop install-project-extension` -- コピーのみ（ビルドなし）

## Notes

- 内部で `npx tsc -p extensions/cloop-bridge/tsconfig.json` を実行してからコピーする
- コピーは `install-project-extension --force` 相当（既存を上書き）
- ローカル開発中はこれを使うのが基本