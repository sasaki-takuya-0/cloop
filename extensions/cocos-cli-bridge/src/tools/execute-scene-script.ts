declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

interface ExecuteSceneScriptResult {
    success: boolean;
    result: string | null;
    logs: string[];
    error: string | null;
    durationMs: number;
}

export async function executeSceneScript(params: Record<string, unknown>): Promise<ExecuteSceneScriptResult> {
    const code = params.code as string;
    if (!code || typeof code !== 'string') {
        throw new Error('Required parameter "code" is missing or not a string.');
    }

    const startTime = Date.now();

    try {
        const raw = await Editor.Message.request('scene', 'execute-scene-script', {
            name: 'cocos-cli-bridge',
            method: 'executeCode',
            args: [code],
        });

        const durationMs = Date.now() - startTime;
        const result = raw as { success: boolean; result: string | null; logs: string[]; error: string | null };

        return {
            success: result.success,
            result: result.result,
            logs: result.logs || [],
            error: result.error,
            durationMs,
        };
    } catch (err: any) {
        const durationMs = Date.now() - startTime;
        return {
            success: false,
            result: null,
            logs: [],
            error: err.message || String(err),
            durationMs,
        };
    }
}