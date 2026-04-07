import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

export class BridgeStatusCommand extends BaseCommand {
    register(): void {
        this.program
            .command('bridge-status')
            .description('Check the status of Cocos CLI Bridge server')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--port <number>', 'Direct port specification (skip port resolution)')
            .action(async (options: { projectPath: string; port?: string }) => {
                try {
                    let port: number;
                    let pid: number | undefined;

                    if (options.port) {
                        port = parseInt(options.port, 10);
                    } else {
                        const projectPath = this.validateProjectPath(options.projectPath);
                        const resolved = resolvePort(projectPath);
                        port = resolved.port;
                        pid = resolved.pid;
                    }

                    const startTime = Date.now();
                    const result = await sendBridgeRequest<{ status: string; timestamp: string; editorVersion: string }>({
                        port,
                        method: 'ping',
                        timeout: 5000,
                    });
                    const latency = Date.now() - startTime;

                    if (result.success) {
                        console.log(chalk.green('✓ Bridge connected'));
                        console.log(chalk.gray(`  Port: ${port}`));
                        if (pid !== undefined) {
                            console.log(chalk.gray(`  PID: ${pid}`));
                        }
                        console.log(chalk.gray(`  Latency: ${latency}ms`));
                    } else {
                        console.error(chalk.red(`✗ Bridge error: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ Bridge not available: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}