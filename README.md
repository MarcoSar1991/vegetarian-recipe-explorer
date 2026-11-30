# AI Plant-Based Recipe Assistant

Applicazione didattica per cercare ricette, consultarne i dettagli e sperimentare un assistente culinario plant-based. Il progetto include una SPA React e un piccolo backend Fastify che protegge le chiavi dei provider esterni.

Il backend espone un endpoint AI con ricerca semantica, function calling e memoria conversazionale persistente. Il frontend include una Chat UI dedicata.

## Funzionalità disponibili

- Ricerca di ricette vegetariane tramite Spoonacular
- Dettagli con ingredienti, istruzioni, tempo di preparazione e porzioni
- Preferiti salvati nel `localStorage` del browser
- Chiave Spoonacular accessibile esclusivamente dal backend
- Assistente AI dedicato esclusivamente a ricette vegane
- System prompt separato con vincoli di ambito e protezione dalle prompt injection
- Database Supabase con pgvector e ricerca per similarità coseno
- Ingestion manuale di 10 ricette demo con frase caratteristica ed embedding
- Retrieval semantico da terminale
- Function calling: l'assistente interroga la knowledge base solo per richieste concrete di ricette
- Memoria conversazionale persistente con ultimi 10 messaggi e summary incrementale
- Chat UI responsive con sessione conservata nella scheda del browser
- Validazione di base dei parametri ricevuti dall'API

## Funzionalità pianificate

- Autenticazione e profili utente

## Stack tecnologico

- React, Vite, Tailwind CSS e Axios
- Node.js, Fastify e JavaScript ES Modules
- Spoonacular API
- SDK ufficiale OpenAI, Chat Completions API ed Embeddings API
- Supabase, PostgreSQL e pgvector
- GitHub Actions per la Continuous Integration

## Architettura

Il frontend invia le richieste ricette al backend tramite Axios. Il backend valida i parametri e comunica con Spoonacular o OpenAI usando le chiavi conservate nel proprio file `.env`. I preferiti rimangono nel browser e non richiedono il backend.

```text
Browser React  →  Backend Fastify  →  Spoonacular API
                       └──────────→  OpenAI API
                       └──────────→  Supabase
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
│   │   ├── database.js
│   │   ├── embeddings.js
│   │   ├── ingestion.js
│   │   ├── memory.js
│   │   ├── memory.sql
│   │   ├── rag.js
│   │   ├── schema.sql
│   │   ├── spoonacular.js
│   │   ├── systemPrompt.js
│   │   ├── tools.js
│   │   ├── vector.sql
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── src/
│   ├── components/
│   │   └── chat/
│   ├── context/
│   ├── pages/
│   │   └── Chat.jsx
│   └── services/
├── .env.example
└── package.json
```

## Prerequisiti

- Node.js 24
- npm
- Una nuova chiave [Spoonacular](https://spoonacular.com/food-api)
- Una chiave API [OpenAI](https://platform.openai.com/api-keys)
- Un progetto [Supabase](https://supabase.com/dashboard)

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
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=la_tua_secret_key_supabase
```

I file `.env` reali sono esclusi da Git. Non usare nel frontend variabili `VITE_` contenenti credenziali: Vite le inserirebbe nel bundle JavaScript.

### Configurazione Supabase

1. Crea un progetto dal dashboard Supabase.
2. Apri **Project Settings → API Keys** e copia la secret key in `SUPABASE_SECRET_KEY`.
3. Copia l'URL del progetto in `SUPABASE_URL`.
4. Apri **SQL Editor**, incolla il contenuto di `backend/src/schema.sql` ed eseguilo una volta.
5. Prima dell'ingestion aggiornata, esegui nello stesso modo `backend/src/vector.sql`.
6. Per abilitare la memoria conversazionale, esegui `backend/src/memory.sql`.

Il primo file abilita pgvector, crea `public.recipes`, abilita RLS e rimuove l'accesso ai ruoli pubblici. `vector.sql` aggiunge la colonna `vector(1536)` e la funzione protetta `match_recipes`. La secret key deve rimanere esclusivamente nel backend.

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

## Ingestion

Esegui manualmente dalla cartella `backend`:

```bash
npm run ingest
```

Lo script salva tramite upsert 10 ricette vegane demo originali e può essere rieseguito senza creare duplicati. Per ogni ricetta genera una frase caratteristica e un embedding di 1536 dimensioni.

I metadati distinguono `original-demo` da `spoonacular-authorized`. I termini Spoonacular vietano di conservare ingredienti, metadati e contenuti derivati senza autorizzazione scritta. Per questo la modalità Spoonacular richiede sia un'autorizzazione adeguata sia una conferma esplicita:

```bash
npm run ingest -- --source=spoonacular --authorized
```

Senza autorizzazione usa esclusivamente la modalità demo. Consulta i [termini Spoonacular](https://spoonacular.com/food-api/terms).

## Ricerca semantica

Dopo aver applicato `vector.sql` ed eseguito l'ingestion:

```bash
npm run search -- "una cena veloce con legumi"
```

Il comando genera l'embedding della richiesta e mostra le tre ricette vegane più simili, senza restituire i vettori.

## Function calling

`POST /api/chat` consente al modello di invocare il solo tool `searchRecipes`. Il tool recupera al massimo tre ricette tramite RAG. Il system prompt istruisce il modello a non usarlo per saluti, domande generiche, richieste incomplete e richieste fuori ambito; la decisione viene presa dall'LLM considerando anche summary e cronologia recente.

## Memoria conversazionale

`POST /api/chat` accetta un `conversationId` UUID opzionale. Se manca, il backend genera una nuova sessione anonima e restituisce l'identificativo insieme alla risposta:

```json
{
  "message": "Ho del tofu e dei broccoli",
  "conversationId": "UUID opzionale"
}
```

Il backend conserva la cronologia completa, invia al modello soltanto gli ultimi 10 messaggi e riassume progressivamente quelli più vecchi. Il `conversationId` identifica una sessione anonima, ma non sostituisce autenticazione e autorizzazione: chi lo conosce può attualmente continuare quella conversazione.

## Endpoint REST

- `GET /api/health`
- `GET /api/recipes/search?query=pasta`
- `GET /api/recipes/:id`
- `POST /api/chat` con body JSON `{ "message": "Suggeriscimi una cena con i ceci", "conversationId": "UUID opzionale" }`

## Quality checks

```bash
npm run lint
npm run build
```

## CI/CD

GitHub Actions installa le dipendenze, esegue il lint e genera la build frontend sui branch `main` e `feature/**`. Il deploy automatico è sospeso fino al completamento del progetto.

## Licenza

Il progetto è distribuito con licenza MIT. Consulta [LICENSE.txt](LICENSE.txt).
