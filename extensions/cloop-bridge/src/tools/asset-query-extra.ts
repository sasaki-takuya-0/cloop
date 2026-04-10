declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

interface AssetExtraResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

const WRITE_TIMEOUT = 30000;
const TIMEOUT_SENTINEL = '__timeout__';

async function assetDbRequest(method: string, ...args: unknown[]): Promise<AssetExtraResult> {
    const startTime = Date.now();
    try {
        const raw = await Editor.Message.request('asset-db', method, ...args);
        const durationMs = Date.now() - startTime;
        if (raw === undefined || raw === null || raw === '') {
            return { success: false, error: `No result for ${method}`, durationMs };
        }
        return { success: true, data: raw, durationMs };
    } catch (err: any) {
        return { success: false, error: err.message || String(err), durationMs: Date.now() - startTime };
    }
}

async function assetDbMutate(method: string, ...args: unknown[]): Promise<AssetExtraResult> {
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

function setNestedValue(target: Record<string, unknown>, path: string, value: unknown): void {
    const normalizedPath = path.replace(/\[(\d+)\]/g, '.$1');
    const segments = normalizedPath.split('.').filter(Boolean);
    if (!segments.length) {
        throw new Error('Required parameter "dataPath" is empty.');
    }

    let current: Record<string, unknown> | unknown[] = target;
    for (let i = 0; i < segments.length - 1; i++) {
        const segment = segments[i];
        const nextSegment = segments[i + 1];
        const isNextIndex = /^\d+$/.test(nextSegment);
        const key: string | number = /^\d+$/.test(segment) ? Number(segment) : segment;
        const nextValue = (current as any)[key];

        if (nextValue === null || nextValue === undefined || typeof nextValue !== 'object') {
            (current as any)[key] = isNextIndex ? [] : {};
        }

        current = (current as any)[key];
    }

    const finalSegment = segments[segments.length - 1];
    const finalKey: string | number = /^\d+$/.test(finalSegment) ? Number(finalSegment) : finalSegment;
    (current as any)[finalKey] = value;
}

export async function assetsQueryUrl(params: Record<string, unknown>): Promise<AssetExtraResult> {
    const uuid = params.uuid as string;
    if (!uuid || typeof uuid !== 'string') throw new Error('Required parameter "uuid" is missing or not a string.');
    return assetDbRequest('query-url', uuid);
}

export async function assetsQueryUserData(params: Record<string, unknown>): Promise<AssetExtraResult> {
    const url = params.url as string;
    if (!url || typeof url !== 'string') throw new Error('Required parameter "url" is missing or not a string.');
    const metaResult = await assetDbRequest('query-asset-meta', url);
    if (!metaResult.success) {
        return metaResult;
    }

    const meta = (metaResult.data ?? {}) as { userData?: unknown };
    return {
        success: true,
        data: meta.userData ?? null,
        durationMs: metaResult.durationMs,
    };
}

export async function assetsUpdateUserData(params: Record<string, unknown>): Promise<AssetExtraResult> {
    const url = params.url as string;
    if (!url || typeof url !== 'string') throw new Error('Required parameter "url" is missing or not a string.');
    const dataPath = params.dataPath as string;
    if (!dataPath || typeof dataPath !== 'string') throw new Error('Required parameter "dataPath" is missing or not a string.');
    const value = params.value;

    const metaResult = await assetDbRequest('query-asset-meta', url);
    if (!metaResult.success) {
        return metaResult;
    }

    const meta = { ...((metaResult.data ?? {}) as Record<string, unknown>) };
    const uuid = meta.uuid as string | undefined;
    if (!uuid) {
        return { success: false, error: `Could not resolve asset UUID for ${url}`, durationMs: metaResult.durationMs };
    }

    const nextUserData = {
        ...(((meta.userData as Record<string, unknown> | undefined) ?? {})),
    };
    setNestedValue(nextUserData, dataPath, value);
    meta.userData = nextUserData;

    const saveResult = await assetDbMutate('save-asset-meta', uuid, JSON.stringify(meta));
    if (!saveResult.success) {
        return saveResult;
    }

    return {
        success: true,
        data: nextUserData,
        durationMs: metaResult.durationMs + saveResult.durationMs,
    };
}

export async function assetsUpdateDefaultUserData(params: Record<string, unknown>): Promise<AssetExtraResult> {
    const handler = params.handler as string;
    if (!handler || typeof handler !== 'string') throw new Error('Required parameter "handler" is missing or not a string.');
    const dataPath = params.dataPath as string;
    if (!dataPath || typeof dataPath !== 'string') throw new Error('Required parameter "dataPath" is missing or not a string.');
    const value = params.value;

    const result = await assetDbMutate('update-default-user-data', handler, dataPath, value);
    if (!result.success) {
        return result;
    }
    return {
        success: true,
        data: {
            handler,
            dataPath,
            value,
            acknowledged: result.data ?? null,
        },
        durationMs: result.durationMs,
    };
}
