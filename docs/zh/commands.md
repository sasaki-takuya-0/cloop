# Cloop CLI 命令

本目录包含 Cloop CLI 的所有命令实现。

## 可用命令

### `cloop create`

创建一个新的 Cocos 项目

**用法:**

```bash
cloop create --path <target-path> [options]
```

**必需参数:**

- `--path <path>` - 目标项目目录（将创建到该路径）

**可选参数:**

- `-t, --type <type>` - 项目类型 (`2d` 或 `3d`，默认: `3d`)

**示例:**

```bash
cloop create --path /path/to/MyGame --type 3d
cloop create --path ./My2dGame --type 2d
```

### `cloop build`

构建 Cocos 项目

**用法:**

```bash
cloop build --project <project-path> [options]
```

**必需参数:**

- `--project <path>` - Cocos 项目路径

**可选参数:**

- `-p, --platform <platform>` - 目标平台 (web-desktop, web-mobile, android, ios, 等)
- `--config <path>` - 指定配置文件路径
- `--log-dest <path>` - 指定日志文件路径
- `--skip-check` - 跳过选项验证
- `--stage <stage>` - 构建阶段 (compile, bundle, 等)

**示例:**

```bash
cloop build --project /path/to/project --platform web-mobile
```

### `cloop start-mcp-server`

启动 MCP (Model Context Protocol) 服务器

**用法:**

```bash
cloop start-mcp-server --project <project-path> [options]
```

**必需参数:**

- `--project <path>` - Cocos 项目路径

**可选参数:**

- `-p, --port <number>` - MCP 服务器端口号 (默认: 3000)

**示例:**

```bash
cloop start-mcp-server --project /path/to/project --port 3000
```

### `cloop wizard`

启动交互式向导

**用法:**

```bash
cloop wizard
```

**描述:**
启动交互式向导，引导你完成项目设置和操作。提供友好的用户界面来执行各种 CLI 操作。

**功能:**

- 🏗️ 构建项目向导
- 🚀 启动 MCP 服务器向导
- ❓ 帮助信息查看

**示例:**

```bash
cloop wizard
```

## 全局选项

所有命令都支持以下全局选项：

- `--config <path>` - 指定配置文件路径
- `--debug` - 启用调试模式
- `--no-interactive` - 禁用交互模式（用于 CI，默认启用交互模式）
