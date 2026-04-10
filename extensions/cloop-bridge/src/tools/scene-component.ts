import { executeSceneMethod, SceneMethodResult } from './scene-method-helper';

export async function sceneQueryComponent(params: Record<string, unknown>): Promise<SceneMethodResult> {
    const path = params.path as string;
    if (!path) throw new Error('Required parameter "path" is missing.');
    const componentType = params.componentType as string;
    if (!componentType) throw new Error('Required parameter "componentType" is missing.');
    return executeSceneMethod('queryComponent', {
        path,
        componentType,
        index: params.index,
    });
}

export async function sceneAddComponent(params: Record<string, unknown>): Promise<SceneMethodResult> {
    const path = params.path as string;
    if (!path) throw new Error('Required parameter "path" is missing.');
    const componentType = params.componentType as string;
    if (!componentType) throw new Error('Required parameter "componentType" is missing.');
    return executeSceneMethod('addComponent', { path, componentType });
}

export async function sceneRemoveComponent(params: Record<string, unknown>): Promise<SceneMethodResult> {
    const path = params.path as string;
    if (!path) throw new Error('Required parameter "path" is missing.');
    const componentType = params.componentType as string;
    if (!componentType) throw new Error('Required parameter "componentType" is missing.');
    return executeSceneMethod('removeComponent', {
        path,
        componentType,
        index: params.index,
    });
}

export async function sceneUpdateComponent(params: Record<string, unknown>): Promise<SceneMethodResult> {
    const path = params.path as string;
    if (!path) throw new Error('Required parameter "path" is missing.');
    const componentType = params.componentType as string;
    if (!componentType) throw new Error('Required parameter "componentType" is missing.');
    const properties = params.properties as Record<string, unknown>;
    if (!properties || typeof properties !== 'object') throw new Error('Required parameter "properties" is missing or not an object.');
    return executeSceneMethod('updateComponent', {
        path,
        componentType,
        index: params.index,
        properties,
    });
}

export async function sceneListComponentTypes(_params: Record<string, unknown>): Promise<SceneMethodResult> {
    return executeSceneMethod('listComponentTypes', {});
}