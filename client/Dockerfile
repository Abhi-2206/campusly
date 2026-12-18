FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY client/package.json ./client/
COPY server/package.json ./server/

RUN npm install

COPY client ./client

EXPOSE 5173

CMD ["npm", "run", "dev", "--workspace=client", "--", "--host", "0.0.0.0"]
