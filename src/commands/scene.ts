import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface SceneResult {
    success: boolean;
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

interface PreSceneCleanupStatus {
    attempted: boolean;
    success: boolean;
    mode: 'discard' | 'skip';
    message: string;
}

export class SceneCommand extends BaseCommand {
    register(): void {
        const sceneCmd = this.program
            .command('scene')
            .description('Scene operations in the Cocos Creator editor');

        this.registerSimple(sceneCmd, 'query-current', 'Query current scene/prefab info', 'scene-query-current');
        this.registerSimple(sceneCmd, 'close', 'Close current scene/prefab', 'scene-close', { discardCurrentBefore: true });
        this.registerSimple(sceneCmd, 'save', 'Save current scene/prefab', 'scene-save');
        this.registerSimple(sceneCmd, 'create', 'Create a new empty scene', 'scene-create', { discardCurrentBefore: true });
        sceneCmd
            .command('reload')
            .description('Reload current scene/prefab')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--from-disk', 'Reload from disk (discard in-memory changes and re-read file)')
            .option('--skip-discard', 'Skip discarding current unsaved scene/prefab changes before reloading')
            .option('--json', 'Output result as JSON')
            .action(async (options: { projectPath: string; fromDisk?: boolean; skipDiscard?: boolean; json?: boolean }) => {
                await this.executeSceneTool('scene-reload', options.projectPath, { fromDisk: options.fromDisk ?? false }, options.json, {
                    discardCurrentBefore: true,
                    skipDiscard: options.skipDiscard,
                });
            });

        sceneCmd
            .command('open')
            .description('Open scene/prefab by URL or UUID')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--url <url>', 'Scene URL (db://assets/...) or UUID')
            .option('--skip-discard', 'Skip discarding current unsaved scene/prefab changes before opening')
            .option('--json', 'Output result as JSON')
            .action(async (options: { projectPath: string; url: string; skipDiscard?: boolean; json?: boolean }) => {
                await this.executeSceneTool('scene-open', options.projectPath, { url: options.url }, options.json, {
                    discardCurrentBefore: true,
                    skipDiscard: options.skipDiscard,
                });
            });
    }

    private registerSimple(
        parent: any,
        name: string,
        description: string,
        toolName: string,
        options?: { discardCurrentBefore?: boolean },
    ): void {
        const command = parent
            .command(name)
            .description(description)
            .requiredOption('--project-path <path>', 'Path to the Cocos project');

        if (options?.discardCurrentBefore) {
            command.option('--skip-discard', 'Skip discarding current unsaved scene/prefab changes before running this command');
        }

        command
            .option('--json', 'Output result as JSON')
            .action(async (actionOptions: { projectPath: string; skipDiscard?: boolean; json?: boolean }) => {
                await this.executeSceneTool(toolName, actionOptions.projectPath, {}, actionOptions.json, {
                    discardCurrentBefore: options?.discardCurrentBefore,
                    skipDiscard: actionOptions.skipDiscard,
                });
            });
    }

    private async executeSceneTool(
        toolName: string,
        projectPathRaw: string,
        params: Record<string, unknown>,
        json?: boolean,
        options?: { discardCurrentBefore?: boolean; skipDiscard?: boolean },
    ): Promise<void> {
        try {
            const projectPath = this.validateProjectPath(projectPathRaw);
            const { port } = resolvePort(projectPath);

            const cleanupStatus = options?.discardCurrentBefore
                ? await this.discardCurrentSceneIfPossible(port, options.skipDiscard)
                : null;

            if (cleanupStatus && !cleanupStatus.success) {
                if (json) {
                    console.log(JSON.stringify({
                        success: false,
                        message: `${toolName} was not run because pre-action discard failed`,
                        preActionCleanup: cleanupStatus,
                    }, null, 2));
                } else {
                    console.error(chalk.red(`✗ ${cleanupStatus.message}`));
                    console.error(chalk.yellow('  Use --skip-discard only if you accept the save prompt risk.'));
                }
                process.exit(1);
            }

            const result = await sendBridgeRequest<SceneResult>({
                port,
                method: toolName,
                params,
                timeout: 35000,
            });

            if (result.success && result.data) {
                const data = result.data;
                if (json) {
                    console.log(JSON.stringify({
                        ...data,
                        ...(cleanupStatus ? { preActionCleanup: cleanupStatus } : {}),
                    }, null, 2));
                } else {
                    if (cleanupStatus?.attempted) {
                        console.log(chalk.gray(`• ${cleanupStatus.message}`));
                    }
                    if (data.success) {
                        console.log(chalk.green(`✓ ${toolName} successful`) + chalk.gray(` (${data.durationMs}ms)`));
                        if (data.data !== undefined && data.data !== null) {
                            console.log(JSON.stringify(data.data, null, 2));
                        }
                    } else {
                        console.log(chalk.red(`✗ ${toolName} failed: ${data.error}`) + chalk.gray(` (${data.durationMs}ms)`));
                        process.exit(1);
                    }
                }
            } else {
                console.error(chalk.red(`✗ ${toolName} failed: ${result.error?.message}`));
                process.exit(1);
            }
        } catch (error: any) {
            console.error(chalk.red(`✗ ${toolName} error: ${error.message}`));
            process.exit(1);
        }
    }

    private async discardCurrentSceneIfPossible(port: number, skipDiscard?: boolean): Promise<PreSceneCleanupStatus> {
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
}
