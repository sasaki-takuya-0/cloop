import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface PrefabResult {
    success: boolean;
    result?: unknown;
    data?: unknown;
    error?: string;
    durationMs: number;
}

export class PrefabCommand extends BaseCommand {
    register(): void {
        const prefabCmd = this.program
            .command('prefab')
            .description('Prefab operations in the Cocos Creator scene');

        prefabCmd
            .command('query-info')
            .description('Query prefab info for a node')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--path <nodePath>', 'Node path to query')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                json?: boolean;
            }) => {
                await this.executePrefabTool('query-info', 'scene-query-prefab-info', options.projectPath, {
                    path: options.path,
                }, options.json);
            });

        prefabCmd
            .command('create')
            .description('Create a prefab from a node')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--node-path <path>', 'Node path in scene')
            .requiredOption('--save-path <url>', 'Save path (db://assets/...)')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                nodePath: string;
                savePath: string;
                json?: boolean;
            }) => {
                await this.executePrefabTool('create', 'scene-create-prefab', options.projectPath, {
                    nodePath: options.nodePath,
                    savePath: options.savePath,
                }, options.json);
            });

        prefabCmd
            .command('apply')
            .description('Apply prefab changes')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--path <nodePath>', 'Node path of the prefab instance')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                json?: boolean;
            }) => {
                await this.executePrefabTool('apply', 'scene-apply-prefab', options.projectPath, {
                    path: options.path,
                }, options.json);
            });

        prefabCmd
            .command('revert')
            .description('Revert prefab instance to original')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--path <nodePath>', 'Node path of the prefab instance')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                json?: boolean;
            }) => {
                await this.executePrefabTool('revert', 'scene-revert-prefab', options.projectPath, {
                    path: options.path,
                }, options.json);
            });

        prefabCmd
            .command('unpack')
            .description('Unpack a prefab instance')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--path <nodePath>', 'Node path of the prefab instance')
            .option('--recursive', 'Unpack nested prefabs recursively')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                recursive?: boolean;
                json?: boolean;
            }) => {
                await this.executePrefabTool('unpack', 'scene-unpack-prefab', options.projectPath, {
                    path: options.path,
                    recursive: options.recursive ?? false,
                }, options.json);
            });
    }

    private async executePrefabTool(
        label: string,
        toolName: string,
        projectPathRaw: string,
        params: Record<string, unknown>,
        json?: boolean,
    ): Promise<void> {
        try {
            const projectPath = this.validateProjectPath(projectPathRaw);
            const { port } = resolvePort(projectPath);

            const result = await sendBridgeRequest<PrefabResult>({
                port,
                method: toolName,
                params,
                timeout: 35000,
            });

            if (result.success && result.data) {
                const data = result.data;
                if (json) {
                    console.log(JSON.stringify(data, null, 2));
                } else {
                    if (data.success) {
                        console.log(chalk.green(`✓ prefab ${label} successful`) + chalk.gray(` (${data.durationMs}ms)`));
                        const payload = data.result ?? data.data;
                        if (payload !== undefined && payload !== null) {
                            console.log(JSON.stringify(payload, null, 2));
                        }
                    } else {
                        console.log(chalk.red(`✗ prefab ${label} failed: ${data.error}`) + chalk.gray(` (${data.durationMs}ms)`));
                        process.exit(1);
                    }
                }
            } else {
                console.error(chalk.red(`✗ prefab ${label} failed: ${result.error?.message}`));
                process.exit(1);
            }
        } catch (error: any) {
            console.error(chalk.red(`✗ prefab ${label} error: ${error.message}`));
            process.exit(1);
        }
    }
}
