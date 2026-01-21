import * as vscode from 'vscode';
export class WebSphereLogProvider implements vscode.TextDocumentContentProvider {

	private _onDidChange = new vscode.EventEmitter<vscode.Uri>();
	onDidChange = this._onDidChange.event;

	private logCache = new Map<string, string>();

	provideTextDocumentContent(uri: vscode.Uri): string {
		return this.logCache.get(uri.fsPath) ?? 'Carregando log...';
	}

	update(uri: vscode.Uri, content: string) {
		this.logCache.set(uri.fsPath, content);
		this._onDidChange.fire(uri);
	}
}
