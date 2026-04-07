import chalk from 'chalk';
import { BaseCommand } from './base';
import { focusWindow } from '../core/editor/focus-window';

/**
 * Focus Window 命令类
 */
export class FocusWindowCommand extends BaseCommand {
    register(): void {
        this.program
            .command('focus-window')
            .description('Bring a Cocos Creator window to the front')
            .option('--project-path <path>', 'Filter by project path (matches window title)')
            .action((options: { projectPath?: string }) => {
                const result = focusWindow(options.projectPath);

                if (result.success) {
                    console.log(chalk.green(`✓ ${result.message}`));
                } else {
                    console.error(chalk.red(`✗ ${result.message}`));
                    process.exit(1);
                }
            });
    }
}