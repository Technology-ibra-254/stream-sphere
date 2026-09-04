# iBlix frontend — builds the Vite app and serves it with nginx.
# Works on Railway, Render, Fly.io, or any Docker host.

FROM node:20-alpine AS build
WORKDIR /app

# Install deps
COPY package.json bun.lock* package-lock.json* ./
RUN npm install --legacy-peer-deps

# Build (backend URL is baked in by vite.config.ts; env vars can override)
COPY . .
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_SUPABASE_PROJECT_ID
RUN npm run build

# Serve
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
