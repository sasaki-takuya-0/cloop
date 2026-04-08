import { ToolRegistry } from './tool-registry';
import { PortManager } from './port-manager';
import { BridgeTcpServer } from './tcp-server';
import { createTakeScreenshot } from './tools/screenshot';
import { getMenuItems, executeMenuItem } from './tools/menu-items';
import { LogBuffer, createGetLogs, createClearConsole } from './tools/console-logs';
import { playModeControl } from './tools/preview-control';
import { createCheckCompilation } from './tools/check-compilation';
import { createExecuteScript } from './tools/execute-script';
import { executeSceneScript } from './tools/execute-scene-script';
import { sceneQueryNode } from './tools/scene-query-node';
import { assetQueryInfo } from './tools/asset-query-info';
import { sceneQueryCurrent, sceneOpen, sceneClose, sceneSave, sceneCreate, sceneReload } from './tools/scene-tools';
import { assetQueryMeta, assetQueryUuid, assetQueryPath } from './tools/asset-tools';
import { sceneCreateNodeByType, sceneCreateNodeByAsset, sceneUpdateNode, sceneDeleteNode } from './tools/scene-node-crud';

declare const Editor: {
    App: { version: string };
    Project: { path: string };
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

let server: BridgeTcpServer | null = null;
let portManager: PortManager | null = null;
let registry: ToolRegistry | null = null;
let logBuffer: LogBuffer | null = null;
let previewWebContents: any = null;
let previewWcCleanup: (() => void) | null = null;

function startPreviewWebContentsTracking(): void {
    try {
        const { webContents, app } = require('electron');

        // Check existing webContents
        const allWc: any[] = webContents.getAllWebContents();
        for (const wc of allWc) {
            if (wc.getType() !== 'window') {
                previewWebContents = wc;
            }
        }

        // Track newly created webContents — always use the latest non-window one
        const onWcCreated = (_event: any, wc: any) => {
            if (wc.getType() !== 'window') {
                previewWebContents = wc;
            }
            wc.once('destroyed', () => {
                if (previewWebContents === wc) {
                    previewWebContents = null;
                }
            });
        };
        app.on('web-contents-created', onWcCreated);
        previewWcCleanup = () => {
            app.removeListener('web-contents-created', onWcCreated);
        };
    } catch {
        // electron not available
    }
}

function stopPreviewWebContentsTracking(): void {
    if (previewWcCleanup) {
        previewWcCleanup();
        previewWcCleanup = null;
    }
    previewWebContents = null;
}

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
    reg.register('clear-console', 'Clear console logs', createClearConsole(logBuf));
    reg.register('play-mode-control', 'Start or stop editor play mode', playModeControl);
    reg.register('check-compilation', 'Run TypeScript compilation check', createCheckCompilation(projectPath));
    reg.register('execute-script', 'Execute JavaScript code in the preview context (play mode)', createExecuteScript(() => previewWebContents));
    reg.register('execute-scene-script', 'Execute JavaScript code in the scene context (edit mode)', executeSceneScript);
    reg.register('scene-query-node', 'Query node details by path', sceneQueryNode);
    reg.register('assets-query-asset-info', 'Query asset info by URL/UUID/path', assetQueryInfo);
    reg.register('scene-query-current', 'Query current scene/prefab info', sceneQueryCurrent);
    reg.register('scene-open', 'Open scene/prefab by URL or UUID', sceneOpen);
    reg.register('scene-close', 'Close current scene/prefab', sceneClose);
    reg.register('scene-save', 'Save current scene/prefab', sceneSave);
    reg.register('scene-create', 'Create a new empty scene', sceneCreate);
    reg.register('scene-reload', 'Reload current scene/prefab', sceneReload);
    reg.register('assets-query-asset-meta', 'Query asset meta by URL/UUID/path', assetQueryMeta);
    reg.register('assets-query-uuid', 'Query UUID by URL or path', assetQueryUuid);
    reg.register('assets-query-path', 'Query file path by URL or UUID', assetQueryPath);
    reg.register('scene-create-node-by-type', 'Create node by type', sceneCreateNodeByType);
    reg.register('scene-create-node-by-asset', 'Create node from asset', sceneCreateNodeByAsset);
    reg.register('scene-update-node', 'Update node properties', sceneUpdateNode);
    reg.register('scene-delete-node', 'Delete node by path', sceneDeleteNode);
}

export async function load(): Promise<void> {
    const projectPath = Editor.Project.path;

    logBuffer = new LogBuffer();
    logBuffer.start();

    startPreviewWebContentsTracking();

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
    stopPreviewWebContentsTracking();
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