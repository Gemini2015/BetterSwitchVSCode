import * as vscode from 'vscode';
import { betterSwitch } from './betterSwitch';

export function activate(context: vscode.ExtensionContext) {
    const disposable = vscode.commands.registerCommand('betterSwitch.switch', betterSwitch);
    context.subscriptions.push(disposable);
}

export function deactivate() {}
