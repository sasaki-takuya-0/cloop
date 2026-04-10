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

function serializeComponentProperty(value: any, cc: any): any {
    if (value === null || value === undefined) return value;
    if (typeof value !== 'object') return value;
    if (value instanceof cc.Vec3 || value.constructor?.name === 'Vec3') {
        return { x: value.x, y: value.y, z: value.z };
    }
    if (value instanceof cc.Vec2 || value.constructor?.name === 'Vec2') {
        return { x: value.x, y: value.y };
    }
    if (value instanceof cc.Color || value.constructor?.name === 'Color') {
        return { r: value.r, g: value.g, b: value.b, a: value.a };
    }
    if (value instanceof cc.Size || value.constructor?.name === 'Size') {
        return { width: value.width, height: value.height };
    }
    if (value instanceof cc.Rect || value.constructor?.name === 'Rect') {
        return { x: value.x, y: value.y, width: value.width, height: value.height };
    }
    // Asset reference
    if (value._uuid) {
        const className = cc?.js?.getClassName?.(value) ?? value?.constructor?.name ?? 'Asset';
        return { __type__: 'asset', uuid: value._uuid, type: className };
    }
    // Node reference
    if (value instanceof cc.Node) {
        return { __type__: 'node', uuid: value.uuid, name: value.name };
    }
    if (Array.isArray(value)) {
        return value.map((v: any) => serializeComponentProperty(v, cc));
    }
    return String(value);
}

function serializeComponent(comp: any, cc: any): any {
    const className = cc?.js?.getClassName?.(comp) ?? comp?.constructor?.name ?? 'Unknown';
    const result: any = {
        type: className,
        uuid: comp.uuid ?? comp._id ?? null,
        enabled: comp.enabled ?? null,
        properties: {} as Record<string, any>,
    };

    const skipKeys = new Set(['node', 'uuid', '_id', '__prefab', '_objFlags', '_enabled', 'enabled',
        '__editorExtras__', '_name', '_components', '_children', '_parent', '_active',
        '_prefab', '_lpos', '_lrot', '_lscale', '_layer', '_euler']);

    const proto = Object.getPrototypeOf(comp);
    const descriptors = Object.getOwnPropertyDescriptors(proto);
    const propertyKeys: string[] = [];

    // Collect getter properties from prototype (public API)
    for (const key of Object.keys(descriptors)) {
        if (key.startsWith('_') || skipKeys.has(key)) continue;
        if (descriptors[key].get) {
            propertyKeys.push(key);
        }
    }

    // Collect own enumerable properties
    for (const key of Object.keys(comp)) {
        if (key.startsWith('_') || skipKeys.has(key)) continue;
        if (!propertyKeys.includes(key)) {
            propertyKeys.push(key);
        }
    }

    for (const key of propertyKeys) {
        try {
            const val = comp[key];
            if (typeof val === 'function') continue;
            result.properties[key] = serializeComponentProperty(val, cc);
        } catch {
            result.properties[key] = '<error reading property>';
        }
    }

    return result;
}

function normalizeComponentTypeName(name: string): string {
    return name.replace(/^cc\./, '').replace(/Component$/, '');
}

