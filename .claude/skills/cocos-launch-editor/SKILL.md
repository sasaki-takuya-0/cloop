---
name: cocos-launch-editor
description: "Launch Cocos Creator editor for a project. Use when: opening a project in the editor, starting the editor after extension changes. Key options: --editor-path."
---

# cocos launch-editor

Launch Cocos Creator editor for a specific project. If the editor is already running, focuses the existing window instead.

## Usage

```bash
cocos launch-editor --project-path <path> [options]
```

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. |
| `--json` | Output result as JSON |

## Additional Options

| Option | Description |
|--------|-------------|
| `--editor-path <path>` | Path to CocosCreator.app. Auto-detected from `package.json` の `creator.version` if omitted (e.g. `/Applications/Cocos/Creator/3.8.6/CocosCreator.app`) |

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

Returns JSON with:
- `success` (boolean): Whether the editor was launched or was already running
- `message` (string): Status description
- `pid` (number | undefined): Editor process ID (present when the process is detected)

## Related Commands

- `cocos close-editor` -- エディタの終了
- `cocos bridge-status` -- ブリッジ接続の確認（エディタ起動後に使用）

## Notes

- bridge を使わない OS レベルのコマンド。エディタが起動していなくても実行できる
- エディタバージョンは `package.json` の `creator.version` から `/Applications/Cocos/Creator/<version>/CocosCreator.app` を自動解決する
- 既にエディタが起動している場合は、ウィンドウをフォーカスして成功を返す
- macOS のみ対応
- 起動後、bridge が使えるようになるまで 15〜18 秒程度かかる