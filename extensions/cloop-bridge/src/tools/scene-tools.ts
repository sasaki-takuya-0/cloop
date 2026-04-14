declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

interface SceneResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

async function sceneRequest(method: string, ...args: unknown[]): Promise<SceneResult> {
    const startTime = Date.now();
    const REQUEST_TIMEOUT = 15000;
    try {
        const timeoutPromise = new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), REQUEST_TIMEOUT));
        const raw = await Promise.race([
            Editor.Message.request('scene', method, ...args),
            timeoutPromise,
        ]);
        return { success: true, data: raw ?? null, durationMs: Date.now() - startTime };
    } catch (err: any) {
        return { success: false, error: err.message || String(err), durationMs: Date.now() - startTime };
    }
}

export async function sceneQueryCurrent(_params: Record<string, unknown>): Promise<SceneResult> {
    return sceneRequest('query-current-scene');
}

export async function sceneOpen(params: Record<string, unknown>): Promise<SceneResult> {
    const url = params.url as string;
    if (!url || typeof url !== 'string') {
        throw new Error('Required parameter "url" is missing or not a string.');
    }

    const startTime = Date.now();

    // db:// URL → UUID に解決（open-scene はUUIDを期待する）
    let sceneId = url;
    let assetUrl = url;
    if (url.startsWith('db://')) {
        const info = await Editor.Message.request('asset-db', 'query-asset-info', url);
        if (!info) {
            return { success: false, error: `Asset not found: ${url}`, durationMs: Date.now() - startTime };
        }
        sceneId = (info as any).uuid;
        assetUrl = (info as any).url || url;
    } else {
        // UUID入力の場合、URLを逆引きして拡張子チェック
        const resolvedUrl = await Editor.Message.request('asset-db', 'query-url', url);
        if (resolvedUrl && typeof resolvedUrl === 'string') {
            assetUrl = resolvedUrl;
        }
    }

    // Prefabはopen-sceneで開くと連鎖障害が発生するためブロック
    if (assetUrl.endsWith('.prefab')) {
        return {
            success: false,
            error: `Cannot open prefab with scene-open. Use "prefab open" command instead: ${url}`,
            durationMs: Date.now() - startTime,
        };
    }

    return sceneRequest('open-scene', sceneId);
}

export async function scenePrefabOpen(params: Record<string, unknown>): Promise<SceneResult> {
    const url = params.url as string;
    if (!url || typeof url !== 'string') {
        throw new Error('Required parameter "url" is missing or not a string.');
    }

    const startTime = Date.now();

    // URLまたはUUIDからアセット情報を取得
    let assetUrl = url;
    if (!url.startsWith('db://')) {
        // UUID入力 → URL解決
        const resolvedUrl = await Editor.Message.request('asset-db', 'query-url', url);
        if (!resolvedUrl || typeof resolvedUrl !== 'string') {
            return { success: false, error: `Asset not found for UUID: ${url}`, durationMs: Date.now() - startTime };
        }
        assetUrl = resolvedUrl;
    } else {
        // URL入力 → 存在確認
        const info = await Editor.Message.request('asset-db', 'query-asset-info', url);
        if (!info) {
            return { success: false, error: `Asset not found: ${url}`, durationMs: Date.now() - startTime };
        }
    }

    // Prefabであることを確認
    if (!assetUrl.endsWith('.prefab')) {
        return {
            success: false,
            error: `Asset is not a prefab: ${assetUrl}. Use "scene open" for scene files.`,
            durationMs: Date.now() - startTime,
        };
    }

    // open-assetでPrefabを開く（ダブルクリック相当）
    try {
        const REQUEST_TIMEOUT = 15000;
        const timeoutPromise = new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), REQUEST_TIMEOUT));
        const result = await Promise.race([
            Editor.Message.request('asset-db', 'open-asset', assetUrl),
            timeoutPromise,
        ]);
        return {
            success: true,
            data: { opened: assetUrl, result: result ?? null },
            durationMs: Date.now() - startTime,
        };
    } catch (err: any) {
        return { success: false, error: err.message || String(err), durationMs: Date.now() - startTime };
    }
}

export async function sceneClose(_params: Record<string, unknown>): Promise<SceneResult> {
    return sceneRequest('close-scene');
}

export async function sceneSave(_params: Record<string, unknown>): Promise<SceneResult> {
    return sceneRequest('save-scene');
}

export async function sceneDiscardCurrentChanges(_params: Record<string, unknown>): Promise<SceneResult> {
    const startTime = Date.now();
    try {
        const current = await Editor.Message.request('scene', 'query-current-scene');
        if (!current) {
            return {
                success: true,
                data: { discarded: false, current: null, reason: 'No scene is currently open' },
                durationMs: Date.now() - startTime,
            };
        }

        await Editor.Message.request('scene', 'clear-scene-cache', current);
        return {
            success: true,
            data: { discarded: true, current },
            durationMs: Date.now() - startTime,
        };
    } catch (err: any) {
        return { success: false, error: err.message || String(err), durationMs: Date.now() - startTime };
    }
}

export async function sceneCreate(_params: Record<string, unknown>): Promise<SceneResult> {
    const startTime = Date.now();
    try {
        const { Menu, BrowserWindow } = require('electron');
        const appMenu = Menu.getApplicationMenu();
        if (!appMenu) {
            return { success: false, error: 'No application menu available', durationMs: Date.now() - startTime };
        }
        // Find "File/New Scene" menu item
        const fileMenu = appMenu.items.find((i: any) => i.label === 'File');
        const newSceneItem = fileMenu?.submenu?.items?.find((i: any) => i.label === 'New Scene');
        if (!newSceneItem) {
            return { success: false, error: 'Menu item "File/New Scene" not found', durationMs: Date.now() - startTime };
        }
        newSceneItem.click(null, BrowserWindow.getFocusedWindow(), { triggeredByAccelerator: false });
        return { success: true, data: null, durationMs: Date.now() - startTime };
    } catch (err: any) {
        return { success: false, error: err.message || String(err), durationMs: Date.now() - startTime };
    }
}

export async function sceneReload(params: Record<string, unknown>): Promise<SceneResult> {
    const fromDisk = params.fromDisk === true;

    if (!fromDisk) {
        return sceneRequest('soft-reload');
    }

    // fromDisk: キャッシュをクリアしてディスクから再読み込み
    const startTime = Date.now();
    try {
        const current = await Editor.Message.request('scene', 'query-current-scene');
        if (!current) {
            return {
                success: true,
                data: { reloaded: false, reason: 'No scene is currently open' },
                durationMs: Date.now() - startTime,
            };
        }

        await Editor.Message.request('scene', 'clear-scene-cache', current);
        // open-scene は fire-and-forget なのでタイムアウト付きで待つ
        return sceneRequest('open-scene', current);
    } catch (err: any) {
        return { success: false, error: err.message || String(err), durationMs: Date.now() - startTime };
    }
}
