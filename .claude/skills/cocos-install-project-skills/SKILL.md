---
name: cocos-install-project-skills
description: "Install cocos skill templates into a target Cocos project. Use when you need to: (1) Sync the current cocos skill set into another project, (2) Refresh a project's local `.claude/skills`, (3) Roll out new cocos skills across multiple projects."
---

# cocos install-project-skills

Copy cocos skill templates from `cloop` into a target Cocos project.

## Usage

```bash
cocos install-project-skills --project-path <path> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project-path <path>` | string | **(required)** | Target Cocos project path |
| `--clean` | boolean | false | Remove existing `cocos-*` skill directories before install |
| `--json` | boolean | false | Output result as JSON |

## Examples

```bash
cocos install-project-skills --project-path /path/to/project
cocos install-project-skills --project-path /path/to/project --clean
cocos install-project-skills --project-path /path/to/project --json
```

## Notes

- source は `cloop/.claude/skills/cocos-*`
- target は `<project>/.claude/skills/cocos-*`
- target 側の非 `cocos-*` skill は触らない
