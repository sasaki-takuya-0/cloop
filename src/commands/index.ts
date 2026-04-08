/**
 * 命令模块导出
 */

import { BuildCommand } from './build';
import { McpServerCommand } from './mcp-server';
import { CreateCommand } from './create';
import { MakeCommand } from './make';
import { RunCommand } from './run';
import { FocusWindowCommand } from './focus-window';
import { BridgeStatusCommand } from './bridge-status';
import { ScreenshotCommand } from './screenshot';
import { GetMenuItemsCommand } from './get-menu-items';
import { ExecuteMenuItemCommand } from './execute-menu-item';
import { GetLogsCommand } from './get-logs';
import { ClearConsoleCommand } from './clear-console';
import { PlayModeCommand } from './preview';
import { CheckCompilationCommand } from './check-compilation';
import { ExecuteScriptCommand } from './execute-script';
import { LaunchEditorCommand } from './launch-editor';
import { CloseEditorCommand } from './close-editor';
import { NodeCommand } from './node';
import { AssetCommand } from './asset';
import { SceneCommand } from './scene';
import { ComponentCommand } from './component';
import { PrefabCommand } from './prefab';
import { ConfigCommand } from './config';
import { InstallProjectSkillsCommand } from './install-project-skills';
import { InstallProjectExtensionCommand } from './install-project-extension';
import { RefreshProjectExtensionCommand } from './refresh-project-extension';

export { BaseCommand, CommandUtils } from './base';
export { BuildCommand } from './build';
export { McpServerCommand } from './mcp-server';
export { CreateCommand } from './create';
export { MakeCommand } from './make';
export { RunCommand } from './run';
export { FocusWindowCommand } from './focus-window';
export { BridgeStatusCommand } from './bridge-status';
export { ScreenshotCommand } from './screenshot';
export { GetMenuItemsCommand } from './get-menu-items';
export { ExecuteMenuItemCommand } from './execute-menu-item';
export { GetLogsCommand } from './get-logs';
export { ClearConsoleCommand } from './clear-console';
export { PlayModeCommand } from './preview';
export { CheckCompilationCommand } from './check-compilation';
export { ExecuteScriptCommand } from './execute-script';
export { LaunchEditorCommand } from './launch-editor';
export { CloseEditorCommand } from './close-editor';
export { NodeCommand } from './node';
export { AssetCommand } from './asset';
export { SceneCommand } from './scene';
export { ComponentCommand } from './component';
export { PrefabCommand } from './prefab';
export { ConfigCommand } from './config';
export { InstallProjectSkillsCommand } from './install-project-skills';
export { InstallProjectExtensionCommand } from './install-project-extension';
export { RefreshProjectExtensionCommand } from './refresh-project-extension';

/**
 * 所有命令类的类型
 */
export type CommandClass = BuildCommand | McpServerCommand | CreateCommand | MakeCommand | RunCommand | FocusWindowCommand | BridgeStatusCommand | ScreenshotCommand | GetMenuItemsCommand | ExecuteMenuItemCommand | GetLogsCommand | ClearConsoleCommand | PlayModeCommand | CheckCompilationCommand | ExecuteScriptCommand | LaunchEditorCommand | CloseEditorCommand | NodeCommand | AssetCommand | SceneCommand | ComponentCommand | PrefabCommand | ConfigCommand | InstallProjectSkillsCommand | InstallProjectExtensionCommand | RefreshProjectExtensionCommand;

/**
 * 命令注册器
 */
export class CommandRegistry {
    private commands: CommandClass[] = [];

    /**
     * 注册命令
     */
    register(command: CommandClass): void {
        this.commands.push(command);
    }

    /**
     * 注册所有命令
     */
    registerAll(): void {
        this.commands.forEach(command => command.register());
    }

    /**
     * 获取所有命令
     */
    getAllCommands(): CommandClass[] {
        return [...this.commands];
    }
}
