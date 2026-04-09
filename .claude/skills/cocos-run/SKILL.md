---
name: cocos-run
description: "Run built Cocos output or launch a target platform flow. Use when: running built output, testing on target platform. Key options: --platform, --dest."
---

# cocos run

Run a built Cocos project.

## Usage

```bash
cocos run --platform <platform> --dest <path>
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
| `--dest <path>` | Built project output path (required) |

## Platforms

`web-mobile`, `web-desktop`, `android`, `ios`, `mac`, `windows`, `google-play`, `ohos`, `harmonyos-next`

## Examples

```bash
cocos run --platform web-mobile --dest /path/to/build/web-mobile
cocos run --platform android --dest /path/to/native-project
```

## Output

- 成功時: exit code 0
- 失敗時: exit code 非ゼロ

## Related Commands

- `cocos build` -- プロジェクトのビルド
- `cocos make` -- ネイティブプロジェクトの生成

## Notes

- 実行対象は build/make 済みの出力先ディレクトリ
- platform ごとの launcher 実装に依存する
- bridge 不要のスタンドアロンコマンド