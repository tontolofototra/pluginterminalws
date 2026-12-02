#!/usr/bin/env node
import { PlugTerminalWS } from "./src/plugin.js";

const relayUrl = process.env.WEBSOCKETLINKER_URL || "ws://127.0.0.1:8080/ws";
const plugin = new PlugTerminalWS({
  url: relayUrl,
  webterminalUrl: process.env.WEBTERMINAL_URL || "http://127.0.0.1:3000",
  sessionKey: process.env.WEBTERMINAL_SESSION || "demo",
  inputId: process.env.PLUGINTERMINALWS_INPUT_ID || "webterminal",
  outputId: process.env.PLUGINTERMINALWS_OUTPUT_ID || "webterminal-output",
});

process.on("SIGINT", () => {
  plugin.close();
  process.exit(0);
});

await plugin.connect();
console.log(`PlugTerminalWS connected to ${relayUrl}`);
