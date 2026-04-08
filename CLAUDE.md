## cloop プロジェクト固有ルール

### 拡張(cocos-cli-bridge)のリロード手順

`extensions/cocos-cli-bridge/src/` 配下のコードを変更した場合、エディタの再起動が必要:

1. `cd extensions/cocos-cli-bridge && npx tsc` で拡張をビルド
2. `node dist/cli.js close-editor --project-path <path>` でエディタを閉じる
3. `node dist/cli.js launch-editor --project-path <path>` でエディタを再起動
4. ブリッジ接続を待ってから動作確認（起動後15秒程度）

※ execute-scene-script経由のstopServer/startServerでは拡張コードの変更は反映されない。エディタプロセスの再起動が必須。

### ビルド手順

拡張とCLI両方のビルドが必要:

```bash
cd extensions/cocos-cli-bridge && npx tsc   # 拡張ビルド
cd ../.. && npx tsc                          # CLIビルド
```

※ `npm run build` は存在しない。直接 `npx tsc` を使う。

### Skill 配置

- `cloop/.claude/skills/cocos-*` は skill のテンプレ置き場
- 実際に使う配置先は各 Cocos project 側の `.claude/skills/`
- 配置は `node dist/cli.js install-project-skills --project-path <target-project>` で同期する
- `--clean` を付けると target project 側の既存 `cocos-*` skill を消してから入れ直す

### Extension 配置

- `cloop/extensions/cocos-cli-bridge` が source of truth
- 実際に使う配置先は各 Cocos project 側の `extensions/cocos-cli-bridge`
- ローカル運用では `node dist/cli.js install-project-extension --project-path <target-project>` の `symlink` 既定を使う
- 配布用に実体コピーしたい時だけ `--mode copy`

### 動作確認手順

拡張コード変更時はエディタ再起動が必須。CLIコード変更のみの場合はCLIビルドだけでOK。

```bash
# 1. ビルド
cd extensions/cocos-cli-bridge && npx tsc
cd ../.. && npx tsc

# 2. エディタ再起動（拡張コード変更時のみ）
node dist/cli.js close-editor --project-path /Users/s32385/CocosP/hyper_cocos_6
node dist/cli.js launch-editor --project-path /Users/s32385/CocosP/hyper_cocos_6
sleep 18  # ブリッジ接続待ち

# 3. 動作確認（--json で結果を確認）
node dist/cli.js <command> <subcommand> --project-path /Users/s32385/CocosP/hyper_cocos_6 --json
```

### 動作確認の自動実行

実装後の動作確認時は、指示がなくても以下を自律的に実行する:

```bash
# 1. ビルド（拡張+CLI）
cd extensions/cocos-cli-bridge && npx tsc
cd ../.. && npx tsc

# 2. エディタ再起動
node dist/cli.js close-editor --project-path /Users/s32385/CocosP/hyper_cocos_6
node dist/cli.js launch-editor --project-path /Users/s32385/CocosP/hyper_cocos_6
sleep 18  # ブリッジ接続待ち
node dist/cli.js bridge-status --project-path /Users/s32385/CocosP/hyper_cocos_6  # 接続確認

# 3. 実装した機能の動作確認（--json で結果を確認）
node dist/cli.js <command> <subcommand> --project-path /Users/s32385/CocosP/hyper_cocos_6 --json
```

- ビルドエラーがあれば修正してから再ビルド
- bridge-status で接続を確認してから動作確認に進む
- CLIコードのみの変更時はエディタ再起動不要（CLIビルドだけでOK）

### Editor.Message.request の注意点

- `Editor.Message.request('scene', ...)` のうち `save-scene`, `close-scene`, `open-scene`, `soft-reload` 等の操作系メッセージはPromiseが解決しない（fire-and-forget）。タイムアウト付きのPromise.raceで対応する。
- `query-current-scene` のようなクエリ系は即座に解決する。
- 未保存変更をダイアログなしで破棄したい時は `Editor.Message.request('scene', 'clear-scene-cache', currentScene)` を使う。`close-editor` と `scene open/close/create/reload` のCLI前処理はこれを使う。
- `new-scene` は3.8.xに存在しない。メニューアイテム `File/New Scene` 経由で実行する。
- メッセージ名が動かない場合の調査方法:
  ```bash
  node dist/cli.js execute-script --project-path <path> --mode edit \
    --code "return Editor.Message.request('scene', 'method-name')"
  ```
- `asset-db` 系の `query-asset-info`, `query-asset-meta`, `query-uuid`, `query-path` は即座に解決する。存在しないアセットには `null` または空文字列を返す。
- `query-asset-user-data-config` と `update-asset-user-data` は 3.8.3 の `asset-db` メッセージとしては存在しない。
- `save-asset-meta` は存在する。第1引数は asset UUID、第2引数は **JSON文字列**。object をそのまま渡すと失敗する。
- `update-default-user-data` は存在する。戻り値は `null` のことがある。

### scene.ts の技術的制約と非同期パターン

- scene.ts の `methods` は**同期関数のみ**。async メソッドや Promise を返しても `execute-scene-script` フレームワークはawaitしない（タイムアウトでハングする）。
- 非同期処理が必要な場合は、ブリッジツール側で以下の**2段階パターン**を使う:
  1. `executeCode` でグローバル変数に非同期処理の結果を格納するコードを実行（fire-and-forget）
  2. ポーリングでグローバル変数の完了を待ち、結果を取得
  - 実装例: `scene-node-crud.ts` の `sceneCreateNodeByAsset`（`cc.assetManager.loadAny` の非同期ロード）
