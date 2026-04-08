# 次フェーズ: エディタ起動/終了 + MCP API ブリッジ統合

## Context

Phase 0〜6 のブリッジツール（11個）＋CLIコマンド＋9スキルが全て完了。
次のスコープ:
1. `launch-editor` / `close-editor` — エディタ起動/終了（再起動フロー対応）
2. MCP API 40ツールのブリッジ+CLI 統合 — MCP サーバーを建てず、現行の TCP ブリッジ+CLI アーキテクチャに統合

### 方針: Skill（ブリッジ+CLI）側に統合

MCP サーバー（独立プロセス）ではなく、既存ブリッジに統合する。

- 全ツールが `cocos <command>` で統一
- コンテキスト効率が約11倍良い（~3K vs ~33K トークン）
- エディタのリアルタイム状態を直接操作
- 既存11ツール + 9スキルとの一貫性

### スコープ

MCP 54ツールのうち:
- **統合対象**: 46ツール（Scene 6 / Node 5 / Component 5 / Prefab 5 / Asset 18 / Builder 4 / System 2 / Config 1）
- **除外**: FileEditor 4ツール（Claude Code の Read/Edit で代替）
- **既存で対応済み**: System 2（get-logs/clear-console）、Builder 4（cocos build/make/run CLI 既存）
- **新規実装**: 40ツール

