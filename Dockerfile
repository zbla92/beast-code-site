FROM alpine:3 AS build
ARG BOOTSTRAP_REF=
RUN apk add --no-cache bash git
WORKDIR /site
COPY . .
RUN if [ -n "$BOOTSTRAP_REF" ]; then \
      . ./site.conf \
      && git clone --depth 1 --branch "$BOOTSTRAP_REF" "$REPO_URL" /dashboard \
      && BOOTSTRAP_SRC=/dashboard bash build.sh \
      && RELEASE=1 BOOTSTRAP_SRC=/dashboard ./check.sh; \
    else \
      BOOTSTRAP_SRC= bash build.sh \
      && echo 'No BOOTSTRAP_REF: this image serves the "not released yet" stub installer'; \
    fi

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /site/dist /usr/share/nginx/html
EXPOSE 3000
