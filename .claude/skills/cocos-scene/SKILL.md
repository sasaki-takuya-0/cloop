---
name: cocos-scene
description: "Manage scenes in Cocos Creator. Use when: querying current scene, opening/closing/saving/creating/reloading scenes. Key subcommands: query-current, open, close, save, create, reload."
---

# cocos scene

Operate scene-level actions through the current Cocos Creator editor bridge.

## Usage

```bash
cocos scene <subcommand> [options]
```

## Subcommands

| Subcommand | Description |
|------------|-------------|
| `query-current` | Query the current opened scene or prefab |
| `open` | Open a scene or prefab by URL or UUID |
| `close` | Close the current scene or prefab |
| `save` | Save the current scene or prefab |
| `create` | Create a new empty scene |
| `reload` | Reload the current scene or prefab |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

### Subcommand: query-current

```bash
cocos scene query-current --project-path <path>
```

#### Parameters

サブコマンド固有のパラメータなし。

### Subcommand: open

```bash
cocos scene open --project-path <path> --url <url> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--url <url>` | Scene URL (required, e.g. `db://assets/scenes/main.scene`) or UUID |
| `--skip-discard` | 未保存変更がある場合に操作を中止する（デフォルトでは自動破棄） |

### Subcommand: close

```bash
cocos scene close --project-path <path> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--skip-discard` | 未保存変更がある場合に操作を中止する（デフォルトでは自動破棄） |

### Subcommand: save

```bash
cocos scene save --project-path <path>
```

#### Parameters

サブコマンド固有のパラメータなし。

### Subcommand: create

```bash
cocos scene create --project-path <path> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--skip-discard` | 未保存変更がある場合に操作を中止する（デフォルトでは自動破棄） |

### Subcommand: reload

```bash
cocos scene reload --project-path <path> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--skip-discard` | 未保存変更がある場合に操作を中止する（デフォルトでは自動破棄） |

## Examples

```bash
cocos scene query-current --project-path /path/to/project --json
cocos scene open --project-path /path/to/project --url db://assets/scenes/main.scene --json
cocos scene save --project-path /path/to/project --json
cocos scene close --project-path /path/to/project --json
cocos scene create --project-path /path/to/project --json
cocos scene reload --project-path /path/to/project --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `data` (object): Operation-specific data (current scene info, etc.)
- `durationMs` (number): Execution time in milliseconds
- `preActionCleanup` (object): 未保存変更の破棄結果（該当する場合のみ）

## Related Commands

- `cocos asset` -- アセット操作（シーンファイルの情報取得など）
- `cocos bridge-status` -- ブリッジ接続の確認

## Notes

- `open`, `close`, `create`, `reload` はデフォルトで現在の未保存変更を自動的に破棄してから操作を実行する
- `--skip-discard` を指定すると、未保存変更がある場合に操作を中止する（保存ダイアログのリスクを許容する場合に使用）
- `save` と `query-current` は未保存変更の破棄処理を行わない
- bridge 接続が必要。接続状態は `cocos bridge-status` で確認できる