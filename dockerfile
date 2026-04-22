FROM node:20-alpine AS shared-builder

WORKDIR /usr/src/app

COPY package*.json ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/

RUN npm ci --workspace=packages/shared

COPY packages/shared ./packages/shared

RUN npm run build --workspace=packages/shared


# ── order-service ────────────────────────────────────────────

FROM node:20-alpine AS order-builder

WORKDIR /usr/src/app

COPY package*.json ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/order-service/package.json ./packages/order-service/

RUN npm ci --workspace=packages/shared --workspace=packages/order-service

COPY --from=shared-builder /usr/src/app/packages/shared/dist ./packages/shared/dist
COPY packages/order-service ./packages/order-service

RUN npm run build --workspace=packages/order-service

FROM node:20-alpine AS order-service

WORKDIR /usr/src/app

COPY package*.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/order-service/package.json ./packages/order-service/

RUN npm ci --workspace=packages/shared --workspace=packages/order-service --omit=dev

COPY --from=shared-builder /usr/src/app/packages/shared/dist ./packages/shared/dist
COPY --from=order-builder /usr/src/app/packages/order-service/dist ./packages/order-service/dist

EXPOSE ${PORT}

CMD ["node", "packages/order-service/dist/main"]


# ── product-service ───────────────────────────────────────────

FROM node:20-alpine AS product-builder

WORKDIR /usr/src/app

COPY package*.json ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/product-service/package.json ./packages/product-service/

RUN npm ci --workspace=packages/shared --workspace=packages/product-service

COPY --from=shared-builder /usr/src/app/packages/shared/dist ./packages/shared/dist
COPY packages/product-service ./packages/product-service

RUN npm run build --workspace=packages/product-service

FROM node:20-alpine AS product-service

WORKDIR /usr/src/app

COPY package*.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/product-service/package.json ./packages/product-service/

RUN npm ci --workspace=packages/shared --workspace=packages/product-service --omit=dev

COPY --from=shared-builder /usr/src/app/packages/shared/dist ./packages/shared/dist
COPY --from=product-builder /usr/src/app/packages/product-service/dist ./packages/product-service/dist

EXPOSE ${PORT}

CMD ["node", "packages/product-service/dist/main"]


# ── payment-service ───────────────────────────────────────────

FROM node:20-alpine AS payment-builder

WORKDIR /usr/src/app

COPY package*.json ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/payment-service/package.json ./packages/payment-service/

RUN npm ci --workspace=packages/shared --workspace=packages/payment-service

COPY --from=shared-builder /usr/src/app/packages/shared/dist ./packages/shared/dist
COPY packages/payment-service ./packages/payment-service

RUN npm run build --workspace=packages/payment-service

FROM node:20-alpine AS payment-service

WORKDIR /usr/src/app

COPY package*.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/payment-service/package.json ./packages/payment-service/

RUN npm ci --workspace=packages/shared --workspace=packages/payment-service --omit=dev

COPY --from=shared-builder /usr/src/app/packages/shared/dist ./packages/shared/dist
COPY --from=payment-builder /usr/src/app/packages/payment-service/dist ./packages/payment-service/dist

EXPOSE ${PORT}

CMD ["node", "packages/payment-service/dist/main"]
