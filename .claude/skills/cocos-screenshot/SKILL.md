---
name: cocos-screenshot
description: "Capture a screenshot of the Cocos Creator editor window. Use when: checking visual state, verifying layout, debugging UI issues. Key options: --window-name (partial match), --resolution-scale, --output-directory."
---

# cocos screenshot

Take a screenshot of the Cocos Creator editor window and save as PNG.

## Usage

```bash
cocos screenshot --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--window-name <name>` | string | - | Filter window by title (partial match, case-insensitive) |
| `--resolution-scale <scale>` | number | `1.0` | Scale factor for resolution (0.1 to 1.0) |
| `--output-directory <path>` | string | `<project>/screenshots` | Directory to save the screenshot |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

## Window Names

Cocos Creator のウィンドウは `--window-name` で部分一致（大文字小文字無視）で指定できる。マッチしない場合、利用可能なウィンドウ一覧がエラーメッセージに表示される。

| Window Name | Description |
|-------------|-------------|
| `Scene` | シーンビュー |
| `Game` | ゲームプレビュー |
| `Hierarchy` | ノード階層 |
| `Inspector` | プロパティインスペクタ |
| `Console` | コンソールログ |
| `Assets` | アセットブラウザ |
| `Node Library` | ノードライブラリ |
| `Animation` | アニメーションエディタ |

`--window-name` を省略すると、可視状態で最小化されていない最初のウィンドウが対象になる。

## Examples

```bash
# Take a screenshot of the editor window
cocos screenshot --project-path /path/to/project

# Capture with specific window name filter
cocos screenshot --project-path /path/to/project --window-name "Scene"

# Save to specific directory with lower resolution
cocos screenshot --project-path /path/to/project --resolution-scale 0.5 --output-directory /tmp/screenshots

# JSON output
cocos screenshot --project-path /path/to/project --json
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `imagePath` | string | 保存された PNG ファイルの絶対パス |
| `width` | number | キャプチャ画像の幅（px） |
| `height` | number | キャプチャ画像の高さ（px） |
| `fileSizeBytes` | number | 保存されたファイルサイズ（bytes） |
| `windowTitle` | string | キャプチャされたウィンドウのタイトル |

## Cross-references

- `cocos focus-window` — スクリーンショット前にエディタウィンドウを前面に持ってくる

## Notes

- `cocos focus-window` を先に実行してエディタを前面に出してからキャプチャすると確実
- エディタウィンドウが開いていて可視状態でなければキャプチャできない
- `--output-directory` 未指定時はプロジェクト直下の `screenshots/` ディレクトリに保存される（ディレクトリは自動作成される）
- `--resolution-scale` は 0〜1 の範囲で指定し、1未満の場合のみ縮小される