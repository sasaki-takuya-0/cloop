# Cloop CLI Commands

This directory contains all command implementations for Cloop CLI.

## Available Commands

### `cloop create`

Create a new Cocos **project**

**Usage:**

```bash
cloop create --project <target-path> [options]
```

**Required Parameters:**

- `--project <path>` - Target project directory (will be created at this path)

**Optional Parameters:**

- `-t, --type <type>` - Project type (`2d` or `3d`, default: `3d`)

**Examples:**

```bash
cloop create --project /path/to/MyGame --type 3d
cloop create --project ./My2dGame --type 2d
```

### `cloop build`

Build Cocos project

**Usage:**

```bash
cloop build --project <project-path> [options]
```

**Required Parameters:**

- `--project <path>` - Cocos project path

**Optional Parameters:**

- `-p, --platform <platform>` - Target platform (web-desktop, web-mobile, android, ios, etc.)
- `--config <path>` - Specify configuration file path
- `--log-dest <path>` - Specify log file path
- `--skip-check` - Skip option validation
- `--stage <stage>` - Build stage (compile, bundle, etc.)

**Examples:**

```bash
cloop build --project /path/to/project --platform web-mobile
```

### `cloop start-mcp-server`

Start MCP (Model Context Protocol) server

**Usage:**

```bash
cloop start-mcp-server --project <project-path> [options]
```

**Required Parameters:**

- `--project <path>` - Cocos project path

**Optional Parameters:**

- `-p, --port <number>` - MCP server port number (default: 3000)

**Examples:**

```bash
cloop start-mcp-server --project /path/to/project --port 3000
```

### `cloop wizard`

Start interactive wizard

**Usage:**

```bash
cloop wizard
```

**Description:**
Start interactive wizard to guide you through project setup and operations. Provides a friendly user interface to perform various CLI operations.

**Features:**

- 🏗️ Build project wizard
- 🚀 Start MCP server wizard
- ❓ Help information viewer

**Examples:**

```bash
cloop wizard
```

## Global Options

All commands support the following global options:

- `--config <path>` - Specify configuration file path
- `--debug` - Enable debug mode
- `--no-interactive` - Disable interactive mode (for CI, interactive mode enabled by default)
