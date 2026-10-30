FROM node:20-alpine

WORKDIR /app

# Install dependencies including devDependencies (needed for build)
COPY package*.json ./
RUN npm ci --include=dev

# Copy source
COPY . .

# Build Nuxt
RUN npm run build

# Production env
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

EXPOSE 3000

# Start Nitro server
CMD ["node", ".output/server/index.mjs"]