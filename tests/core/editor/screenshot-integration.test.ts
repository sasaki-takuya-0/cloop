import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';
import { BridgeTcpServer } from '../../../extensions/cocos-cli-bridge/src/tcp-server';
import { ToolRegistry } from '../../../extensions/cocos-cli-bridge/src/tool-registry';
import { sendBridgeRequest } from '../../../src/core/editor/bridge-client';

// electron モック
const mockGetSize = jest.fn().mockReturnValue({ width: 1920, height: 1080 });
const mockIsEmpty = jest.fn().mockReturnValue(false);
const mockResize = jest.fn();
const mockToPNG = jest.fn().mockReturnValue(Buffer.from('fake-png-data'));

const mockNativeImage = {
    isEmpty: mockIsEmpty,
    getSize: mockGetSize,
    resize: mockResize,
    toPNG: mockToPNG,
};

const mockCapturePage = jest.fn().mockResolvedValue(mockNativeImage);

const mockWindow = {
    getTitle: jest.fn().mockReturnValue('Cocos Creator - TestProject'),
    isVisible: jest.fn().mockReturnValue(true),
    isMinimized: jest.fn().mockReturnValue(false),
    capturePage: mockCapturePage,
};

const mockGetAllWindows = jest.fn().mockReturnValue([mockWindow]);

jest.mock('electron', () => ({
    BrowserWindow: {
        getAllWindows: mockGetAllWindows,
    },
}), { virtual: true });

// takeScreenshot は electron モック後に import
import { createTakeScreenshot } from '../../../extensions/cocos-cli-bridge/src/tools/screenshot';

describe('Screenshot Bridge Integration (client ↔ server)', () => {
    let registry: ToolRegistry;
    let server: BridgeTcpServer;
    let tmpDir: string;

    beforeEach(async () => {
        jest.clearAllMocks();
        mockGetAllWindows.mockReturnValue([mockWindow]);
        mockIsEmpty.mockReturnValue(false);
        mockGetSize.mockReturnValue({ width: 1920, height: 1080 });
        mockToPNG.mockReturnValue(Buffer.from('fake-png-data'));
        mockCapturePage.mockResolvedValue(mockNativeImage);
        mockResize.mockReturnValue(mockNativeImage);

        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'screenshot-integ-'));

        registry = new ToolRegistry();
        registry.register('screenshot', 'Capture screenshot', createTakeScreenshot(tmpDir));
        server = new BridgeTcpServer(registry);
        await server.start(0);
    });

    afterEach(async () => {
        await server.stop();
        fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    function getPort(): number {
        return server.port!;
    }

    it('TCP経由で正常にスクリーンショット取得', async () => {
        const res = await sendBridgeRequest<{
            imagePath: string;
            width: number;
            height: number;
            fileSizeBytes: number;
            windowTitle: string;
        }>({
            port: getPort(),
            method: 'screenshot',
            params: { outputDirectory: tmpDir },
        });

        expect(res.success).toBe(true);
        expect(res.data?.imagePath).toMatch(/cocos-screenshot-\d+\.png$/);
        expect(res.data?.width).toBe(1920);
        expect(res.data?.height).toBe(1080);
        expect(res.data?.windowTitle).toBe('Cocos Creator - TestProject');
        expect(fs.existsSync(res.data!.imagePath)).toBe(true);
    });

    it('TCP経由で windowName パラメータが渡される', async () => {
        const buildWindow = {
            getTitle: jest.fn().mockReturnValue('Build'),
            isVisible: jest.fn().mockReturnValue(true),
            isMinimized: jest.fn().mockReturnValue(false),
            capturePage: jest.fn().mockResolvedValue(mockNativeImage),
        };
        mockGetAllWindows.mockReturnValue([mockWindow, buildWindow]);

        const res = await sendBridgeRequest<{ windowTitle: string }>({
            port: getPort(),
            method: 'screenshot',
            params: { windowName: 'build', outputDirectory: tmpDir },
        });

        expect(res.success).toBe(true);
        expect(res.data?.windowTitle).toBe('Build');
    });

    it('TCP経由で resolutionScale パラメータが適用される', async () => {
        const res = await sendBridgeRequest<{ width: number; height: number }>({
            port: getPort(),
            method: 'screenshot',
            params: { resolutionScale: 0.5, outputDirectory: tmpDir },
        });

        expect(res.success).toBe(true);
        expect(mockResize).toHaveBeenCalledWith({ width: 960, height: 540 });
    });

    it('TCP経由でウィンドウなしエラーが返る', async () => {
        mockGetAllWindows.mockReturnValue([]);

        const res = await sendBridgeRequest({
            port: getPort(),
            method: 'screenshot',
            params: { outputDirectory: tmpDir },
        });

        expect(res.success).toBe(false);
        expect(res.error?.message).toContain('No windows available');
    });

    it('TCP経由で空画像エラーが返る', async () => {
        mockIsEmpty.mockReturnValue(true);

        const res = await sendBridgeRequest({
            port: getPort(),
            method: 'screenshot',
            params: { outputDirectory: tmpDir },
        });

        expect(res.success).toBe(false);
        expect(res.error?.message).toContain('Captured image is empty');
    });

    it('TCP経由で存在しないウィンドウ名でエラーが返る', async () => {
        const res = await sendBridgeRequest({
            port: getPort(),
            method: 'screenshot',
            params: { windowName: 'NonExistent', outputDirectory: tmpDir },
        });

        expect(res.success).toBe(false);
        expect(res.error?.message).toContain('No window matching "NonExistent"');
    });
});