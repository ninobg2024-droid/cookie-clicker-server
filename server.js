
const http = require("http");
const WebSocket = require("ws");

const PORT = process.env.PORT || 10000;
const TOKEN = process.env.GITHUB_TOKEN;
const OWNER = process.env.GITHUB_OWNER;
const REPO = process.env.GITHUB_REPO;

const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Serveur WebSocket actif !");
});

const wss = new WebSocket.Server({ server });

let chocolatsAdmin = 0;
let fichierSha = null;

const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/solde.json`;

async function githubRequest(method, body) {
    return fetch(url, {
        method,
        headers: {
            Authorization: `Bearer ${TOKEN}`,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "Content-Type": "application/json"
        },
        body: body ? JSON.stringify(body) : undefined
    });
}

async function chargerSolde() {
    const reponse = await githubRequest("GET");

    if (reponse.status === 404) {
        chocolatsAdmin = 0;
        fichierSha = null;
        console.log("Aucun solde existant. Départ à 0.");
        return;
    }

    if (!reponse.ok) {
        throw new Error("Impossible de lire le solde sur GitHub.");
    }

    const fichier = await reponse.json();
    const contenu = Buffer.from(fichier.content, "base64").toString("utf8");

    chocolatsAdmin = JSON.parse(contenu).solde;
    fichierSha = fichier.sha;

    console.log("Solde chargé :", chocolatsAdmin);
}

async function sauvegarderSolde() {
    const contenu = Buffer.from(
        JSON.stringify({ solde: chocolatsAdmin }, null, 2)
    ).toString("base64");

    const donnees = {
        message: "Sauvegarde du solde administrateur",
        content: contenu
    };

    if (fichierSha) {
        donnees.sha = fichierSha;
    }

    const reponse = await githubRequest("PUT", donnees);

    if (!reponse.ok) {
        const erreur = await reponse.text();
        throw new Error("Sauvegarde impossible : " + erreur);
    }

    const fichier = await reponse.json();
    fichierSha = fichier.content.sha;

    console.log("Solde sauvegardé :", chocolatsAdmin);
}

function envoyerSolde() {
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(String(chocolatsAdmin));
        }
    });
}

wss.on("connection", (ws) => {
    console.log("Un joueur est connecté !");
    ws.send(String(chocolatsAdmin));

    ws.on("message", async (message) => {
        console.log("MESSAGE REÇU :", message.toString());

        try {
            const data = JSON.parse(message.toString());

            if (data.type === "ACHAT_BONUS") {
                const montant = Number(data.montant);

                if (
                    Number.isInteger(montant) &&
                    montant > 0 &&
                    montant <= 100
                ) {
                    chocolatsAdmin += montant;

                    try {
                        await sauvegarderSolde();
                        envoyerSolde();
                    } catch (error) {
                        chocolatsAdmin -= montant;
                        console.log(error.message);
                    }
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

async function demarrer() {
    if (!TOKEN || !OWNER || !REPO) {
        throw new Error("Variables GitHub manquantes.");
    }

    await chargerSolde();

    server.listen(PORT, "0.0.0.0", () => {
        console.log("Serveur WebSocket démarré sur le port", PORT);
    });
}

demarrer().catch((error) => {
    console.error(error);
    process.exit(1);
});
