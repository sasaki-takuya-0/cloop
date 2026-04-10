---
name: cocos-close-editor
description: "Close Cocos Creator editor for a project. Use when: shutting down the editor, restarting after extension changes. Key options: --force, --skip-discard."
---

# cocos close-editor

Close (terminate) the Cocos Creator editor process for a specific project.

## Usage

```bash
cocos close-editor --project-path <path> [options]
```

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. |
| `--json` | Output result as JSON |

## Additional Options

| Option | Description |
|--------|-------------|
| `--force` | Force kill the editor process (SIGKILL instead of SIGTERM). Pre-close cleanup もスキップする |
| `--skip-discard` | Skip discarding current unsaved scene changes before closing |

## Examples

```bash
# Discard current unsaved scene changes, then close the editor
cocos close-editor --project-path /path/to/project

# Force kill the editor
cocos close-editor --project-path /path/to/project --force

# Skip pre-close discard
cocos close-editor --project-path /path/to/project --skip-discard

# JSON output
cocos close-editor --project-path /path/to/project --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the editor was closed successfully
- `message` (string): Status description
- `preCloseCleanup` (object): Pre-close cleanup result (`attempted`, `success`, `mode`, `message`)

## Related Commands

- `cocos launch-editor` -- エディタの起動

## Notes

- デフォルトでは bridge 経由で現在の未保存シーン変更を破棄してから SIGTERM を送信する
- `--force` を指定すると pre-close cleanup をスキップして SIGKILL を送信する
- `--skip-discard` を指定するとシーン破棄をスキップする（ネイティブ保存ダイアログが出るリスクあり）
- pre-close cleanup が失敗した場合、エディタは閉じられない（`--skip-discard` または `--force` で回避可能）
- macOS のみ対応