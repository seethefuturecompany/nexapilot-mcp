FROM node:20-alpine

LABEL io.modelcontextprotocol.server.name="io.github.seethefuturecompany/nexapilot-mcp"
LABEL org.opencontainers.image.source="https://github.com/seethefuturecompany/nexapilot-mcp"
LABEL org.opencontainers.image.description="Official MCP server for NexaPilot B2B accounts receivable automation"
LABEL org.opencontainers.image.licenses="MIT"

WORKDIR /app

COPY package.json ./package.json
COPY server.mjs ./server.mjs

ENV NODE_ENV=production

ENTRYPOINT ["node", "/app/server.mjs"]
