const WebSocket = require("ws");

const PORT = process.env.PORT || 10000;
const wss = new WebSocket.Server({ port: PORT });

wss.on("connection", (ws) => {
    console.log("Un joueur est connecté !");

    ws.on("message", (message) => {
        console.log("Message reçu :", message.toString());

        // Transmettre le message aux autres joueurs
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

console.log("Serveur WebSocket démarré sur le port", PORT);
