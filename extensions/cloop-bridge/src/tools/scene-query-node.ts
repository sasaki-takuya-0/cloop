import { executeSceneMethod, SceneMethodResult } from './scene-method-helper';

export async function sceneQueryNode(params: Record<string, unknown>): Promise<SceneMethodResult> {
    const path = (params.path as string) ?? '/';
    const queryChildren = params.queryChildren !== false;
    const queryComponents = params.queryComponents === true;
    return executeSceneMethod('queryNode', { path, queryChildren, queryComponents });
}