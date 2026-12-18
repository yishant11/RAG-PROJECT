import { createServer } from "node:http";

const port = Number.parseInt(process.env.PORT ?? "3000", 10);

const server = createServer((_request, response) => {
  response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify({
    name: "rag-project",
    status: "running",
    message: "Node.js starter is ready."
  }));
});

server.listen(port, () => {
  console.log(`RAG project server listening at http://localhost:${port}`);
});
