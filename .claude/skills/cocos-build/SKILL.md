---
name: cocos-build
description: "Build a Cocos project from CLI. Use when you need to: (1) Run a project build for a target platform, (2) Apply a build config file, (3) Pass Android SDK or NDK paths at build time."
---

# cocos build

Build a Cocos project from CLI.

## Usage

```bash
cocos build --project <path> --platform <platform> [options]
```

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `--project <path>` | string | **(required)** | Path to the Cocos project |
| `--platform <platform>` | string | **(required)** | Target platform |
| `--build-config <path>` | string | - | Build config JSON path |
| `--sdkPath <path>` | string | - | Android SDK path |
| `--ndkPath <path>` | string | - | Android NDK path |

## Examples

```bash
cocos build --project /path/to/project --platform web-mobile
cocos build --project /path/to/project --platform android --sdkPath /path/to/sdk --ndkPath /path/to/ndk
cocos build --project /path/to/project --platform web-desktop --build-config /path/to/build-config.json
```

## Notes

- build config の同名値は CLI option で上書きされる
- Android 系の SDK/NDK は platform ごとの package 設定へ流し込まれる
