import chalk from 'chalk';
import { cpSync, existsSync, lstatSync, mkdirSync, readlinkSync, rmSync, symlinkSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { BaseCommand } from './base';

type InstallMode = 'symlink' | 'copy';

interface InstallProjectExtensionResult {
    success: boolean;
    sourceDir: string;
    targetDir: string;
    mode: InstallMode;
    changed: boolean;
    message: string;
}

function getExtensionSourceRoot(): string {
    return resolve(__dirname, '..', '..', 'extensions', 'cocos-cli-bridge');
}

function normalizePath(path: string): string {
    return resolve(path);
}

export class InstallProjectExtensionCommand extends BaseCommand {
    register(): void {
        this.program
            .command('install-project-extension')
            .description('Install cocos-cli-bridge into a target Cocos project')
            .requiredOption('--project-path <path>', 'Path to the target Cocos project')
            .option('--source-path <path>', 'Source cocos-cli-bridge directory')
            .option('--mode <mode>', 'Install mode: symlink or copy', 'symlink')
            .option('--force', 'Replace an existing target extension if it differs')
            .option('--json', 'Output result as JSON')
            .action((options: {
                projectPath: string;
                sourcePath?: string;
                mode?: string;
                force?: boolean;
                json?: boolean;
            }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const sourceDir = normalizePath(options.sourcePath || getExtensionSourceRoot());
                    const mode = this.parseMode(options.mode);
                    const targetParentDir = join(projectPath, 'extensions');
                    const targetDir = join(targetParentDir, 'cocos-cli-bridge');

                    if (!existsSync(sourceDir)) {
                        throw new Error(`Extension source directory not found: ${sourceDir}`);
                    }

                    mkdirSync(targetParentDir, { recursive: true });

                    const result = this.installExtension({
                        sourceDir,
                        targetDir,
                        mode,
                        force: options.force ?? false,
                    });

                    if (options.json) {
                        console.log(JSON.stringify(result, null, 2));
                        return;
                    }

                    const color = result.changed ? chalk.green : chalk.gray;
                    console.log(color(`✓ ${result.message}`));
                    console.log(chalk.gray(`  Source: ${result.sourceDir}`));
                    console.log(chalk.gray(`  Target: ${result.targetDir}`));
                    console.log(chalk.gray(`  Mode: ${result.mode}`));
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

    private parseMode(modeRaw?: string): InstallMode {
        if (!modeRaw || modeRaw === 'symlink' || modeRaw === 'copy') {
            return (modeRaw || 'symlink') as InstallMode;
        }
        throw new Error(`Invalid --mode: ${modeRaw}. Expected "symlink" or "copy".`);
    }

    private installExtension(params: {
        sourceDir: string;
        targetDir: string;
        mode: InstallMode;
        force: boolean;
    }): InstallProjectExtensionResult {
        const { sourceDir, targetDir, mode, force } = params;

        if (!existsSync(targetDir)) {
            this.createTarget(sourceDir, targetDir, mode);
            return {
                success: true,
                sourceDir,
                targetDir,
                mode,
                changed: true,
                message: `Installed cocos-cli-bridge via ${mode}`,
            };
        }

        const stat = lstatSync(targetDir);

        if (mode === 'symlink' && stat.isSymbolicLink()) {
            const currentLink = normalizePath(resolve(dirname(targetDir), readlinkSync(targetDir)));
            if (currentLink === sourceDir) {
                return {
                    success: true,
                    sourceDir,
                    targetDir,
                    mode,
                    changed: false,
                    message: 'cocos-cli-bridge symlink is already installed',
                };
            }
        }

        if (!force) {
            throw new Error(`Target extension already exists at ${targetDir}. Use --force to replace it.`);
        }

        rmSync(targetDir, { recursive: true, force: true });
        this.createTarget(sourceDir, targetDir, mode);

        return {
            success: true,
            sourceDir,
            targetDir,
            mode,
            changed: true,
            message: `Replaced existing cocos-cli-bridge via ${mode}`,
        };
    }

    private createTarget(sourceDir: string, targetDir: string, mode: InstallMode): void {
        if (mode === 'symlink') {
            symlinkSync(sourceDir, targetDir, 'dir');
            return;
        }

        cpSync(sourceDir, targetDir, {
            recursive: true,
            force: true,
        });
    }
}
