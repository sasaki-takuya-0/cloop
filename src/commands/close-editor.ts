import chalk from 'chalk';
import { BaseCommand } from './base';
import { closeEditor } from '../core/editor/editor-process';

export class CloseEditorCommand extends BaseCommand {
    register(): void {
        this.program
            .command('close-editor')
            .description('Close Cocos Creator editor for a project')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--force', 'Force kill the editor process (SIGKILL)')
            .option('--json', 'Output result as JSON')
            .action((options: {
                projectPath: string;
                force?: boolean;
                json?: boolean;
            }) => {
                const projectPath = this.validateProjectPath(options.projectPath);
                const result = closeEditor({ projectPath, force: options.force });

                if (options.json) {
                    console.log(JSON.stringify(result, null, 2));
                    if (!result.success) process.exit(1);
                } else {
                    if (result.success) {
                        console.log(chalk.green(`✓ ${result.message}`));
                    } else {
                        console.error(chalk.red(`✗ ${result.message}`));
                        process.exit(1);
                    }
                }
            });
    }
}