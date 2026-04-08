---
name: cocos-config
description: "Query Cocos Creator project configuration values. Use when you need to: (1) Inspect project settings like general.renderPipeline, (2) Read project configuration from the running editor context, (3) Check settings before build or scene operations."
---

# cocos config

Query configuration values from the current Cocos Creator project.

## Usage

```bash
cocos config query --project-path <path> --key <key> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path <path>` | string | **(required)** | Path to the Cocos project |
| `--key <key>` | string | **(required)** | Configuration key like `general` or `general.renderPipeline` |
| `--scope <scope>` | string | `project` | Configuration scope |
| `--json` | boolean | false | Output result as JSON |

## Examples

```bash
cocos config query --project-path /path/to/project --key general --json
cocos config query --project-path /path/to/project --key general.renderPipeline --json
```

## Notes

- 3.8.3 では project 設定は `Editor.Profile.getProject('project', key)` ベースで取得する
- 存在しない key は失敗で返る
- 拡張コードを変えた後はエディタ再起動が必要
