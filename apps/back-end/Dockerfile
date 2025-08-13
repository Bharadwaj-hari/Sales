# Base image
FROM node:20

# Set working directory
WORKDIR /app

# Copy package.json and install dependencies
COPY package*.json ./
RUN npm install

# Copy rest of the app
COPY . .

# Build the app (e.g., for TypeScript or frontend assets)
RUN npm run build

# Install PM2 globally
RUN npm install -g pm2

# Expose the port your app runs on
EXPOSE 5010

# Use PM2 to start the app
CMD ["pm2-runtime", "ecosystem.config.js"]
