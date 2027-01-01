FROM node:22-slim
WORKDIR /app
RUN npm install --omit=dev --no-audit --no-fund web-push@3.6.7
COPY wecker.mjs .
USER 1000:1000
CMD ["node", "wecker.mjs"]
