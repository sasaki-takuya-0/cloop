import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { resolvePort } from '../../../src/core/editor/port-resolver';

describe('resolvePort', () => {
    let tmpDir: string;

    beforeEach(() => {
        tmpDir = mkdtempSync(join(tmpdir(), 'port-resolver-test-'));
    });

    afterEach(() => {
        rmSync(tmpDir, { recursive: true, force: true });
    });

    function writePortFile(content: object): void {
        const settingsDir = join(tmpDir, 'settings');
        mkdirSync(settingsDir, { recursive: true });
        writeFileSync(
            join(settingsDir, 'cocos-cli-bridge.json'),
            JSON.stringify(content),
            'utf-8',
        );
    }

    it('正常: port と pid を返す', () => {
        writePortFile({ port: 19527, isRunning: true, pid: process.pid, startedAt: new Date().toISOString() });

        const result = resolvePort(tmpDir);

        expect(result.port).toBe(19527);
        expect(result.pid).toBe(process.pid);
    });

    it('ファイル不在でエラー', () => {
        expect(() => resolvePort(tmpDir)).toThrow('拡張がインストールされていないか');
    });

    it('isRunning: false でエラー', () => {
        writePortFile({ port: 19527, isRunning: false, pid: process.pid, startedAt: new Date().toISOString() });

        expect(() => resolvePort(tmpDir)).toThrow('ブリッジサーバーが起動していません');
    });

    it('PID死亡でエラー', () => {
        writePortFile({ port: 19527, isRunning: true, pid: 99999999, startedAt: new Date().toISOString() });

        expect(() => resolvePort(tmpDir)).toThrow('サーバーがクラッシュした可能性があります');
    });

    it('壊れたJSONでSyntaxError', () => {
        const settingsDir = join(tmpDir, 'settings');
        mkdirSync(settingsDir, { recursive: true });
        writeFileSync(join(settingsDir, 'cocos-cli-bridge.json'), '{broken json', 'utf-8');

        expect(() => resolvePort(tmpDir)).toThrow(SyntaxError);
    });
});