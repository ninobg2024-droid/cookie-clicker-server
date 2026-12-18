
const http = require("http");
const WebSocket = require("ws");

const PORT = process.env.PORT || 10000;

const server = http.createServer();

const wss = new WebSocket.Server({ server });

wss.on("connection", (ws) => {
    console.log("Un joueur est connecté !");

    ws.on("message", (message) => {
        console.log("Message reçu :", message.toString());

        wss.clients.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(message.toString());
            }
        });
    });

    ws.on("close", () => {
        console.log("Un joueur s'est déconnecté.");
    });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log("Serveur WebSocket démarré sur le port", PORT);
});
