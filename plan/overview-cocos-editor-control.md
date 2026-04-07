# Cocos Creator エディタ制御機能 — CLI + Skills 実装計画

## Context

uloopはUnity向けに以下の3層構成で動作している：
1. **エディタプラグイン** (C#) — Unity内でTCPサーバーを起動、JSON-RPCリクエストを処理
2. **CLIツール** (Node.js) — `uloop <command>` でエディタに接続・操作
3. **Claude Code Skills** (SKILL.md) — CLIコマンドのラッパー、AI連携のインターフェース

Cocos Creator向けに同じパターンを構築する。複数エディタの同時利用にも対応。

---

## アーキテクチャ

```
Claude Code
  ↓ スキル呼び出し (Skill tool)
SKILL.md (Claude Codeスキル)
  ↓ Bashコマンド実行
cocos-cli <command> --project-path <path>
  ↓ TCP/JSON-RPC (localhost)
Cocos Creator Editor Extension (TCPサーバー)
  ↓ Editor API / Electron API
Cocos Creator Editor
```

### 複数エディタ対応

uloopと同様に、プロジェクトごとに設定ファイルにポートを記録：

```
ProjectA/settings/cocos-cli-bridge.json → { "port": 19527, "isRunning": true }
ProjectB/settings/cocos-cli-bridge.json → { "port": 19528, "isRunning": true }
```

CLIは `--project-path` で対象を特定し、設定ファイルからポートを読み取って接続。

---

## uloop全スキル vs Cocos Creator実装可否 比較表

| # | uloopスキル | 機能概要 | Cocos実装 | 実装方式 | Phase | 備考 |
|---|------------|----------|:---------:|----------|:-----:|------|
| 1 | `uloop-focus-window` | エディタウィンドウを前面に | ✅ | AppleScript (OS-level) | 0 | エディタ拡張不要 |
| 2 | `uloop-screenshot` | エディタウィンドウのスクショ | ✅ | Electron `BrowserWindow.capturePage()` | 2 | エディタ拡張必要 |
| 3 | `uloop-get-menu-items` | メニュー項目一覧取得 | ✅ | Electron `Menu.getApplicationMenu()` | 3 | エディタ拡張必要 |
| 4 | `uloop-execute-menu-item` | メニュー項目実行 | ✅ | Electron Menu API | 3 | エディタ拡張必要 |
| 5 | `uloop-get-logs` | コンソールログ取得 | ✅ | エディタ拡張内で`Editor.Message.request('log', ...)` or Electron devtools protocol | 4 | エディタ拡張必要 |
| 6 | `uloop-clear-console` | コンソールクリア | ✅ | 同上 | 4 | |
| 7 | `uloop-compile` | コンパイルチェック | ⚠️ | TSコンパイラ直接実行 or `Editor.Message.request('builder', ...)` | 5 | Cocos Creatorにはドメインリロード概念なし。スクリプトのコンパイルチェックとして実装可能 |
| 8 | `uloop-run-tests` | テスト実行 | ➖ 対象外 | — | — | Cocos Creator版は不要（ユーザー判断） |
| 9 | `uloop-control-play-mode` | Play/Stop/Pause制御 | ✅ | `Editor.Message.request('scene', 'enter-prefab-mode')` 等 or Electron経由でプレビューボタン操作 | 5 | エディタのプレビュー実行/停止として実装 |
| 10 | `uloop-get-hierarchy` | ヒエラルキー構造取得 | ✅ 既存 | cocos-cli既存API `scene-query-node` | - | **実装済み（MCP）**。スキル化のみ必要 |
| 11 | `uloop-find-game-objects` | GameObject検索 | ✅ 既存 | cocos-cli既存API `scene-query-node` | - | **実装済み（MCP）**。スキル化のみ必要 |
| 12 | `uloop-unity-search` | アセット検索 | ✅ 既存 | cocos-cli既存API `assets-query-asset-info` | - | **実装済み（MCP）**。スキル化のみ必要 |
| 13 | `uloop-get-hierarchy` | シーン構造取得 | ✅ 既存 | cocos-cli既存API | - | 同上 |
| 14 | `uloop-launch` | エディタ起動 | ✅ | Cocos Creatorバイナリの起動コマンド | 0 | OS-level。Cocos Dashboard経由も可能 |
| 15 | `uloop-execute-dynamic-code` | C#コード動的実行 | ⚠️ | エディタ拡張内で`eval()`またはTS/JSコード実行 | 6 | C#ではなくTS/JS。セキュリティ制約あり |

### 凡例
- ✅ = 実装可能（技術的に確認済み）
- ✅ 既存 = cocos-cliに既に同等機能がある（スキル化のみ必要）
- ⚠️ = 部分的に実装可能（制約あり）
- ❌ = 実装不可

### フェーズ別まとめ

| Phase | 内容 | エディタ拡張 | 対応スキル数 |
|:-----:|------|:----------:|:----------:|
| 0 | OS-level機能（フォーカス、起動） | 不要 | 2 |
| 1 | エディタ拡張基盤（TCP Server） | 新規作成 | 0（基盤） |
| 2 | スクリーンショット | Phase 1依存 | 1 |
| 3 | メニュー操作 | Phase 1依存 | 2 |
| 4 | コンソールログ | Phase 1依存 | 2 |
| 5 | プレビュー制御・コンパイル | Phase 1依存 | 2 |
| 6 | 動的コード実行 | Phase 1依存 | 1 |
| - | 既存API のスキル化 | 不要 | 3+ |

---

## 実装フェーズ

### Phase 0: ウィンドウフォーカス（エディタ拡張不要）

OS-levelのAppleScriptで実装。エディタ拡張やTCP接続は不要。

**CLI コマンド**:
```bash
cocos focus-window --project-path /path/to/project
```

**実装**:
- Cocos Creatorのプロセスを検出（プロジェクトパスでフィルタ）
- `osascript -e 'tell application "System Events" to set frontmost of (first process whose unix id is <PID>) to true'`
- Windows対応: PowerShell版も用意

**新規ファイル**:
- `src/commands/focus-window.ts` — CLIコマンド定義
- `src/core/editor/focus-window.ts` — OS-level実装
- `.claude/skills/cocos-focus-window/SKILL.md` — スキル定義

**スキル定義例**:
```yaml
---
name: cocos-focus-window
description: Bring Cocos Creator Editor window to front via OS-level command. Use when you need to ensure Cocos Creator is visible before capturing screenshots or for user interaction.
---

# Cocos Focus Window

Bring the Cocos Creator Editor window to the foreground.

## Usage

\`\`\`bash
cocos focus-window [options]
\`\`\`

## Global Options

| Option | Description |
|--------|-------------|
| --project-path <path> | Target specific Cocos Creator project |
| --port <port> | Specify TCP port directly (mutually exclusive with --project-path) |

## Notes
- Works even when Cocos Creator is busy
- On macOS, uses AppleScript; on Windows, uses PowerShell
```

**工数**: 小 / **リスク**: 低

---

### Phase 1: Cocos Creator Editor Extension（TCP サーバー基盤）

エディタ内にTCPサーバーを起動する拡張を作成。Phase 2以降の全機能の基盤。

#### 1-1. 拡張パッケージ構成

```
extensions/cocos-cli-bridge/
├── package.json              # Cocos Creator拡張マニフェスト
├── src/
│   ├── main.ts               # 拡張エントリポイント（load/unload）
│   ├── tcp-server.ts          # TCPサーバー（JSON-RPC 2.0）
│   ├── tool-registry.ts       # ツール登録・ディスパッチ
│   ├── tools/
│   │   ├── screenshot.ts      # スクリーンショットツール
│   │   ├── menu-items.ts      # メニュー操作ツール
│   │   └── index.ts
│   └── port-manager.ts        # ポート管理・設定ファイル書き込み
├── dist/
└── tsconfig.json
```

#### 1-2. 拡張マニフェスト（package.json）

```json
{
  "name": "cocos-cli-bridge",
  "version": "1.0.0",
  "description": "TCP bridge for cocos-cli to control Cocos Creator Editor",
  "main": "dist/main.js",
  "editor": ">=3.4.0",
  "contributions": {
    "messages": {
      "start-server": { "methods": ["startServer"] },
      "stop-server": { "methods": ["stopServer"] }
    },
    "menu": [{
      "path": "i18n:menu.extension",
      "label": "Cocos CLI Bridge",
      "message": "start-server"
    }]
  }
}
```

#### 1-3. TCPサーバー実装

uloopと同じ **長さプレフィックス + JSON-RPC 2.0** プロトコル：

```typescript
// tcp-server.ts
import * as net from 'net';

export class BridgeTcpServer {
    private server: net.Server;
    
    async start(port: number): Promise<void> {
        this.server = net.createServer((socket) => {
            // 4byte length prefix + JSON frame
            socket.on('data', (data) => {
                const request = parseJsonRpc(data);
                const result = this.dispatch(request.method, request.params);
                socket.write(encodeFrame(result));
            });
        });
        this.server.listen(port, '127.0.0.1');
        this.writePortFile(port);
    }
    
    private writePortFile(port: number): void {
        // settings/cocos-cli-bridge.json にポート情報を書き込み
        // { "port": 19527, "isRunning": true, "pid": process.pid }
    }
}
```

#### 1-4. CLI側の接続クライアント

```typescript
// src/core/editor/bridge-client.ts
export class BridgeClient {
    async connect(port: number): Promise<void>;
    async sendRequest<T>(method: string, params: object): Promise<T>;
    disconnect(): void;
}

// src/core/editor/port-resolver.ts
export function resolvePort(projectPath: string): number {
    const settingsPath = path.join(projectPath, 'settings/cocos-cli-bridge.json');
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
    if (!settings.isRunning) throw new Error('Editor bridge is not running');
    return settings.port;
}
```

**工数**: 大 / **リスク**: 中

---

### Phase 2: スクリーンショット

#### エディタ拡張側

Cocos CreatorはElectronベース。拡張内から`BrowserWindow.capturePage()`でキャプチャ：

```typescript
// extensions/cocos-cli-bridge/src/tools/screenshot.ts
export async function takeScreenshot(params: {
    windowName?: string;
    resolutionScale?: number;
}): Promise<{ imagePath: string; width: number; height: number }> {
    const { BrowserWindow } = require('electron');
    const windows = BrowserWindow.getAllWindows();
    const target = findWindow(windows, params.windowName || 'Cocos Creator');
    const image = await target.capturePage();
    // resolutionScale対応: image.resize()
    const pngBuffer = image.toPNG();
    const outputPath = saveToOutputDir(pngBuffer);
    return { imagePath: outputPath, width: image.getSize().width, height: image.getSize().height };
}
```

#### CLIコマンド

```bash
cocos screenshot --project-path /path/to/project --window-name "Scene" --resolution-scale 0.5
```

#### スキル定義

```yaml
---
name: cocos-screenshot
description: Take a screenshot of Cocos Creator Editor windows and save as PNG. Use when you need to capture the current visual state of Scene View, Game View, or other editor windows.
---

# Cocos Screenshot

Capture Cocos Creator Editor windows as PNG screenshots.

## Usage

\`\`\`bash
cocos screenshot [options]
\`\`\`

## Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| --window-name <name> | "Cocos Creator" | Target window title (partial match) |
| --resolution-scale <scale> | 1.0 | Scale factor (0.1-1.0) |
| --output-directory <path> | .cocos-cli/screenshots | Output directory |

## Global Options

| Option | Description |
|--------|-------------|
| --project-path <path> | Target specific Cocos Creator project |
| --port <port> | Specify TCP port directly |

## Output

Returns JSON with screenshot details:
- ScreenshotCount: number of captures
- Screenshots: array of { ImagePath, Width, Height, FileSizeBytes }
```

**工数**: 中 / **リスク**: 中（Electron APIアクセス可否の検証が必要）

---

### Phase 3: メニュー操作

#### エディタ拡張側

```typescript
// extensions/cocos-cli-bridge/src/tools/menu-items.ts
export function getMenuItems(params: { filterText?: string }) {
    const { Menu } = require('electron');
    const appMenu = Menu.getApplicationMenu();
    return flattenMenuItems(appMenu, params.filterText);
}

export function executeMenuItem(params: { menuItemPath: string }) {
    const { Menu } = require('electron');
    const item = findByPath(Menu.getApplicationMenu(), params.menuItemPath);
    if (item?.click) { item.click(); return { success: true }; }
    return { success: false, message: 'Menu item not found' };
}
```

#### CLIコマンド

```bash
cocos get-menu-items --project-path /path/to/project --filter-text "File"
cocos execute-menu-item --project-path /path/to/project --menu-item-path "File/Save Scene"
```

#### スキル定義

`cocos-get-menu-items` と `cocos-execute-menu-item` の2スキル作成。

**工数**: 中 / **リスク**: 中

---

## 新規ファイル一覧

### CLI側（cocos-cli リポジトリ）

| ファイル | 内容 |
|----------|------|
| `src/commands/focus-window.ts` | ウィンドウフォーカスコマンド |
| `src/commands/screenshot.ts` | スクリーンショットコマンド |
| `src/commands/get-menu-items.ts` | メニュー項目取得コマンド |
| `src/commands/execute-menu-item.ts` | メニュー項目実行コマンド |
| `src/core/editor/bridge-client.ts` | TCP接続クライアント |
| `src/core/editor/port-resolver.ts` | ポート解決 |
| `src/core/editor/focus-window.ts` | OS-levelフォーカス実装 |

### Cocos Creator拡張

| ファイル | 内容 |
|----------|------|
| `extensions/cocos-cli-bridge/package.json` | 拡張マニフェスト |
| `extensions/cocos-cli-bridge/src/main.ts` | エントリポイント |
| `extensions/cocos-cli-bridge/src/tcp-server.ts` | TCPサーバー |
| `extensions/cocos-cli-bridge/src/tool-registry.ts` | ツール登録 |
| `extensions/cocos-cli-bridge/src/tools/screenshot.ts` | スクショ実装 |
| `extensions/cocos-cli-bridge/src/tools/menu-items.ts` | メニュー実装 |
| `extensions/cocos-cli-bridge/src/port-manager.ts` | ポート管理 |

### Claude Code スキル

**重要**: スキル作成時は必ず `/skill-creator` スキルを使用すること。

| ファイル | 内容 |
|----------|------|
| `.claude/skills/cocos-focus-window/SKILL.md` | フォーカススキル |
| `.claude/skills/cocos-screenshot/SKILL.md` | スクショスキル |
| `.claude/skills/cocos-get-menu-items/SKILL.md` | メニュー取得スキル |
| `.claude/skills/cocos-execute-menu-item/SKILL.md` | メニュー実行スキル |

---

## 変更する既存ファイル

| ファイル | 変更内容 |
|----------|----------|
| `src/cli.ts` | 新コマンド4つの登録 |
| `package.json` | 必要に応じて依存追加 |

---

## リスクと検証ポイント

1. **Electron APIアクセス** — Cocos Creator拡張から`require('electron')`が使えるか？
   - 検証: 最小拡張を作って`BrowserWindow.getAllWindows()`を呼ぶ
   - 代替案: `Editor.Message`経由でシーン画像をエクスポート
2. **TCPサーバーの安定性** — エディタ再起動時のポート管理
   - 対策: `unload`時にポートファイルクリーンアップ
3. **複数エディタのポート衝突** — 同じポートを使おうとする問題
   - 対策: 空きポートを自動検出（19527から順にスキャン）
4. **Cocos Creator 3.8.x互換性** — 拡張のAPIが3.8で動作するか

## 検証手順

1. **Phase 0**: `cocos focus-window --project-path <path>` → Cocos Creatorが前面に来る
2. **Phase 1**: 拡張インストール → `settings/cocos-cli-bridge.json`にポートが書き込まれる → CLIからTCP接続成功
3. **Phase 2**: `cocos screenshot --project-path <path>` → PNGファイルが保存される
4. **Phase 3**: `cocos get-menu-items` → メニュー一覧JSON → `cocos execute-menu-item` → メニュー実行成功