function matchesComponentType(comp: any, requestedType: string, cc: any): boolean {
    const className = cc?.js?.getClassName?.(comp) ?? comp?.constructor?.name ?? '';
    if (className === requestedType) return true;

    const requested = normalizeComponentTypeName(requestedType);
    const normalizedClassName = normalizeComponentTypeName(className);
    const constructorName = normalizeComponentTypeName(comp?.constructor?.name ?? '');

    return requested === normalizedClassName || requested === constructorName;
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

function getPrefabState(path: string): { cce: any; NodeMgr: any; node: any } | { success: false; error: string } {
    const cce = (globalThis as any).cce;
    const NodeMgr = cce?.Node;
    if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };
    if (!NodeMgr) return { success: false, error: 'EditorExtends.Node not available' };

    const node = findNodeByPath(path);
    if (!node) return { success: false, error: `Node not found: ${path}` };
    if (!node._prefab?.instance) return { success: false, error: `Node is not a prefab instance: ${path}` };

    return { cce, NodeMgr, node };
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

    queryComponent(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const cc = (globalThis as any).cc;
        const cce = (globalThis as any).cce;
        if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };

        const node = findNodeByPath(params.path);
        if (!node) return { success: false, error: `Node not found: ${params.path}` };

        const comps = node._components || [];
        if (params.index !== undefined && params.index !== null) {
            const comp = comps[params.index];
            if (!comp) return { success: false, error: `Component at index ${params.index} not found` };
            return { success: true, result: serializeComponent(comp, cc) };
        }

        const matching = comps.filter((c: any) => matchesComponentType(c, params.componentType, cc));

        if (matching.length === 0) {
            return { success: false, error: `Component "${params.componentType}" not found on node "${params.path}"` };
        }

        return { success: true, result: matching.map((c: any) => serializeComponent(c, cc)) };
    },

    addComponent(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const cc = (globalThis as any).cc;
        const cce = (globalThis as any).cce;
        if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };

        const node = findNodeByPath(params.path);
        if (!node) return { success: false, error: `Node not found: ${params.path}` };

        let cls = cc.js.getClassByName(params.componentType);
        if (!cls) {
            // Try without 'cc.' prefix
            const shortName = params.componentType.replace(/^cc\./, '');
            cls = cc[shortName];
        }
        if (!cls) return { success: false, error: `Component type not found: ${params.componentType}` };

        const comp = node.addComponent(cls);
        if (!comp) return { success: false, error: `Failed to add component: ${params.componentType}` };

        cce?.Engine?.repaintInEditMode?.();
        return { success: true, result: serializeComponent(comp, cc) };
    },

    removeComponent(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const cc = (globalThis as any).cc;
        const cce = (globalThis as any).cce;
        if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };

        const node = findNodeByPath(params.path);
        if (!node) return { success: false, error: `Node not found: ${params.path}` };

        const comps = node._components || [];
        let comp: any = null;

        if (params.index !== undefined && params.index !== null) {
            comp = comps[params.index];
        } else {
            comp = comps.find((c: any) => matchesComponentType(c, params.componentType, cc));
        }

        if (!comp) return { success: false, error: `Component "${params.componentType}" not found on node "${params.path}"` };

        const typeName = cc?.js?.getClassName?.(comp) ?? comp?.constructor?.name ?? 'Unknown';
        comp.destroy();
        cce?.Engine?.repaintInEditMode?.();

        return { success: true, result: { removed: typeName, path: params.path } };
    },

    updateComponent(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const cc = (globalThis as any).cc;
        const cce = (globalThis as any).cce;
        if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };

        const node = findNodeByPath(params.path);
        if (!node) return { success: false, error: `Node not found: ${params.path}` };

        const comps = node._components || [];
        let comp: any = null;

        if (params.index !== undefined && params.index !== null) {
            comp = comps[params.index];
        } else {
            comp = comps.find((c: any) => matchesComponentType(c, params.componentType, cc));
        }

        if (!comp) return { success: false, error: `Component "${params.componentType}" not found on node "${params.path}"` };

        const properties = params.properties || {};
        const updated: string[] = [];

        for (const [key, value] of Object.entries(properties)) {
            try {
                // Convert special types
                if (value && typeof value === 'object' && !Array.isArray(value)) {
                    const obj = value as any;
                    if ('x' in obj && 'y' in obj && 'z' in obj) {
                        comp[key] = new cc.Vec3(obj.x, obj.y, obj.z);
                        updated.push(key);
                        continue;
                    }
                    if ('x' in obj && 'y' in obj && !('z' in obj) && !('width' in obj)) {
                        comp[key] = new cc.Vec2(obj.x, obj.y);
                        updated.push(key);
                        continue;
                    }
                    if ('r' in obj && 'g' in obj && 'b' in obj) {
                        comp[key] = new cc.Color(obj.r, obj.g, obj.b, obj.a ?? 255);
                        updated.push(key);
                        continue;
                    }
                    if ('width' in obj && 'height' in obj && !('x' in obj)) {
                        comp[key] = new cc.Size(obj.width, obj.height);
                        updated.push(key);
                        continue;
                    }
                }
                comp[key] = value;
                updated.push(key);
            } catch (e: any) {
                return { success: false, error: `Failed to set property "${key}": ${e.message || String(e)}` };
            }
        }

        cce?.Engine?.repaintInEditMode?.();
        return { success: true, result: { updated, component: serializeComponent(comp, cc) } };
    },

    listComponentTypes(_paramsJson: string): unknown {
        const cc = (globalThis as any).cc;
        if (!cc?.js) return { success: false, error: 'cc.js not available' };

        const types: string[] = [];
        const classNames = cc.js._registeredClassNames || {};
        const ComponentBase = cc.Component;

        for (const [name, cls] of Object.entries(classNames)) {
            try {
                if (cls && ComponentBase && (cls as any).prototype instanceof ComponentBase) {
                    types.push(name);
                }
            } catch {
                // skip
            }
        }

        types.sort();
        return { success: true, result: { types, count: types.length } };
    },

    queryPrefabInfo(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const cc = (globalThis as any).cc;
        const cce = (globalThis as any).cce;
        if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };

        const node = findNodeByPath(params.path);
        if (!node) return { success: false, error: `Node not found: ${params.path}` };

        const prefab = node._prefab;
        if (!prefab) return { success: true, result: { isPrefab: false, path: params.path } };

        return {
            success: true,
            result: {
                isPrefab: true,
                path: params.path,
                fileId: prefab.fileId ?? null,
                assetUuid: prefab.asset?._uuid ?? null,
                rootUuid: prefab.root?.uuid ?? null,
                instance: prefab.instance ? true : false,
            },
        };
    },

    async applyPrefab(paramsJson: string): Promise<unknown> {
        const params = JSON.parse(paramsJson);
        const state = getPrefabState(params.path);
        if (!('cce' in state)) return state;

        const { cce, NodeMgr, node } = state;
        const ok = await cce.Prefab.applyPrefab(node.uuid);
        if (!ok) return { success: false, error: `Failed to apply prefab instance: ${params.path}` };

        cce?.Engine?.repaintInEditMode?.();
        return {
            success: true,
            result: {
                applied: true,
                path: params.path,
                node: serializeNode(node, false, false, NodeMgr),
            },
        };
    },

    async revertPrefab(paramsJson: string): Promise<unknown> {
        const params = JSON.parse(paramsJson);
        const state = getPrefabState(params.path);
        if (!('cce' in state)) return state;

        const { cce, NodeMgr, node } = state;
        const ok = await cce.Prefab.revertPrefab(node);
        if (!ok) return { success: false, error: `Failed to revert prefab instance: ${params.path}` };

        cce?.Engine?.repaintInEditMode?.();
        return {
            success: true,
            result: {
                reverted: true,
                path: params.path,
                node: serializeNode(node, false, false, NodeMgr),
            },
        };
    },

    unpackPrefab(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const state = getPrefabState(params.path);
        if (!('cce' in state)) return state;

        const { cce, NodeMgr, node } = state;
        const recursive = params.recursive === true;
        const ok = cce.Prefab.unWrapPrefabInstance(node.uuid, recursive);
        if (!ok) return { success: false, error: `Failed to unpack prefab instance: ${params.path}` };

        cce?.Engine?.repaintInEditMode?.();
        return {
            success: true,
            result: {
                unpacked: true,
                recursive,
                path: params.path,
                node: serializeNode(node, true, false, NodeMgr),
            },
        };
    },

    getNodeUuid(paramsJson: string): unknown {
        const params = JSON.parse(paramsJson);
        const cce = (globalThis as any).cce;
        if (!cce?.Scene?.rootNode) return { success: false, error: 'No scene is currently open' };

        const node = findNodeByPath(params.path);
        if (!node) return { success: false, error: `Node not found: ${params.path}` };

        return { success: true, result: { uuid: node.uuid ?? node._id } };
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
