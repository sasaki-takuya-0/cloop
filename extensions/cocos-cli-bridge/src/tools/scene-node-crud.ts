declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

interface SceneNodeCrudResult {
    success: boolean;
    result?: unknown;
    error?: string;
    durationMs: number;
}

async function executeSceneMethod(method: string, params: Record<string, unknown>): Promise<SceneNodeCrudResult> {
    const paramsJson = JSON.stringify(params);
    const startTime = Date.now();

    try {
        const raw = await Editor.Message.request('scene', 'execute-scene-script', {
            name: 'cocos-cli-bridge',
            method,
            args: [paramsJson],
        });

        const durationMs = Date.now() - startTime;
        const result = raw as { success: boolean; result?: unknown; error?: string };

        return {
            success: result.success,
            result: result.result,
            error: result.error,
            durationMs,
        };
    } catch (err: any) {
        const durationMs = Date.now() - startTime;
        return {
            success: false,
            error: err.message || String(err),
            durationMs,
        };
    }
}

async function executeSceneCode(code: string): Promise<{ success: boolean; result?: string; error?: string }> {
    const raw = await Editor.Message.request('scene', 'execute-scene-script', {
        name: 'cocos-cli-bridge',
        method: 'executeCode',
        args: [code],
    });
    return raw as { success: boolean; result?: string; error?: string };
}

function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

export async function sceneCreateNodeByType(params: Record<string, unknown>): Promise<SceneNodeCrudResult> {
    const path = params.path as string | undefined;
    const name = params.name as string | undefined;
    const nodeType = params.nodeType as string | undefined;
    const position = params.position as { x: number; y: number; z: number } | undefined;
    return executeSceneMethod('createNodeByType', { path, name, nodeType, position });
}

export async function sceneCreateNodeByAsset(params: Record<string, unknown>): Promise<SceneNodeCrudResult> {
    const path = params.path as string | undefined;
    const name = params.name as string | undefined;
    const assetUuid = params.assetUuid as string;
    const position = params.position as { x: number; y: number; z: number } | undefined;
    if (!assetUuid) throw new Error('Required parameter "assetUuid" is missing.');

    const startTime = Date.now();

    // Step 1: キャッシュにあればそのまま instantiate（同期パス）
    const syncResult = await executeSceneMethod('createNodeByAsset', { path, name, assetUuid, position });
    if (syncResult.success) return syncResult;

    // キャッシュになかった場合のみ非同期ロードを試行
    if (!syncResult.error?.includes('Asset not loaded')) return syncResult;

    // Step 2: executeCode で非同期ロードを開始し、グローバル変数に結果を格納
    const taskId = `_cloop_load_${Date.now()}`;
    const loadCode = `
        const cc = globalThis.cc;
        globalThis.${taskId} = { status: 'loading' };
        cc.assetManager.loadAny('${assetUuid}', (err, asset) => {
            if (err) {
                globalThis.${taskId} = { status: 'error', error: err.message || String(err) };
            } else {
                globalThis.${taskId} = { status: 'loaded', uuid: asset._uuid };
            }
        });
        return { started: true };
    `;

    const loadResp = await executeSceneCode(loadCode);
    if (!loadResp.success) {
        return { success: false, error: `Failed to start asset loading: ${loadResp.error}`, durationMs: Date.now() - startTime };
    }

    // Step 3: ポーリングでロード完了を待つ（最大10秒）
    const POLL_INTERVAL = 200;
    const POLL_TIMEOUT = 10000;
    const pollStart = Date.now();

    while (Date.now() - pollStart < POLL_TIMEOUT) {
        await sleep(POLL_INTERVAL);
        const pollCode = `return globalThis.${taskId} || { status: 'unknown' };`;
        const pollResp = await executeSceneCode(pollCode);

        if (!pollResp.success) continue;

        const status = JSON.parse(pollResp.result || '{}');
        if (status.status === 'loaded') {
            // クリーンアップ
            await executeSceneCode(`delete globalThis.${taskId}; return { cleaned: true };`);
            // Step 4: ロード済みなので再度 instantiate
            return executeSceneMethod('createNodeByAsset', { path, name, assetUuid, position });
        } else if (status.status === 'error') {
            await executeSceneCode(`delete globalThis.${taskId}; return { cleaned: true };`);
            return { success: false, error: `Asset load failed: ${status.error}`, durationMs: Date.now() - startTime };
        }
        // still loading — continue polling
    }

    // タイムアウト — クリーンアップ
    await executeSceneCode(`delete globalThis.${taskId}; return { cleaned: true };`);
    return { success: false, error: `Asset loading timed out after ${POLL_TIMEOUT}ms`, durationMs: Date.now() - startTime };
}

export async function sceneUpdateNode(params: Record<string, unknown>): Promise<SceneNodeCrudResult> {
    const path = params.path as string;
    if (!path) throw new Error('Required parameter "path" is missing.');
    return executeSceneMethod('updateNode', {
        path,
        name: params.name,
        active: params.active,
        position: params.position,
        rotation: params.rotation,
        scale: params.scale,
        layer: params.layer,
    });
}

export async function sceneDeleteNode(params: Record<string, unknown>): Promise<SceneNodeCrudResult> {
    const path = params.path as string;
    if (!path) throw new Error('Required parameter "path" is missing.');
    return executeSceneMethod('deleteNode', { path });
}