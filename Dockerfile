FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# rewrites와 NEXT_PUBLIC_ 값은 빌드할 때 굳어진다.
ARG SPRING_ORIGIN
ARG NEXT_PUBLIC_KAKAO_MAP_KEY
ENV SPRING_ORIGIN=$SPRING_ORIGIN NEXT_PUBLIC_KAKAO_MAP_KEY=$NEXT_PUBLIC_KAKAO_MAP_KEY NEXT_TELEMETRY_DISABLED=1
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 TZ=Asia/Seoul
COPY --from=build /app ./
EXPOSE 3000
CMD ["npm", "run", "start"]
