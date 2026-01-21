# WebSphere Control

Extensão para controlar servidores IBM WebSphere diretamente pelo VS Code.

Permite iniciar, parar, reiniciar servidores e acompanhar logs em tempo real.

---

## Features

- Start / Stop / Restart do WebSphere
- StatusBar com estado do servidor
- Visualização de logs (SystemOut / SystemErr)
- Tail em tempo real dos logs
- Configuração flexível de paths

---

## Commands

- `WebSphere: Start Server`
- `WebSphere: Stop Server`
- `WebSphere: Restart Server`
- `WebSphere: Show Logs`

---

## Configuration

```json
{
  "websphere.home": "C:\\IBM\\WebSphere\\AppServer",
  "websphere.serverName": "servidor",
  "websphere.profile": "C:\\IBM\\WebSphere\\AppServer\\profiles\\AppSrv01",
  "websphere.logsPath": "C:\\logs\\websphere"
}
