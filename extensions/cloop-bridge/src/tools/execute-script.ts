interface ExecuteScriptResult {
    success: boolean;
    result: string | null;
    logs: string[];
    error: string | null;
    durationMs: number;
}

type WebContentsGetter = () => any | null;

function buildWrappedCode(userCode: string): string {
    return `(async () => {
    const __logs = [];
    const __origLog = console.log;
    console.log = (...args) => { __logs.push(args.map(String).join(' ')); __origLog(...args); };
    try {
        const __result = await (async () => { ${userCode} })();
        console.log = __origLog;
        return { success: true, result: JSON.stringify(__result), logs: __logs, error: null };
    } catch (e) {
        console.log = __origLog;
        return { success: false, result: null, logs: __logs, error: e.message || String(e) };
    }
})()`;
}

export function createExecuteScript(getPreviewWebContents: WebContentsGetter) {
    return async (params: Record<string, unknown>): Promise<ExecuteScriptResult> => {
        const code = params.code as string;
        if (!code || typeof code !== 'string') {
            throw new Error('Required parameter "code" is missing or not a string.');
        }

        const timeout = (params.timeout as number) || 30000;

        const wc = getPreviewWebContents();
        if (!wc) {
            throw new Error(
                'Preview webContents not found. Start play mode first (play-mode-control action=play), then retry.'
            );
        }

        const wrappedCode = buildWrappedCode(code);
        const startTime = Date.now();

        const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error(`Script execution timed out after ${timeout}ms`)), timeout);
        });

        try {
            if (wc.isDestroyed()) {
                throw new Error('Preview webContents was destroyed before script execution.');
            }
            const raw = await Promise.race([
                wc.executeJavaScript(wrappedCode),
                timeoutPromise,
            ]);

            const durationMs = Date.now() - startTime;
            if (raw == null || typeof raw !== 'object') {
                return { success: false, result: null, logs: [], error: `Unexpected result: ${String(raw)}`, durationMs };
            }
            return { ...raw, durationMs };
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
    };
}