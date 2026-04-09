---
name: cocos-config
description: "Query Cocos Creator project/global configuration. Use when: reading project settings, checking editor config values. Key options: --key, --scope (project/global)."
---

# cocos config

Query configuration values from the current Cocos Creator project.

## Usage

```bash
cocos config <subcommand> [options]
```

## Subcommands

| Subcommand | Description |
|------------|-------------|
| `query` | Query a configuration value by key |

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. Bridge port is auto-resolved from `settings/cocos-cli-bridge.json`. |
| `--json` | Output result as JSON |

### Subcommand: query

```bash
cocos config query --project-path <path> --key <key> [options]
```

#### Parameters

| Option | Description |
|--------|-------------|
| `--key <key>` | Configuration key to query (required, e.g. `general`, `general.renderPipeline`) |
| `--scope <scope>` | Configuration scope: `project`, `global`, or `local`. Default: `project` |

## Examples

```bash
cocos config query --project-path /path/to/project --key general --json
cocos config query --project-path /path/to/project --key general.renderPipeline --json
cocos config query --project-path /path/to/project --key general --scope global --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `data` (object): The configuration value
- `durationMs` (number): Execution time in milliseconds

## Related Commands

- `cocos bridge-status` -- ブリッジ接続の確認

## Notes

- 3.8.3 では project 設定は `Editor.Profile.getProject('project', key)` ベースで取得する
- 存在しない key を指定するとエラーで返る
- `--scope` は `project`（デフォルト）、`global`、`local` の 3 種類
- bridge 接続が必要。接続状態は `cocos bridge-status` で確認できる