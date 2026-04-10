declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
    Profile: {
        getConfig(module: string, key: string, scope?: string): Promise<unknown>;
        getProject(module: string, key: string): Promise<unknown>;
    };
};

interface ConfigResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

export async function configQuery(params: Record<string, unknown>): Promise<ConfigResult> {
    const key = params.key as string;
    if (!key || typeof key !== 'string') throw new Error('Required parameter "key" is missing or not a string.');
    const scope = (params.scope as string) || 'project';

    const startTime = Date.now();
    try {
        let raw: unknown;
        if (scope === 'project') {
            raw = await Editor.Profile.getProject('project', key);
        } else {
            raw = await Editor.Profile.getConfig(scope, key);
        }

        const durationMs = Date.now() - startTime;
        if (raw === undefined || raw === null) {
            return { success: false, error: `Config not found: ${key} (scope: ${scope})`, durationMs };
        }
        return { success: true, data: raw, durationMs };
    } catch (err: any) {
        return { success: false, error: err.message || String(err), durationMs: Date.now() - startTime };
    }
}
