import * as path from 'path';
import * as fs from 'fs';

interface ScreenshotResult {
    imagePath: string;
    width: number;
    height: number;
    fileSizeBytes: number;
    windowTitle: string;
}

export function createTakeScreenshot(projectPath: string) {
    return (params: Record<string, unknown>) => takeScreenshot(params, projectPath);
}

export async function takeScreenshot(params: Record<string, unknown>, projectPath?: string): Promise<ScreenshotResult> {
    const { BrowserWindow } = require('electron');

    const windowName = params.windowName as string | undefined;
    const resolutionScale = params.resolutionScale as number | undefined;
    const outputDirectory = params.outputDirectory as string | undefined;

    const allWindows: any[] = BrowserWindow.getAllWindows();
    if (allWindows.length === 0) {
        throw new Error('No windows available');
    }

    let targetWindow: any;
    if (windowName) {
        const lowerName = windowName.toLowerCase();
        targetWindow = allWindows.find((win: any) => {
            const title: string = win.getTitle() || '';
            return title.toLowerCase().includes(lowerName);
        });
        if (!targetWindow) {
            const titles = allWindows.map((w: any) => w.getTitle()).join(', ');
            throw new Error(`No window matching "${windowName}". Available: ${titles}`);
        }
    } else {
        targetWindow = allWindows.find((win: any) => win.isVisible() && !win.isMinimized());
        if (!targetWindow) {
            throw new Error('No visible, non-minimized window found');
        }
    }

    const nativeImage = await targetWindow.capturePage();
    if (nativeImage.isEmpty()) {
        throw new Error(`Captured image is empty (window "${targetWindow.getTitle()}" may be minimized or hidden)`);
    }

    let finalImage = nativeImage;
    if (resolutionScale && resolutionScale > 0 && resolutionScale < 1) {
        const size = nativeImage.getSize();
        const newWidth = Math.round(size.width * resolutionScale);
        const newHeight = Math.round(size.height * resolutionScale);
        finalImage = nativeImage.resize({ width: newWidth, height: newHeight });
    }

    const defaultDir = projectPath ? path.join(projectPath, 'screenshots') : require('os').tmpdir();
    const outputDir = outputDirectory || defaultDir;
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    const timestamp = Date.now();
    const filename = `cocos-screenshot-${timestamp}.png`;
    const imagePath = path.join(outputDir, filename);

    const pngBuffer: Buffer = finalImage.toPNG();
    fs.writeFileSync(imagePath, pngBuffer);

    const size = finalImage.getSize();

    return {
        imagePath,
        width: size.width,
        height: size.height,
        fileSizeBytes: pngBuffer.length,
        windowTitle: targetWindow.getTitle(),
    };
}