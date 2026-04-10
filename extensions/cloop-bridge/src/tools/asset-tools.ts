declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

interface AssetResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

async function assetDbRequest(method: string, key: string, value: string): Promise<AssetResult> {
    if (!value || typeof value !== 'string') {
        throw new Error(`Required parameter "${key}" is missing or not a string.`);
    }
    const startTime = Date.now();
    try {
        const raw = await Editor.Message.request('asset-db', method, value);
        const durationMs = Date.now() - startTime;
        if (raw === undefined || raw === null || raw === '') {
            return { success: false, error: `Not found: ${value}`, durationMs };
        }
        return { success: true, data: raw, durationMs };
    } catch (err: any) {
        return { success: false, error: err.message || String(err), durationMs: Date.now() - startTime };
    }
}

export async function assetQueryMeta(params: Record<string, unknown>): Promise<AssetResult> {
    return assetDbRequest('query-asset-meta', 'url', params.url as string);
}

export async function assetQueryUuid(params: Record<string, unknown>): Promise<AssetResult> {
    return assetDbRequest('query-uuid', 'url', params.url as string);
}

export async function assetQueryPath(params: Record<string, unknown>): Promise<AssetResult> {
    return assetDbRequest('query-path', 'url', params.url as string);
}