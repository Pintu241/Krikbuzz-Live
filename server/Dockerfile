FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY server/package.json ./server/package.json
RUN npm install --workspace server
COPY server ./server
RUN npm run build -w server
EXPOSE 4000
CMD ["npm","start"]
