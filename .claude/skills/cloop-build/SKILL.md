---
name: cocos-build
description: "Build a Cocos project from CLI. Use when: building for target platform, creating release builds. Key options: --platform (web-mobile/web-desktop/android/ios/...), --build-config, --sdkPath, --ndkPath."
---

# cocos build

Build a Cocos project from CLI.

## Usage

```bash
cocos build --project <path> --platform <platform> [options]
```

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. |
| `--json` | Output result as JSON |

## Additional Options

| Option | Description |
|--------|-------------|
| `--platform <platform>` | Target platform (required). See platform list below |
| `--build-config <path>` | Build config JSON file path. CLI options override config file values |
| `--sdkPath <path>` | Android SDK path (android/google-play/ohos/harmonyos-next) |
| `--ndkPath <path>` | Android NDK path (android/google-play/ohos/harmonyos-next) |

## Platforms

`web-mobile`, `web-desktop`, `android`, `ios`, `mac`, `windows`, `google-play`, `ohos`, `harmonyos-next`

## Examples

```bash
cocos build --project /path/to/project --platform web-mobile
cocos build --project /path/to/project --platform android --sdkPath /path/to/sdk --ndkPath /path/to/ndk
cocos build --project /path/to/project --platform web-desktop --build-config /path/to/build-config.json
```

## Output

- 成功時: exit code 0, ビルド先パス (`Build Dest`) を表示
- 失敗時: exit code 非ゼロ

## Related Commands

- `cocos make` -- ビルド成果物からネイティブプロジェクトを生成
- `cocos run` -- ビルド成果物を実行

## Notes

- `--build-config` で指定した JSON の同名キーは CLI オプションで上書きされる
- Android 系の SDK/NDK は platform ごとの packages 設定へ自動的に流し込まれる
- bridge 不要のスタンドアロンコマンド