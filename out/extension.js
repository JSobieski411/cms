"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const cognitiveMacroSystem_1 = require("./cognitiveMacroSystem");
let cognitiveSystem;
function activate(context) {
    console.log('Cognitive Macro System extension is now active');
    // Initialize the cognitive macro system
    cognitiveSystem = new cognitiveMacroSystem_1.CognitiveMacroSystem(context);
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
function deactivate() {
    if (cognitiveSystem) {
        cognitiveSystem.dispose();
    }
}
//# sourceMappingURL=extension.js.map