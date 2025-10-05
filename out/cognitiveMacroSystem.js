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
exports.CognitiveMacroSystem = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
class CognitiveMacroSystem {
    context;
    sessionLog = [];
    macros = new Map();
    systemSplitMode = false;
    pendingAI = null;
    sessionStartTime = new Date();
    constructor(context) {
        this.context = context;
        this.loadSessionData();
        this.registerBuiltinMacros();
    }
    loadSessionData() {
        try {
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (workspaceFolder) {
                const sessionFile = path.join(workspaceFolder.uri.fsPath, '.cognitive-session.json');
                if (fs.existsSync(sessionFile)) {
                    const data = JSON.parse(fs.readFileSync(sessionFile, 'utf8'));
                    this.sessionLog = data.sessionLog?.map((event) => ({
                        ...event,
                        timestamp: new Date(event.timestamp)
                    })) || [];
                    this.sessionStartTime = new Date(data.sessionStartTime);
                }
            }
        }
        catch (error) {
            console.error('Failed to load session data:', error);
        }
    }
    saveSessionData() {
        try {
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (workspaceFolder) {
                const sessionFile = path.join(workspaceFolder.uri.fsPath, '.cognitive-session.json');
                const data = {
                    sessionLog: this.sessionLog,
                    sessionStartTime: this.sessionStartTime,
                    lastSave: new Date()
                };
                fs.writeFileSync(sessionFile, JSON.stringify(data, null, 2));
            }
        }
        catch (error) {
            console.error('Failed to save session data:', error);
        }
    }
    logEvent(type, data) {
        const event = {
            type,
            timestamp: new Date(),
            data,
            id: this.generateId()
        };
        this.sessionLog.push(event);
        this.saveSessionData();
        // Keep only last 1000 events to prevent memory issues
        if (this.sessionLog.length > 1000) {
            this.sessionLog = this.sessionLog.slice(-1000);
        }
    }
    generateId() {
        return Math.random().toString(36).substr(2, 9);
    }
    registerBuiltinMacros() {
        this.macros.set('/normal', (text) => `[Normal] ${text}`);
        this.macros.set('/distort', (text) => `[Distort] Exaggerate/invert/simplify -> ${text}`);
        this.macros.set('/critique', (text) => `[Critique] Weaknesses and risks -> ${text}`);
        this.macros.set('/map', (text) => `[Map] Elements and relationships -> ${text}`);
        this.macros.set('/reflect', (text) => `[Reflect] Quick reflection on: ${text}`);
    }
    dispose() {
        this.saveSessionData();
    }
    // Command handlers
    async handleSplitCommand() {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter text for split mode processing',
            placeHolder: 'e.g., "Analyze this project structure"'
        });
        if (input) {
            await this.processSplit(input);
        }
    }
    async handleReflectSessionCommand() {
        const reflection = this.generateSessionReflection();
        const doc = await vscode.workspace.openTextDocument({
            content: reflection,
            language: 'markdown'
        });
        await vscode.window.showTextDocument(doc);
    }
    async handleDefineMacroCommand() {
        const name = await vscode.window.showInputBox({
            prompt: 'Enter macro name (starting with /)',
            placeHolder: '/myMacro',
            validateInput: (value) => {
                if (!value.startsWith('/')) {
                    return 'Macro name must start with /';
                }
                if (!/^[a-zA-Z0-9_\/]+$/.test(value)) {
                    return 'Macro name can only contain letters, numbers, and underscores';
                }
                return null;
            }
        });
        if (!name)
            return;
        const expression = await vscode.window.showInputBox({
            prompt: `Define macro "${name}" (JavaScript expression using 'text' parameter)`,
            placeHolder: 'e.g., text.toUpperCase() + " [PROCESSED]"',
            validateInput: (value) => {
                try {
                    new Function('text', value);
                    return null;
                }
                catch {
                    return 'Invalid JavaScript expression';
                }
            }
        });
        if (expression) {
            this.defineMacro(name, expression);
        }
    }
    async handleListMacrosCommand() {
        const macros = Array.from(this.macros.keys()).sort();
        const content = `# Available Macros\n\n${macros.map(m => `- \`${m}\``).join('\n')}\n\nTotal: ${macros.length} macros`;
        const doc = await vscode.workspace.openTextDocument({
            content,
            language: 'markdown'
        });
        await vscode.window.showTextDocument(doc);
    }
    async handleContinueAICommand() {
        if (!this.pendingAI) {
            vscode.window.showInformationMessage('No pending AI stream to continue');
            return;
        }
        const feedback = await vscode.window.showInputBox({
            prompt: 'Provide feedback to continue AI processing',
            placeHolder: 'e.g., "Focus on the security implications"'
        });
        if (feedback) {
            await this.continueAI(feedback);
        }
    }
    // Core functionality
    async processSplit(inputText) {
        const userStream = this.generateUserStream(inputText);
        this.logEvent('split_user', {
            inputText,
            userStream,
            hasPendingAI: true
        });
        this.pendingAI = {
            id: this.generateId(),
            inputText,
            userStream,
            timestamp: new Date()
        };
        // Update context for command palette
        await vscode.commands.executeCommand('setContext', 'cognitive-macro:hasPendingAI', true);
        // Show user stream
        const userDoc = await vscode.workspace.openTextDocument({
            content: `# User Stream\n\n${userStream}\n\n---\n\n**Awaiting your feedback...**\n\nUse "Continue AI" command or run \`Cognitive Macro: Continue AI\` to provide feedback and continue processing.`,
            language: 'markdown'
        });
        await vscode.window.showTextDocument(userDoc, { preview: false });
    }
    async continueAI(userFeedback) {
        if (!this.pendingAI)
            return;
        const { inputText, userStream } = this.pendingAI;
        const macroName = this.detectMacroInText(inputText);
        let aiOutput = this.generateAIStream(inputText, userFeedback);
        // Apply macro if detected
        if (macroName && this.macros.has(macroName)) {
            try {
                const macroResult = this.macros.get(macroName)(inputText + ' | user_feedback: ' + userFeedback);
                aiOutput = `[Macro: ${macroName}]\n${macroResult}\n\n${aiOutput}`;
            }
            catch (error) {
                aiOutput = `[Macro Error] ${error}\n\n${aiOutput}`;
            }
        }
        // Calculate influence estimate
        const influence = this.calculateInfluence(userFeedback);
        this.logEvent('split_ai_continued', {
            pendingId: this.pendingAI.id,
            inputText,
            userFeedback,
            influence,
            aiOutput,
            macroUsed: macroName || null
        });
        this.pendingAI = null;
        await vscode.commands.executeCommand('setContext', 'cognitive-macro:hasPendingAI', false);
        // Show AI continuation
        const aiDoc = await vscode.workspace.openTextDocument({
            content: `# AI Continuation (Influence: ${influence})\n\n${aiOutput}`,
            language: 'markdown'
        });
        await vscode.window.showTextDocument(aiDoc);
        // Auto-reflect if enabled
        if (vscode.workspace.getConfiguration('cognitive-macro').get('autoReflect', true)) {
            setTimeout(() => {
                vscode.commands.executeCommand('cognitive-macro.reflectSession');
            }, 1000);
        }
    }
    generateUserStream(text) {
        return `[User-Stream] Human-first sensemaking:
- Lived experience & emotional resonance
- Raw input: ${text}
- Context: Current workspace and active files
- Intuitive understanding and practical insights`;
    }
    generateAIStream(text, feedback) {
        const fbNote = feedback ? `\n- Integrated user feedback: ${feedback}` : '';
        return `[AI-Stream] Structural / analytical output:
- Analysis based on: ${text}${fbNote}
- Suggested concrete actions: 1) Prototype 2) Local pilot 3) Define KPIs
- Technical considerations and implementation paths`;
    }
    detectMacroInText(text) {
        const macroMatch = text.match(/\/([a-zA-Z0-9_]+)/);
        return macroMatch ? `/${macroMatch[1]}` : null;
    }
    calculateInfluence(feedback) {
        const length = feedback.length;
        if (length === 0)
            return 'Low';
        if (length < 30)
            return 'Medium';
        return 'High';
    }
    defineMacro(name, expression) {
        try {
            // Create a safe function from the expression
            const macroFunction = new Function('text', expression);
            this.macros.set(name, macroFunction);
            this.logEvent('macro_defined', {
                name,
                expression,
                totalMacros: this.macros.size
            });
            vscode.window.showInformationMessage(`Macro "${name}" defined successfully!`);
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to define macro: ${error}`);
        }
    }
    generateSessionReflection() {
        const totalEvents = this.sessionLog.length;
        const macroExecutions = this.sessionLog.filter(e => e.type === 'macro_used' || e.type === 'split_ai_continued').length;
        const splitEvents = this.sessionLog.filter(e => e.type === 'split_user').length;
        const influences = this.sessionLog
            .filter(e => e.data?.influence)
            .map(e => e.data.influence);
        const influenceCounts = { High: 0, Medium: 0, Low: 0 };
        influences.forEach(inf => {
            if (inf in influenceCounts) {
                influenceCounts[inf]++;
            }
        });
        const macroUsage = this.sessionLog
            .filter(e => e.data?.macroUsed)
            .reduce((acc, e) => {
            const macro = e.data.macroUsed;
            acc[macro] = (acc[macro] || 0) + 1;
            return acc;
        }, {});
        const topMacros = Object.entries(macroUsage)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5);
        const sessionDuration = Date.now() - this.sessionStartTime.getTime();
        const durationMinutes = Math.round(sessionDuration / 60000);
        return `# Session Reflection

## Overview
- **Session Duration**: ${durationMinutes} minutes
- **Total Events**: ${totalEvents}
- **Macro Executions**: ${macroExecutions}
- **Split Mode Events**: ${splitEvents}

## Influence Distribution
- **High**: ${influenceCounts.High}
- **Medium**: ${influenceCounts.Medium}
- **Low**: ${influenceCounts.Low}

## Top Macros Used
${topMacros.length > 0 ? topMacros.map(([macro, count]) => `- \`${macro}\`: ${count} times`).join('\n') : '- No macros used yet'}

## Recommendations
- Use detailed user feedback during split pauses to increase AI relevance
- Define common processing patterns as reusable macros
- Enable system-wide split mode for consistent interaction patterns
- Regular reflection helps identify workflow improvements

---
*Generated at ${new Date().toLocaleString()}*`;
    }
}
exports.CognitiveMacroSystem = CognitiveMacroSystem;
//# sourceMappingURL=cognitiveMacroSystem.js.map