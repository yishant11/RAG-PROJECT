# RAG Project

> A Node.js project for building a Retrieval-Augmented Generation (RAG) pipeline with **Gemini embeddings** and **Qdrant**.

The goal is to answer questions from your own text documents by retrieving relevant passages and providing them to a language model as context.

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
| 1 | Add text files to the knowledge base | ✅ Sample files included |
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

The current entry point indexes `src/docs/sam.txt`. It loads and chunks the document, creates Gemini embeddings, and stores each chunk with its vector in the Qdrant collection named `people`. The terminal displays the chunks and a concise embedding summary.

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
npm start
```

Ask a question against the indexed documents:

```powershell
npm run query -- "Where was Sam Altman born?"
```

## Configuration

`src/config.js` reads project settings from `.env` and supplies defaults. Configure the embedding and answer models, vector dimensions, Qdrant collection, chunk size, retrieval limit, document path, and default query in `.env`.

## Project structure

```text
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
└── storeEmbedding.js     # Stores vectors and text in Qdrant
```
