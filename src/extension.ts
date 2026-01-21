import * as vscode from 'vscode';
import * as os from  'os';
import * as path from 'path';
import * as fs from 'fs';
import { WebSphereLogProvider } from './logprovider';
import { tailFile } from './utils';

let output: vscode.OutputChannel;
let statusBar: vscode.StatusBarItem;

function getConfig(){
	const config = vscode.workspace.getConfiguration();
	return {
		home: config.get<string>('websphere.home')!,
		server: config.get<string>('websphere.serverName')!,
		profile: config.get<string>('websphere.profile'),
		logsPath: config.get<string>('logsPath')
	};
}

function isWindows(){
	return os.platform() === 'win32';
}

function getScript(home: string, script: 'start' | 'stop'){
	const ext = isWindows() ? '.bat' : '.sh';
	const name = script === 'start' ? 'startServer' : 'stopServer';
	return path.join(home, 'bin', `${name}${ext}`);
}

function runCommand(command:string) {
	output.appendLine(`> ${command}`);

	const terminal = vscode.window.createTerminal({
		name: "WebSphere",
		hideFromUser: false
	});

	terminal.show();
	terminal.sendText(command);
}

function buildCommand(script: string, server: string) {
	if (isWindows()) {
		return `cmd /c ""${script}" ${server}"`;
	}
	return `"${script}" ${server}`;
}


export function activate(context: vscode.ExtensionContext) {
	output = vscode.window.createOutputChannel("WebSphere");

	const logProvider = new WebSphereLogProvider();

	statusBar = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Left, 100
	);

	statusBar.text = '$(circle-slash) Websphere: Stopped';
	statusBar.tooltip = 'WebSphere Server';
	statusBar.command = 'websphere.start';
	statusBar.show();

	context.subscriptions.push(statusBar);
	context.subscriptions.push(output);
	let command;

	context.subscriptions.push(
		vscode.workspace.registerTextDocumentContentProvider(
			'websphere-log',
			logProvider
		)
	);

	context.subscriptions.push(
		vscode.commands.registerCommand('websphere.start', () => {
			const {home, server} = getConfig();
			const script = getScript(home, 'start');
			setStarting();
			command = buildCommand(script, server);
			runCommand(command);
			setTimeout(() => setRunning(), 15000);
		})
	);

	context.subscriptions.push(
		vscode.commands.registerCommand('websphere.stop', () => {
			const {home, server} = getConfig();
			const script = getScript(home, 'stop');
			setStopping();
			command = buildCommand(script, server);
			runCommand(command);
			setTimeout(() => setStopped(), 10000);
		})
	);

	context.subscriptions.push(
		vscode.commands.registerCommand('websphere.restart', async () => {
			const {home, server} = getConfig();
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
		})
	);

	context.subscriptions.push(
		vscode.commands.registerCommand('websphere.logs', async () => {
		const logsDir = getLogsDir();

		const pick = await vscode.window.showQuickPick(
			[{label:'SystemOut.log'}, {label:'SystemErr.log'}],
			{ placeHolder: 'Escolha o log do WebSphere' }
		);

		if (!pick) {
			return;
		}

		const logPath = path.join(logsDir, pick.label);
		
		if(!fs.existsSync(logPath)){
			vscode.window.showErrorMessage(`${pick.label} não encontrado em ${logsDir}`);
			return;
		}

		const uri = vscode.Uri.parse(`websphere-log://${logPath}`);

		const watcher = tailFile(logPath, logProvider, uri);

		context.subscriptions.push({
			dispose: () => watcher.close()
		});

		// const doc = await vscode.workspace.openTextDocument(logPath);
		// await vscode.window.showTextDocument(doc, {
		// 	preview: false,
		// 	preserveFocus: false
		// });

		await vscode.commands.executeCommand(
			'vscode.open',
			uri,
			{preview: false}
		);
	  })
	);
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

function getLogsDir(){
	const {profile, logsPath, server, home} = getConfig();

	if (logsPath && logsPath.trim() !== '') {
		return logsPath;
	}

	if (profile) {
		return path.join(profile, 'logs', server);
	}

	return path.join(home, 'profiles', 'AppSrv01', 'logs', server);
}

export function deactivate() {
	output?.dispose();
}
