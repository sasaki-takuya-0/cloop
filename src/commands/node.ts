import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface SceneNodeResult {
    success: boolean;
    result?: unknown;
    error?: string;
    durationMs: number;
}

function parseVec3(value: string): { x: number; y: number; z: number } {
    const parts = value.split(',').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) {
        throw new Error(`Invalid vector format: "${value}". Expected "x,y,z" (e.g. "10,20,0")`);
    }
    return { x: parts[0], y: parts[1], z: parts[2] };
}

export class NodeCommand extends BaseCommand {
    register(): void {
        const nodeCmd = this.program
            .command('node')
            .description('Node operations in the Cocos Creator scene');

        nodeCmd
            .command('query')
            .description('Query node details by path in the current scene')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--path <nodePath>', 'Node path to query (e.g. "Canvas/Button")', '/')
            .option('--no-children', 'Do not include children nodes')
            .option('--components', 'Include component details')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                children: boolean;
                components?: boolean;
                json?: boolean;
            }) => {
                await this.executeNodeTool('scene-query-node', options.projectPath, {
                    path: options.path,
                    queryChildren: options.children,
                    queryComponents: options.components ?? false,
                }, options.json);
            });

        nodeCmd
            .command('create')
            .description('Create an empty node in the scene')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--parent <path>', 'Parent node path (default: scene root)')
            .option('--name <name>', 'Name for the new node')
            .option('--position <x,y,z>', 'Initial position (e.g. "10,20,0")')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                parent?: string;
                name?: string;
                position?: string;
                json?: boolean;
            }) => {
                const params: Record<string, unknown> = {};
                if (options.parent) params.path = options.parent;
                if (options.name) params.name = options.name;
                if (options.position) params.position = parseVec3(options.position);
                await this.executeNodeTool('scene-create-node-by-type', options.projectPath, params, options.json);
            });

        nodeCmd
            .command('create-from-asset')
            .description('Create a node from an asset (e.g. Prefab)')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--asset-uuid <uuid>', 'UUID of the asset to instantiate')
            .option('--parent <path>', 'Parent node path (default: scene root)')
            .option('--name <name>', 'Name for the new node')
            .option('--position <x,y,z>', 'Initial position (e.g. "10,20,0")')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                assetUuid: string;
                parent?: string;
                name?: string;
                position?: string;
                json?: boolean;
            }) => {
                const params: Record<string, unknown> = { assetUuid: options.assetUuid };
                if (options.parent) params.path = options.parent;
                if (options.name) params.name = options.name;
                if (options.position) params.position = parseVec3(options.position);
                await this.executeNodeTool('scene-create-node-by-asset', options.projectPath, params, options.json);
            });

        nodeCmd
            .command('update')
            .description('Update node properties (name, active, position, rotation, scale, layer)')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--path <nodePath>', 'Node path to update')
            .option('--name <name>', 'New name')
            .option('--active <bool>', 'Set active state (true/false)')
            .option('--position <x,y,z>', 'Set position (e.g. "10,20,0")')
            .option('--rotation <x,y,z>', 'Set rotation in euler angles (e.g. "0,90,0")')
            .option('--scale <x,y,z>', 'Set scale (e.g. "2,2,2")')
            .option('--layer <number>', 'Set layer value')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                name?: string;
                active?: string;
                position?: string;
                rotation?: string;
                scale?: string;
                layer?: string;
                json?: boolean;
            }) => {
                const params: Record<string, unknown> = { path: options.path };
                if (options.name !== undefined) params.name = options.name;
                if (options.active !== undefined) params.active = options.active === 'true';
                if (options.position) params.position = parseVec3(options.position);
                if (options.rotation) params.rotation = parseVec3(options.rotation);
                if (options.scale) params.scale = parseVec3(options.scale);
                if (options.layer !== undefined) params.layer = Number(options.layer);
                await this.executeNodeTool('scene-update-node', options.projectPath, params, options.json);
            });

        nodeCmd
            .command('delete')
            .description('Delete a node from the scene')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--path <nodePath>', 'Node path to delete')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                path: string;
                json?: boolean;
            }) => {
                await this.executeNodeTool('scene-delete-node', options.projectPath, { path: options.path }, options.json);
            });
    }

    private async executeNodeTool(
        toolName: string,
        projectPathRaw: string,
        params: Record<string, unknown>,
        json?: boolean,
    ): Promise<void> {
        try {
            const projectPath = this.validateProjectPath(projectPathRaw);
            const { port } = resolvePort(projectPath);

            const result = await sendBridgeRequest<SceneNodeResult>({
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
                        if (data.result !== undefined && data.result !== null) {
                            console.log(JSON.stringify(data.result, null, 2));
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