# RAG Project

A Node.js retrieval-augmented generation project. The current pipeline loads a text document, splits it into chunks, creates Gemini embeddings, and stores the chunks and vectors in Qdrant.

## Current indexing flow

The starter indexes `src/docs/sam.txt` into the Qdrant `people` collection. It prints each text chunk and a summary of the generated vectors.

## Setup

- Node.js 20 or newer
- A reachable Qdrant instance

Install dependencies and create your local environment file:

```powershell
npm install
Copy-Item .env.example .env
```

Set `GEMINI_API_KEY`, `QDRANT_URL`, and `QDRANT_API_KEY` in `.env`. The `.env` file is ignored by Git.

## Run the indexing pipeline

```powershell
npm start
```

The query, retrieval, and answer-generation steps are not implemented yet.
