type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

interface LogEntry {
    id: number;
    timestamp: string;
    level: LogLevel;
    message: string;
    source: 'main' | 'renderer' | 'preview';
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

    clear(): { clearedCount: number } {
        const clearedCount = this.buffer.length;
        this.buffer = [];
        this.totalCount = 0;
        this.nextId = 1;
        return { clearedCount };
    }

    private push(level: LogLevel, message: string, source: 'main' | 'renderer' | 'preview'): void {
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
            const { webContents, app } = require('electron');

            // Hook all existing webContents (BrowserWindow, webview, BrowserView, etc.)
            const allWc: any[] = webContents.getAllWebContents();
            for (const wc of allWc) {
                this.hookWebContents(wc);
            }

            // Hook webContents created later (covers new windows AND embedded webviews)
            const onWcCreated = (_event: any, wc: any) => {
                this.hookWebContents(wc);
            };
            app.on('web-contents-created', onWcCreated);
            this.rendererCleanups.push(() => {
                app.removeListener('web-contents-created', onWcCreated);
            });
        } catch {
            // electron not available — skip renderer hooks
        }
    }

    private hookWebContents(webContents: any): void {
        if (!webContents || webContents._cloopLogHooked) return;
        webContents._cloopLogHooked = true;
        const source = webContents.getType() === 'window' ? 'renderer' : 'preview';
        const handler = (_event: any, level: number, message: string) => {
            const logLevel = RENDERER_LEVEL_MAP[level] ?? 'log';
            this.push(logLevel, message, source);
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

export function createClearConsole(logBuffer: LogBuffer) {
    return async (params: Record<string, unknown>) => {
        const result = logBuffer.clear();
        const addMessage = (params.addConfirmationMessage as boolean) || false;
        if (addMessage) {
            console.log('[cloop] Console cleared');
        }
        return { success: true, ...result };
    };
}

export function createGetLogs(logBuffer: LogBuffer) {
    return async (params: Record<string, unknown>): Promise<GetLogsResult> => {
        const logLevel = (params.logLevel as string) || 'log';
        const maxCount = (params.maxCount as number) || 100;
        const searchText = (params.searchText as string) || '';
        const useRegex = (params.useRegex as boolean) || false;
        const source = (params.source as string) || 'preview';

        const minLevel = LEVEL_ORDER[logLevel as LogLevel] ?? LEVEL_ORDER.log;

        let entries = logBuffer.getEntries().filter(
            e => LEVEL_ORDER[e.level] >= minLevel
        );

        if (source !== 'all') {
            entries = entries.filter(e => e.source === source);
        }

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