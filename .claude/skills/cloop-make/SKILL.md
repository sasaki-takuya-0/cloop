---
name: cocos-make
description: "Generate a native project from existing build output. Use when: creating native projects from builds, preparing for native compilation. Key options: --platform, --dest."
---

# cocos make

Generate a native project from build artifacts.

## Usage

```bash
cocos make --platform <platform> --dest <path>
```

## Global Options

| Option | Description |
|--------|-------------|
| `--project-path <path>` | Target Cocos Creator project (required). Absolute paths as-is, relative paths resolved from cwd. |
| `--json` | Output result as JSON |

## Additional Options

| Option | Description |
|--------|-------------|
| `--platform <platform>` | Target native platform (required). See platform list below |
| `--dest <path>` | Destination path for the generated native project (required) |

## Platforms

`android`, `ios`, `mac`, `windows`, `google-play`, `ohos`, `harmonyos-next`

## Examples

```bash
cocos make --platform android --dest /path/to/native-project
cocos make --platform ios --dest /path/to/native-project
```

## Output

- 成功時: exit code 0
- 失敗時: exit code 非ゼロ

## Related Commands

- `cocos build` -- プロジェクトのビルド（make の前に実行）
- `cocos run` -- ビルド成果物の実行

## Notes

- build 済み成果物を前提にネイティブプロジェクトを生成する
- `--project-path` ではなく `--dest` で出力先を指定する
- bridge 不要のスタンドアロンコマンド