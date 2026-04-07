/**
 * Scene script — runs in the scene process (edit mode).
 * Called via Editor.Message.request('scene', 'execute-scene-script', ...).
 * Has access to the scene graph without requiring play mode.
 */

export function load() {}
export function unload() {}

export const methods = {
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