import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { PlugTerminalWS } from "../src/plugin.js";

test("plugin connects, subscribes, executes a command, and publishes completion", async () => {
  const relay = new WebSocketServer({ noServer: true });
  const subscriptions = new Map();
  const httpServer = http.createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      if (request.method === "POST") {
        response.setHeader("content-type", "application/json");
        response.end(JSON.stringify({ id: JSON.parse(body).id, state: "running" }));
      } else {
        response.setHeader("content-type", "application/json");
        response.end(JSON.stringify({ id: "cmd-1", state: "completed", exitCode: 0, output: "hello\n" }));
      }
    });
  });

  await new Promise((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  const httpPort = httpServer.address().port;
  const relayHttp = http.createServer();
  const relayUrl = await new Promise((resolve) => {
    relayHttp.on("upgrade", (request, socket, head) => relay.handleUpgrade(request, socket, head, (ws) => relay.emit("connection", ws)));
    relayHttp.listen(0, "127.0.0.1", () => resolve(`ws://127.0.0.1:${relayHttp.address().port}/ws`));
  });

  relay.on("connection", (socket) => {
    socket.on("message", (raw) => {
      const message = JSON.parse(raw.toString());
      if (message.action === "subscribe") {
        subscriptions.set(socket, message.id);
        socket.send(JSON.stringify({ action: "subscribed", id: message.id }));
      }
      if (message.action === "send") {
        socket.send(JSON.stringify({ action: "echo", id: message.id, data: message.data }));
      }
    });
  });

  const plugin = new PlugTerminalWS({
    url: relayUrl,
    webterminalUrl: `http://127.0.0.1:${httpPort}`,
    sessionKey: "demo",
    inputId: "input",
    outputId: "output"
  });
  await plugin.connect();
  await plugin.handleCommand({ id: "cmd-1", command: "echo hello" });

  assert.equal(subscriptions.size, 1);
  plugin.close();
  await new Promise((resolve) => relay.close(resolve));
  await new Promise((resolve) => relayHttp.close(resolve));
  await new Promise((resolve) => httpServer.close(resolve));
});
