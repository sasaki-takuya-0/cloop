---
name: cocos-make
description: "Generate a native project from existing build output. Use when you need to: (1) Make a native project for Android, iOS, or desktop targets, (2) Prepare native project files after build, (3) Separate build and native project generation steps."
---

# cocos make

Generate a native project from build artifacts.

## Usage

```bash
cocos make --platform <platform> --dest <path>
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--platform <platform>` | string | **(required)** | Target native platform |
| `--dest <path>` | string | **(required)** | Destination path |

## Examples

```bash
cocos make --platform android --dest /path/to/native-project
cocos make --platform ios --dest /path/to/native-project
```

## Notes

- build 済み成果物を前提に native project を生成する用途
- project path ではなく出力先 `--dest` を使う
