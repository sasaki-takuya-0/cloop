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

export class AssetCommand extends BaseCommand {
    register(): void {
        const assetCmd = this.program
            .command('asset')
            .description('Asset operations in the Cocos Creator project');

        this.registerAssetSubcommand(assetCmd, 'query', 'Query asset info by URL, UUID, or path', 'assets-query-asset-info');
        this.registerAssetSubcommand(assetCmd, 'query-meta', 'Query asset meta by URL, UUID, or path', 'assets-query-asset-meta');
        this.registerAssetSubcommand(assetCmd, 'query-uuid', 'Query UUID by URL or path', 'assets-query-uuid');
        this.registerAssetSubcommand(assetCmd, 'query-path', 'Query file path by URL or UUID', 'assets-query-path');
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
                        console.error(chalk.red(`✗ ${toolName} failed: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ ${name} error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}