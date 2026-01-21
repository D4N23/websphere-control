import { WebSphereLogProvider } from "./logprovider";
import * as vscode from 'vscode';
import * as fs from 'fs';

export function tailFile(filePath: string, provider: WebSphereLogProvider, uri: vscode.Uri){
    const read = () => {
		try {
			const data = fs.readFileSync(filePath, 'utf-8');
			provider.update(uri, data);
		} catch (err) {
			provider.update(uri, 'Erro ao ler log');
		}
	};

	read();

	const watcher = fs.watch(filePath, { encoding: 'utf-8' }, () => {
		read();
	});

	return watcher;
}