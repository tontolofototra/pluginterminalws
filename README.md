# PlugTerminalWS

`pluginterminalws` connects a Webterminal session to a
[WebSocketLinker](https://github.com/tontolofototra/websocketlinker) relay. It
subscribes to a command channel, sends commands to Webterminal's execution API,
and publishes progress and completion messages to an output channel.

This project is a Node.js plugin and also provides a standalone process.

## Protocol

Commands use the WebSocketLinker `message` event:

```json
{
  "action": "send",
  "id": "webterminal",
  "data": {
    "id": "check-1",
    "command": "ls -al"
  }
}
```

The plugin publishes to `webterminal-output`:

```json
{"type":"accepted","id":"check-1","state":"running","httpStatus":202}
{"type":"output","id":"check-1","data":"..."}
{"type":"completed","id":"check-1","state":"completed","exitCode":0,"output":"..."}
```

Possible completion types are `accepted`, `output`, `completed`, and `error`.
The optional command `id` must match Webterminal's API format:
1–128 alphanumeric characters, underscores, or hyphens.

## Requirements

- Node.js 20 or newer
- A running WebSocketLinker server
- A running Webterminal server
- A connected Webterminal Docker session for command execution

## Standalone use

```sh
npm install
npm start
```

Environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `WEBSOCKETLINKER_URL` | `ws://127.0.0.1:8080/ws` | Relay WebSocket URL |
| `WEBTERMINAL_URL` | `http://127.0.0.1:3000` | Webterminal base URL |
| `WEBTERMINAL_SESSION` | `demo` | Webterminal session key |
| `PLUGINTERMINALWS_INPUT_ID` | `webterminal` | Relay command channel |
| `PLUGINTERMINALWS_OUTPUT_ID` | `webterminal-output` | Relay output channel |

Example:

```sh
WEBSOCKETLINKER_URL=wss://relay.example.com/ws \
WEBTERMINAL_SESSION=demo \
npm start
```

## Webterminal extension

Copy `extensions/pluginterminalws.js` into the Webterminal `extensions/`
directory. Set `WEBTERMINAL_EXTENSIONS_CONFIG` to this repository's
`webterminal.extensions.json`, or merge its entry into Webterminal's
configuration:

```json
{
  "extensions": [
    {
      "id": "pluginterminalws",
      "permissions": ["api:routes", "ui:panels"]
    }
  ]
}
```

Start Webterminal with:

```sh
WEBSOCKETLINKER_URL=ws://127.0.0.1:8080/ws npm start
```

The extension exposes:

- `GET /api/extensions/pluginterminalws/status`
- `POST /api/extensions/pluginterminalws/connect`
- `POST /api/extensions/pluginterminalws/disconnect`

The plugin runs inside the trusted Webterminal Node.js process. It can execute
commands with the permissions of that process. Use only on a trusted machine,
keep the relay behind TLS and access controls in production, and do not expose
the Webterminal server or relay to untrusted users.

## Reconnect behavior

The relay connection reconnects automatically after an unexpected close.
Subscription to the command channel is restored after every successful
reconnection. The standalone process stops reconnecting after `SIGINT`.

## Tests

```sh
npm install
npm test
```

## License

MIT
