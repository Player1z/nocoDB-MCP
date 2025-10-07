FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY src ./src

# Build TypeScript
RUN npm run build

# Set environment variables (will be overridden at runtime)
ENV NOCODB_URL=https://app.nocodb.com
ENV NOCODB_TOKEN=

# Run the server
CMD ["node", "dist/index.js"]
