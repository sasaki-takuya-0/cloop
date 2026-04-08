import chalk from 'chalk';
import { BaseCommand } from './base';
import { closeEditor } from '../core/editor/editor-process';
import { sendProjectRequest } from '../core/editor/bridge-client';

interface SceneCleanupResult {
    success: boolean;
    data?: unknown;
    error?: string;
    durationMs: number;
}

interface PreCloseCleanupStatus {
    attempted: boolean;
    success: boolean;
    mode: 'discard' | 'save' | 'skip';
    message: string;
}

async function discardCurrentSceneIfPossible(projectPath: string, force?: boolean): Promise<PreCloseCleanupStatus> {
    if (force) {
        return { attempted: false, success: true, mode: 'skip', message: 'Skipped pre-close cleanup because --force was used' };
    }

    const result = await sendProjectRequest<SceneCleanupResult>(projectPath, 'scene-discard-current-changes', {}, {
        timeout: 15000,
        maxRetries: 1,
    });

    if (!result.success) {
        return {
            attempted: true,
            success: false,
            mode: 'discard',
            message: `Pre-close discard failed: ${result.error?.message || 'Bridge unavailable'}`,
        };
    }

    const data = result.data;
    if (data?.success) {
        const payload = data.data as { discarded?: boolean; reason?: string } | undefined;
        if (payload?.discarded) {
            return {
                attempted: true,
                success: true,
                mode: 'discard',
                message: `Discarded unsaved scene changes (${data.durationMs}ms)`,
            };
        }
        return {
            attempted: true,
            success: true,
            mode: 'discard',
            message: payload?.reason || 'No scene cleanup was needed',
        };
    }

    return {
        attempted: true,
        success: false,
        mode: 'discard',
        message: `Pre-close discard failed: ${data?.error || 'Unknown cleanup error'}`,
    };
}

export class CloseEditorCommand extends BaseCommand {
    register(): void {
        this.program
            .command('close-editor')
            .description('Close Cocos Creator editor for a project')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--force', 'Force kill the editor process (SIGKILL)')
            .option('--skip-discard', 'Skip discarding the current unsaved scene changes before closing')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                force?: boolean;
                skipDiscard?: boolean;
                json?: boolean;
            }) => {
                const projectPath = this.validateProjectPath(options.projectPath);
                const cleanupStatus = options.skipDiscard
                    ? { attempted: false, success: true, mode: 'skip' as const, message: 'Skipped pre-close discard because --skip-discard was used' }
                    : await discardCurrentSceneIfPossible(projectPath, options.force);

                if (!cleanupStatus.success) {
                    if (options.json) {
                        console.log(JSON.stringify({
                            success: false,
                            message: 'Editor was not closed because pre-close discard failed',
                            preCloseCleanup: cleanupStatus,
                        }, null, 2));
                    } else {
                        console.error(chalk.red(`✗ ${cleanupStatus.message}`));
                        console.error(chalk.yellow('  Use --skip-discard only if you accept the save prompt risk.'));
                    }
                    process.exit(1);
                }

                const result = closeEditor({ projectPath, force: options.force });

                if (options.json) {
                    console.log(JSON.stringify({
                        ...result,
                        preCloseCleanup: cleanupStatus,
                    }, null, 2));
                    if (!result.success) process.exit(1);
                } else {
                    if (cleanupStatus.attempted) {
                        console.log(chalk.gray(`• ${cleanupStatus.message}`));
                    }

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
