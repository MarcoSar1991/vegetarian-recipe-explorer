# AI Plant-Based Recipe Assistant

Applicazione web didattica per esplorare ricette vegetariane e interagire con un assistente AI specializzato in cucina vegana.

## Funzionalità

- Ricerca di ricette tramite Spoonacular e consultazione di ingredienti, istruzioni e tempi di preparazione.
- Preferiti salvati nel browser.
- Chat AI con ricerca semantica (RAG), function calling e memoria conversazionale persistente.
- Interfaccia responsive e gestione di sessioni anonime.

## Stack tecnologico

- Frontend: React, Vite, Tailwind CSS, Axios.
- Backend: Node.js, Fastify.
- AI: OpenAI Chat Completions ed Embeddings API.
- Database: Supabase, PostgreSQL, pgvector.
- API ricette: Spoonacular.
- Continuous Integration: GitHub Actions.

## Prerequisiti

- Node.js 24 e npm.
- Chiave API [Spoonacular](https://spoonacular.com/food-api).
- Chiave API [OpenAI](https://platform.openai.com/api-keys).
- Progetto [Supabase](https://supabase.com/dashboard).

## Installazione e configurazione

Dalla directory principale del repository:

```bash
npm ci
npm ci --prefix backend
cp .env.example .env.local
cp backend/.env.example backend/.env
```

Inserire le proprie credenziali in `backend/.env`: `SPOONACULAR_API_KEY`, `OPENAI_API_KEY`, `SUPABASE_URL` e `SUPABASE_SECRET_KEY`.

I file di esempio contengono anche la configurazione di modelli, porte, CORS, timeout, retry, rate limiting e soglia minima di similarità RAG (`RAG_MIN_SIMILARITY`, predefinita a `0.4`). Per lo sviluppo locale si possono mantenere i valori predefiniti.

Non versionare i file con credenziali reali e non inserire chiavi segrete nelle variabili frontend `VITE_`.

### Database Supabase

Nella dashboard del progetto, aprire SQL Editor ed eseguire nell'ordine:

1. `backend/src/schema.sql`
2. `backend/src/vector.sql`
3. `backend/src/memory.sql`

Successivamente, dalla directory `backend`, inizializzare la knowledge base:

```bash
npm run ingest
```

Lo script genera frasi caratteristiche ed embedding per 10 ricette vegane demo originali. Può essere rieseguito senza duplicare le ricette.

### Avvio locale

In un terminale, dalla directory principale:

```bash
cd backend
npm run dev
```

In un secondo terminale, dalla directory principale:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://127.0.0.1:3000

## Endpoint REST

| Metodo | Endpoint | Descrizione |
| --- | --- | --- |
| GET | `/api/health` | Stato del backend |
| GET | `/api/recipes/search?query=pasta` | Ricerca ricette vegetariane |
| GET | `/api/recipes/:id` | Dettaglio ricetta |
| POST | `/api/chat` | Assistente conversazionale |

Esempio di richiesta alla chat:

```json
{
  "message": "Suggeriscimi una cena con i ceci"
}
```

La risposta contiene `reply`, `conversationId` e `sessionToken`. Il frontend gestisce automaticamente ID e token di sessione per mantenere il contesto in modo sicuro.

## Verifiche

Dalla directory principale:

```bash
npm run lint
npm run build
```

Dalla directory `backend`:

```bash
node --test tests/summaryQueue.test.js tests/spoonacular.test.js
npm run search -- "una cena veloce con legumi"
npm run test:chat
```

Per eseguire `test:chat`, mantenere il backend locale avviato e non effettuare altre richieste alla chat durante il test. Attendere almeno un minuto dall'ultima richiesta prima di avviare o ripetere la suite.

I test della coda del summary e di Spoonacular utilizzano dati simulati e non richiedono chiamate API reali.

Lo script `test:chat` controlla le risposte HTTP e mostra le risposte del modello per la valutazione semantica manuale, insieme ai log del backend. Ricerca e test utilizzano servizi reali e possono consumare credito API e salvare conversazioni nel database.

## Note di utilizzo

- Le risposte AI e le decisioni di invocazione della RAG sono probabilistiche e possono contenere errori. Non utilizzare l'assistente come garanzia di sicurezza alimentare o assenza di allergeni.
- Le conversazioni sono anonime e protette da un token di sessione. Dopo 30 giorni di inattività scadono e vengono eliminate automaticamente, insieme ai messaggi e ai summary, tramite un job giornaliero. Non inserire dati personali o sensibili.

### Ingestion e limitazioni Spoonacular

I termini di utilizzo di Spoonacular limitano la memorizzazione persistente delle ricette e dei dati derivati, inclusi gli embedding. Per questo motivo il progetto utilizza 10 ricette demo originali per la knowledge base.

L'ingestion tramite Spoonacular è già predisposta e può essere eseguita, esclusivamente dopo aver ottenuto un'autorizzazione scritta specifica per tale utilizzo, dalla directory `backend`:

```bash
npm run ingest -- --source=spoonacular --authorized
```

Il flag `--authorized` rappresenta una dichiarazione manuale dell'utente e non verifica né conferisce l'autorizzazione del provider.

Il piano gratuito prevede una quota giornaliera limitata di punti API. Un piano a pagamento permette di aumentare tale quota, ma non elimina le restrizioni sulla memorizzazione dei dati.

Per ampliare la knowledge base tramite Spoonacular sarà necessario:

- Aumentare `INGESTION_LIMIT` in `backend/src/ingestion.js`, entro il limite della singola chiamata API.
- Implementare, per importazioni più ampie, la paginazione e la gestione delle quote API in `backend/src/spoonacular.js`.
- Rimuovere le ricette demo dalla tabella `recipes` qualora si voglia utilizzare esclusivamente la knowledge base Spoonacular.

Fonti: [Termini di utilizzo](https://spoonacular.com/food-api/terms) e [Piani e prezzi](https://spoonacular.com/food-api/pricing).

## Accesso alla demo

Il backend in produzione richiede la variabile segreta `DEMO_PASSWORD`. Per mostrare la schermata di accesso, impostare `VITE_DEMO_PROTECTED=true` nel frontend. La password viene verificata dal backend e mantenuta in memoria dal frontend fino al ricaricamento della pagina. La password condivisa limita l'accesso alla demo, ma non costituisce un sistema di autenticazione individuale.

## Licenza

[MIT](LICENSE.txt).
