import chalk from 'chalk';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'fs';
import { join, resolve } from 'path';
import { BaseCommand } from './base';

interface InstallProjectSkillsResult {
    success: boolean;
    sourceDir: string;
    targetDir: string;
    installedSkills: string[];
    removedSkills: string[];
}

function getSkillSourceRoot(): string {
    return resolve(__dirname, '..', '..', '.claude', 'skills');
}

function listCloopSkillDirectories(sourceDir: string): string[] {
    return readdirSync(sourceDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && entry.name.startsWith('cloop-'))
        .map((entry) => entry.name)
        .sort();
}

export class InstallProjectSkillsCommand extends BaseCommand {
    register(): void {
        this.program
            .command('install-project-skills')
            .description('Copy cloop skill templates into a target Cocos project')
            .requiredOption('--project-path <path>', 'Path to the target Cocos project')
            .option('--clean', 'Remove existing cloop-* skill directories in the target project before install')
            .option('--json', 'Output result as JSON')
            .action((options: {
                projectPath: string;
                clean?: boolean;
                json?: boolean;
            }) => {
                try {
                    const projectPath = this.validateProjectPath(options.projectPath);
                    const sourceDir = getSkillSourceRoot();
                    const targetDir = join(projectPath, '.claude', 'skills');

                    if (!existsSync(sourceDir)) {
                        throw new Error(`Skill source directory not found: ${sourceDir}`);
                    }

                    mkdirSync(targetDir, { recursive: true });

                    const skillDirs = listCloopSkillDirectories(sourceDir);
                    const removedSkills: string[] = [];

                    if (options.clean && existsSync(targetDir)) {
                        const targetEntries = readdirSync(targetDir, { withFileTypes: true })
                            .filter((entry) => entry.isDirectory() &&
                                (entry.name.startsWith('cloop-') || entry.name.startsWith('cocos-')))
                            .map((entry) => entry.name);

                        for (const skillName of targetEntries) {
                            rmSync(join(targetDir, skillName), { recursive: true, force: true });
                            removedSkills.push(skillName);
                        }
                    }

                    // Always remove legacy cocos-* skills (even without --clean)
                    if (!options.clean && existsSync(targetDir)) {
                        const legacyEntries = readdirSync(targetDir, { withFileTypes: true })
                            .filter((entry) => entry.isDirectory() && entry.name.startsWith('cocos-'))
                            .map((entry) => entry.name);
                        for (const skillName of legacyEntries) {
                            rmSync(join(targetDir, skillName), { recursive: true, force: true });
                            removedSkills.push(skillName);
                        }
                    }

                    for (const skillName of skillDirs) {
                        cpSync(join(sourceDir, skillName), join(targetDir, skillName), {
                            recursive: true,
                            force: true,
                        });
                    }

                    const result: InstallProjectSkillsResult = {
                        success: true,
                        sourceDir,
                        targetDir,
                        installedSkills: skillDirs,
                        removedSkills,
                    };

                    if (options.json) {
                        console.log(JSON.stringify(result, null, 2));
                        return;
                    }

                    console.log(chalk.green(`✓ Installed ${skillDirs.length} cloop skill(s) into ${targetDir}`));
                    if (removedSkills.length > 0) {
                        console.log(chalk.gray(`• Removed stale skills: ${removedSkills.join(', ')}`));
                    }
                    for (const skillName of skillDirs) {
                        console.log(chalk.gray(`  - ${skillName}`));
                    }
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
