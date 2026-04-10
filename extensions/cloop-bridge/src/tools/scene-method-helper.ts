declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

export interface SceneMethodResult {
    success: boolean;
    result?: unknown;
    error?: string;
    durationMs: number;
}

export async function executeSceneMethod(method: string, params: Record<string, unknown>): Promise<SceneMethodResult> {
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