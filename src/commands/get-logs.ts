import chalk from 'chalk';
import { BaseCommand } from './base';
import { resolvePort } from '../core/editor/port-resolver';
import { sendBridgeRequest } from '../core/editor/bridge-client';

interface LogEntry {
    id: number;
    timestamp: string;
    level: string;
    message: string;
    source: 'main' | 'renderer' | 'preview';
}

interface GetLogsResult {
    totalCount: number;
    bufferedCount: number;
    displayedCount: number;
    logLevel: string;
    maxCount: number;
    searchText: string;
    logs: LogEntry[];
}

const LEVEL_COLORS: Record<string, (s: string) => string> = {
    debug: chalk.gray,
    log: chalk.white,
    info: chalk.cyan,
    warn: chalk.yellow,
    error: chalk.red,
};

export class GetLogsCommand extends BaseCommand {
    register(): void {
        this.program
            .command('get-logs')
            .description('Get console logs from the Cocos Creator editor')
            .requiredOption('--project-path <path>', 'Path to the Cocos project')
            .option('--log-level <level>', 'Minimum log level (debug|log|info|warn|error)', 'log')
            .option('--max-count <n>', 'Maximum number of log entries to return', parseInt, 100)
            .option('--search-text <text>', 'Filter logs by text')
            .option('--use-regex', 'Treat search-text as a regular expression')
            .option('--source <source>', 'Log source filter (preview|renderer|main|all)', 'preview')
            .option('--json', 'Output result as JSON')
            .action(async (options: {
                projectPath: string;
                logLevel: string;
                maxCount: number;
                searchText?: string;
                useRegex?: boolean;
                source: string;
                json?: boolean;
            }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const { port } = resolvePort(projectPath);

                    const params: Record<string, unknown> = {
                        logLevel: options.logLevel,
                        maxCount: options.maxCount,
                        source: options.source,
                    };
                    if (options.searchText) params.searchText = options.searchText;
                    if (options.useRegex) params.useRegex = true;

                    const result = await sendBridgeRequest<GetLogsResult>({
                        port,
                        method: 'get-logs',
                        params,
                        timeout: 10000,
                    });

                    if (result.success && result.data) {
                        const data = result.data;
                        if (options.json) {
                            console.log(JSON.stringify(data, null, 2));
                        } else {
                            console.log(chalk.gray(`Total: ${data.totalCount} | Buffered: ${data.bufferedCount} | Displayed: ${data.displayedCount}`));
                            if (data.logs.length === 0) {
                                console.log(chalk.gray('  (no logs)'));
                            } else {
                                for (const entry of data.logs) {
                                    const colorFn = LEVEL_COLORS[entry.level] || chalk.white;
                                    const tag = `[${entry.level.toUpperCase().padEnd(5)}]`;
                                    const ts = entry.timestamp.slice(11, 23);
                                    const src = chalk.gray(`(${entry.source})`);
                                    console.log(`${chalk.gray(ts)} ${colorFn(tag)} ${entry.message} ${src}`);
                                }
                            }
                        }
                    } else {
                        console.error(chalk.red(`✗ get-logs failed: ${result.error?.message}`));
                        process.exit(1);
                    }
                } catch (error: any) {
                    console.error(chalk.red(`✗ get-logs error: ${error.message}`));
                    process.exit(1);
                }
            });
    }
}