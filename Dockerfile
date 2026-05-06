FROM node:20-bullseye

WORKDIR /app

# ✅ Install OpenSSL 1.1 (CRITICAL FIX)
RUN apt-get update -y && \
    apt-get install -y openssl ca-certificates && \
    apt-get install -y libssl1.1 || true

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build app
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]