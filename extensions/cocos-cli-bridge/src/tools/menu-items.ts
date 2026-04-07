interface MenuItem {
    path: string;
    enabled: boolean;
    visible: boolean;
    type: string;
}

interface GetMenuItemsResult {
    items: MenuItem[];
    totalCount: number;
}

interface ExecuteMenuItemResult {
    success: boolean;
    menuItemPath: string;
    label: string;
}

function flattenMenuItems(items: any[], parentPath: string = ''): MenuItem[] {
    const result: MenuItem[] = [];
    for (const item of items) {
        if (item.type === 'separator') continue;

        const currentPath = parentPath ? `${parentPath}/${item.label}` : item.label;

        if (item.submenu && item.submenu.items && item.submenu.items.length > 0) {
            result.push(...flattenMenuItems(item.submenu.items, currentPath));
        } else {
            result.push({
                path: currentPath,
                enabled: item.enabled !== false,
                visible: item.visible !== false,
                type: item.type || 'normal',
            });
        }
    }
    return result;
}

function findMenuItemByPath(items: any[], targetPath: string, parentPath: string = ''): any | null {
    for (const item of items) {
        if (item.type === 'separator') continue;

        const currentPath = parentPath ? `${parentPath}/${item.label}` : item.label;

        if (currentPath === targetPath) {
            return item;
        }

        if (item.submenu && item.submenu.items && item.submenu.items.length > 0) {
            const found = findMenuItemByPath(item.submenu.items, targetPath, currentPath);
            if (found) return found;
        }
    }
    return null;
}

export async function getMenuItems(params: Record<string, unknown>): Promise<GetMenuItemsResult> {
    const { Menu } = require('electron');

    const filterText = params.filterText as string | undefined;

    const appMenu = Menu.getApplicationMenu();
    if (!appMenu) {
        return { items: [], totalCount: 0 };
    }

    let items = flattenMenuItems(appMenu.items);
    const totalCount = items.length;

    if (filterText) {
        const lowerFilter = filterText.toLowerCase();
        items = items.filter(item => item.path.toLowerCase().includes(lowerFilter));
    }

    return { items, totalCount };
}

export async function executeMenuItem(params: Record<string, unknown>): Promise<ExecuteMenuItemResult> {
    const { Menu, BrowserWindow } = require('electron');

    const menuItemPath = params.menuItemPath as string;
    if (!menuItemPath) {
        throw new Error('menuItemPath is required');
    }

    const appMenu = Menu.getApplicationMenu();
    if (!appMenu) {
        throw new Error('No application menu available');
    }

    const item = findMenuItemByPath(appMenu.items, menuItemPath);
    if (!item) {
        const allItems = flattenMenuItems(appMenu.items);
        const samplePaths = allItems.slice(0, 5).map(i => i.path).join(', ');
        throw new Error(`Menu item not found: "${menuItemPath}". Available items include: ${samplePaths}`);
    }

    item.click(null, BrowserWindow.getFocusedWindow(), { triggeredByAccelerator: false });

    return {
        success: true,
        menuItemPath,
        label: item.label,
    };
}