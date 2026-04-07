import { ToolRegistry } from './tool-registry';
import { PortManager } from './port-manager';
import { BridgeTcpServer } from './tcp-server';
import { createTakeScreenshot } from './tools/screenshot';
import { getMenuItems, executeMenuItem } from './tools/menu-items';
import { LogBuffer, createGetLogs } from './tools/console-logs';

declare const Editor: {
    App: { version: string };
    Project: { path: string };
};

let server: BridgeTcpServer | null = null;
let portManager: PortManager | null = null;
let registry: ToolRegistry | null = null;
let logBuffer: LogBuffer | null = null;

function registerBuiltinTools(reg: ToolRegistry, projectPath: string, logBuf: LogBuffer): void {
    reg.register('ping', 'Health check', async () => ({
        status: 'ok',
        timestamp: new Date().toISOString(),
        editorVersion: Editor.App.version,
    }));

    reg.register('list-tools', 'List all registered tools', async () => ({
        tools: reg.listTools(),
    }));

    reg.register('screenshot', 'Capture a screenshot of the editor window', createTakeScreenshot(projectPath));

    reg.register('get-menu-items', 'List menu items of the editor', getMenuItems);
    reg.register('execute-menu-item', 'Execute a menu item by path', executeMenuItem);
    reg.register('get-logs', 'Get console logs from the editor', createGetLogs(logBuf));
}

export async function load(): Promise<void> {
    const projectPath = Editor.Project.path;

    logBuffer = new LogBuffer();
    logBuffer.start();

    registry = new ToolRegistry();
    registerBuiltinTools(registry, projectPath, logBuffer);
    portManager = new PortManager(projectPath);

    const port = await portManager.allocatePort(19527);

    server = new BridgeTcpServer(registry);
    await server.start(port);

    portManager.writePortFile(port);
    console.log(`[cocos-cli-bridge] Bridge ready on port ${port}`);
}

export async function unload(): Promise<void> {
    if (server) {
        await server.stop();
        server = null;
    }
    if (logBuffer) {
        logBuffer.stop();
        logBuffer = null;
    }
    if (portManager) {
        portManager.removePortFile();
        portManager = null;
    }
    registry = null;
}

export async function startServer(): Promise<void> {
    if (server) {
        console.log('[cocos-cli-bridge] Server is already running');
        return;
    }
    await load();
}

export async function stopServer(): Promise<void> {
    await unload();
}

export const methods = {
    startServer,
    stopServer,
};