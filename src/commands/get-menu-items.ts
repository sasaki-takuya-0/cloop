import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface MenuItem {
    path: string;
    enabled: boolean;
    visible: boolean;
    type: string;
}

interface GetMenuItemsResult {
    items: MenuItem[];
    totalCount: number;
}

export class GetMenuItemsCommand extends BaseCommand {
    register(): void {
        this.program
            .command('get-menu-items')
            .description('List menu items of the Cocos Creator editor')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--filter-text <text>', 'Filter menu items by text (case-insensitive)')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                filterText?: string;
                json?: boolean;
            }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const { port } = resolvePort(projectPath);

                    const params: Record<string, unknown> = {};
                    if (options.filterText) params.filterText = options.filterText;

                    const result = await sendBridgeRequest<GetMenuItemsResult>({
                        port,
                        method: 'get-menu-items',
                        params,
                        timeout: 5000,
                    });

                    if (result.success && result.data) {
                        if (options.json) {
                            console.log(JSON.stringify(result.data, null, 2));
                        } else {
                            const { items, totalCount } = result.data;
                            console.log(chalk.gray(`Total: ${totalCount} items${options.filterText ? `, filtered: ${items.length}` : ''}`));
                            for (const item of items) {
                                const status = item.enabled ? chalk.green('●') : chalk.gray('○');
                                console.log(`  ${status} ${item.path}`);
                            }
                        }
                    } else {
                        console.error(chalk.red(`✗ Failed to get menu items: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ Error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}