詳細な全ツール一覧は [付録A](#付録a-全-mcp-ツール一覧54ツール) を参照。

---

## 実装パターン

エディタ拡張からの API 呼び出しは3パターンのハイブリッド:

### パターン A: scene.ts メソッド拡張（Node/Component/Prefab — 16ツール）

MCP サービスロジックを `scene.ts` の `methods` に移植。`execute-scene-script` 経由で呼び出し。

```typescript
// extensions/cocos-cli-bridge/src/scene.ts
export const methods = {
    queryNode(params: { path: string }) {
        const node = EditorExtends.Node.getNodeByPath(params.path);
        return node ? serializeNode(node) : null;
    },
};

// ブリッジツールからの呼び出し
Editor.Message.request('scene', 'execute-scene-script', {
    name: 'cocos-cli-bridge',
    method: 'queryNode',
    args: [{ path: 'Canvas/Node1' }]
});
```

利用可能な API: `EditorExtends.Node.*`, `cc.Node`, `cc.js.getClassByName()`, `dumpUtil.dumpComponent()` 等

### パターン B: asset-db チャンネル直接呼び出し（Asset — 18ツール）

```typescript
Editor.Message.request('asset-db', 'query-asset-info', url);
Editor.Message.request('asset-db', 'create-asset', url, content);
```

### パターン C: scene チャンネル直接呼び出し（Scene open/close/save）

```typescript
await Editor.Message.request('scene', 'open-scene', uuid);
await Editor.Message.request('scene', 'save-scene');
```

### 各ツール共通の実装フロー

```
1. extensions/cocos-cli-bridge/src/tools/<category>.ts  — エディタAPI呼び出し
2. extensions/cocos-cli-bridge/src/main.ts               — ブリッジツール登録
3. src/commands/<command>.ts                              — CLI コマンド（BaseCommand 継承）
4. src/commands/index.ts + src/cli.ts                    — コマンド登録
5. `cloop/.claude/skills/cocos-<skill>/SKILL.md`         — スキルテンプレ定義
6. `<target-cocos-project>/.claude/skills/cocos-<skill>/SKILL.md` — 実運用の配置先
```

### MCP サービスロジック流用マッピング

| MCP ファイル | 流用対象 | 流用先 |
|---|---|---|
| `scene-process/service/node.ts` | `queryNode`, `createNodeByType` 等 | scene.ts メソッド |
| `scene-process/service/component.ts` | `addComponent`, `setProperty` 等 | scene.ts メソッド |
| `scene-process/service/prefab.ts` | `createPrefabFromNode` 等 | scene.ts メソッド |
| `scene-process/service/editor.ts` | open/close/save のパラメータ仕様 | パターン C の参考 |
| `src/api/scene/*.ts` | パラメータ定義・バリデーション | ブリッジツール定義の参考 |

※ `process-rpc/`, `main-process/proxy/`, `main-process/rpc.ts` は流用不可（独自 IPC トランスポート層）

---

## 実行計画

### Batch 1: launch-editor + close-editor

OS-level のエディタ起動/終了。ブリッジ不要、他と独立して実装可能。

**macOS 環境**:
- エディタパス: `/Applications/Cocos/Creator/<version>/CocosCreator.app`
- プロジェクトバージョン: `package.json` → `creator.version: "3.8.3"`
- 起動引数: `--project <path>`

#### launch-editor

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path` | string | (required) | プロジェクトパス |
| `--editor-path` | string | (auto-detect) | エディタパスを直接指定 |
| `--json` | boolean | false | JSON出力 |

動作: `creator.version` 読み取り → エディタパス検出 → 起動中なら focus / 未起動なら `open` で起動

#### close-editor

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path` | string | (required) | プロジェクトパス |
| `--force` | boolean | false | 強制終了（SIGKILL） |
| `--skip-discard` | boolean | false | 終了前の未保存シーン破棄をスキップ |
| `--json` | boolean | false | JSON出力 |

動作: bridge 経由で現在の未保存シーン変更を `clear-scene-cache` で破棄 → `pgrep` でプロセス検出 → SIGTERM（`--force` 時は SIGKILL）

#### ファイル

| ファイル | 変更種別 |
|----------|---------|
| `src/core/editor/launch-editor.ts` | 新規: エディタ検出＋起動＋終了ロジック |
| `src/commands/launch-editor.ts` | 新規: CLI コマンド |
| `src/commands/close-editor.ts` | 新規: CLI コマンド |
| `cloop/.claude/skills/cocos-launch-editor/SKILL.md` | 新規: スキルテンプレ |
| `cloop/.claude/skills/cocos-close-editor/SKILL.md` | 新規: スキルテンプレ |
| `src/core/editor/focus-window.ts` | 修正: プロセス検出ロジック分離 |
| `src/commands/index.ts` / `src/cli.ts` | 修正: コマンド登録 |
| `src/commands/install-project-skills.ts` | 新規: target project へ skill 同期 |
| `src/commands/install-project-extension.ts` | 新規: target project へ extension 配置 |
| `src/commands/refresh-project-extension.ts` | 新規: extension build + copy の一発更新 |

#### 検証

```bash
npx tsc --noEmit
node dist/cli.js launch-editor --project-path /Users/s32385/CocosP/hyper_cocos_6
node dist/cli.js close-editor --project-path /Users/s32385/CocosP/hyper_cocos_6
```

---

### Batch 2: Editor.Message API 調査

- `Editor.Message.request('scene', ...)` の利用可能メソッド調査
- `Editor.Message.request('asset-db', ...)` の利用可能メソッド調査
- MCP サービスコードが「何が使えるか」の主な情報源。実機確認は `asset-db` チャンネルと `scene` チャンネルの open/save パラメータに絞る。

---

### Batch 3: PoC — 2ツールで実装パターン検証

本格実装（40ツール）前に、パターン A / B の妥当性を E2E で検証する。

#### 検証ツール

| ツール | パターン | 選定理由 |
|--------|---------|---------|
| `scene-query-node` (#7) | A: scene.ts メソッド拡張 | `EditorExtends.Node.getNodeByPath()` + シリアライズが 3.8.x で動くか |
| `assets-query-asset-info` (#22) | B: asset-db チャンネル | `Editor.Message.request('asset-db', 'query-asset-info', url)` の戻り値構造確認 |

#### 検証観点

- **API 利用可能性**: 3.8.x ブリッジ拡張内で実際に呼べるか
- **戻り値の構造**: CLI 出力として十分な情報量か
- **エラーハンドリング**: 存在しないパス / 無効 URL の挙動
- **E2E**: ブリッジツール登録 → CLI コマンド → Skill の一連の流れ
- **パフォーマンス**: 応答 1秒以内

#### ファイル

```
extensions/cocos-cli-bridge/src/tools/scene.ts    — queryNode メソッド追加
extensions/cocos-cli-bridge/src/tools/asset.ts     — queryAssetInfo 関数新規
extensions/cocos-cli-bridge/src/main.ts            — 2ツール登録
src/commands/node-query.ts                         — node query CLI コマンド（仮実装）
src/commands/asset-query.ts                        — asset query CLI コマンド（仮実装）
src/commands/index.ts + src/cli.ts                 — コマンド登録
```

#### 検証コマンド

```bash
cd extensions/cocos-cli-bridge && npx tsc --noEmit
npx tsc --noEmit

# パターン A
node dist/cli.js node query --project-path /Users/s32385/CocosP/hyper_cocos_6 --path "Canvas" --json

# パターン B
node dist/cli.js asset query --project-path /Users/s32385/CocosP/hyper_cocos_6 --url "db://assets" --json

# エラーケース
node dist/cli.js node query --project-path /Users/s32385/CocosP/hyper_cocos_6 --path "NonExistent/Path" --json
node dist/cli.js asset query --project-path /Users/s32385/CocosP/hyper_cocos_6 --url "db://invalid" --json
```

#### Go / No-Go 判定

- **Go**: 両パターン動作 → Batch 4〜7 の本格実装へ
- **Pivot**: パターン A or B に問題 → 代替手段調査（例: 全て `execute-scene-script` + `cce` API に統一）
- **No-Go**: 根本的に API 利用不可 → MCP サーバー併用を再検討

---

### Batch 4: Scene + Node（11ツール）
### Batch 5: Component + Prefab（10ツール）
### Batch 6: Asset（18ツール）
### Batch 7: Config + Builder Skill（5ツール）

---

## CLI コマンド設計

サブコマンド形式でグループ化:

```bash
cocos scene   query|open|close|save|create|reload
cocos node    query|create|update|delete
cocos component  list|add|query|set|delete
cocos prefab  create|apply|revert|unpack|check
cocos asset   query|query-meta|query-uuid|query-path|query-url|create|import|save|delete|rename|move|refresh|reimport|user-data
cocos config  remigrate
```

---

## 付録A: 全 MCP ツール一覧（54ツール）

凡例: ⭐高 / 中 / 低

| # | カテゴリ | MCP ツール名 | 説明 | 価値 | 既存との重複 |
|---|---------|-------------|------|:----:|-------------|
| 1 | Scene | `scene-query-current` | 現在のシーン/Prefab情報 | ⭐高 | — |
| 2 | Scene | `scene-open` | シーン/Prefab を開く | ⭐高 | — |
| 3 | Scene | `scene-close` | シーン/Prefab を閉じる | 中 | — |
| 4 | Scene | `scene-save` | シーン/Prefab を保存 | ⭐高 | `execute-menu-item` で代替可 |
| 5 | Scene | `scene-create` | 新規シーン作成 | 中 | — |
| 6 | Scene | `scene-reload` | シーン/Prefab リロード | 中 | — |
| 7 | Node | `scene-query-node` | ノード詳細取得 | ⭐高 | — |
| 8 | Node | `scene-create-node-by-type` | 型指定でノード作成 | ⭐高 | — |
| 9 | Node | `scene-create-node-by-asset` | Prefabからノード作成 | ⭐高 | — |
| 10 | Node | `scene-update-node` | ノードプロパティ更新 | ⭐高 | — |
| 11 | Node | `scene-delete-node` | ノード削除 | 中 | — |
| 12 | Component | `scene-query-all-component` | コンポーネント名一覧 | ⭐高 | — |
| 13 | Component | `scene-add-component` | コンポーネント追加 | ⭐高 | — |
| 14 | Component | `scene-query-component` | プロパティ取得 | ⭐高 | — |
| 15 | Component | `scene-set-component-property` | プロパティ設定 | ⭐高 | — |
| 16 | Component | `scene-delete-component` | コンポーネント削除 | 中 | — |
| 17 | Prefab | `create-prefab-from-node` | ノード→Prefab変換 | 中 | — |
| 18 | Prefab | `apply-prefab-changes` | Prefab変更適用 | 中 | — |
| 19 | Prefab | `revert-prefab` | Prefab元に戻す | 低 | 3.8.3 は scene message 不在。scene script から `cce.Prefab.revertPrefab` を使う |
| 20 | Prefab | `unpack-prefab` | Prefab展開 | 低 | 3.8.3 は scene message 不在。scene script から `cce.Prefab.unWrapPrefabInstance` を使う |
| 21 | Prefab | `is-prefab-instance` | Prefab判定 | 低 | — |
| 22 | Asset | `assets-query-asset-info` | アセット詳細情報 | ⭐高 | — |
| 23 | Asset | `assets-query-asset-meta` | .meta内容取得 | 中 | — |
| 24 | Asset | `assets-query-uuid` | URL/パス→UUID | 中 | — |
| 25 | Asset | `assets-query-path` | URL/UUID→パス | 中 | — |
| 26 | Asset | `assets-query-url` | パス/UUID→URL | 中 | — |
| 27 | Asset | `assets-query-create-map` | 作成可能タイプ一覧 | 低 | 3.8.x bridge では除外、必要なら後で CLI ローカル実装 |
| 28 | Asset | `assets-create-asset-by-type` | 型指定で作成 | 中 | — |
| 29 | Asset | `assets-create-asset` | アドレス＋内容で作成 | 中 | — |
| 30 | Asset | `assets-import-asset` | インポート | 中 | — |
| 31 | Asset | `assets-reimport-asset` | 再インポート | 低 | — |
| 32 | Asset | `assets-save-asset` | 保存 | 中 | — |
| 33 | Asset | `assets-delete-asset` | 削除 | 中 | — |
| 34 | Asset | `assets-rename-asset` | リネーム | 低 | — |
| 35 | Asset | `assets-move-asset` | 移動 | 低 | — |
| 36 | Asset | `assets-refresh` | リフレッシュ | 中 | — |
| 37 | Asset | `assets-query-asset-user-data-config` | インポート設定取得 | 低 | — |
| 38 | Asset | `assets-update-asset-user-data` | インポート設定更新 | 低 | — |
| 39 | Asset | `assets-update-default-user-data` | デフォルト設定更新 | 低 | — |
| 40 | Builder | `builder-build` | ビルド | 中 | `cocos build` CLI 既存 |
| 41 | Builder | `builder-query-default-build-config` | ビルド設定取得 | 低 | — |
| 42 | Builder | `builder-make` | コンパイル | 低 | `cocos make` CLI 既存 |
| 43 | Builder | `builder-run` | 実行 | 低 | `cocos run` CLI 既存 |
| 44 | FileEditor | `file-insert-text` | 行挿入 | 除外 | Claude Code Edit |
| 45 | FileEditor | `file-delete-text` | 行削除 | 除外 | Claude Code Edit |
| 46 | FileEditor | `file-replace-text` | 置換 | 除外 | Claude Code Edit |
| 47 | FileEditor | `file-query-text` | 行取得 | 除外 | Claude Code Read |
| 48 | System | `system-query-logs` | ログ取得 | 既存 | `get-logs` ブリッジ |
| 49 | System | `system-clear-logs` | ログクリア | 既存 | `clear-console` ブリッジ |
| 50 | Config | `configuration-remigrate` | config再生成 | 低 | — |

## 付録B: 既存ブリッジツール（11個）

| ブリッジツール | CLIコマンド | MCP重複 |
|---------------|-----------|---------|
| `ping` | `bridge-status` | — |
| `list-tools` | — | — |
| `screenshot` | `screenshot` | — |
| `get-menu-items` | `get-menu-items` | — |
| `execute-menu-item` | `execute-menu-item` | — |
| `get-logs` | `get-logs` | `system-query-logs`（ブリッジ版が優位） |
| `clear-console` | `clear-console` | `system-clear-logs` |
| `play-mode-control` | `play-mode` | — |
| `check-compilation` | `check-compilation` | — |
| `execute-script` | `execute-script` | — |
| `execute-scene-script` | `execute-script --mode edit` | — |
