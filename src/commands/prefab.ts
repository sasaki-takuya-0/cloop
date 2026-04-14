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

interface SceneCleanupResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

interface PreActionCleanupStatus {
    attempted: boolean;
    success: boolean;
    mode: 'discard' | 'skip';
    message: string;
}

export class PrefabCommand extends BaseCommand {
    register(): void {
        const prefabCmd = this.program
            .command('prefab')
            .description('Prefab operations in the Cocos Creator scene');

        prefabCmd
            .command('open')
            .description('Open a prefab for editing')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--url <url>', 'Prefab URL (db://assets/...) or UUID')
            .option('--skip-discard', 'Skip discarding current unsaved scene/prefab changes before opening')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                url: string;
                skipDiscard?: boolean;
                json?: boolean;
            }) => {
                await this.executePrefabOpenTool(options.projectPath, { url: options.url }, options.json, options.skipDiscard);
            });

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

    private async executePrefabOpenTool(
        projectPathRaw: string,
        params: Record<string, unknown>,
        json?: boolean,
        skipDiscard?: boolean,
    ): Promise<void> {
        try {
            const projectPath = this.validateProjectPath(projectPathRaw);
            const { port } = resolvePort(projectPath);

            const cleanupStatus = await this.discardCurrentSceneIfPossible(port, skipDiscard);

            if (!cleanupStatus.success) {
                if (json) {
                    console.log(JSON.stringify({
                        success: false,
                        message: 'prefab open was not run because pre-action discard failed',
                        preActionCleanup: cleanupStatus,
                    }, null, 2));
                } else {
                    console.error(chalk.red(`✗ ${cleanupStatus.message}`));
                    console.error(chalk.yellow('  Use --skip-discard only if you accept the save prompt risk.'));
                }
                process.exit(1);
            }

            const result = await sendBridgeRequest<PrefabResult>({
                port,
                method: 'scene-prefab-open',
                params,
                timeout: 35000,
            });

            if (result.success && result.data) {
                const data = result.data;
                if (json) {
                    console.log(JSON.stringify({
                        ...data,
                        preActionCleanup: cleanupStatus,
                    }, null, 2));
                } else {
                    if (cleanupStatus.attempted) {
                        console.log(chalk.gray(`• ${cleanupStatus.message}`));
                    }
                    if (data.success) {
                        console.log(chalk.green(`✓ prefab open successful`) + chalk.gray(` (${data.durationMs}ms)`));
                        const payload = data.result ?? data.data;
                        if (payload !== undefined && payload !== null) {
                            console.log(JSON.stringify(payload, null, 2));
                        }
                    } else {
                        console.log(chalk.red(`✗ prefab open failed: ${data.error}`) + chalk.gray(` (${data.durationMs}ms)`));
                        process.exit(1);
                    }
                }
            } else {
                console.error(chalk.red(`✗ prefab open failed: ${result.error?.message}`));
                process.exit(1);
            }
        } catch (error: any) {
            console.error(chalk.red(`✗ prefab open error: ${error.message}`));
            process.exit(1);
        }
    }

    private async discardCurrentSceneIfPossible(port: number, skipDiscard?: boolean): Promise<PreActionCleanupStatus> {
        if (skipDiscard) {
            return {
                attempted: false,
                success: true,
                mode: 'skip',
                message: 'Skipped pre-action discard because --skip-discard was used',
            };
        }

        const result = await sendBridgeRequest<SceneCleanupResult>({
            port,
            method: 'scene-discard-current-changes',
            params: {},
            timeout: 15000,
        });

        if (!result.success) {
            return {
                attempted: true,
                success: false,
                mode: 'discard',
                message: `Pre-action discard failed: ${result.error?.message || 'Bridge unavailable'}`,
            };
        }

        const data = result.data;
        if (data?.success) {
            const payload = data.data as { discarded?: boolean; reason?: string } | undefined;
            if (payload?.discarded) {
                return {
                    attempted: true,
                    success: true,
                    mode: 'discard',
                    message: `Discarded unsaved scene changes (${data.durationMs}ms)`,
                };
            }
            return {
                attempted: true,
                success: true,
                mode: 'discard',
                message: payload?.reason || 'No scene cleanup was needed',
            };
        }

        return {
            attempted: true,
            success: false,
            mode: 'discard',
            message: `Pre-action discard failed: ${data?.error || 'Unknown cleanup error'}`,
        };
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
