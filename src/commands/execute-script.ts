import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface ExecuteScriptResult {
    success: boolean;
    result: string | null;
    logs: string[];
    error: string | null;
    durationMs: number;
}

export class ExecuteScriptCommand extends BaseCommand {
    register(): void {
        this.program
            .command('execute-script')
            .description('Execute JavaScript code in the Cocos Creator context (play mode or edit mode)')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--code <code>', 'JavaScript code to execute')
            .option('--mode <mode>', 'Execution mode: "play" (preview context) or "edit" (scene context)', 'play')
            .option('--timeout <ms>', 'Execution timeout in milliseconds (play mode only)', parseInt, 30000)
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                code: string;
                mode: string;
                timeout: number;
                json?: boolean;
            }) => {
                try {
                    if (options.mode !== 'play' && options.mode !== 'edit') {
                        console.error(chalk.red(`✗ Invalid mode: "${options.mode}". Must be "play" or "edit".`));
                        process.exit(1);
                    }

                    const projectPath = this.validateProjectPath(options.projectPath);
                    const { port } = resolvePort(projectPath);

                    const isPlayMode = options.mode === 'play';
                    const method = isPlayMode ? 'execute-script' : 'execute-scene-script';
                    const params: Record<string, unknown> = { code: options.code };
                    if (isPlayMode) {
                        params.timeout = options.timeout;
                    }

                    const result = await sendBridgeRequest<ExecuteScriptResult>({
                        port,
                        method,
                        params,
                        timeout: (isPlayMode ? options.timeout : 30000) + 5000,
                    });

                    if (result.success && result.data) {
                        const data = result.data;
                        if (options.json) {
                            console.log(JSON.stringify(data, null, 2));
                        } else {
                            const modeLabel = isPlayMode ? 'play' : 'edit';
                            if (data.success) {
                                console.log(chalk.green(`✓ Script executed successfully (${modeLabel})`) + chalk.gray(` (${data.durationMs}ms)`));
                            } else {
                                console.log(chalk.red(`✗ Script execution failed (${modeLabel})`) + chalk.gray(` (${data.durationMs}ms)`));
                            }
                            if (data.logs.length > 0) {
                                console.log(chalk.gray('--- Logs ---'));
                                for (const log of data.logs) {
                                    console.log(`  ${log}`);
                                }
                            }
                            if (data.result !== null && data.result !== undefined) {
                                console.log(chalk.gray('--- Result ---'));
                                console.log(`  ${data.result}`);
                            }
                            if (data.error) {
                                console.log(chalk.red(`Error: ${data.error}`));
                            }
                            if (!data.success) {
                                process.exit(1);
                            }
                        }
                    } else {
                        console.error(chalk.red(`✗ execute-script failed: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ execute-script error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}