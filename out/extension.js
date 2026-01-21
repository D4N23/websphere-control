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
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const logprovider_1 = require("./logprovider");
const utils_1 = require("./utils");
let output;
let statusBar;
function getConfig() {
    const config = vscode.workspace.getConfiguration();
    return {
        home: config.get('websphere.home'),
        server: config.get('websphere.serverName'),
        profile: config.get('websphere.profile'),
        logsPath: config.get('logsPath')
    };
}
function isWindows() {
    return os.platform() === 'win32';
}
function getScript(home, script) {
    const ext = isWindows() ? '.bat' : '.sh';
    const name = script === 'start' ? 'startServer' : 'stopServer';
    return path.join(home, 'bin', `${name}${ext}`);
}
function runCommand(command) {
    output.appendLine(`> ${command}`);
    const terminal = vscode.window.createTerminal({
        name: "WebSphere",
        hideFromUser: false
    });
    terminal.show();
    terminal.sendText(command);
}
function buildCommand(script, server) {
    if (isWindows()) {
        return `cmd /c ""${script}" ${server}"`;
    }
    return `"${script}" ${server}`;
}
function activate(context) {
    output = vscode.window.createOutputChannel("WebSphere");
    const logProvider = new logprovider_1.WebSphereLogProvider();
    statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    statusBar.text = '$(circle-slash) Websphere: Stopped';
    statusBar.tooltip = 'WebSphere Server';
    statusBar.command = 'websphere.start';
    statusBar.show();
    context.subscriptions.push(statusBar);
    context.subscriptions.push(output);
    let command;
    context.subscriptions.push(vscode.workspace.registerTextDocumentContentProvider('websphere-log', logProvider));
    context.subscriptions.push(vscode.commands.registerCommand('websphere.start', () => {
        const { home, server } = getConfig();
        const script = getScript(home, 'start');
        setStarting();
        command = buildCommand(script, server);
        runCommand(command);
        setTimeout(() => setRunning(), 15000);
    }));
    context.subscriptions.push(vscode.commands.registerCommand('websphere.stop', () => {
        const { home, server } = getConfig();
        const script = getScript(home, 'stop');
        setStopping();
        command = buildCommand(script, server);
        runCommand(command);
        setTimeout(() => setStopped(), 10000);
    }));
    context.subscriptions.push(vscode.commands.registerCommand('websphere.restart', async () => {
        const { home, server } = getConfig();
        const stop = getScript(home, 'stop');
        const start = getScript(home, 'start');
        setStopping();
        command = buildCommand(stop, server);
        runCommand(command);
        setTimeout(() => {
            setStarting();
            command = buildCommand(start, server);
            runCommand(command);
        }, 7000);
        setTimeout(() => setRunning(), 22000);
    }));
    context.subscriptions.push(vscode.commands.registerCommand('websphere.logs', async () => {
        const logsDir = getLogsDir();
        const pick = await vscode.window.showQuickPick([{ label: 'SystemOut.log' }, { label: 'SystemErr.log' }], { placeHolder: 'Escolha o log do WebSphere' });
        if (!pick) {
            return;
        }
        const logPath = path.join(logsDir, pick.label);
        if (!fs.existsSync(logPath)) {
            vscode.window.showErrorMessage(`${pick.label} não encontrado em ${logsDir}`);
            return;
        }
        const uri = vscode.Uri.parse(`websphere-log://${logPath}`);
        const watcher = (0, utils_1.tailFile)(logPath, logProvider, uri);
        context.subscriptions.push({
            dispose: () => watcher.close()
        });
        // const doc = await vscode.workspace.openTextDocument(logPath);
        // await vscode.window.showTextDocument(doc, {
        // 	preview: false,
        // 	preserveFocus: false
        // });
        await vscode.commands.executeCommand('vscode.open', uri, { preview: false });
    }));
}
function setStopped() {
    statusBar.text = '$(circle-slash) WebSphere: Stopped';
    statusBar.command = 'websphere.start';
}
function setStarting() {
    statusBar.text = '$(sync~spin) WebSphere: Starting';
    statusBar.command = undefined;
}
function setRunning() {
    statusBar.text = '$(check) WebSphere: Running';
    statusBar.command = 'websphere.stop';
}
function setStopping() {
    statusBar.text = '$(sync~spin) WebSphere: Stopping';
    statusBar.command = undefined;
}
function getLogsDir() {
    const { profile, logsPath, server, home } = getConfig();
    if (logsPath && logsPath.trim() !== '') {
        return logsPath;
    }
    if (profile) {
        return path.join(profile, 'logs', server);
    }
    return path.join(home, 'profiles', 'AppSrv01', 'logs', server);
}
function deactivate() {
    output?.dispose();
}
//# sourceMappingURL=extension.js.map