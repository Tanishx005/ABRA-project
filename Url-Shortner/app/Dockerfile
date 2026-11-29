# Small Node.js base image
FROM node:20-alpine

WORKDIR /usr/src/app

# Copy only package.json first so Docker can cache the npm install step
COPY package.json ./
RUN npm install --omit=dev

# Copy the rest of the application
COPY . .

ENV PORT=3000
EXPOSE 3000

# Do not run the app as root
USER node

CMD ["node", "server.js"]
