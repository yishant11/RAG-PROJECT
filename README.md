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
| 6 | Accept a user query | ⏳ Upcoming |
| 7 | Create an embedding for the query | ⏳ Upcoming |
| 8 | Retrieve the most relevant chunks from Qdrant | ⏳ Upcoming |
| 9 | Send the query and retrieved context to an LLM | ⏳ Upcoming |
| 10 | Generate and return the final answer | ⏳ Upcoming |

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

## Project structure

```text
src/
├── docs/                 # Text files for the knowledge base
├── chunksDocuments.js    # Splits documents into chunks
├── createEmbedding.js    # Creates Gemini document embeddings
├── index.js              # Runs the indexing pipeline
├── loadDocuments.js      # Reads source documents
└── storeEmbedding.js     # Stores vectors and text in Qdrant
```

## Roadmap

The next milestone is question answering: embed a user query, retrieve matching chunks from Qdrant, pass that context and the query to a language model, and return a grounded answer.
