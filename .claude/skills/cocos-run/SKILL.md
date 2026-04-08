---
name: cocos-run
description: "Run built Cocos output or launch a target platform flow. Use when you need to: (1) Start a built project, (2) Launch a built target from its output directory, (3) Chain make/build/run steps in automation."
---

# cocos run

Run a built Cocos project.

## Usage

```bash
cocos run --platform <platform> --dest <path>
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--platform <platform>` | string | **(required)** | Target platform |
| `--dest <path>` | string | **(required)** | Built project output path |

## Examples

```bash
cocos run --platform web-mobile --dest /path/to/build/web-mobile
cocos run --platform android --dest /path/to/native-project
```

## Notes

- 実行対象は build/make 済みの出力先
- platform ごとの launcher 実装に依存する
