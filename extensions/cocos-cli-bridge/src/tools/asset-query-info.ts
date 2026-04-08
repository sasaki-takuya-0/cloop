declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

interface AssetQueryInfoResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

export async function assetQueryInfo(params: Record<string, unknown>): Promise<AssetQueryInfoResult> {
    const url = params.url as string;
    if (!url || typeof url !== 'string') {
        throw new Error('Required parameter "url" is missing or not a string.');
    }

    const startTime = Date.now();

    try {
        const raw = await Editor.Message.request('asset-db', 'query-asset-info', url);
        const durationMs = Date.now() - startTime;

        if (!raw) {
            return {
                success: false,
                error: `Asset not found: ${url}`,
                durationMs,
            };
        }

        return {
            success: true,
            data: raw,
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