- `executeCode` 内で `return` した値は `JSON.stringify` されて返る。コード内で `JSON.stringify` すると**二重エンコード**になるので注意。`return someObject;` でOK。

### scene.ts で利用可能なAPI

- `(globalThis as any).cc` — Cocosランタイム（`cc.Node`, `cc.instantiate`, `cc.assetManager`, `cc.js` 等）
- `(globalThis as any).cce` — エディタ拡張（`cce.Scene.rootNode`, `cce.Node.getNodePath()`, `cce.Engine.repaintInEditMode()` 等）
- `findNodeByPath(path)` — パスからノード検索（scene.ts の export 関数、methods 内から直接呼べる）
- `serializeNode(node, queryChildren, queryComponents, NodeMgr)` — ノード情報のシリアライズ
- ノード変更後は `cce.Engine.repaintInEditMode()` を呼んでエディタに反映する

### 実装パターン

- **パターンA**: scene.ts に同期メソッド追加 → ブリッジツールで `executeSceneMethod(methodName, params)` 経由呼び出し。ノード・コンポーネント操作向き。
- **パターンB**: ブリッジツール内で `Editor.Message.request('asset-db', method, ...args)` を直接呼び出し。操作系は `Promise.race` + タイムアウト。Asset操作向き。

### cc.js クラス登録API

- `cc.js._nameToClass` は**空**（使えない）。コンポーネント型一覧やクラス検索には `cc.js._registeredClassNames` を使う（534クラス、うちComponent派生242クラス）。
- `cc.js.getClassByName(name)` はコンポーネント追加時に有効。見つからない場合は `cc[shortName]`（`cc.` prefix除去）でフォールバック。
- `cc.js.getClassName(instance)` でインスタンスからクラス名を取得できる。

### コンポーネントプロパティのシリアライズ

- `Object.getOwnPropertyDescriptors(proto)` でgetter（公開API）を列挙 + `Object.keys(comp)` でown propertyを列挙。
- `_` prefix、`node`, `uuid`, `__prefab` 等の内部キーはスキップ。
- 特殊型（`Vec3`, `Vec2`, `Color`, `Size`, `Rect`）はplain object化。Asset参照は `{ __type__: 'asset', uuid, type }` 化。

### Prefab操作

- `node._prefab` でPrefab情報を同期的に読める（`fileId`, `asset._uuid`, `root.uuid`, `instance`）。
- `Editor.Message.request('scene', 'create-prefab', nodeUuid, savePath)` でPrefab作成が可能。戻り値はPrefabアセットのUUID。
- `Editor.Message.request('scene', 'apply-prefab', nodeUuid)` は動く。ただし戻り値が `false` でも実際には適用されるケースがある。
- 3.8.3 では `Editor.Message.request('scene', 'revert-prefab', ...)` と `unpack-prefab` / `unpack-prefab-all` は存在しない。
- `cce.Prefab.applyPrefab(node.uuid)`, `cce.Prefab.revertPrefab(node)`, `cce.Prefab.unWrapPrefabInstance(node.uuid, recursive)` は scene script から呼べる。

### Config取得

- `Editor.Profile.getProject('project', key)` は Promise を返す。await 必須。
- `Editor.Profile.getConfig(scope, key)` も Promise を返す。
- 3.8.3 では `Editor.Message.request('editor', 'profile-get', ...)` は存在しない。
- project 設定の取得は `getProject('project', key)` を優先する。

### asset-db CRUD操作

- `create-asset(url, content)`, `save-asset(url, content)`, `delete-asset(url)` は即座に解決する。
- `rename-asset(sourceUrl, newName)`, `move-asset(sourceUrl, targetUrl)` も同様。
- `import-asset(sourcePath, targetUrl)` で外部ファイルをインポート。
- `refresh-asset(url)` はURLが必須（引数なしだとエラー）。`db://assets` を渡せば全体リフレッシュ。
- asset-db の操作系は timeout 監視を入れて、無応答を success 扱いしない。
- `query-url(uuid)` でUUIDからURLを逆引き可能。
- `query-create-map` は3.8.xに**存在しない**メッセージ。
- userData 読み取りは `query-asset-meta(url)` の戻り値の `userData` を使う。
- userData 更新は `query-asset-meta(url)` → `meta.userData` 更新 → `save-asset-meta(uuid, JSON.stringify(meta))` で行う。
- `update-default-user-data` は戻り値 `null` がある。bridge では `acknowledged` にそのまま載せる。

### CLIコマンド追加の定型パターン

新しいコマンドグループ追加時の変更ファイル一覧:
1. `extensions/cocos-cli-bridge/src/tools/<tool>.ts` — ツールハンドラ（新規）
2. `extensions/cocos-cli-bridge/src/scene.ts` — scene.tsメソッド（パターンAの場合のみ）
3. `extensions/cocos-cli-bridge/src/main.ts` — ツール登録
4. `src/commands/<command>.ts` — CLIコマンドクラス（新規）
5. `src/commands/index.ts` — import/export/CommandClass型に追加
6. `src/cli.ts` — コマンド登録

既存コマンドグループにサブコマンドを追加する場合は 1, 3, 既存の4 のみ。
