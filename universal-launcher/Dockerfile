FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY server.js ./
COPY server.test.js ./
COPY public ./public
COPY extension ./extension
ENV NODE_ENV=production
EXPOSE 8080
CMD ["npm","start"]