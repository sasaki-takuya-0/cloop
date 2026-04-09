---
name: cocos-execute-script
description: "Execute JavaScript code in Cocos Creator context (play mode or edit mode). Use when: automating editor tasks, inspecting runtime state, running custom logic. Key options: --code (required), --mode (play/edit), --timeout."
---

# cocos execute-script

Execute JavaScript code in the Cocos Creator editor context.

## Usage

```bash
cocos execute-script --project-path <path> --code '<code>' [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--code <code>` | string | - | JavaScript code to execute (required) |
| `--mode <mode>` | string | `play` | Execution mode: `play` (preview webContents) or `edit` (scene script) |
| `--timeout <ms>` | integer | `30000` | Execution timeout in milliseconds (play mode only) |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

## Execution Modes

| Mode | Context | Available Globals | Description |
|------|---------|-------------------|-------------|
| `play` | Preview webContents | `cc` (Cocos engine runtime), game objects, components | Executes in the running game preview. Play mode must be active. |
| `edit` | Scene script (main process) | `Editor`, `cc` (engine), `cce` (editor extensions) | Executes in the editor's scene context. Works without play mode. |

### Edit mode で利用可能なグローバル

- `Editor` — エディタ本体 API（`Editor.Message.request`, `Editor.Profile` 等）
- `cc` — Cocos エンジン（`cc.Node`, `cc.instantiate`, `cc.assetManager`, `cc.js` 等）
- `cce` — エディタ拡張（`cce.Scene.rootNode`, `cce.Node.getNodePath()`, `cce.Engine.repaintInEditMode()` 等）

### Play mode で利用可能なグローバル

- `cc` — Cocos エンジンランタイム（`cc.director`, `cc.find`, `cc.resources` 等）
- ゲーム内のノード・コンポーネントにアクセス可能

## Shell Quoting Guide

| Pattern | Example |
|---------|---------|
| Single quotes around `--code` | `--code 'return 1+1'` |
| Escape inner single quotes | `--code 'return "hello"'` |
| Multiline with `$'...'` | `--code $'var x = 1;\nreturn x;'` |

## Examples

```bash
# Get current scene name (play mode)
cocos execute-script --project-path /path/to/project --code 'cc.director.getScene().name'

# List all nodes in scene (play mode)
cocos execute-script --project-path /path/to/project --code 'cc.director.getScene().children.map(n => n.name)'

# Get root node info via scene script (edit mode)
cocos execute-script --project-path /path/to/project --mode edit --code 'return cce.Scene.rootNode.children.map(n => n.name)'

# With custom timeout
cocos execute-script --project-path /path/to/project --code 'heavyComputation()' --timeout 60000

# JSON output
cocos execute-script --project-path /path/to/project --code 'cc.director.getScene().name' --json
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | 実行が成功したかどうか |
| `result` | string \| null | コードの戻り値（最後の式の評価結果） |
| `logs` | string[] | 実行中の console.log 出力 |
| `error` | string \| null | 実行失敗時のエラーメッセージ |
| `durationMs` | number | 実行時間（ミリ秒） |

## Cross-references

- `cocos play-mode` — play モードの開始・停止（`--mode play` の前に必要）

## Notes

- `play` モードではプレビューが実行中である必要がある（先に `cocos play-mode --action play` で開始する）
- `edit` モードは `cce` オブジェクトでエディタシーン API にアクセスできる
- コードは式として評価され、最後の式の値が `result` として返る
- `edit` モードの scene script methods は同期関数のみ対応。async/Promise を返してもフレームワークは await しない
- `edit` モードでコード内の `return` 値は自動で `JSON.stringify` される。コード内で二重に `JSON.stringify` しないこと