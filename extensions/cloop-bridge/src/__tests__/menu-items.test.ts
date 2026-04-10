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

import { getMenuItems, executeMenuItem } from '../tools/menu-items';

describe('getMenuItems', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockGetApplicationMenu.mockReturnValue({ items: mockMenuItems });
    });

    it('全メニュー取得: フラット化された項目が含まれる', async () => {
        const result = await getMenuItems({});

        expect(result.items).toHaveLength(3);
        expect(result.items[0].path).toBe('File/Save Scene');
        expect(result.items[1].path).toBe('File/Exit');
        expect(result.items[2].path).toBe('Edit/Undo');
        expect(result.totalCount).toBe(3);
    });

    it('filterText: フィルタ結果が正しい', async () => {
        const result = await getMenuItems({ filterText: 'save' });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].path).toBe('File/Save Scene');
        expect(result.totalCount).toBe(3);
    });

    it('filterText: 大文字小文字無視', async () => {
        const result = await getMenuItems({ filterText: 'UNDO' });

        expect(result.items).toHaveLength(1);
        expect(result.items[0].path).toBe('Edit/Undo');
    });

    it('メニューなし: 空配列が返る', async () => {
        mockGetApplicationMenu.mockReturnValue(null);

        const result = await getMenuItems({});

        expect(result.items).toHaveLength(0);
        expect(result.totalCount).toBe(0);
    });

    it('separator はスキップされる', async () => {
        const result = await getMenuItems({});

        const paths = result.items.map((i: any) => i.path);
        expect(paths).not.toContain('File/');
        expect(paths).toEqual(['File/Save Scene', 'File/Exit', 'Edit/Undo']);
    });

    it('enabled/visible プロパティが正しく反映される', async () => {
        const result = await getMenuItems({});

        const undo = result.items.find((i: any) => i.path === 'Edit/Undo');
        expect(undo?.enabled).toBe(false);
        expect(undo?.visible).toBe(true);
    });
});

describe('executeMenuItem', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockGetApplicationMenu.mockReturnValue({ items: mockMenuItems });
        mockGetFocusedWindow.mockReturnValue(null);
    });

    it('正常実行: click() が呼ばれ success: true', async () => {
        const result = await executeMenuItem({ menuItemPath: 'File/Save Scene' });

        expect(result.success).toBe(true);
        expect(result.menuItemPath).toBe('File/Save Scene');
        expect(result.label).toBe('Save Scene');
        expect(mockClick).toHaveBeenCalledWith(null, null, { triggeredByAccelerator: false });
    });

    it('存在しないパス: エラースロー', async () => {
        await expect(executeMenuItem({ menuItemPath: 'NonExistent/Item' }))
            .rejects.toThrow('Menu item not found: "NonExistent/Item"');
    });

    it('存在しないパスのエラーにサンプルパスが含まれる', async () => {
        await expect(executeMenuItem({ menuItemPath: 'NonExistent/Item' }))
            .rejects.toThrow('Available items include:');
    });

    it('menuItemPath 未指定: エラースロー', async () => {
        await expect(executeMenuItem({}))
            .rejects.toThrow('menuItemPath is required');
    });

    it('メニューなし: エラースロー', async () => {
        mockGetApplicationMenu.mockReturnValue(null);

        await expect(executeMenuItem({ menuItemPath: 'File/Save Scene' }))
            .rejects.toThrow('No application menu available');
    });

    it('disabled 項目: クリック実行される', async () => {
        const result = await executeMenuItem({ menuItemPath: 'Edit/Undo' });

        expect(result.success).toBe(true);
        expect(mockClick).toHaveBeenCalled();
    });
});