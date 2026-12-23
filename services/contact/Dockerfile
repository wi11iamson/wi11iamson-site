# The contact receiver: one file, no dependencies.
FROM node:26-alpine
WORKDIR /app
COPY package.json server.mjs ./
USER node
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.mjs"]
