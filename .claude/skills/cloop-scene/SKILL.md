---
name: cloop-scene
description: "Manage scenes in Cocos Creator. Use when: querying current scene, opening/closing/saving/creating/reloading scenes. Key subcommands: query-current, open, close, save, create, reload."
---

# cloop scene

Operate scene-level actions through the current Cocos Creator editor bridge.

## Usage

```bash
cloop scene <subcommand> [options]
```

## Subcommands

| Subcommand | Description |
|------------|-------------|
| `query-current` | Query the current opened scene or prefab |
| `open` | Open a scene by URL or UUID (prefab は `cloop prefab open` を使用) |
| `close` | Close the current scene or prefab |
| `save` | Save the current scene or prefab |
| `create` | Create a new empty scene |
| `reload` | Reload the current scene or prefab |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cloop-bridge.json`. |
| `--json` | Output result as JSON |

### Subcommand: query-current

```bash
cloop scene query-current --project-path <path>
```

#### Parameters

サブコマンド固有のパラメータなし。

### Subcommand: open

```bash
cloop scene open --project-path <path> --url <url> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Scene URL (required, e.g. `db://assets/scenes/main.scene`) or UUID |
| `--skip-discard` | 未保存変更がある場合に操作を中止する（デフォルトでは自動破棄） |

### Subcommand: close

```bash
cloop scene close --project-path <path> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--skip-discard` | 未保存変更がある場合に操作を中止する（デフォルトでは自動破棄） |

### Subcommand: save

```bash
cloop scene save --project-path <path>
```

#### Parameters

サブコマンド固有のパラメータなし。

### Subcommand: create

```bash
cloop scene create --project-path <path> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--skip-discard` | 未保存変更がある場合に操作を中止する（デフォルトでは自動破棄） |

### Subcommand: reload

```bash
cloop scene reload --project-path <path> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--from-disk` | ディスクからシーンを再読み込みする（キャッシュをクリアしてファイルから再ロード） |
| `--skip-discard` | 未保存変更がある場合に操作を中止する（デフォルトでは自動破棄） |

## Examples

```bash
cloop scene query-current --project-path /path/to/project --json
cloop scene open --project-path /path/to/project --url db://assets/scenes/main.scene --json
cloop scene save --project-path /path/to/project --json
cloop scene close --project-path /path/to/project --json
cloop scene create --project-path /path/to/project --json
cloop scene reload --project-path /path/to/project --json
cloop scene reload --project-path /path/to/project --from-disk --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `data` (object): Operation-specific data (current scene info, etc.)
- `durationMs` (number): Execution time in milliseconds
- `preActionCleanup` (object): 未保存変更の破棄結果（該当する場合のみ）

## Related Commands

- `cloop asset` -- アセット操作（シーンファイルの情報取得など）
- `cloop bridge-status` -- ブリッジ接続の確認

## Notes

- `reload` はデフォルトで `soft-reload`（メモリ上のシーンを再描画）。`--from-disk` を指定するとキャッシュをクリアしてディスクからシーンファイルを再読み込みする
- `open`, `close`, `create`, `reload` はデフォルトで現在の未保存変更を自動的に破棄してから操作を実行する
- `--skip-discard` を指定すると、未保存変更がある場合に操作を中止する（保存ダイアログのリスクを許容する場合に使用）
- `save` と `query-current` は未保存変更の破棄処理を行わない
- `open` に `.prefab` URL/UUID を渡すとエラーになる。Prefab を開くには `cloop prefab open` を使うこと（`scene open` で Prefab を開くと連鎖障害が発生するため）
- bridge 接続が必要。接続状態は `cloop bridge-status` で確認できる