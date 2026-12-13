FROM node:24-bookworm-slim
WORKDIR /app
# The Dockerfile-specific allowlist excludes saves, tiles and local dependencies.
COPY --chown=node:node . .
RUN --mount=type=secret,id=ca --mount=type=cache,target=/root/.npm,sharing=locked \
    if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi && \
    npm ci && npm --prefix mcp ci && npm --prefix mcp run build && npm --prefix mcp test
USER node
ENV PORT=8788
EXPOSE 8788
CMD ["./mcp/node_modules/.bin/tsx", "mcp/index.ts"]
