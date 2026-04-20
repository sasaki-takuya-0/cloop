import * as path from 'path';
import * as fs from 'fs';

interface ScreenshotResult {
    imagePath: string;
    width: number;
    height: number;
    fileSizeBytes: number;
    windowTitle: string;
}

type ScreenshotMode = 'scene' | 'game' | 'editor';

function saveCapture(
    nativeImage: any,
    resolutionScale: number | undefined,
    outputDirectory: string | undefined,
    projectPath: string | undefined,
    windowTitle: string,
): ScreenshotResult {
    let finalImage = nativeImage;
    if (resolutionScale && resolutionScale > 0 && resolutionScale < 1) {
        const size = nativeImage.getSize();
        const newWidth = Math.round(size.width * resolutionScale);
        const newHeight = Math.round(size.height * resolutionScale);
        finalImage = nativeImage.resize({ width: newWidth, height: newHeight });
    }

    const defaultDir = projectPath ? path.join(projectPath, '.cloop', 'screenshots') : require('os').tmpdir();
    const outputDir = outputDirectory || defaultDir;
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    const timestamp = Date.now();
    const filename = `cloop-screenshot-${timestamp}.png`;
    const imagePath = path.join(outputDir, filename);

    const pngBuffer: Buffer = finalImage.toPNG();
    fs.writeFileSync(imagePath, pngBuffer);

    const size = finalImage.getSize();

    return {
        imagePath,
        width: size.width,
        height: size.height,
        fileSizeBytes: pngBuffer.length,
        windowTitle,
    };
}

export function createTakeScreenshot(projectPath: string) {
    return (params: Record<string, unknown>) => takeScreenshot(params, projectPath);
}

export async function takeScreenshot(
    params: Record<string, unknown>,
    projectPath?: string,
): Promise<ScreenshotResult> {
    const mode = (params.mode as ScreenshotMode) || 'scene';
    const resolutionScale = params.resolutionScale as number | undefined;
    const outputDirectory = params.outputDirectory as string | undefined;

    if (mode === 'scene' || mode === 'game') {
        const { BrowserWindow } = require('electron');

        // Find the main editor window
        const allWindows: any[] = BrowserWindow.getAllWindows();
        const mainWindow = allWindows.find((win: any) => win.isVisible() && !win.isMinimized());
        if (!mainWindow) {
            throw new Error('No visible editor window found');
        }

        // Find the webview's position in the main window by searching DOM (incl. shadow DOM)
        const rect: { x: number; y: number; w: number; h: number } | null =
            await mainWindow.webContents.executeJavaScript(`(()=>{
                function findWebview(root){
                    const wvs=root.querySelectorAll('webview');
                    for(const wv of wvs){
                        if(wv.src&&wv.src.includes('webview.html')){
                            const r=wv.getBoundingClientRect();
                            if(r.width>0&&r.height>0) return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};
                        }
                    }
                    const els=root.querySelectorAll('*');
                    for(const el of els){
                        if(el.shadowRoot){
                            const found=findWebview(el.shadowRoot);
                            if(found) return found;
                        }
                    }
                    return null;
                }
                return findWebview(document);
            })()`);
        if (!rect || !rect.w || !rect.h) {
            throw new Error('Scene/game panel not found in editor window');
        }

        // Capture full window and crop to panel region
        // capturePage returns physical pixels; getBoundingClientRect returns logical pixels
        // Need actual devicePixelRatio (not zoomFactor) to convert correctly on Retina displays
        const dpr: number = await mainWindow.webContents.executeJavaScript('window.devicePixelRatio||1');
        const fullImage = await mainWindow.capturePage();
        if (fullImage.isEmpty()) {
            throw new Error('Captured editor image is empty');
        }

        const cropRect = {
            x: Math.round(rect.x * dpr),
            y: Math.round(rect.y * dpr),
            width: Math.round(rect.w * dpr),
            height: Math.round(rect.h * dpr),
        };
        const nativeImage = fullImage.crop(cropRect);
        if (nativeImage.isEmpty()) {
            throw new Error('Cropped image is empty — panel bounds may be incorrect');
        }

        const windowTitle = mode === 'scene' ? 'Scene View' : 'Game View';
        return saveCapture(nativeImage, resolutionScale, outputDirectory, projectPath, windowTitle);
    }

    // mode === 'editor'
    const { BrowserWindow } = require('electron');
    const windowName = params.windowName as string | undefined;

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

    return saveCapture(nativeImage, resolutionScale, outputDirectory, projectPath, targetWindow.getTitle());
}