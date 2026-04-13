import { executeSceneMethod, SceneMethodResult } from './scene-method-helper';

declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

function isAssetUuid(value: unknown): boolean {
    if (typeof value !== 'string') return false;
    return /^[0-9a-f]{8}-[0-9a-f]{4}/i.test(value) || /^[0-9a-f-]+@[0-9a-f]+$/i.test(value);
}

async function executeSceneCode(code: string): Promise<{ success: boolean; result?: string; error?: string }> {
    const raw = await Editor.Message.request('scene', 'execute-scene-script', {
        name: 'cloop-bridge',
        method: 'executeCode',
        args: [code],
    });
    return raw as { success: boolean; result?: string; error?: string };
}

function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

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

    // UUID文字列（アセット参照）を通常プロパティから分離
    const normalProps: Record<string, unknown> = {};
    const assetRefProps: Record<string, string> = {};
    for (const [key, value] of Object.entries(properties)) {
        if (isAssetUuid(value)) {
            assetRefProps[key] = value as string;
        } else {
            normalProps[key] = value;
        }
    }

    const startTime = Date.now();

    // 通常プロパティを処理（既存のscene.ts updateComponent経由）
    let result: SceneMethodResult;
    if (Object.keys(normalProps).length > 0) {
        result = await executeSceneMethod('updateComponent', {
            path,
            componentType,
            index: params.index,
            properties: normalProps,
        });
        if (!result.success) return result;
    } else {
        result = { success: true, durationMs: 0 };
    }

    // アセット参照プロパティを executeCode + polling で設定
    if (Object.keys(assetRefProps).length > 0) {
        const taskId = `_cloop_comp_${Date.now()}`;
        // エスケープ: パス内の特殊文字
        const escapedPath = path.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        const escapedType = componentType.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        const indexExpr = params.index !== undefined && params.index !== null ? `${params.index}` : 'null';

        // 全アセット参照をまとめてロード・代入するコードを生成
        const assignments = Object.entries(assetRefProps).map(([key, uuid]) => {
            const escapedKey = key.replace(/'/g, "\\'");
            const escapedUuid = uuid.replace(/'/g, "\\'");
            return `{ key: '${escapedKey}', uuid: '${escapedUuid}' }`;
        });

        const loadCode = `
            var cc = globalThis.cc;
            var cce = globalThis.cce;
            var root = cce.Scene.rootNode;
            globalThis.${taskId} = { status: 'loading' };

            // findNodeByPath
            function findNode(path) {
                if (!root) return null;
                if (!path || path === '/') return root;
                var segs = path.split('/').filter(Boolean);
                var node = root;
                for (var s of segs) {
                    var found = node.children.find(function(c) { return c.name === s; });
                    if (!found) return null;
                    node = found;
                }
                return node;
            }

            var node = findNode('${escapedPath}');
            if (!node) {
                globalThis.${taskId} = { status: 'error', error: 'Node not found: ${escapedPath}' };
                return { started: false };
            }

            var comps = node._components || [];
            var comp = null;
            var idx = ${indexExpr};
            if (idx !== null) {
                comp = comps[idx];
            } else {
                for (var c of comps) {
                    var cn = cc.js.getClassName(c) || '';
                    if (cn === '${escapedType}' || cn.replace(/^cc\\./, '').replace(/Component$/, '') === '${escapedType}'.replace(/^cc\\./, '').replace(/Component$/, '')) {
                        comp = c;
                        break;
                    }
                }
            }

            if (!comp) {
                globalThis.${taskId} = { status: 'error', error: 'Component not found' };
                return { started: false };
            }

            var refs = [${assignments.join(', ')}];
            var pending = refs.length;
            var errors = [];

            for (var ref of refs) {
                (function(r) {
                    cc.assetManager.loadAny(r.uuid, function(err, asset) {
                        if (err) {
                            errors.push(r.key + ': ' + (err.message || String(err)));
                        } else {
                            comp[r.key] = asset;
                        }
                        pending--;
                        if (pending <= 0) {
                            cce.Engine.repaintInEditMode();
                            if (errors.length > 0) {
                                globalThis.${taskId} = { status: 'error', error: errors.join('; ') };
                            } else {
                                globalThis.${taskId} = { status: 'done' };
                            }
                        }
                    });
                })(ref);
            }
            return { started: true, count: refs.length };
        `;

        const loadResp = await executeSceneCode(loadCode);
        if (!loadResp.success) {
            return { success: false, error: `Failed to start asset load: ${loadResp.error}`, durationMs: Date.now() - startTime };
        }

        // ポーリング（200ms間隔、最大10秒）
        const POLL_INTERVAL = 200;
        const POLL_TIMEOUT = 10000;
        const pollStart = Date.now();

        while (Date.now() - pollStart < POLL_TIMEOUT) {
            await sleep(POLL_INTERVAL);
            const pollResp = await executeSceneCode(`return globalThis.${taskId} || { status: 'unknown' };`);
            if (!pollResp.success) continue;

            const status = JSON.parse(pollResp.result || '{}');
            if (status.status === 'done') {
                await executeSceneCode(`delete globalThis.${taskId}; return { cleaned: true };`);
                break;
            } else if (status.status === 'error') {
                await executeSceneCode(`delete globalThis.${taskId}; return { cleaned: true };`);
                return { success: false, error: `Asset ref update failed: ${status.error}`, durationMs: Date.now() - startTime };
            }
        }
    }

    // 最終状態を返す
    const finalResult = await executeSceneMethod('queryComponent', {
        path,
        componentType,
        index: params.index,
    });
    if (finalResult.success) {
        const finalData = Array.isArray(finalResult.result) ? finalResult.result[0] : finalResult.result;
        return {
            success: true,
            result: {
                updated: Object.keys(properties),
                component: finalData,
            },
            durationMs: Date.now() - startTime,
        };
    }

    return { success: true, result: { updated: Object.keys(properties) }, durationMs: Date.now() - startTime };
}

export async function sceneListComponentTypes(_params: Record<string, unknown>): Promise<SceneMethodResult> {
    return executeSceneMethod('listComponentTypes', {});
}