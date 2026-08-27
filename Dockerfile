FROM node:22-alpine

WORKDIR /app
COPY server.js index.html styles.css app.js ./
COPY assets/ ./assets/

EXPOSE 3000
CMD ["node", "server.js"]
