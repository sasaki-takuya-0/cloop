declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

interface AssetCrudResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

const WRITE_TIMEOUT = 30000;
const TIMEOUT_SENTINEL = '__timeout__';

async function assetDbMutate(method: string, ...args: unknown[]): Promise<AssetCrudResult> {
    const startTime = Date.now();
    try {
        const raw = await Promise.race([
            Editor.Message.request('asset-db', method, ...args),
            new Promise<string>((resolve) => setTimeout(() => resolve(TIMEOUT_SENTINEL), WRITE_TIMEOUT)),
        ]);
        const durationMs = Date.now() - startTime;
        if (raw === TIMEOUT_SENTINEL) {
            return { success: false, error: `Timed out waiting for ${method}`, durationMs };
        }
        return { success: true, data: raw ?? null, durationMs };
    } catch (err: any) {
        return { success: false, error: err.message || String(err), durationMs: Date.now() - startTime };
    }
}

export async function assetsCreate(params: Record<string, unknown>): Promise<AssetCrudResult> {
    const url = params.url as string;
    if (!url || typeof url !== 'string') throw new Error('Required parameter "url" is missing or not a string.');
    const content = params.content as string | undefined;
    return assetDbMutate('create-asset', url, content ?? null);
}

export async function assetsSave(params: Record<string, unknown>): Promise<AssetCrudResult> {
    const url = params.url as string;
    if (!url || typeof url !== 'string') throw new Error('Required parameter "url" is missing or not a string.');
    const content = params.content as string;
    if (content === undefined || content === null) throw new Error('Required parameter "content" is missing.');
    return assetDbMutate('save-asset', url, content);
}

export async function assetsDelete(params: Record<string, unknown>): Promise<AssetCrudResult> {
    const url = params.url as string;
    if (!url || typeof url !== 'string') throw new Error('Required parameter "url" is missing or not a string.');
    return assetDbMutate('delete-asset', url);
}

export async function assetsRename(params: Record<string, unknown>): Promise<AssetCrudResult> {
    const sourceUrl = params.sourceUrl as string;
    if (!sourceUrl || typeof sourceUrl !== 'string') throw new Error('Required parameter "sourceUrl" is missing or not a string.');
    const newName = params.newName as string;
    if (!newName || typeof newName !== 'string') throw new Error('Required parameter "newName" is missing or not a string.');
    // rename-asset expects (sourceUrl, targetUrl) — both must be full db:// URLs
    const lastSlash = sourceUrl.lastIndexOf('/');
    const targetUrl = sourceUrl.substring(0, lastSlash + 1) + newName;
    return assetDbMutate('rename-asset', sourceUrl, targetUrl);
}

export async function assetsMove(params: Record<string, unknown>): Promise<AssetCrudResult> {
    const sourceUrl = params.sourceUrl as string;
    if (!sourceUrl || typeof sourceUrl !== 'string') throw new Error('Required parameter "sourceUrl" is missing or not a string.');
    const targetUrl = params.targetUrl as string;
    if (!targetUrl || typeof targetUrl !== 'string') throw new Error('Required parameter "targetUrl" is missing or not a string.');
    return assetDbMutate('move-asset', sourceUrl, targetUrl);
}

export async function assetsImport(params: Record<string, unknown>): Promise<AssetCrudResult> {
    const sourcePath = params.sourcePath as string;
    if (!sourcePath || typeof sourcePath !== 'string') throw new Error('Required parameter "sourcePath" is missing or not a string.');
    const targetUrl = params.targetUrl as string;
    if (!targetUrl || typeof targetUrl !== 'string') throw new Error('Required parameter "targetUrl" is missing or not a string.');
    const type = params.type as string | undefined;

    const importResult = await assetDbMutate('import-asset', sourcePath, targetUrl);
    if (!importResult.success || !type) {
        return importResult;
    }

    // type 指定時: import 後に userData.type を設定して reimport
    const startTime = Date.now();

    // インポートされたアセットのURLを構築
    const fileName = sourcePath.split('/').pop() || '';
    const assetUrl = targetUrl.endsWith('/') ? targetUrl + fileName : targetUrl + '/' + fileName;

    const metaRaw = await Editor.Message.request('asset-db', 'query-asset-meta', assetUrl);
    if (!metaRaw) {
        return {
            success: true,
            data: { imported: importResult.data, typeUpdateSkipped: true, reason: `Could not query meta for ${assetUrl}` },
            durationMs: importResult.durationMs + (Date.now() - startTime),
        };
    }

    const meta = { ...(metaRaw as Record<string, unknown>) };
    const uuid = meta.uuid as string | undefined;
    if (!uuid) {
        return {
            success: true,
            data: { imported: importResult.data, typeUpdateSkipped: true, reason: 'Could not resolve UUID from meta' },
            durationMs: importResult.durationMs + (Date.now() - startTime),
        };
    }

    const nextUserData = { ...((meta.userData as Record<string, unknown> | undefined) ?? {}) };
    nextUserData.type = type;
    meta.userData = nextUserData;

    const saveMetaResult = await assetDbMutate('save-asset-meta', uuid, JSON.stringify(meta));
    if (!saveMetaResult.success) {
        return {
            success: true,
            data: { imported: importResult.data, typeUpdateFailed: saveMetaResult.error },
            durationMs: importResult.durationMs + saveMetaResult.durationMs,
        };
    }

    const reimportResult = await assetDbMutate('reimport-asset', assetUrl);

    return {
        success: true,
        data: {
            imported: importResult.data,
            typeSet: type,
            reimported: reimportResult.success,
        },
        durationMs: importResult.durationMs + saveMetaResult.durationMs + reimportResult.durationMs,
    };
}

export async function assetsReimport(params: Record<string, unknown>): Promise<AssetCrudResult> {
    const url = params.url as string;
    if (!url || typeof url !== 'string') throw new Error('Required parameter "url" is missing or not a string.');
    return assetDbMutate('reimport-asset', url);
}

export async function assetsRefresh(params: Record<string, unknown>): Promise<AssetCrudResult> {
    const url = (params.url as string) || 'db://assets';
    return assetDbMutate('refresh-asset', url);
}
