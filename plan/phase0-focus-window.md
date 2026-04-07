# Phase 0: OS-level コマンド実装（focus-window）

## Context

uloop相当のCocos Creator制御機能をフェーズ別に構築する計画のPhase 0。
エディタ拡張不要のOS-levelコマンド `focus-window` を実装する。

## 実装内容

### 1. `FocusWindowCommand` — Cocos Creatorウィンドウを前面に表示

**新規ファイル:**
- `src/commands/focus-window.ts` — CLIコマンド定義
- `src/core/editor/focus-window.ts` — OS-level実装（AppleScript）

**変更ファイル:**
- `src/commands/index.ts` — FocusWindowCommand の export 追加
- `src/cli.ts` — コマンド登録追加

**実装方針:**
- macOS: `osascript` で AppleScript を実行し、Cocos Creator プロセスを前面化
  - プロジェクトパスが指定された場合、ウィンドウタイトルでフィルタ
  - 指定なしの場合、最初に見つかった Cocos Creator ウィンドウをフォーカス
- コマンドパターンは既存の `BaseCommand` を継承
- プロセス実行は `child_process.execSync` を直接使用（AppleScriptは単発実行のため `quickSpawn` より適切）

**CLIインターフェース:**
```bash
cocos focus-window [--project-path <path>]
```

**オプション:**
| Option | Description |
|--------|-------------|
| `--project-path <path>` | 対象プロジェクトのパス（ウィンドウタイトルでフィルタ） |

### 2. スキル作成は後回し

`.claude/skills/` は全フェーズの基盤コマンドが揃ってから一括で作成する方が効率的。Phase 0ではCLIコマンドの実装に集中する。

## 既存コードの再利用

- `src/commands/base.ts` — `BaseCommand` クラスを継承
- `src/commands/index.ts` — `CommandRegistry` パターンに従う
- `chalk` — エラー/成功メッセージの表示

## 検証手順

1. `npm run build` でコンパイル成功
2. Cocos Creatorを開いた状態で `node dist/cli.js focus-window` → Cocos Creatorが前面に来る
3. `node dist/cli.js focus-window --project-path /path/to/project` → 該当プロジェクトのウィンドウが前面に来る
4. Cocos Creatorが起動していない場合 → エラーメッセージ表示
