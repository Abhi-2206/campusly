FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm install

COPY server ./server

EXPOSE 4000

CMD ["npm", "run", "dev", "--workspace=server"]
