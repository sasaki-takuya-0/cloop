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
import { sceneQueryCurrent, sceneOpen, sceneClose, sceneSave, sceneDiscardCurrentChanges, sceneCreate, sceneReload, scenePrefabOpen } from './tools/scene-tools';
import { assetQueryMeta, assetQueryUuid, assetQueryPath } from './tools/asset-tools';
import { sceneCreateNodeByType, sceneCreateNodeByAsset, sceneUpdateNode, sceneDeleteNode } from './tools/scene-node-crud';
import { sceneQueryComponent, sceneAddComponent, sceneRemoveComponent, sceneUpdateComponent, sceneListComponentTypes } from './tools/scene-component';
import { sceneQueryPrefabInfo, sceneCreatePrefab, sceneApplyPrefab, sceneRevertPrefab, sceneUnpackPrefab } from './tools/scene-prefab';
import { assetsCreate, assetsSave, assetsDelete, assetsRename, assetsMove, assetsImport, assetsReimport, assetsRefresh } from './tools/asset-crud';
import { assetsQueryUrl, assetsQueryUserData, assetsUpdateUserData, assetsUpdateDefaultUserData } from './tools/asset-query-extra';
import { configQuery } from './tools/config-query';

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
    reg.register('scene-discard-current-changes', 'Discard unsaved changes in the current scene/prefab', sceneDiscardCurrentChanges);
    reg.register('scene-create', 'Create a new empty scene', sceneCreate);
    reg.register('scene-reload', 'Reload current scene/prefab', sceneReload);
    reg.register('scene-prefab-open', 'Open a prefab for editing', scenePrefabOpen);
    reg.register('assets-query-asset-meta', 'Query asset meta by URL/UUID/path', assetQueryMeta);
    reg.register('assets-query-uuid', 'Query UUID by URL or path', assetQueryUuid);
    reg.register('assets-query-path', 'Query file path by URL or UUID', assetQueryPath);
    reg.register('scene-create-node-by-type', 'Create node by type', sceneCreateNodeByType);
    reg.register('scene-create-node-by-asset', 'Create node from asset', sceneCreateNodeByAsset);
    reg.register('scene-update-node', 'Update node properties', sceneUpdateNode);
    reg.register('scene-delete-node', 'Delete node by path', sceneDeleteNode);

    // Batch 6: Component operations
    reg.register('scene-query-component', 'Query component details on a node', sceneQueryComponent);
    reg.register('scene-add-component', 'Add a component to a node', sceneAddComponent);
    reg.register('scene-remove-component', 'Remove a component from a node', sceneRemoveComponent);
    reg.register('scene-update-component', 'Update component properties', sceneUpdateComponent);
    reg.register('scene-list-component-types', 'List all available component types', sceneListComponentTypes);

    // Batch 7: Prefab operations
    reg.register('scene-query-prefab-info', 'Query prefab info for a node', sceneQueryPrefabInfo);
    reg.register('scene-create-prefab', 'Create a prefab from a node', sceneCreatePrefab);
    reg.register('scene-apply-prefab', 'Apply prefab changes', sceneApplyPrefab);
    reg.register('scene-revert-prefab', 'Revert prefab instance to original', sceneRevertPrefab);
    reg.register('scene-unpack-prefab', 'Unpack a prefab instance', sceneUnpackPrefab);

    // Batch 8: Asset CRUD
    reg.register('assets-create', 'Create a new asset', assetsCreate);
    reg.register('assets-save', 'Save asset content', assetsSave);
    reg.register('assets-delete', 'Delete an asset', assetsDelete);
    reg.register('assets-rename', 'Rename an asset', assetsRename);
    reg.register('assets-move', 'Move an asset', assetsMove);
    reg.register('assets-import', 'Import an external file as asset', assetsImport);
    reg.register('assets-reimport', 'Reimport an asset', assetsReimport);
    reg.register('assets-refresh', 'Refresh asset database', assetsRefresh);

    // Batch 9: Asset extras + Config
    reg.register('assets-query-url', 'Query URL by UUID', assetsQueryUrl);
    reg.register('assets-query-user-data', 'Query asset user data', assetsQueryUserData);
    reg.register('assets-update-user-data', 'Update asset user data', assetsUpdateUserData);
    reg.register('assets-update-default-user-data', 'Update default asset user data', assetsUpdateDefaultUserData);
    reg.register('config-query', 'Query project configuration', configQuery);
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
    console.log(`[cloop-bridge] Bridge ready on port ${port}`);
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
        console.log('[cloop-bridge] Server is already running');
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
