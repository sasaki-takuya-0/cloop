import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface AssetQueryInfoResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

interface AssetCrudResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

function parseJsonLikeValue(raw: string): unknown {
    try {
        return JSON.parse(raw);
    } catch {
        return raw;
    }
}

export class AssetCommand extends BaseCommand {
    register(): void {
        const assetCmd = this.program
            .command('asset')
            .description('Asset operations in the Cocos Creator project');

        this.registerAssetSubcommand(assetCmd, 'query', 'Query asset info by URL, UUID, or path', 'assets-query-asset-info');
        this.registerAssetSubcommand(assetCmd, 'query-meta', 'Query asset meta by URL, UUID, or path', 'assets-query-asset-meta');
        this.registerAssetSubcommand(assetCmd, 'query-uuid', 'Query UUID by URL or path', 'assets-query-uuid');
        this.registerAssetSubcommand(assetCmd, 'query-path', 'Query file path by URL or UUID', 'assets-query-path');

        // Batch 8: Asset CRUD
        this.registerAssetCrudCommand(assetCmd, 'create', 'Create a new asset', 'assets-create', {
            required: [['--url <url>', 'Asset URL (db://assets/...)']],
            optional: [['--content <text>', 'Initial content']],
            buildParams: (opts: any) => ({ url: opts.url, content: opts.content }),
        });
        this.registerAssetCrudCommand(assetCmd, 'save', 'Save asset content', 'assets-save', {
            required: [['--url <url>', 'Asset URL (db://assets/...)'], ['--content <text>', 'Content to save']],
            buildParams: (opts: any) => ({ url: opts.url, content: opts.content }),
        });
        this.registerAssetCrudCommand(assetCmd, 'delete', 'Delete an asset', 'assets-delete', {
            required: [['--url <url>', 'Asset URL (db://assets/...)']],
            buildParams: (opts: any) => ({ url: opts.url }),
        });
        this.registerAssetCrudCommand(assetCmd, 'rename', 'Rename an asset', 'assets-rename', {
            required: [['--source <url>', 'Source asset URL'], ['--new-name <name>', 'New name']],
            buildParams: (opts: any) => ({ sourceUrl: opts.source, newName: opts.newName }),
        });
        this.registerAssetCrudCommand(assetCmd, 'move', 'Move an asset', 'assets-move', {
            required: [['--source <url>', 'Source asset URL'], ['--target <url>', 'Target asset URL']],
            buildParams: (opts: any) => ({ sourceUrl: opts.source, targetUrl: opts.target }),
        });
        this.registerAssetCrudCommand(assetCmd, 'import', 'Import an external file as asset', 'assets-import', {
            required: [['--source <filepath>', 'Source file path'], ['--target <url>', 'Target asset URL']],
            optional: [['--type <type>', 'Image type (sprite-frame, texture, normal-map)']],
            buildParams: (opts: any) => ({ sourcePath: opts.source, targetUrl: opts.target, type: opts.type }),
        });
        this.registerAssetCrudCommand(assetCmd, 'reimport', 'Reimport an asset', 'assets-reimport', {
            required: [['--url <url>', 'Asset URL (db://assets/...)']],
            buildParams: (opts: any) => ({ url: opts.url }),
        });
        this.registerAssetCrudCommand(assetCmd, 'refresh', 'Refresh asset database', 'assets-refresh', {
            optional: [['--url <url>', 'Asset URL (defaults to db://assets)']],
            buildParams: (opts: any) => ({ url: opts.url ?? 'db://assets' }),
        });

        // Batch 9: Asset extras
        this.registerAssetCrudCommand(assetCmd, 'query-url', 'Query URL by UUID', 'assets-query-url', {
            required: [['--uuid <uuid>', 'Asset UUID']],
            buildParams: (opts: any) => ({ uuid: opts.uuid }),
        });
        this.registerAssetCrudCommand(assetCmd, 'query-user-data', 'Query asset user data', 'assets-query-user-data', {
            required: [['--url <url>', 'Asset URL']],
            buildParams: (opts: any) => ({ url: opts.url }),
        });
        this.registerAssetCrudCommand(assetCmd, 'update-user-data', 'Update asset user data', 'assets-update-user-data', {
            required: [['--url <url>', 'Asset URL'], ['--data-path <path>', 'Data path'], ['--value <json>', 'Value (JSON)']],
            buildParams: (opts: any) => ({ url: opts.url, dataPath: opts.dataPath, value: parseJsonLikeValue(opts.value) }),
        });
        this.registerAssetCrudCommand(assetCmd, 'update-default-user-data', 'Update default asset user data', 'assets-update-default-user-data', {
            required: [['--handler <handler>', 'Handler name'], ['--data-path <path>', 'Data path'], ['--value <json>', 'Value (JSON)']],
            buildParams: (opts: any) => ({ handler: opts.handler, dataPath: opts.dataPath, value: parseJsonLikeValue(opts.value) }),
        });
    }

