import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface ScreenshotResult {
    imagePath: string;
    width: number;
    height: number;
    fileSizeBytes: number;
    windowTitle: string;
}

export class ScreenshotCommand extends BaseCommand {
    register(): void {
        this.program
            .command('screenshot')
            .description('Capture a screenshot of the Cocos Creator editor window')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--mode <mode>', 'Capture mode: scene (default), game, editor', 'scene')
            .option('--window-name <name>', 'Filter window by title (editor mode only, partial match)')
            .option('--resolution-scale <scale>', 'Scale factor for resolution (0-1)', parseFloat)
            .option('--output-directory <path>', 'Directory to save the screenshot')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                mode?: string;
                windowName?: string;
                resolutionScale?: number;
                outputDirectory?: string;
                json?: boolean;
            }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const { port } = resolvePort(projectPath);

                    const mode = options.mode!;
                    if (!['scene', 'game', 'editor'].includes(mode)) {
                        console.error(chalk.red(`✗ Invalid mode "${mode}". Must be: scene, game, editor`));
                        process.exit(1);
                    }

                    const params: Record<string, unknown> = { mode };
                    if (mode === 'editor' && options.windowName) params.windowName = options.windowName;
                    if (options.resolutionScale !== undefined) params.resolutionScale = options.resolutionScale;
                    if (options.outputDirectory) params.outputDirectory = options.outputDirectory;

                    const result = await sendBridgeRequest<ScreenshotResult>({
                        port,
                        method: 'screenshot',
                        params,
                        timeout: 15000,
                    });

                    if (result.success && result.data) {
                        if (options.json) {
                            console.log(JSON.stringify(result.data, null, 2));
                        } else {
                            console.log(chalk.green('✓ Screenshot captured'));
                            console.log(chalk.gray(`  Path: ${result.data.imagePath}`));
                            console.log(chalk.gray(`  Size: ${result.data.width}x${result.data.height}`));
                            console.log(chalk.gray(`  File: ${(result.data.fileSizeBytes / 1024).toFixed(1)} KB`));
                            console.log(chalk.gray(`  Window: ${result.data.windowTitle}`));
                        }
                    } else {
                        console.error(chalk.red(`✗ Screenshot failed: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ Screenshot error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}