# ---- Base Stage ----
# Use a specific Node.js version for reproducibility.
# Debian slim supports the Node and Python runtimes used by the API.
FROM node:22.20.0-slim AS base
WORKDIR /usr/src/app

# ---- Dependencies Stage ----
# This stage is dedicated to installing NPM dependencies.
# It's separated to leverage Docker's layer caching.
FROM base AS dependencies
COPY package.json package-lock.json ./
# Install all dependencies, including devDependencies needed for the build
RUN npm ci

# ---- Build Stage ----
# This stage compiles the TypeScript code into JavaScript.
FROM dependencies AS build
COPY . .
# Run the build script defined in package.json
# Increase memory for the build process to prevent out-of-memory errors
RUN NODE_OPTIONS="--max-old-space-size=4096" npm run build

# ---- Production Stage ----
# This is the final, lean production image.
FROM base AS production
ENV NODE_ENV=production

# Copy necessary files from previous stages
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node --from=build /usr/src/app/ai-agents ./ai-agents

# Install only production dependencies
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-venv \
    && rm -rf /var/lib/apt/lists/* \
    && python3 -m venv /opt/petluvia-ai
RUN npm ci --omit=dev \
    && /opt/petluvia-ai/bin/pip install --no-cache-dir -r ai-agents/requirements.txt \
    && chown -R node:node /usr/src/app
ENV AI_AGENT_VENV=/opt/petluvia-ai
ENV PET_STORAGE_BACKEND=firestore

# Copy the compiled code from the build stage
COPY --chown=node:node --from=build /usr/src/app/dist ./dist

RUN mkdir -p /usr/src/app/data

# Run as non-root user
USER node

# Expose the port the app runs on
# This should be mapped to the host in the `docker run` command.
EXPOSE 3000

# Run the compiled Node.js server directly
CMD ["node", "dist/server.js"]
