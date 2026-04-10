declare const Editor: {
    Message: {
        request(module: string, method: string, ...args: unknown[]): Promise<unknown>;
    };
};

interface PlayModeControlResult {
    success: boolean;
    action: 'play' | 'stop';
    message: string;
}

export async function playModeControl(params: Record<string, unknown>): Promise<PlayModeControlResult> {
    const action = params.action as string;
    if (action !== 'play' && action !== 'stop') {
        throw new Error(`Invalid action: "${action}". Must be "play" or "stop".`);
    }

    const shouldPlay = action === 'play';

    try {
        await Editor.Message.request('scene', 'editor-preview-set-play', shouldPlay);
        return {
            success: true,
            action,
            message: shouldPlay ? 'Play mode started' : 'Play mode stopped',
        };
    } catch (err: any) {
        const errMsg = err?.message || String(err);
        return {
            success: false,
            action,
            message: `Failed to ${action}: ${errMsg}`,
        };
    }
}