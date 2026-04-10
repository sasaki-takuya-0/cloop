---
name: cloop-install-project-skills
description: "Install cloop skill templates into a target Cocos project. Use when: syncing skill files to a project, setting up Claude skills for a Cocos project. Key options: --clean."
---

# cloop install-project-skills

Copy cloop skill templates from `cloop` into a target Cocos project.

## Usage

```bash
cloop install-project-skills --project-path <path> [options]
```

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. |
| `--json` | Output result as JSON |

## Parameters

| Option | Description |
|--------|-------------|
| `--clean` | Remove existing `cloop-*` skill directories before installing |

## Examples

```bash
cloop install-project-skills --project-path /path/to/project
cloop install-project-skills --project-path /path/to/project --clean
cloop install-project-skills --project-path /path/to/project --clean --json
```

## Output

Returns JSON with:
- `success` (boolean): Whether the operation succeeded
- `sourceDir` (string): Source skill directory path
- `targetDir` (string): Target skill directory path
- `installedSkills` (string[]): List of installed skill directory names
- `removedSkills` (string[]): List of removed skill directory names (when `--clean` is used)

## Related Commands

- `cloop install-project-extension` -- ブリッジ拡張のインストール

## Notes

- source は `cloop/.claude/skills/cloop-*`
- target は `<project>/.claude/skills/cloop-*`
- target 側の非 `cloop-*` skill は触らない
- `--clean` は target 側の既存 `cloop-*` ディレクトリを削除してから再インストールする