    private registerAssetCrudCommand(
        parent: any,
        name: string,
        description: string,
        toolName: string,
        config: {
            required?: [string, string][];
            optional?: [string, string][];
            buildParams: (opts: any) => Record<string, unknown>;
        },
    ): void {
        let cmd = parent.command(name).description(description)
            .requiredOption('--project-path <path>', 'Path to the Cocos project');

        for (const [flag, desc] of config.required || []) {
            cmd = cmd.requiredOption(flag, desc);
        }
        for (const [flag, desc] of config.optional || []) {
            cmd = cmd.option(flag, desc);
        }
        cmd = cmd.option('--json', 'Output result as JSON');

        cmd.action(async (options: any) => {
            try {
                const projectPath = this.validateProjectPath(options.projectPath);
                const { port } = resolvePort(projectPath);
                const params = config.buildParams(options);

                const result = await sendBridgeRequest<AssetCrudResult>({
                    port,
                    method: toolName,
                    params,
                    timeout: 35000,
                });

                if (result.success && result.data) {
                    const data = result.data;
                    if (options.json) {
                        console.log(JSON.stringify(data, null, 2));
                    } else {
                        if (data.success) {
                            console.log(chalk.green(`✓ ${name} successful`) + chalk.gray(` (${data.durationMs}ms)`));
                            if (data.data !== undefined && data.data !== null) {
                                console.log(JSON.stringify(data.data, null, 2));
                            }
                        } else {
                            console.log(chalk.red(`✗ ${name} failed: ${data.error}`) + chalk.gray(` (${data.durationMs}ms)`));
                            process.exit(1);
                        }
                    }
                } else {
                    console.error(chalk.red(`✗ ${name} failed: ${result.error?.message}`));
                    process.exit(1);
                }
            } catch (error: any) {
                console.error(chalk.red(`✗ ${name} error: ${error.message}`));
                process.exit(1);
            }
        });
    }

    private registerAssetSubcommand(parent: any, name: string, description: string, toolName: string): void {
        parent
            .command(name)
            .description(description)
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--url <url>', 'Asset URL (db://assets/...), UUID, or path')
            .option('--json', 'Output result as JSON')
            .action(async (options: { projectPath: string; url: string; json?: boolean }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const { port } = resolvePort(projectPath);

                    const result = await sendBridgeRequest<AssetQueryInfoResult>({
                        port,
                        method: toolName,
                        params: { url: options.url },
                        timeout: 35000,
                    });

                    if (result.success && result.data) {
                        const data = result.data;
                        if (options.json) {
                            console.log(JSON.stringify(data, null, 2));
                        } else {
                            if (data.success) {
                                console.log(chalk.green(`✓ ${name} successful`) + chalk.gray(` (${data.durationMs}ms)`));
                                if (data.data !== undefined && data.data !== null) {
                                    console.log(JSON.stringify(data.data, null, 2));
                                }
                            } else {
                                console.log(chalk.red(`✗ ${name} failed: ${data.error}`) + chalk.gray(` (${data.durationMs}ms)`));
                                process.exit(1);
                            }
                        }
                    } else {
                        console.error(chalk.red(`✗ ${name} failed: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ ${name} error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}
