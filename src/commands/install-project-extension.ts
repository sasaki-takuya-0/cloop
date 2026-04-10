import chalk from 'chalk';
import { cpSync, existsSync, lstatSync, mkdirSync, rmSync } from 'fs';
import { join, resolve } from 'path';
import { BaseCommand } from './base';

export interface InstallProjectExtensionResult {
    success: boolean;
    sourceDir: string;
    targetDir: string;
    changed: boolean;
    message: string;
}

export function getExtensionSourceRoot(): string {
    return resolve(__dirname, '..', '..', 'extensions', 'cloop-bridge');
}

function normalizePath(path: string): string {
    return resolve(path);
}

export function installProjectExtensionCopy(params: {
    sourceDir: string;
    targetDir: string;
    force: boolean;
}): InstallProjectExtensionResult {
    const sourceDir = normalizePath(params.sourceDir);
    const targetDir = normalizePath(params.targetDir);

    if (!existsSync(sourceDir)) {
        throw new Error(`Extension source directory not found: ${sourceDir}`);
    }

    mkdirSync(join(targetDir, '..'), { recursive: true });

    // Remove legacy cocos-cli-bridge extension to prevent port conflicts
    const legacyDir = join(targetDir, '..', 'cocos-cli-bridge');
    const removedLegacy = existsSync(legacyDir);
    if (removedLegacy) {
        rmSync(legacyDir, { recursive: true, force: true });
    }

    if (!existsSync(targetDir)) {
        cpSync(sourceDir, targetDir, {
            recursive: true,
            force: true,
        });
        return {
            success: true,
            sourceDir,
            targetDir,
            changed: true,
            message: 'Installed cloop-bridge via copy'
                + (removedLegacy ? ' (removed legacy cocos-cli-bridge)' : ''),
        };
    }

    if (!params.force) {
        throw new Error(`Target extension already exists at ${targetDir}. Use --force to replace it.`);
    }

    const stat = lstatSync(targetDir);
    rmSync(targetDir, { recursive: true, force: true });
    cpSync(sourceDir, targetDir, {
        recursive: true,
        force: true,
    });

    const base = stat.isSymbolicLink()
        ? 'Replaced existing cloop-bridge symlink with copied files'
        : 'Replaced existing cloop-bridge via copy';
    return {
        success: true,
        sourceDir,
        targetDir,
        changed: true,
        message: base + (removedLegacy ? ' (removed legacy cocos-cli-bridge)' : ''),
    };
}

export class InstallProjectExtensionCommand extends BaseCommand {
    register(): void {
        this.program
            .command('install-project-extension')
            .description('Copy cloop-bridge into a target Cocos project')
            .requiredOption('--project-path <path>', 'Path to the target Cocos project')
            .option('--source-path <path>', 'Source cloop-bridge directory')
            .option('--force', 'Replace an existing target extension')
            .option('--json', 'Output result as JSON')
            .action((options: {
                projectPath: string;
                sourcePath?: string;
                force?: boolean;
                json?: boolean;
            }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const sourceDir = normalizePath(options.sourcePath || getExtensionSourceRoot());
                    const targetDir = join(projectPath, 'extensions', 'cloop-bridge');
                    const result = installProjectExtensionCopy({
                        sourceDir,
                        targetDir,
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
