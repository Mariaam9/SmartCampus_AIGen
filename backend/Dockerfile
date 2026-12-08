FROM node:22-bookworm-slim

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       openssl \
       ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./

RUN npm ci --no-audit --no-fund

COPY . .

RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    ./node_modules/.bin/prisma generate

RUN npm run build

RUN mkdir -p /app/uploads/documents

EXPOSE 3000

CMD ["sh", "-c", "if [ -f dist/src/main.js ]; then exec node dist/src/main.js; elif [ -f dist/main.js ]; then exec node dist/main.js; else echo 'NestJS entrypoint not found'; exit 1; fi"]
