import { PlugTerminalWS } from "../src/plugin.js";

let plugin = null;

export default {
  manifest: {
    id: "pluginterminalws",
    name: "PlugTerminal WS",
    version: "1.0.0",
    description: "Contrôle une session Webterminal via un relais WebSocketLinker.",
    permissions: ["api:routes", "ui:panels"],
    panels: [{
      id: "relay",
      title: "Terminal distant",
      description: "Contrôle la session terminal via WebSocketLinker.",
      actions: [
        { id: "status", label: "Voir l’état", method: "GET", route: "status" },
        { id: "connect", label: "Se connecter", method: "POST", route: "connect" },
        { id: "disconnect", label: "Se déconnecter", method: "POST", route: "disconnect" }
      ]
    }]
  },
  register({ registerRoute }) {
    registerRoute("get", "status", (_request, response) => {
      response.json({
        connected: Boolean(plugin?.socket && plugin.socket.readyState === 1),
        relayUrlConfigured: Boolean(process.env.WEBSOCKETLINKER_URL),
        inputId: process.env.PLUGINTERMINALWS_INPUT_ID || "webterminal",
        outputId: process.env.PLUGINTERMINALWS_OUTPUT_ID || "webterminal-output",
        sessionKey: process.env.WEBTERMINAL_SESSION || "demo"
      });
    });

    registerRoute("post", "connect", async (_request, response) => {
      if (!process.env.WEBSOCKETLINKER_URL) {
        response.status(400).json({ error: "WEBSOCKETLINKER_URL is required." });
        return;
      }
      if (plugin) plugin.close();
      plugin = new PlugTerminalWS({
        url: process.env.WEBSOCKETLINKER_URL,
        webterminalUrl: process.env.WEBTERMINAL_URL || `http://127.0.0.1:${process.env.PORT || 3000}`,
        sessionKey: process.env.WEBTERMINAL_SESSION || "demo",
        inputId: process.env.PLUGINTERMINALWS_INPUT_ID || "webterminal",
        outputId: process.env.PLUGINTERMINALWS_OUTPUT_ID || "webterminal-output"
      });
      await plugin.connect();
      response.json({ connected: true });
    });

    registerRoute("post", "disconnect", (_request, response) => {
      plugin?.close();
      plugin = null;
      response.json({ connected: false });
    });
  }
};
