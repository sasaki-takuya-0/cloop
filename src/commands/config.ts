import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface ConfigResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

const VALID_SCOPES = new Set(['project', 'global', 'local']);

export class ConfigCommand extends BaseCommand {
    register(): void {
        const configCmd = this.program
            .command('config')
            .description('Configuration operations for the Cocos Creator project');

        configCmd
            .command('query')
            .description('Query project configuration value')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--key <key>', 'Configuration key to query')
            .option('--scope <scope>', 'Configuration scope (project/global)', 'project')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                key: string;
                scope: string;
                json?: boolean;
            }) => {
                try {
                    if (!VALID_SCOPES.has(options.scope)) {
                        throw new Error(`Invalid --scope value: ${options.scope}`);
                    }
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const { port } = resolvePort(projectPath);

                    const result = await sendBridgeRequest<ConfigResult>({
                        port,
                        method: 'config-query',
                        params: { key: options.key, scope: options.scope },
                        timeout: 35000,
                    });

                    if (result.success && result.data) {
                        const data = result.data;
                        if (options.json) {
                            console.log(JSON.stringify(data, null, 2));
                        } else {
                            if (data.success) {
                                console.log(chalk.green('✓ config query successful') + chalk.gray(` (${data.durationMs}ms)`));
                                if (data.data !== undefined && data.data !== null) {
                                    console.log(JSON.stringify(data.data, null, 2));
                                }
                            } else {
                                console.log(chalk.red(`✗ config query failed: ${data.error}`) + chalk.gray(` (${data.durationMs}ms)`));
                                process.exit(1);
                            }
                        }
                    } else {
                        console.error(chalk.red(`✗ config query failed: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ config query error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}
