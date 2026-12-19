# RAG Project

> A Node.js project for building a Retrieval-Augmented Generation (RAG) pipeline with **Gemini embeddings** and **Qdrant**.

The goal is to answer questions from your own text documents by retrieving relevant passages and providing them to a language model as context.

## Workspace preview

![Context RAG workspace](docs/context-ui.png)

## Pipeline

```mermaid
flowchart LR
    A[Text knowledge base] --> B[Load documents] --> C[Split into chunks]
    C --> D[Create document embeddings] --> E[Store chunks and vectors in Qdrant]
    F[User query] --> G[Create query embedding] --> H[Retrieve relevant chunks]
    E --> H
    H --> I[Send query and context to an LLM] --> J[Generate final answer]
```

| Step | Stage | Status |
| --- | --- | --- |
| 1 | Add text files to the knowledge base | ✅ Upload `.txt` files in the workspace |
| 2 | Load documents | ✅ Implemented |
| 3 | Split documents into chunks | ✅ Implemented |
| 4 | Create document embeddings with Gemini | ✅ Implemented |
| 5 | Store chunks and embeddings in Qdrant | ✅ Implemented |
| 6 | Accept a user query | ✅ Implemented |
| 7 | Create a query embedding | ✅ Implemented |
| 8 | Retrieve relevant chunks from Qdrant | ✅ Implemented |
| 9 | Send the query and context to Gemini | ✅ Implemented |
| 10 | Generate the final answer | ✅ Implemented |

## Current indexing pipeline

The web workspace lets you upload `.txt` files, then loads and chunks each file, creates Gemini embeddings, and stores the text and vectors in Qdrant. You can ask questions and inspect the retrieved source passages and relevance scores. The command-line indexer can still index `RAG_DOCUMENT_PATH` from `.env`.

## Getting started

### Requirements

- Node.js 20 or newer
- A running Qdrant instance reachable from this project
- A Gemini API key

### Install and configure

```powershell
npm install
Copy-Item .env.example .env
```

Add your credentials and Qdrant address to `.env`:

```dotenv
GEMINI_API_KEY=your-gemini-api-key
QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=your-qdrant-api-key
```

Keep `.env` private; it is ignored by Git.

### Run indexing

```powershell
npm run index
```

### Open the web workspace

```powershell
npm run dev
```

Open `http://127.0.0.1:5173` in your browser. This runs the React UI and Node API locally. Upload a `.txt` file to index it, then enter a question. For command-line question answering, run `npm run query -- "Where was Sam Altman born?"`.

## Separate frontend and backend deployment

1. Push this repository to GitHub.
2. Import the repository into Vercel. Keep the project root as the repository root, set the build command to `npm run build`, and the output directory to `dist`. Add `VITE_API_URL` with the Render API URL (you can set a temporary value and update it after Render deploys).
3. Create a Render **Web Service** from the same repository. Use `npm install` as the build command and `npm start` as the start command. Add `GEMINI_API_KEY`, `QDRANT_URL`, `QDRANT_API_KEY`, and `FRONTEND_ORIGIN` in Render's environment settings. For Vercel deployment preview URLs, set `FRONTEND_ORIGIN` to `https://rag-project-*-yishant11s-projects.vercel.app`; Render supplies `PORT` automatically.
4. Copy the Render service URL into Vercel's `VITE_API_URL` and redeploy. Keep Gemini and Qdrant keys only in Render, never in Vercel or a `VITE_` variable.

Use a reachable Qdrant service, such as Qdrant Cloud; `localhost` on Render points to the Render instance itself. Render's free web service sleeps after 15 minutes without traffic and its filesystem is temporary, so it may take time to wake and local original-file links can expire after a restart. Keep `.env` private and out of Git.

## Configuration

`src/config.js` reads project settings from `.env` and supplies defaults. Configure the embedding and answer models, vector dimensions, Qdrant collection, chunk size, retrieval limit, document path, upload size, and default query in `.env`.

## Project structure

```text
frontend/                # React user interface
src/
├── docs/                 # Text files for the knowledge base
├── chunksDocuments.js    # Splits documents into chunks
├── config.js             # Central project and service configuration
├── createEmbedding.js    # Creates Gemini document embeddings
├── generateResponse.js   # Generates grounded answers with Gemini
├── index.js              # Runs the indexing pipeline
├── loadDocuments.js      # Reads source documents
├── query.js              # Runs query, retrieval, and response generation
├── retrieveRelevantChunk.js # Searches the Qdrant collection
├── server.js             # Local web server and JSON API
└── storeEmbedding.js     # Stores vectors and text in Qdrant
```
