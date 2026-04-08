import { execSync, spawn } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

export const COCOS_CREATOR_PROCESS_NAME = 'CocosCreator';

/**
 * Find the PID of the Cocos Creator process running a specific project
 * by inspecting command-line arguments.
 */
export function findCocosCreatorPid(projectPath: string): number | null {
    try {
        const output = execSync(
            `pgrep -f "${COCOS_CREATOR_PROCESS_NAME}.*--project"`,
            { stdio: 'pipe', timeout: 3000 },
        ).toString().trim();
        const pids = output.split('\n').filter(Boolean);

        for (const pidStr of pids) {
            const pid = parseInt(pidStr, 10);
            try {
                const args = execSync(`ps -p ${pid} -o args=`, { stdio: 'pipe', timeout: 3000 }).toString();
                const match = args.match(/--project\s+(\S+)/);
                if (match) {
                    const normalizedArg = match[1].replace(/\/+$/, '');
                    const normalizedInput = projectPath.replace(/\/+$/, '');
                    if (normalizedArg === normalizedInput) return pid;
                }
            } catch { /* skip */ }
        }
    } catch { /* no process found */ }
    return null;
}

/**
 * Check if Cocos Creator is running for a specific project.
 */
export function isCocosCreatorRunning(projectPath: string): boolean {
    return findCocosCreatorPid(projectPath) !== null;
}

/**
 * Detect the Cocos Creator editor application path from project's package.json.
 */
export function detectEditorPath(projectPath: string): string | null {
    try {
        const packageJsonPath = join(projectPath, 'package.json');
        if (!existsSync(packageJsonPath)) return null;

        const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
        const version = packageJson?.creator?.version;
        if (!version) return null;

        const editorPath = `/Applications/Cocos/Creator/${version}/CocosCreator.app`;
        if (!existsSync(editorPath)) return null;

        return editorPath;
    } catch {
        return null;
    }
}

export interface EditorLaunchResult {
    success: boolean;
    message: string;
    pid?: number;
}

/**
 * Launch Cocos Creator editor for a project.
 */
export function launchEditor(options: { projectPath: string; editorPath?: string }): EditorLaunchResult {
    const { projectPath, editorPath } = options;

    if (process.platform !== 'darwin') {
        return { success: false, message: 'launch-editor is currently supported on macOS only' };
    }

    // Check if already running
    const existingPid = findCocosCreatorPid(projectPath);
    if (existingPid) {
        // Focus the existing window via AppleScript (avoid circular import with focus-window)
        try {
            const script = `tell application "System Events"\nset proc to first process whose unix id is ${existingPid}\nset frontmost of proc to true\nend tell`;
            execSync(`osascript -e '${script.replace(/'/g, "'\\''")}'`, { stdio: 'pipe', timeout: 5000 });
        } catch { /* focus is best-effort */ }
        return {
            success: true,
            message: `Cocos Creator is already running for this project (PID: ${existingPid}). Window focused.`,
            pid: existingPid,
        };
    }

    // Resolve editor path
    const resolvedEditorPath = editorPath || detectEditorPath(projectPath);
    if (!resolvedEditorPath) {
        return {
            success: false,
            message: 'Could not detect Cocos Creator editor path. Specify --editor-path or ensure package.json has creator.version.',
        };
    }

    if (!existsSync(resolvedEditorPath)) {
        return {
            success: false,
            message: `Editor not found at: ${resolvedEditorPath}`,
        };
    }

    // Resolve the actual executable inside the .app bundle
    const executable = resolvedEditorPath.endsWith('.app')
        ? join(resolvedEditorPath, 'Contents', 'MacOS', 'CocosCreator')
        : resolvedEditorPath;

    if (!existsSync(executable)) {
        return {
            success: false,
            message: `Editor executable not found at: ${executable}`,
        };
    }

    // Launch as a detached process
    try {
        const child = spawn(executable, ['--nologin', '--project', projectPath], {
            detached: true,
            stdio: 'ignore',
        });
        child.unref();
    } catch (error: any) {
        return {
            success: false,
            message: `Failed to launch editor: ${error.message}`,
        };
    }

    // Poll for startup (max 10 seconds)
    const maxWait = 10000;
    const interval = 500;
    let elapsed = 0;
    while (elapsed < maxWait) {
        execSync(`sleep 0.5`);
        elapsed += interval;
        const pid = findCocosCreatorPid(projectPath);
        if (pid) {
            return {
                success: true,
                message: `Cocos Creator launched successfully (PID: ${pid})`,
                pid,
            };
        }
    }

    return {
        success: true,
        message: 'Cocos Creator launch command executed. Process may still be starting up.',
    };
}

export interface EditorCloseResult {
    success: boolean;
    message: string;
}

/**
 * Close Cocos Creator editor for a project.
 */
export function closeEditor(options: { projectPath: string; force?: boolean }): EditorCloseResult {
    const { projectPath, force = false } = options;

    if (process.platform !== 'darwin') {
        return { success: false, message: 'close-editor is currently supported on macOS only' };
    }

    const pid = findCocosCreatorPid(projectPath);
    if (!pid) {
        return {
            success: false,
            message: `No Cocos Creator process found for project: ${projectPath}`,
        };
    }

    try {
        const signal = force ? 'SIGKILL' : 'SIGTERM';
        process.kill(pid, signal);
    } catch (error: any) {
        return {
            success: false,
            message: `Failed to send signal to process ${pid}: ${error.message}`,
        };
    }

    // Poll for termination (max 5 seconds)
    const maxWait = 5000;
    const interval = 500;
    let elapsed = 0;
    while (elapsed < maxWait) {
        execSync(`sleep 0.5`);
        elapsed += interval;
        const stillRunning = findCocosCreatorPid(projectPath);
        if (!stillRunning) {
            return {
                success: true,
                message: `Cocos Creator (PID: ${pid}) closed successfully`,
            };
        }
    }

    if (!force) {
        return {
            success: false,
            message: `Cocos Creator (PID: ${pid}) did not terminate within 5 seconds. Try --force to force kill.`,
        };
    }

    return {
        success: false,
        message: `Cocos Creator (PID: ${pid}) did not terminate within 5 seconds even with force kill.`,
    };
}