import chalk from 'chalk';
import { execSync } from 'child_process';
import { join } from 'path';
import { BaseCommand } from './base';
import { getExtensionSourceRoot, installProjectExtensionCopy } from './install-project-extension';

interface RefreshProjectExtensionResult {
    success: boolean;
    build: {
        success: boolean;
        command: string;
    };
    install: {
        success: boolean;
        sourceDir: string;
        targetDir: string;
        changed: boolean;
        message: string;
    };
}

function getRepoRoot(): string {
    return join(__dirname, '..', '..');
}

export class RefreshProjectExtensionCommand extends BaseCommand {
    register(): void {
        this.program
            .command('refresh-project-extension')
            .description('Build cocos-cli-bridge and copy it into a target Cocos project')
            .requiredOption('--project-path <path>', 'Path to the target Cocos project')
            .option('--source-path <path>', 'Source cocos-cli-bridge directory')
            .option('--json', 'Output result as JSON')
            .action((options: {
                projectPath: string;
                sourcePath?: string;
                json?: boolean;
            }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const repoRoot = getRepoRoot();
                    const sourceDir = options.sourcePath || getExtensionSourceRoot();
                    const targetDir = join(projectPath, 'extensions', 'cocos-cli-bridge');
                    const buildCommand = 'npx tsc -p extensions/cocos-cli-bridge/tsconfig.json';

                    execSync(buildCommand, {
                        cwd: repoRoot,
                        stdio: 'inherit',
                    });

                    const install = installProjectExtensionCopy({
                        sourceDir,
                        targetDir,
                        force: true,
                    });

                    const result: RefreshProjectExtensionResult = {
                        success: true,
                        build: {
                            success: true,
                            command: buildCommand,
                        },
                        install,
                    };

                    if (options.json) {
                        console.log(JSON.stringify(result, null, 2));
                        return;
                    }

                    console.log(chalk.green('✓ Built cocos-cli-bridge and refreshed target project extension'));
                    console.log(chalk.gray(`  Build: ${buildCommand}`));
                    console.log(chalk.gray(`  Source: ${install.sourceDir}`));
                    console.log(chalk.gray(`  Target: ${install.targetDir}`));
                } catch (error: any) {
                    if (options.json) {
                        console.log(JSON.stringify({
                            success: false,
                            message: error.message || String(error),
                        }, null, 2));
                    } else {
                        console.error(chalk.red(`✗ ${error.message || String(error)}`));
                    }
                    process.exit(1);
                }
            });
    }
}
