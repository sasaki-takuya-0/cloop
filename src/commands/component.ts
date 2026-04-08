import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface ComponentResult {
    success: boolean;
    result?: unknown;
    error?: string;
    durationMs: number;
}

function parseComponentIndex(raw: string | undefined): number | undefined {
    if (raw === undefined) return undefined;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0) {
        throw new Error('Invalid --index value. Expected a non-negative integer.');
    }
    return value;
}

export class ComponentCommand extends BaseCommand {
    register(): void {
        const compCmd = this.program
            .command('component')
            .description('Component operations on nodes in the Cocos Creator scene');

        compCmd
            .command('query')
            .description('Query component details on a node')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--path <nodePath>', 'Node path (e.g. "Canvas/Button")')
            .requiredOption('--type <componentType>', 'Component type (e.g. "cc.Sprite")')
            .option('--index <n>', 'Component index (if multiple of same type)')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                type: string;
                index?: string;
                json?: boolean;
            }) => {
                const params: Record<string, unknown> = {
                    path: options.path,
                    componentType: options.type,
                };
                const index = parseComponentIndex(options.index);
                if (index !== undefined) params.index = index;
                await this.executeComponentTool('query', 'scene-query-component', options.projectPath, params, options.json);
            });

        compCmd
            .command('add')
            .description('Add a component to a node')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--path <nodePath>', 'Node path')
            .requiredOption('--type <componentType>', 'Component type to add (e.g. "cc.Sprite")')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                type: string;
                json?: boolean;
            }) => {
                await this.executeComponentTool('add', 'scene-add-component', options.projectPath, {
                    path: options.path,
                    componentType: options.type,
                }, options.json);
            });

        compCmd
            .command('remove')
            .description('Remove a component from a node')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--path <nodePath>', 'Node path')
            .requiredOption('--type <componentType>', 'Component type to remove')
            .option('--index <n>', 'Component index (if multiple of same type)')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                type: string;
                index?: string;
                json?: boolean;
            }) => {
                const params: Record<string, unknown> = {
                    path: options.path,
                    componentType: options.type,
                };
                const index = parseComponentIndex(options.index);
                if (index !== undefined) params.index = index;
                await this.executeComponentTool('remove', 'scene-remove-component', options.projectPath, params, options.json);
            });

        compCmd
            .command('update')
            .description('Update component properties')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--path <nodePath>', 'Node path')
            .requiredOption('--type <componentType>', 'Component type')
            .requiredOption('--props <json>', 'Properties to update as JSON')
            .option('--index <n>', 'Component index (if multiple of same type)')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                type: string;
                props: string;
                index?: string;
                json?: boolean;
            }) => {
                let properties: Record<string, unknown>;
                try {
                    properties = JSON.parse(options.props);
                } catch {
                    console.error(chalk.red('✗ Invalid JSON for --props'));
                    process.exit(1);
                    return;
                }
                const params: Record<string, unknown> = {
                    path: options.path,
                    componentType: options.type,
                    properties,
                };
                const index = parseComponentIndex(options.index);
                if (index !== undefined) params.index = index;
                await this.executeComponentTool('update', 'scene-update-component', options.projectPath, params, options.json);
            });

        compCmd
            .command('list-types')
            .description('List all available component types')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                json?: boolean;
            }) => {
                await this.executeComponentTool('list-types', 'scene-list-component-types', options.projectPath, {}, options.json);
            });
    }

    private async executeComponentTool(
        label: string,
        toolName: string,
        projectPathRaw: string,
        params: Record<string, unknown>,
        json?: boolean,
    ): Promise<void> {
        try {
            const projectPath = this.validateProjectPath(projectPathRaw);
            const { port } = resolvePort(projectPath);

            const result = await sendBridgeRequest<ComponentResult>({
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
                        console.log(chalk.green(`✓ component ${label} successful`) + chalk.gray(` (${data.durationMs}ms)`));
                        if (data.result !== undefined && data.result !== null) {
                            console.log(JSON.stringify(data.result, null, 2));
                        }
                    } else {
                        console.log(chalk.red(`✗ component ${label} failed: ${data.error}`) + chalk.gray(` (${data.durationMs}ms)`));
                        process.exit(1);
                    }
                }
            } else {
                console.error(chalk.red(`✗ component ${label} failed: ${result.error?.message}`));
                process.exit(1);
            }
        } catch (error: any) {
            console.error(chalk.red(`✗ component ${label} error: ${error.message}`));
            process.exit(1);
        }
    }
}
