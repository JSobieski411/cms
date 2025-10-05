import * as vscode from 'vscode';
import { CognitiveMacroSystem } from './cognitiveMacroSystem';

let cognitiveSystem: CognitiveMacroSystem | undefined;

export function activate(context: vscode.ExtensionContext) {
    console.log('Cognitive Macro System extension is now active');

    // Initialize the cognitive macro system
    cognitiveSystem = new CognitiveMacroSystem(context);

    // Register commands
    const commands = [
        vscode.commands.registerCommand('cognitive-macro.splt', () => cognitiveSystem?.handleSplitCommand()),
        vscode.commands.registerCommand('cognitive-macro.reflectSession', () => cognitiveSystem?.handleReflectSessionCommand()),
        vscode.commands.registerCommand('cognitive-macro.defineMacro', () => cognitiveSystem?.handleDefineMacroCommand()),
        vscode.commands.registerCommand('cognitive-macro.listMacros', () => cognitiveSystem?.handleListMacrosCommand()),
        vscode.commands.registerCommand('cognitive-macro.continueAI', () => cognitiveSystem?.handleContinueAICommand())
    ];

    // Add to subscriptions for proper cleanup
    commands.forEach(command => context.subscriptions.push(command));

    // Set context for conditional command visibility
    vscode.commands.executeCommand('setContext', 'cognitive-macro:hasPendingAI', false);
}

export function deactivate() {
    if (cognitiveSystem) {
        cognitiveSystem.dispose();
    }
}

