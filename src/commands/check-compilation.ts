import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface CompilationDiagnostic {
    file: string;
    line: number;
    column: number;
    code: string;
    message: string;
    severity: 'error' | 'warning';
}

interface CheckCompilationResult {
    success: boolean;
    errorCount: number;
    warningCount: number;
    diagnostics: CompilationDiagnostic[];
    durationMs: number;
}

export class CheckCompilationCommand extends BaseCommand {
    register(): void {
        this.program
            .command('check-compilation')
            .description('Run TypeScript compilation check on the Cocos project')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                json?: boolean;
            }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const { port } = resolvePort(projectPath);

                    const result = await sendBridgeRequest<CheckCompilationResult>({
                        port,
                        method: 'check-compilation',
                        params: {},
                        timeout: 60000,
                    });

                    if (result.success && result.data) {
                        if (options.json) {
                            console.log(JSON.stringify(result.data, null, 2));
                        } else {
                            const data = result.data;
                            const duration = (data.durationMs / 1000).toFixed(1);

                            if (data.success) {
                                console.log(chalk.green(`✓ Compilation passed (${duration}s)`));
                            } else {
                                console.log(chalk.red(`✗ Compilation failed: ${data.errorCount} error(s), ${data.warningCount} warning(s) (${duration}s)`));
                                for (const d of data.diagnostics) {
                                    const color = d.severity === 'error' ? chalk.red : chalk.yellow;
                                    console.log(color(`  ${d.file}(${d.line},${d.column}): ${d.severity} ${d.code}: ${d.message}`));
                                }
                            }
                        }

                        if (!result.data.success) {
                            process.exit(1);
                        }
                    } else {
                        console.error(chalk.red(`✗ Compilation check failed: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ Error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}