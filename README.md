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

I file di esempio contengono anche la configurazione di modelli, porte, CORS, timeout, retry e rate limiting. Per lo sviluppo locale si possono mantenere i valori predefiniti.

Non versionare i file con credenziali reali e non inserire chiavi segrete nelle variabili frontend `VITE_`.

### Database Supabase

Nel dashboard del progetto, aprire SQL Editor ed eseguire nell'ordine:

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

La risposta contiene `reply` e `conversationId`. Inviare lo stesso `conversationId` nelle richieste successive per mantenere il contesto.

## Verifiche

Dalla directory principale:

```bash
npm run lint
npm run build
```

Dalla directory `backend`:

```bash
npm run search -- "una cena veloce con legumi"
npm run test:chat
```

Per eseguire `test:chat`, mantenere il backend locale avviato e non effettuare altre richieste alla chat durante il test. Attendere almeno un minuto dall'ultima richiesta prima di avviare o ripetere la suite.

Lo script controlla le risposte HTTP e mostra le risposte del modello per la valutazione semantica manuale, insieme ai log del backend. Ricerca e test utilizzano servizi reali e possono consumare credito API e salvare conversazioni nel database.

GitHub Actions esegue installazione delle dipendenze, lint e build frontend. I test che utilizzano servizi a pagamento sono eseguiti manualmente.

## Note di utilizzo

- La knowledge base usa ricette demo originali. L'ingestion dei dati Spoonacular è predisposta, ma richiede un'adeguata autorizzazione scritta del provider. Solo in presenza di tale autorizzazione utilizzare `npm run ingest -- --source=spoonacular --authorized` dalla directory `backend`. Consultare i [termini Spoonacular](https://spoonacular.com/food-api/terms).
- Le risposte AI e le decisioni di invocazione della RAG sono probabilistiche e possono contenere errori. Non utilizzare l'assistente come garanzia di sicurezza alimentare o assenza di allergeni.
- Le conversazioni sono salvate nel database. Non inserire dati personali o sensibili. Le sessioni sono anonime e il loro identificativo non sostituisce autenticazione e autorizzazione. Limitare l'accesso alla demo; non esporre pubblicamente il backend senza protezioni adeguate.

## Accesso alla demo

Il backend in produzione richiede la variabile segreta `DEMO_PASSWORD`. Per mostrare la schermata di accesso, impostare `VITE_DEMO_PROTECTED=true` nel frontend. La password viene verificata dal backend e mantenuta in memoria dal frontend fino al ricaricamento della pagina. Non inserirla nel repository, nel PDF o nelle variabili Vite. Condividerla privatamente con il docente. La password condivisa limita l'accesso alla demo, ma non costituisce un sistema di autenticazione individuale.

## Licenza

[MIT](LICENSE.txt).
