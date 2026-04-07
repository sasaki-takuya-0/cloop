import * as net from 'net';
import * as fs from 'fs';
import { mkdtempSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { PortManager } from '../port-manager';

describe('PortManager', () => {
    let tmpDir: string;
    let manager: PortManager;

    beforeEach(() => {
        tmpDir = mkdtempSync(join(tmpdir(), 'port-manager-test-'));
        manager = new PortManager(tmpDir);
    });

    afterEach(() => {
        rmSync(tmpDir, { recursive: true, force: true });
    });

    describe('allocatePort', () => {
        it('空きポートを返す', async () => {
            const port = await manager.allocatePort(49200);
            expect(port).toBe(49200);
        });

        it('使用中のポートをスキップして次を返す', async () => {
            const blockingServer = net.createServer();
            const blockedPort = await new Promise<number>((resolve) => {
                blockingServer.listen(49300, '127.0.0.1', () => {
                    resolve((blockingServer.address() as net.AddressInfo).port);
                });
            });

            try {
                const port = await manager.allocatePort(blockedPort);
                expect(port).toBeGreaterThan(blockedPort);
            } finally {
                await new Promise<void>((resolve) => blockingServer.close(() => resolve()));
            }
        });
    });

    describe('writePortFile', () => {
        it('正しいJSON内容を出力する', () => {
            manager.writePortFile(19527);

            const filePath = join(tmpDir, 'settings', 'cocos-cli-bridge.json');
            const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

            expect(content.port).toBe(19527);
            expect(content.isRunning).toBe(true);
            expect(content.pid).toBe(process.pid);
            expect(content.startedAt).toBeDefined();
        });

        it('settingsディレクトリを自動作成する', () => {
            const settingsDir = join(tmpDir, 'settings');
            // settingsがない状態から
            expect(fs.existsSync(settingsDir)).toBe(false);

            manager.writePortFile(19527);

            expect(fs.existsSync(settingsDir)).toBe(true);
        });
    });

    describe('removePortFile', () => {
        it('isRunning を false に更新する', () => {
            manager.writePortFile(19527);
            manager.removePortFile();

            const filePath = join(tmpDir, 'settings', 'cocos-cli-bridge.json');
            const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

            expect(content.isRunning).toBe(false);
            expect(content.port).toBe(19527);
        });

        it('ファイル不在でもエラーにならない', () => {
            expect(() => manager.removePortFile()).not.toThrow();
        });

        it('壊れたJSONでもエラーにならない', () => {
            const settingsDir = join(tmpDir, 'settings');
            fs.mkdirSync(settingsDir, { recursive: true });
            fs.writeFileSync(join(settingsDir, 'cocos-cli-bridge.json'), '{broken', 'utf-8');

            expect(() => manager.removePortFile()).not.toThrow();
        });
    });
});