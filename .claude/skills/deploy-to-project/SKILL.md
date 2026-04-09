---
name: deploy-to-project
description: "cloopの拡張+スキルを他のCocosプロジェクトに導入・更新する。初回導入にも更新にも使える。引数はプロジェクトパスのみ。"
---

# deploy-to-project

cloop の cocos-cli-bridge 拡張と cocos-* スキルを対象プロジェクトに配置し、エディタを再起動して bridge 接続まで確認する。

## 使い方

プロジェクトパスを受け取って以下を順に実行する。

## 手順

```bash
CLI="node /Users/s32385/CocosP/cloop/dist/cli.js"
PP=<project-path>

# 1. 拡張ビルド+コピー
$CLI refresh-project-extension --project-path $PP --json

# 2. スキル配置（既存 cocos-* を消して最新に入れ替え）
$CLI install-project-skills --project-path $PP --clean --json

# 3. エディタ再起動（拡張コード反映に必須）
$CLI close-editor --project-path $PP --json   # 失敗したら --force で再試行
$CLI launch-editor --project-path $PP --json
sleep 18

# 4. bridge 接続確認
$CLI bridge-status --project-path $PP
```

## 判断ポイント

- **step 1 のビルドが失敗**した場合 → cloop 側の TypeScript エラーを先に修正する
- **step 3 の close-editor が失敗**した場合 → 初回導入時は bridge 設定ファイル（`settings/cocos-cli-bridge.json`）が未生成のためポート解決できずエラーになる。`--force` を付けて再試行する。エディタ自体が未起動の場合は `--force` も失敗するが、そのまま launch へ進んでOK
- **step 4 の bridge-status が失敗**した場合 → さらに 10 秒待って再試行。それでもダメならエディタのコンソールを確認

## 確認コマンド（任意）

導入後に動作を軽く確かめたい場合:

```bash
$CLI scene query-current --project-path $PP --json
$CLI node query --project-path $PP --json
```