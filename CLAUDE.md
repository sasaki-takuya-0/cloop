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
- `new-scene` は3.8.xに存在しない。メニューアイテム `File/New Scene` 経由で実行する。
- メッセージ名が動かない場合の調査方法:
  ```bash
  node dist/cli.js execute-script --project-path <path> --mode edit \
    --code "return Editor.Message.request('scene', 'method-name')"
  ```
- `asset-db` 系の `query-asset-info`, `query-asset-meta`, `query-uuid`, `query-path` は即座に解決する。存在しないアセットには `null` または空文字列を返す。