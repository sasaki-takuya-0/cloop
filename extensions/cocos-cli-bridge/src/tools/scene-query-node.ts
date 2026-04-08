declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

interface SceneQueryNodeResult {
    success: boolean;
    result?: unknown;
    error?: string;
    durationMs: number;
}

export async function sceneQueryNode(params: Record<string, unknown>): Promise<SceneQueryNodeResult> {
    const path = (params.path as string) ?? '/';
    const queryChildren = params.queryChildren !== false;
    const queryComponents = params.queryComponents === true;

    const paramsJson = JSON.stringify({ path, queryChildren, queryComponents });
    const startTime = Date.now();

    try {
        const raw = await Editor.Message.request('scene', 'execute-scene-script', {
            name: 'cocos-cli-bridge',
            method: 'queryNode',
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