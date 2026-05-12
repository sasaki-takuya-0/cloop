---
name: cloop-execute-script
description: "Execute JavaScript code in Cocos Creator context (play mode or edit mode). Use when: automating editor tasks, inspecting runtime state, running custom logic. Key options: --code (required), --mode (play/edit), --timeout."
---

# cloop execute-script

Execute JavaScript code in the Cocos Creator editor context.

## Usage

```bash
cloop execute-script --project-path <path> --code '<code>' [options]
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
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cloop-bridge.json`. |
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
cloop execute-script --project-path /path/to/project --code 'cc.director.getScene().name'

# List all nodes in scene (play mode)
cloop execute-script --project-path /path/to/project --code 'cc.director.getScene().children.map(n => n.name)'

# Get root node info via scene script (edit mode)
cloop execute-script --project-path /path/to/project --mode edit --code 'return cce.Scene.rootNode.children.map(n => n.name)'

# With custom timeout
cloop execute-script --project-path /path/to/project --code 'heavyComputation()' --timeout 60000

# JSON output
cloop execute-script --project-path /path/to/project --code 'cc.director.getScene().name' --json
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

- `cloop play-mode` — play モードの開始・停止（`--mode play` の前に必要）

## Notes

- `play` モードではプレビューが実行中である必要がある（先に `cloop play-mode --action play` で開始する）
- `edit` モードは `cce` オブジェクトでエディタシーン API にアクセスできる
- コードは式として評価され、最後の式の値が `result` として返る
- `edit` モードの scene script methods は同期関数のみ対応。async/Promise を返してもフレームワークは await しない
- `edit` モードでコード内の `return` 値は自動で `JSON.stringify` される。コード内で二重に `JSON.stringify` しないこと

## 実用ワークフロー：ランタイム動作の自動再現

「コード修正 → preview 起動 → 特定の処理を発火 → ログ取得」を自動化したいときの定型。

### 1. play 起動後は scene ロードまで必ずポーリング

`cloop play-mode --action play` 直後に execute-script を叩くと `cc.director.getScene()` が `null` を返すことが多い。preview process is ready ログが出ても、実シーンの読み込み完了まで数秒〜十数秒のラグがある。

```bash
# scene 名が取れるまで 2 秒間隔でポーリング
until cloop execute-script --project-path <path> --mode play \
  --code 'return cc?.director?.getScene()?.name ?? null' 2>&1 | grep -q '"[^"]'; do
  sleep 2
done
```

固定 sleep（5 秒 / 30 秒など）は不安定。ポーリング推奨。

### 2. シーン上のコンポーネントは深さ優先で探す

シーン全体を再帰探索する小型 finder を毎回書く。`cc.find('/Canvas/Foo')` はノード path が壊れやすいので避ける。

```js
const scene = cc.director.getScene();
function findComp(node, ctorName) {
    if (!node) return null;
    for (const c of (node._components ?? [])) {
        if (c?.constructor?.name === ctorName) return c;
    }
    for (const child of (node.children ?? [])) {
        const r = findComp(child, ctorName); if (r) return r;
    }
    return null;
}
const vm = findComp(scene, 'PuzzleBoardVM');
```

### 3. 発火 → 完了待ち → ログ取得

UI イベント（長押し、ボタンクリック等）を手動でやる代わりに **public method を直接呼ぶ**のが最短。トリガー後はログのキーワード出現でポーリング。

```bash
# 発火
cloop execute-script --project-path <path> --mode play --code '<find + 発火>'

# 完了ログ出現までポーリング（最大 80 秒）
for i in $(seq 1 40); do
  out=$(cloop get-logs --project-path <path> --source preview \
    --search-text "Solver result" --max-count 1 2>&1)
  if echo "$out" | grep -q "Solver result"; then break; fi
  sleep 2
done

# 関連ログ取得
cloop get-logs --project-path <path> --source preview \
  --search-text "Solver" --max-count 50
```

### 4. ログ取得時の注意

- `get-logs --search-text` は **単純な部分文字列マッチ**。`"A\|B"` の OR は効かない。1 ワードに絞るか複数回呼ぶ
- preview のログは `--source preview` で絞る。default だと editor 側のノイズが混ざる
- 自動クリア前に `cloop clear-console` で過去ログを消すと、ループの 2 回目以降で「前の result が当たる」事故を防げる

### 5. edit モードで非同期 API を叩きたい

`Editor.Message.request(...)` は Promise を返すが edit モードは await しない → 結果が `{}` で隠れる。代替策:

- 結果を `cce.profile` などに保存して後続で読み出す
- 一時ファイルに `fs.writeFileSync` で書き出す
- 同期版の API があるか探す（`Editor.Message.send` の broadcast 経由など）

### 6. `cloop play-mode --action play` の制約

- 内部 state を切り替えるだけで Editor 上の Preview ボタン表示は同期しない
- そのため Editor 上から「停止」できない → 必ず `cloop play-mode --action stop` で停止する
- preview ウィンドウは Editor 内のゲームビューに表示される（外部ブラウザは使わない前提）