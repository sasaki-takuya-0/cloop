---
name: cocos-screenshot
description: "Capture a screenshot of scene view, game view, or full editor. Use when: checking visual state, verifying layout, debugging UI issues. Key options: --mode (scene/game/editor), --resolution-scale, --output-directory."
---

# cocos screenshot

Take a screenshot of the Cocos Creator scene view, game view, or full editor window.

## Usage

```bash
cocos screenshot --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--mode <mode>` | string | `scene` | キャプチャモード: `scene`, `game`, `editor` |
| `--window-name <name>` | string | - | editor モード専用。ウィンドウタイトルで部分一致フィルタ |
| `--resolution-scale <scale>` | number | `1.0` | Scale factor for resolution (0.1 to 1.0) |
| `--output-directory <path>` | string | `<project>/screenshots` | Directory to save the screenshot |

## Capture Modes

| Mode | 対象 | 説明 |
|------|------|------|
| `scene` (default) | シーン/ゲームパネル | エディタUI を含まないシーンビューのみ。エディットモード時の確認に最適 |
| `game` | シーン/ゲームパネル | エディタUI を含まないゲーム画面のみ。プレイモード時の確認に最適 |
| `editor` | ウィンドウ全体 | エディタウィンドウ全体をキャプチャ（従来の動作） |

`scene` と `game` は同一の内部パネル（previewWebContents）をキャプチャする。エディットモードではシーンビュー、プレイモードではゲーム画面が表示される。モード名はラベルとして区別される。

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

## Examples

```bash
# シーンビューをキャプチャ（デフォルト）
cocos screenshot --project-path /path/to/project

# 明示的にシーンモード指定
cocos screenshot --project-path /path/to/project --mode scene

# エディタ全体をキャプチャ（従来の動作）
cocos screenshot --project-path /path/to/project --mode editor

# プレイモード中のゲーム画面をキャプチャ
cocos play-mode --project-path /path/to/project --action play
cocos screenshot --project-path /path/to/project --mode game
cocos play-mode --project-path /path/to/project --action stop

# editor モードで特定ウィンドウを指定
cocos screenshot --project-path /path/to/project --mode editor --window-name "Scene"

# 低解像度で保存先指定
cocos screenshot --project-path /path/to/project --resolution-scale 0.5 --output-directory /tmp/screenshots
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `imagePath` | string | 保存された PNG ファイルの絶対パス |
| `width` | number | キャプチャ画像の幅（px） |
| `height` | number | キャプチャ画像の高さ（px） |
| `fileSizeBytes` | number | 保存されたファイルサイズ（bytes） |
| `windowTitle` | string | キャプチャモードに応じたタイトル（Scene View / Game View / ウィンドウタイトル） |

## Cross-references

- `cocos focus-window` — スクリーンショット前にエディタウィンドウを前面に持ってくる
- `cocos play-mode` — game モードでキャプチャする前にプレイモードを開始する

## Notes

- `scene` / `game` モードはエディタ内の preview パネルを直接キャプチャするため、エディタUI は含まれない
- `editor` モードは従来どおりウィンドウ全体をキャプチャする
- `--window-name` は `editor` モードでのみ有効。`scene` / `game` モードでは無視される
- `cocos focus-window` を先に実行してエディタを前面に出してからキャプチャすると確実
- `--output-directory` 未指定時はプロジェクト直下の `screenshots/` ディレクトリに保存される
- `--resolution-scale` は 0〜1 の範囲で指定し、1未満の場合のみ縮小される