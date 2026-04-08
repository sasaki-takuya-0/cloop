/**
 * Scene script — runs in the scene process (edit mode).
 * Called via Editor.Message.request('scene', 'execute-scene-script', ...).
 * Has access to the scene graph without requiring play mode.
 */

export function load() {}
export function unload() {}

function serializeVec3(v: any): { x: number; y: number; z: number } | null {
    if (!v) return null;
    return { x: v.x ?? 0, y: v.y ?? 0, z: v.z ?? 0 };
}

function serializeNode(node: any, queryChildren: boolean, queryComponents: boolean, NodeMgr: any): any {
    const cc = (globalThis as any).cc;

    const info: any = {
        uuid: node.uuid ?? node._id ?? null,
        name: node.name ?? null,
        path: NodeMgr?.getNodePath?.(node) ?? null,
        active: node.active ?? null,
        position: serializeVec3(node.position),
        rotation: node.eulerAngles ? serializeVec3(node.eulerAngles) : serializeVec3(node.rotation),
        scale: serializeVec3(node.scale),
        layer: node.layer ?? null,
    };

    if (queryComponents && node._components) {
        info.components = node._components.map((comp: any) => {
            const className = cc?.js?.getClassName?.(comp) ?? comp?.constructor?.name ?? 'Unknown';
            return { type: className, uuid: comp.uuid ?? comp._id ?? null, enabled: comp.enabled ?? null };
        });
    }

    if (queryChildren && node.children) {
        info.children = node.children.map((child: any) =>
            serializeNode(child, queryChildren, queryComponents, NodeMgr)
        );
    }

    return info;
}

export function findNodeByPath(path: string): any | null {
    const rootNode = (globalThis as any).cce?.Scene?.rootNode;
    if (!rootNode) return null;
    if (!path || path === '/') return rootNode;
    const segments = path.split('/').filter(Boolean);
    let node = rootNode;
    for (const seg of segments) {
        const found = node.children?.find((c: any) => c.name === seg);
        if (!found) return null;
        node = found;
    }
    return node;
}

export const methods = {
    queryNode(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const path = params.path as string;
        const queryChildren = params.queryChildren !== false;
        const queryComponents = params.queryComponents === true;

        const NodeMgr = (globalThis as any).cce?.Node;
        if (!NodeMgr) return { success: false, error: 'EditorExtends.Node not available' };

        if (!(globalThis as any).cce?.Scene?.rootNode) {
            return { success: false, error: 'No scene is currently open' };
        }

        const node = findNodeByPath(path);
        if (!node) return { success: false, error: `Node not found: ${path}` };

        return { success: true, result: serializeNode(node, queryChildren, queryComponents, NodeMgr) };
    },

    createNodeByType(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const cc = (globalThis as any).cc;
        const cce = (globalThis as any).cce;
        const NodeMgr = cce?.Node;
        if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };

        const parent = params.path ? findNodeByPath(params.path) : cce.Scene.rootNode;
        if (!parent) return { success: false, error: `Parent node not found: ${params.path}` };

        const newNode = new cc.Node(params.name || 'New Node');
        if (params.position) newNode.setPosition(params.position.x, params.position.y, params.position.z);
        parent.addChild(newNode);

        return { success: true, result: serializeNode(newNode, false, false, NodeMgr) };
    },

    createNodeByAsset(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const cc = (globalThis as any).cc;
        const cce = (globalThis as any).cce;
        const NodeMgr = cce?.Node;
        if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };

        const parent = params.path ? findNodeByPath(params.path) : cce.Scene.rootNode;
        if (!parent) return { success: false, error: `Parent node not found: ${params.path}` };

        const asset = cc.assetManager?.assets?.get?.(params.assetUuid);
        if (!asset) return { success: false, error: `Asset not loaded or not found: ${params.assetUuid}` };

        const newNode = cc.instantiate(asset);
        if (!newNode) return { success: false, error: 'Failed to instantiate asset' };

        if (params.name) newNode.name = params.name;
        if (params.position) newNode.setPosition(params.position.x, params.position.y, params.position.z);
        parent.addChild(newNode);

        return { success: true, result: serializeNode(newNode, false, false, NodeMgr) };
    },

    updateNode(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const cce = (globalThis as any).cce;
        const NodeMgr = cce?.Node;
        if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };

        const node = findNodeByPath(params.path);
        if (!node) return { success: false, error: `Node not found: ${params.path}` };

        if (params.name !== undefined) node.name = params.name;
        if (params.active !== undefined) node.active = params.active;
        if (params.position) node.setPosition(params.position.x, params.position.y, params.position.z);
        if (params.rotation) node.setRotationFromEuler(params.rotation.x, params.rotation.y, params.rotation.z);
        if (params.scale) node.setScale(params.scale.x, params.scale.y, params.scale.z);
        if (params.layer !== undefined) node.layer = params.layer;

        cce?.Engine?.repaintInEditMode?.();

        return { success: true, result: serializeNode(node, false, false, NodeMgr) };
    },

    deleteNode(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const cce = (globalThis as any).cce;
        if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };

        const node = findNodeByPath(params.path);
        if (!node) return { success: false, error: `Node not found: ${params.path}` };

        const name = node.name;
        node.removeFromParent();
        node.destroy();

        return { success: true, result: { deleted: params.path, name } };
    },

    executeCode(code: string): unknown {
        const logs: string[] = [];
        const origLog = console.log;
        console.log = (...args: any[]) => {
            logs.push(args.map(String).join(' '));
            origLog(...args);
        };
        try {
            const fn = new Function('cce', code);
            const result = fn.call(null, (globalThis as any).cce);
            console.log = origLog;
            return { success: true, result: JSON.stringify(result), logs, error: null };
        } catch (e: any) {
            console.log = origLog;
            return { success: false, result: null, logs, error: e.message || String(e) };
        }
    },
};