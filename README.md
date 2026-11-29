# AI Plant-Based Recipe Assistant

Applicazione didattica per cercare ricette, consultarne i dettagli e sperimentare un assistente culinario plant-based. Il progetto include una SPA React e un piccolo backend Fastify che protegge le chiavi dei provider esterni.

Il backend espone un primo endpoint AI senza memoria conversazionale, strumenti o interfaccia chat nel frontend.

## Funzionalità disponibili

- Ricerca di ricette vegetariane tramite Spoonacular
- Dettagli con ingredienti, istruzioni, tempo di preparazione e porzioni
- Preferiti salvati nel `localStorage` del browser
- Chiave Spoonacular accessibile esclusivamente dal backend
- Assistente AI dedicato esclusivamente a ricette vegane
- System prompt separato con vincoli di ambito e protezione dalle prompt injection
- Validazione di base dei parametri ricevuti dall'API

## Funzionalità pianificate

- Interfaccia conversazionale
- Function calling verso la ricerca ricette
- Ricerca semantica e memoria conversazionale

## Stack tecnologico

- React, Vite, Tailwind CSS e Axios
- Node.js, Fastify e JavaScript ES Modules
- Spoonacular API
- SDK ufficiale OpenAI e Chat Completions API
- GitHub Actions per la Continuous Integration

## Architettura

Il frontend invia le richieste ricette al backend tramite Axios. Il backend valida i parametri e comunica con Spoonacular o OpenAI usando le chiavi conservate nel proprio file `.env`. I preferiti rimangono nel browser e non richiedono il backend.

```text
Browser React  →  Backend Fastify  →  Spoonacular API
                       └──────────→  OpenAI API
     │
     └── Preferiti in localStorage
```

## Struttura principale

```text
├── backend/
│   ├── src/
│   │   ├── ai.js
│   │   ├── app.js
│   │   ├── config.js
│   │   ├── spoonacular.js
│   │   ├── systemPrompt.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── src/
│   ├── components/
│   ├── context/
│   ├── pages/
│   └── services/
├── .env.example
└── package.json
```

## Prerequisiti

- Node.js 24
- npm
- Una nuova chiave [Spoonacular](https://spoonacular.com/food-api)
- Una chiave API [OpenAI](https://platform.openai.com/api-keys)

## Configurazione

Il frontend usa `.env.local`:

```dotenv
VITE_API_BASE_URL=http://localhost:3000
```

Il backend usa `backend/.env`:

```dotenv
HOST=127.0.0.1
PORT=3000
CORS_ORIGINS=http://localhost:5173
SPOONACULAR_API_KEY=la_tua_nuova_chiave
OPENAI_API_KEY=la_tua_chiave_openai
OPENAI_MODEL=gpt-6-luna
```

I file `.env` reali sono esclusi da Git. Non usare nel frontend variabili `VITE_` contenenti credenziali: Vite le inserirebbe nel bundle JavaScript.

## Installazione e avvio

Installa separatamente le dipendenze:

```bash
npm ci
npm ci --prefix backend
```

Avvia il backend in un terminale:

```bash
cd backend
npm run dev
```

Avvia il frontend in un secondo terminale:

```bash
npm run dev
```

Il frontend è normalmente disponibile su `http://localhost:5173` e il backend su `http://localhost:3000`.

## Endpoint REST

- `GET /api/health`
- `GET /api/recipes/search?query=pasta`
- `GET /api/recipes/:id`
- `POST /api/chat` con body JSON `{ "message": "Suggeriscimi una cena con i ceci" }`

## Quality checks

```bash
npm run lint
npm run build
```

## CI/CD

GitHub Actions installa le dipendenze, esegue il lint e genera la build frontend sui branch `main` e `feature/**`. Il deploy automatico è sospeso fino al completamento del progetto.

## Licenza

Il progetto è distribuito con licenza MIT. Consulta [LICENSE.txt](LICENSE.txt).
