import { executeSceneMethod, SceneMethodResult } from './scene-method-helper';

declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

interface ScenePrefabResult extends SceneMethodResult {
    data?: unknown;
}

const REQUEST_TIMEOUT = 30000;

async function getNodeUuid(path: string, startTime: number): Promise<{ uuid: string } | ScenePrefabResult> {
    const uuidResult = await executeSceneMethod('getNodeUuid', { path });
    if (!uuidResult.success) {
        return { success: false, error: uuidResult.error, durationMs: Date.now() - startTime } as ScenePrefabResult;
    }
    const uuid = (uuidResult.result as any)?.uuid;
    if (!uuid) {
        return { success: false, error: `Could not get UUID for node: ${path}`, durationMs: Date.now() - startTime } as ScenePrefabResult;
    }
    return { uuid };
}

function isError(result: { uuid: string } | ScenePrefabResult): result is ScenePrefabResult {
    return 'success' in result && !result.success;
}

export async function sceneQueryPrefabInfo(params: Record<string, unknown>): Promise<ScenePrefabResult> {
    const path = params.path as string;
    if (!path) throw new Error('Required parameter "path" is missing.');
    return executeSceneMethod('queryPrefabInfo', { path });
}

export async function sceneCreatePrefab(params: Record<string, unknown>): Promise<ScenePrefabResult> {
    const nodePath = params.nodePath as string;
    if (!nodePath) throw new Error('Required parameter "nodePath" is missing.');
    const savePath = params.savePath as string;
    if (!savePath) throw new Error('Required parameter "savePath" is missing.');

    const startTime = Date.now();
    const uuidOrErr = await getNodeUuid(nodePath, startTime);
    if (isError(uuidOrErr)) return uuidOrErr;

    try {
        const timeoutPromise = new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), REQUEST_TIMEOUT));
        const raw = await Promise.race([
            Editor.Message.request('scene', 'create-prefab', uuidOrErr.uuid, savePath),
            timeoutPromise,
        ]);
        return { success: true, data: raw ?? null, durationMs: Date.now() - startTime };
    } catch (err: any) {
        return { success: false, error: err.message || String(err), durationMs: Date.now() - startTime };
    }
}

export async function sceneApplyPrefab(params: Record<string, unknown>): Promise<ScenePrefabResult> {
    const path = params.path as string;
    if (!path) throw new Error('Required parameter "path" is missing.');
    return executeSceneMethod('applyPrefab', { path });
}

export async function sceneRevertPrefab(params: Record<string, unknown>): Promise<ScenePrefabResult> {
    const path = params.path as string;
    if (!path) throw new Error('Required parameter "path" is missing.');
    return executeSceneMethod('revertPrefab', { path });
}

export async function sceneUnpackPrefab(params: Record<string, unknown>): Promise<ScenePrefabResult> {
    const path = params.path as string;
    if (!path) throw new Error('Required parameter "path" is missing.');
    return executeSceneMethod('unpackPrefab', {
        path,
        recursive: params.recursive === true,
    });
}
