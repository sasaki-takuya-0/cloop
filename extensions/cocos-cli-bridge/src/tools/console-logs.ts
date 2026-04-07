type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

interface LogEntry {
    id: number;
    timestamp: string;
    level: LogLevel;
    message: string;
    source: 'main' | 'renderer';
}

interface GetLogsResult {
    totalCount: number;
    bufferedCount: number;
    displayedCount: number;
    logLevel: string;
    maxCount: number;
    searchText: string;
    logs: LogEntry[];
}

const LEVEL_ORDER: Record<LogLevel, number> = {
    debug: 0,
    log: 1,
    info: 2,
    warn: 3,
    error: 4,
};

const RENDERER_LEVEL_MAP: Record<number, LogLevel> = {
    0: 'debug',
    1: 'log',
    2: 'warn',
    3: 'error',
};

export class LogBuffer {
    private buffer: LogEntry[] = [];
    private maxSize: number;
    private nextId = 1;
    private totalCount = 0;
    private patched = false;
    private originals: Record<string, (...args: any[]) => void> = {};
    private rendererCleanups: Array<() => void> = [];

    constructor(maxSize = 1000) {
        this.maxSize = maxSize;
    }

    start(): void {
        if (this.patched) return;
        this.patchConsole();
        this.hookRenderers();
        this.patched = true;
    }

    stop(): void {
        if (!this.patched) return;
        this.restoreConsole();
        this.unhookRenderers();
        this.patched = false;
    }

    getEntries(): LogEntry[] {
        return this.buffer;
    }

    getTotalCount(): number {
        return this.totalCount;
    }

    private push(level: LogLevel, message: string, source: 'main' | 'renderer'): void {
        const entry: LogEntry = {
            id: this.nextId++,
            timestamp: new Date().toISOString(),
            level,
            message,
            source,
        };
        this.totalCount++;
        if (this.buffer.length >= this.maxSize) {
            this.buffer.shift();
        }
        this.buffer.push(entry);
    }

    private patchConsole(): void {
        const levels: LogLevel[] = ['log', 'info', 'warn', 'error', 'debug'];
        for (const level of levels) {
            this.originals[level] = (console as any)[level];
            (console as any)[level] = (...args: any[]) => {
                this.originals[level].apply(console, args);
                const message = args.map(a =>
                    typeof a === 'string' ? a : JSON.stringify(a)
                ).join(' ');
                this.push(level, message, 'main');
            };
        }
    }

    private restoreConsole(): void {
        for (const [level, fn] of Object.entries(this.originals)) {
            (console as any)[level] = fn;
        }
        this.originals = {};
    }

    private hookRenderers(): void {
        try {
            const { BrowserWindow } = require('electron');
            const allWindows: any[] = BrowserWindow.getAllWindows();
            for (const win of allWindows) {
                this.hookWebContents(win.webContents);
            }
            const onCreated = (_event: any, win: any) => {
                this.hookWebContents(win.webContents);
            };
            const { app } = require('electron');
            app.on('browser-window-created', onCreated);
            this.rendererCleanups.push(() => {
                app.removeListener('browser-window-created', onCreated);
            });
        } catch {
            // electron not available — skip renderer hooks
        }
    }

    private hookWebContents(webContents: any): void {
        if (!webContents || webContents._cloopLogHooked) return;
        webContents._cloopLogHooked = true;
        const handler = (_event: any, level: number, message: string) => {
            const logLevel = RENDERER_LEVEL_MAP[level] ?? 'log';
            this.push(logLevel, message, 'renderer');
        };
        webContents.on('console-message', handler);
        this.rendererCleanups.push(() => {
            try { webContents.removeListener('console-message', handler); } catch { /* destroyed */ }
        });
    }

    private unhookRenderers(): void {
        for (const cleanup of this.rendererCleanups) {
            cleanup();
        }
        this.rendererCleanups = [];
    }
}

export function createGetLogs(logBuffer: LogBuffer) {
    return async (params: Record<string, unknown>): Promise<GetLogsResult> => {
        const logLevel = (params.logLevel as string) || 'log';
        const maxCount = (params.maxCount as number) || 100;
        const searchText = (params.searchText as string) || '';
        const useRegex = (params.useRegex as boolean) || false;

        const minLevel = LEVEL_ORDER[logLevel as LogLevel] ?? LEVEL_ORDER.log;

        let entries = logBuffer.getEntries().filter(
            e => LEVEL_ORDER[e.level] >= minLevel
        );

        if (searchText) {
            if (useRegex) {
                const re = new RegExp(searchText, 'i');
                entries = entries.filter(e => re.test(e.message));
            } else {
                const lower = searchText.toLowerCase();
                entries = entries.filter(e => e.message.toLowerCase().includes(lower));
            }
        }

        const displayed = entries.slice(-maxCount);

        return {
            totalCount: logBuffer.getTotalCount(),
            bufferedCount: logBuffer.getEntries().length,
            displayedCount: displayed.length,
            logLevel,
            maxCount,
            searchText,
            logs: displayed,
        };
    };
}