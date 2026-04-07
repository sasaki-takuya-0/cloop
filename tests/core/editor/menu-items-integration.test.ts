import { BridgeTcpServer } from '../../../extensions/cocos-cli-bridge/src/tcp-server';
import { ToolRegistry } from '../../../extensions/cocos-cli-bridge/src/tool-registry';
import { sendBridgeRequest } from '../../../src/core/editor/bridge-client';

// electron モック
const mockClick = jest.fn();

const mockMenuItems = [
    {
        label: 'File',
        type: 'submenu',
        enabled: true,
        visible: true,
        submenu: {
            items: [
                { label: 'Save Scene', type: 'normal', enabled: true, visible: true, click: mockClick },
                { label: '', type: 'separator', enabled: true, visible: true },
                { label: 'Exit', type: 'normal', enabled: true, visible: true, click: mockClick },
            ],
        },
    },
    {
        label: 'Edit',
        type: 'submenu',
        enabled: true,
        visible: true,
        submenu: {
            items: [
                { label: 'Undo', type: 'normal', enabled: false, visible: true, click: mockClick },
            ],
        },
    },
];

const mockGetApplicationMenu = jest.fn().mockReturnValue({ items: mockMenuItems });
const mockGetFocusedWindow = jest.fn().mockReturnValue(null);

jest.mock('electron', () => ({
    Menu: {
        getApplicationMenu: mockGetApplicationMenu,
    },
    BrowserWindow: {
        getFocusedWindow: mockGetFocusedWindow,
    },
}), { virtual: true });

import { getMenuItems, executeMenuItem } from '../../../extensions/cocos-cli-bridge/src/tools/menu-items';

describe('Menu Items Bridge Integration (client ↔ server)', () => {
    let registry: ToolRegistry;
    let server: BridgeTcpServer;

    beforeEach(async () => {
        jest.clearAllMocks();
        mockGetApplicationMenu.mockReturnValue({ items: mockMenuItems });
        mockGetFocusedWindow.mockReturnValue(null);

        registry = new ToolRegistry();
        registry.register('get-menu-items', 'List menu items', getMenuItems);
        registry.register('execute-menu-item', 'Execute menu item', executeMenuItem);
        server = new BridgeTcpServer(registry);
        await server.start(0);
    });

    afterEach(async () => {
        await server.stop();
    });

    function getPort(): number {
        return server.port!;
    }

    it('TCP経由で get-menu-items 成功', async () => {
        const res = await sendBridgeRequest<{
            items: Array<{ path: string; enabled: boolean; visible: boolean; type: string }>;
            totalCount: number;
        }>({
            port: getPort(),
            method: 'get-menu-items',
            params: {},
        });

        expect(res.success).toBe(true);
        expect(res.data?.items).toHaveLength(3);
        expect(res.data?.items[0].path).toBe('File/Save Scene');
        expect(res.data?.totalCount).toBe(3);
    });

    it('TCP経由で get-menu-items filterText', async () => {
        const res = await sendBridgeRequest<{
            items: Array<{ path: string }>;
            totalCount: number;
        }>({
            port: getPort(),
            method: 'get-menu-items',
            params: { filterText: 'save' },
        });

        expect(res.success).toBe(true);
        expect(res.data?.items).toHaveLength(1);
        expect(res.data?.items[0].path).toBe('File/Save Scene');
    });

    it('TCP経由で execute-menu-item 成功', async () => {
        const res = await sendBridgeRequest<{
            success: boolean;
            menuItemPath: string;
            label: string;
        }>({
            port: getPort(),
            method: 'execute-menu-item',
            params: { menuItemPath: 'File/Save Scene' },
        });

        expect(res.success).toBe(true);
        expect(res.data?.success).toBe(true);
        expect(res.data?.menuItemPath).toBe('File/Save Scene');
        expect(res.data?.label).toBe('Save Scene');
        expect(mockClick).toHaveBeenCalled();
    });

    it('TCP経由で execute-menu-item 存在しないパス', async () => {
        const res = await sendBridgeRequest({
            port: getPort(),
            method: 'execute-menu-item',
            params: { menuItemPath: 'NonExistent/Item' },
        });

        expect(res.success).toBe(false);
        expect(res.error?.message).toContain('Menu item not found');
    });
});