# Build the React app in an isolated Node image.
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
# The repository lockfile may be refreshed independently of package.json.
# Install declared dependencies so a stale lock entry does not break image builds.
RUN npm install --no-audit --no-fund

COPY . ./

ARG REACT_APP_API_BASE_URL=http://localhost:8081/api
ENV REACT_APP_API_BASE_URL=${REACT_APP_API_BASE_URL}

RUN npm run build

# Serve the static bundle with a small production web server.
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
