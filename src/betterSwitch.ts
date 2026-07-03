import * as vscode from 'vscode';
import * as path from 'path';
import { SwitchRule, RuleConfig } from './switchRule';

export async function betterSwitch(): Promise<void> {
    const editor = vscode.window.activeTextEditor;
    if (!editor) { return; }

    const filePath = editor.document.uri.fsPath;
    if (!filePath) {
        vscode.window.setStatusBarMessage('File must be saved first', 3000);
        return;
    }

    const config = vscode.workspace.getConfiguration('betterSwitch');
    const ruleConfigs: RuleConfig[] = config.get('switchRules', []);

    const rules: SwitchRule[] = [];
    const extensionRules: SwitchRule[] = [];

    for (const rc of ruleConfigs) {
        if (typeof rc !== 'object' || rc === null) { continue; }
        const rule = new SwitchRule(rc);
        if (rule.valid) {
            rules.push(rule);
            if (rule.type === 'extensions') {
                extensionRules.push(rule);
            }
        }
    }

    for (const rule of rules) {
        const slotIndex = rule.match(filePath);
        if (slotIndex === null) { continue; }

        const candidates = rule.candidates(filePath, slotIndex);
        for (const candidate of candidates) {
            const opened = await tryOpenFile(candidate);
            if (opened) { return; }

            // 隐式组合：directories/suffixes 候选不存在时叠加 extensions 规则
            if ((rule.type === 'directories' || rule.type === 'suffixes') && extensionRules.length > 0) {
                const combined = applyExtensionVariants(candidate, extensionRules);
                for (const extCandidate of combined) {
                    const opened2 = await tryOpenFile(extCandidate);
                    if (opened2) { return; }
                }
            }
        }
    }

    vscode.window.setStatusBarMessage('No switch target found', 3000);
}

async function tryOpenFile(filePath: string): Promise<boolean> {
    // 检查已打开的 tab
    const normalizedTarget = path.normalize(filePath).toLowerCase();
    for (const tabGroup of vscode.window.tabGroups.all) {
        for (const tab of tabGroup.tabs) {
            if (tab.input instanceof vscode.TabInputText) {
                const tabPath = path.normalize(tab.input.uri.fsPath).toLowerCase();
                if (tabPath === normalizedTarget) {
                    const doc = await vscode.workspace.openTextDocument(tab.input.uri);
                    await vscode.window.showTextDocument(doc);
                    return true;
                }
            }
        }
    }

    // 检查磁盘文件
    try {
        const uri = vscode.Uri.file(filePath);
        await vscode.workspace.fs.stat(uri);
        const doc = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(doc);
        return true;
    } catch {
        return false;
    }
}

function applyExtensionVariants(filePath: string, extensionRules: SwitchRule[]): string[] {
    const variants: string[] = [];
    for (const rule of extensionRules) {
        const slotIndex = rule.match(filePath);
        if (slotIndex !== null) {
            variants.push(...rule.candidates(filePath, slotIndex));
        }
    }
    return variants;
}
