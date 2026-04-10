---
name: cloop-make
description: "Generate a native project from existing build output. Use when: creating native projects from builds, preparing for native compilation. Key options: --platform, --dest."
---

# cloop make

Generate a native project from build artifacts.

## Usage

```bash
cloop make --platform <platform> --dest <path>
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
cloop make --platform android --dest /path/to/native-project
cloop make --platform ios --dest /path/to/native-project
```

## Output

- 成功時: exit code 0
- 失敗時: exit code 非ゼロ

## Related Commands

- `cloop build` -- プロジェクトのビルド（make の前に実行）
- `cloop run` -- ビルド成果物の実行

## Notes

- build 済み成果物を前提にネイティブプロジェクトを生成する
- `--project-path` ではなく `--dest` で出力先を指定する
- bridge 不要のスタンドアロンコマンド