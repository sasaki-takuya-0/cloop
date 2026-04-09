---
name: cocos-bridge-status
description: "Check whether the Cocos CLI bridge is reachable. Use when: verifying editor connection, debugging bridge issues, confirming editor is ready."
---

# cocos bridge-status

Check the status of the Cocos Creator bridge server.

## Usage

```bash
cocos bridge-status --project-path <path> [options]
```

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

## Additional Options

| Option | Description |
|--------|-------------|
| `--port <number>` | Direct port specification (skip auto-resolution from `settings/cocos-cli-bridge.json`) |

## Examples

```bash
cocos bridge-status --project-path /path/to/project
cocos bridge-status --project-path /path/to/project --port 19527
```

## Output

Reports:
- `port` (number): Bridge server port
- `pid` (number | undefined): Editor process ID (auto-resolution 時のみ)
- `latency` (number): Round-trip time in milliseconds

## Related Commands

- `cocos launch-editor` -- エディタの起動
- `cocos close-editor` -- エディタの終了

## Notes

- まずこれで bridge 接続を確認してから scene/asset/component/prefab 系のコマンドを実行する
- ポートは `settings/cocos-cli-bridge.json` から自動解決される。このファイルはエディタ起動時に cocos-cli-bridge 拡張が書き出す
- `--port` を指定すると自動解決をスキップして直接指定したポートに接続する
- エディタ起動後、bridge が使えるようになるまで 15〜18 秒程度かかる