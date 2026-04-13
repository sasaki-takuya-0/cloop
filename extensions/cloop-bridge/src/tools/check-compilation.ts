import { execFile } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';

interface CompilationDiagnostic {
    file: string;
    line: number;
    column: number;
    code: string;
    message: string;
    severity: 'error' | 'warning';
}

interface CheckCompilationResult {
    success: boolean;
    errorCount: number;
    warningCount: number;
    diagnostics: CompilationDiagnostic[];
    durationMs: number;
}

const DIAGNOSTIC_RE = /^(.+)\((\d+),(\d+)\):\s+(error|warning)\s+(TS\d+):\s+(.+)$/;

/** File-path patterns to exclude from diagnostics.
 *  These always produce noise unrelated to project code:
 *  - Cocos Creator engine .d.ts (tsc version mismatch with bundled types)
 *  - cloop-bridge extension internals / test files
 *  - _Export auto-generated files */
const IGNORE_PATH_PATTERNS: RegExp[] = [
    /CocosCreator\.app/,
    /\/engine\//,
    /extensions\/cloop-bridge\//,
    /\/_Export\//,
];

function isIgnoredDiagnostic(filePath: string): boolean {
    return IGNORE_PATH_PATTERNS.some(re => re.test(filePath));
}

function parseDiagnostics(output: string): CompilationDiagnostic[] {
    const diagnostics: CompilationDiagnostic[] = [];
    for (const line of output.split('\n')) {
        const m = DIAGNOSTIC_RE.exec(line.trim());
        if (m) {
            if (isIgnoredDiagnostic(m[1])) continue;
            diagnostics.push({
                file: m[1],
                line: parseInt(m[2], 10),
                column: parseInt(m[3], 10),
                severity: m[4] as 'error' | 'warning',
                code: m[5],
                message: m[6],
            });
        }
    }
    return diagnostics;
}

export function createCheckCompilation(projectPath: string) {
    return async (_params: Record<string, unknown>): Promise<CheckCompilationResult> => {
        const cocosConfig = join(projectPath, 'temp', 'tsconfig.cocos.json');
        if (!existsSync(cocosConfig)) {
            throw new Error(
                `temp/tsconfig.cocos.json not found. Open the project in Cocos Creator at least once so the editor generates it.`
            );
        }

        const tscPath = join(projectPath, 'node_modules', '.bin', 'tsc');
        if (!existsSync(tscPath)) {
            throw new Error(
                `tsc not found at ${tscPath}. Run "npm install" in the project first.`
            );
        }

        const startTime = Date.now();

        const output = await new Promise<string>((resolve, reject) => {
            execFile(
                tscPath,
                ['--noEmit', '--pretty', 'false'],
                { cwd: projectPath, timeout: 120_000 },
                (err, stdout, stderr) => {
                    // tsc exits with code 2 when there are compilation errors — that is not a process failure
                    if (err && (err as any).code !== 2 && (err as any).killed) {
                        reject(new Error(`tsc process error: ${err.message}`));
                        return;
                    }
                    resolve(stdout + '\n' + stderr);
                },
            );
        });

        const durationMs = Date.now() - startTime;
        const diagnostics = parseDiagnostics(output);
        const errorCount = diagnostics.filter(d => d.severity === 'error').length;
        const warningCount = diagnostics.filter(d => d.severity === 'warning').length;

        return {
            success: errorCount === 0,
            errorCount,
            warningCount,
            diagnostics,
            durationMs,
        };
    };
}