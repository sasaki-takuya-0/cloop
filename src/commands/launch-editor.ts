import chalk from 'chalk';
import { BaseCommand } from './base';
import { launchEditor } from '../core/editor/editor-process';

export class LaunchEditorCommand extends BaseCommand {
    register(): void {
        this.program
            .command('launch-editor')
            .description('Launch Cocos Creator editor for a project')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--editor-path <path>', 'Path to CocosCreator.app (auto-detected if omitted)')
            .option('--json', 'Output result as JSON')
            .action((options: {
                projectPath: string;
                editorPath?: string;
                json?: boolean;
            }) => {
                const projectPath = this.validateProjectPath(options.projectPath);
                const result = launchEditor({ projectPath, editorPath: options.editorPath });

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