import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface ExecuteMenuItemResult {
    success: boolean;
    menuItemPath: string;
    label: string;
}

export class ExecuteMenuItemCommand extends BaseCommand {
    register(): void {
        this.program
            .command('execute-menu-item')
            .description('Execute a menu item in the Cocos Creator editor by path')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .requiredOption('--menu-item-path <path>', 'Menu item path (e.g. "File/Save Scene")')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                menuItemPath: string;
                json?: boolean;
            }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const { port } = resolvePort(projectPath);

                    const result = await sendBridgeRequest<ExecuteMenuItemResult>({
                        port,
                        method: 'execute-menu-item',
                        params: { menuItemPath: options.menuItemPath },
                        timeout: 10000,
                    });

                    if (result.success && result.data) {
                        if (options.json) {
                            console.log(JSON.stringify(result.data, null, 2));
                        } else {
                            console.log(chalk.green(`✓ Executed: ${result.data.menuItemPath}`));
                        }
                    } else {
                        console.error(chalk.red(`✗ Failed: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ Error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}