import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface PlayModeControlResult {
    success: boolean;
    action: 'play' | 'stop';
    message: string;
}

export class PlayModeCommand extends BaseCommand {
    register(): void {
        this.program
            .command('play-mode')
            .description('Start or stop the Cocos Creator editor play mode')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--action <action>', 'Action to perform: "play" or "stop"')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                action: string;
                json?: boolean;
            }) => {
                try {
                    if (options.action !== 'play' && options.action !== 'stop') {
                        console.error(chalk.red(`✗ Invalid action: "${options.action}". Must be "play" or "stop".`));
                        process.exit(1);
                    }

                    const projectPath = this.validateProjectPath(options.projectPath);
                    const { port } = resolvePort(projectPath);

                    const timeout = options.action === 'play' ? 30000 : 10000;

                    const result = await sendBridgeRequest<PlayModeControlResult>({
                        port,
                        method: 'play-mode-control',
                        params: { action: options.action },
                        timeout,
                    });

                    if (result.success && result.data) {
                        if (options.json) {
                            console.log(JSON.stringify(result.data, null, 2));
                        } else {
                            if (result.data.success) {
                                console.log(chalk.green(`✓ ${result.data.message}`));
                            } else {
                                console.error(chalk.red(`✗ ${result.data.message}`));
                                process.exit(1);
                            }
                        }
                    } else {
                        console.error(chalk.red(`✗ Play mode control failed: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ Error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}