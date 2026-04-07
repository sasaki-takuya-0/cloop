import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

interface PortFileContent {
    port: number;
    isRunning: boolean;
    pid: number;
    startedAt: string;
}

export interface ResolvedPort {
    port: number;
    pid: number;
}

export function resolvePort(projectPath: string): ResolvedPort {
    const filePath = join(projectPath, 'settings', 'cocos-cli-bridge.json');

    if (!existsSync(filePath)) {
        throw new Error('拡張がインストールされていないか、Cocos Creatorが起動していません');
    }

    const raw = readFileSync(filePath, 'utf-8');
    const content: PortFileContent = JSON.parse(raw);

    if (!content.isRunning) {
        throw new Error('ブリッジサーバーが起動していません');
    }

    // PID生存チェック
    try {
        process.kill(content.pid, 0);
    } catch {
        throw new Error('サーバーがクラッシュした可能性があります');
    }

    return { port: content.port, pid: content.pid };
}