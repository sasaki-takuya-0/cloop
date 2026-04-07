import { execSync } from 'child_process';

const COCOS_CREATOR_PROCESS_NAME = 'CocosCreator';

/**
 * Find the PID of the Cocos Creator process running a specific project
 * by inspecting command-line arguments.
 */
function findPidByProjectPath(projectPath: string): number | null {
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

function buildActivateByPidScript(pid: number): string {
    return `
tell application "System Events"
    set proc to first process whose unix id is ${pid}
    set frontmost of proc to true
end tell`;
}

function buildActivateFirstScript(): string {
    return `
tell application "System Events"
    set creatorProcesses to every process whose name contains "${COCOS_CREATOR_PROCESS_NAME}"
    if (count of creatorProcesses) = 0 then
        error "Cocos Creator is not running"
    end if
    set frontmost of item 1 of creatorProcesses to true
end tell`;
}

export interface FocusWindowResult {
    success: boolean;
    message: string;
}

/**
 * Focus (bring to front) a Cocos Creator window via AppleScript.
 */
export function focusWindow(projectPath?: string): FocusWindowResult {
    if (process.platform !== 'darwin') {
        return {
            success: false,
            message: 'focus-window is currently supported on macOS only',
        };
    }

    if (projectPath) {
        const pid = findPidByProjectPath(projectPath);
        if (!pid) {
            return {
                success: false,
                message: `No Cocos Creator process found for project: ${projectPath}`,
            };
        }
        const script = buildActivateByPidScript(pid);
        try {
            execSync(`osascript -e '${script.replace(/'/g, "'\\''")}'`, {
                stdio: 'pipe',
                timeout: 5000,
            });
            return {
                success: true,
                message: `Focused Cocos Creator window for project: ${projectPath} (PID: ${pid})`,
            };
        } catch (error: any) {
            const stderr = error.stderr?.toString() || error.message || 'Unknown error';
            return {
                success: false,
                message: `Failed to focus window: ${stderr.trim()}`,
            };
        }
    }

    const script = buildActivateFirstScript();
    try {
        execSync(`osascript -e '${script.replace(/'/g, "'\\''")}'`, {
            stdio: 'pipe',
            timeout: 5000,
        });
        return {
            success: true,
            message: 'Focused Cocos Creator window',
        };
    } catch (error: any) {
        const stderr = error.stderr?.toString() || error.message || 'Unknown error';
        if (stderr.includes('not running')) {
            return {
                success: false,
                message: 'Cocos Creator is not running',
            };
        }
        return {
            success: false,
            message: `Failed to focus window: ${stderr.trim()}`,
        };
    }
}