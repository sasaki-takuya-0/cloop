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

export class SceneCommand extends BaseCommand {
    register(): void {
        const sceneCmd = this.program
            .command('scene')
            .description('Scene operations in the Cocos Creator editor');

        this.registerSimple(sceneCmd, 'query-current', 'Query current scene/prefab info', 'scene-query-current');
        this.registerSimple(sceneCmd, 'close', 'Close current scene/prefab', 'scene-close');
        this.registerSimple(sceneCmd, 'save', 'Save current scene/prefab', 'scene-save');
        this.registerSimple(sceneCmd, 'create', 'Create a new empty scene', 'scene-create');
        this.registerSimple(sceneCmd, 'reload', 'Reload current scene/prefab', 'scene-reload');

        sceneCmd
            .command('open')
            .description('Open scene/prefab by URL or UUID')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--url <url>', 'Scene URL (db://assets/...) or UUID')
            .option('--json', 'Output result as JSON')
            .action(async (options: { projectPath: string; url: string; json?: boolean }) => {
                await this.executeSceneTool('scene-open', options.projectPath, { url: options.url }, options.json);
            });
    }

    private registerSimple(parent: any, name: string, description: string, toolName: string): void {
        parent
            .command(name)
            .description(description)
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--json', 'Output result as JSON')
            .action(async (options: { projectPath: string; json?: boolean }) => {
                await this.executeSceneTool(toolName, options.projectPath, {}, options.json);
            });
    }

    private async executeSceneTool(
        toolName: string,
        projectPathRaw: string,
        params: Record<string, unknown>,
        json?: boolean,
    ): Promise<void> {
        try {
            const projectPath = this.validateProjectPath(projectPathRaw);
            const { port } = resolvePort(projectPath);

            const result = await sendBridgeRequest<SceneResult>({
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
}