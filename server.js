
const http = require("http");
const WebSocket = require("ws");

const PORT = process.env.PORT || 10000;

const server = http.createServer();
const wss = new WebSocket.Server({ server });

// Solde global administrateur
let chocolatsAdmin = 0;

wss.on("connection", (ws) => {
    console.log("Un joueur est connecté !");

    // Envoyer le solde actuel au joueur
    ws.send(JSON.stringify({
        type: "SOLDE",
        solde: chocolatsAdmin
    }));

    ws.on("message", (message) => {
        try {
            const data = JSON.parse(message.toString());

            // Achat de bonus
            if (data.type === "ACHAT_BONUS") {
                const montant = Number(data.montant);

                if (Number.isInteger(montant) && montant > 0 && montant <= 100) {
                    chocolatsAdmin += montant;

                    console.log("Nouveau solde admin :", chocolatsAdmin);

                    // Informer tous les joueurs
                    wss.clients.forEach((client) => {
                        if (client.readyState === WebSocket.OPEN) {
                            client.send(JSON.stringify({
                                type: "SOLDE",
                                solde: chocolatsAdmin
                            }));
                        }
                    });
                }
            }
        } catch (error) {
            console.log("Message invalide reçu.");
        }
    });

    ws.on("close", () => {
        console.log("Un joueur s'est déconnecté.");
    });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log("Serveur WebSocket démarré sur le port", PORT);
});
