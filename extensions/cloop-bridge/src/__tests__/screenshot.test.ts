import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';

const mockGetTitle = jest.fn().mockReturnValue('Cocos Creator - MyProject');
const mockIsVisible = jest.fn().mockReturnValue(true);
const mockIsMinimized = jest.fn().mockReturnValue(false);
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
    getTitle: mockGetTitle,
    isVisible: mockIsVisible,
    isMinimized: mockIsMinimized,
    capturePage: mockCapturePage,
};

const mockGetAllWindows = jest.fn().mockReturnValue([mockWindow]);

jest.mock('electron', () => ({
    BrowserWindow: {
        getAllWindows: mockGetAllWindows,
    },
}), { virtual: true });

import { takeScreenshot } from '../tools/screenshot';

describe('takeScreenshot', () => {
    let tmpDir: string;

    beforeEach(() => {
        jest.clearAllMocks();
        mockGetAllWindows.mockReturnValue([mockWindow]);
        mockGetTitle.mockReturnValue('Cocos Creator - MyProject');
        mockIsVisible.mockReturnValue(true);
        mockIsMinimized.mockReturnValue(false);
        mockIsEmpty.mockReturnValue(false);
        mockGetSize.mockReturnValue({ width: 1920, height: 1080 });
        mockToPNG.mockReturnValue(Buffer.from('fake-png-data'));
        mockCapturePage.mockResolvedValue(mockNativeImage);
        mockResize.mockReturnValue(mockNativeImage);

        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'screenshot-test-'));
    });

    afterEach(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    it('正常キャプチャ: imagePath, width, height, fileSizeBytes, windowTitle が返る', async () => {
        const result = await takeScreenshot({ outputDirectory: tmpDir });

        expect(result.imagePath).toMatch(/cloop-screenshot-\d+\.png$/);
        expect(result.width).toBe(1920);
        expect(result.height).toBe(1080);
        expect(result.fileSizeBytes).toBe(Buffer.from('fake-png-data').length);
        expect(result.windowTitle).toBe('Cocos Creator - MyProject');
        expect(fs.existsSync(result.imagePath)).toBe(true);
    });

    it('ウィンドウなしでエラースロー', async () => {
        mockGetAllWindows.mockReturnValue([]);

        await expect(takeScreenshot({})).rejects.toThrow('No windows available');
    });

    it('空画像（最小化）でエラースロー', async () => {
        mockIsEmpty.mockReturnValue(true);

        await expect(takeScreenshot({ outputDirectory: tmpDir })).rejects.toThrow('Captured image is empty');
    });

    it('windowName フィルタで正しいウィンドウが選択される', async () => {
        const buildWindow = {
            getTitle: jest.fn().mockReturnValue('Build'),
            isVisible: jest.fn().mockReturnValue(true),
            isMinimized: jest.fn().mockReturnValue(false),
            capturePage: jest.fn().mockResolvedValue(mockNativeImage),
        };
        mockGetAllWindows.mockReturnValue([mockWindow, buildWindow]);

        const result = await takeScreenshot({ windowName: 'build', outputDirectory: tmpDir });

        expect(result.windowTitle).toBe('Build');
        expect(buildWindow.capturePage).toHaveBeenCalled();
    });

    it('windowName が一致しない場合エラースロー', async () => {
        await expect(takeScreenshot({ windowName: 'NonExistent', outputDirectory: tmpDir }))
            .rejects.toThrow('No window matching "NonExistent"');
    });

    it('resolutionScale 適用で resize() が呼ばれる', async () => {
        await takeScreenshot({ resolutionScale: 0.5, outputDirectory: tmpDir });

        expect(mockResize).toHaveBeenCalledWith({ width: 960, height: 540 });
    });

    it('outputDirectory 指定パスに保存される', async () => {
        const result = await takeScreenshot({ outputDirectory: tmpDir });

        expect(result.imagePath.startsWith(tmpDir)).toBe(true);
    });

    it('outputDirectory 自動作成: 存在しないディレクトリが作成される', async () => {
        const nestedDir = path.join(tmpDir, 'nested', 'dir');
        expect(fs.existsSync(nestedDir)).toBe(false);

        const result = await takeScreenshot({ outputDirectory: nestedDir });

        expect(fs.existsSync(nestedDir)).toBe(true);
        expect(result.imagePath.startsWith(nestedDir)).toBe(true);
    });

    it('projectPath 指定時、デフォルトで {projectPath}/screenshots に保存される', async () => {
        const projectDir = path.join(tmpDir, 'my-project');
        fs.mkdirSync(projectDir, { recursive: true });

        const result = await takeScreenshot({}, projectDir);

        const expectedDir = path.join(projectDir, 'screenshots');
        expect(fs.existsSync(expectedDir)).toBe(true);
        expect(result.imagePath.startsWith(expectedDir)).toBe(true);
    });

    it('projectPath なしの場合 os.tmpdir() にフォールバックする', async () => {
        const result = await takeScreenshot({});

        expect(result.imagePath.startsWith(os.tmpdir())).toBe(true);
        fs.unlinkSync(result.imagePath);
    });
});