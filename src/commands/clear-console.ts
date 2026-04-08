import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface ClearConsoleResult {
    success: boolean;
    clearedCount: number;
}

export class ClearConsoleCommand extends BaseCommand {
    register(): void {
        this.program
            .command('clear-console')
            .description('Clear console logs in the Cocos Creator editor')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--add-confirmation-message', 'Add confirmation message after clearing')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                addConfirmationMessage?: boolean;
                json?: boolean;
            }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const { port } = resolvePort(projectPath);

                    const params: Record<string, unknown> = {};
                    if (options.addConfirmationMessage) params.addConfirmationMessage = true;

                    const result = await sendBridgeRequest<ClearConsoleResult>({
                        port,
                        method: 'clear-console',
                        params,
                        timeout: 10000,
                    });

                    if (result.success && result.data) {
                        if (options.json) {
                            console.log(JSON.stringify(result.data, null, 2));
                        } else {
                            console.log(chalk.green(`✓ Console cleared (${result.data.clearedCount} entries removed)`));
                        }
                    } else {
                        console.error(chalk.red(`✗ clear-console failed: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ clear-console error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}