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
RUN sed -i '1i load_module modules/ngx_http_js_module.so;' /etc/nginx/nginx.conf && install -d -o nginx -g nginx -m 700 /reports
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY report.js /etc/nginx/njs/report.js
COPY count.js /etc/nginx/njs/count.js
COPY --from=build /site/dist /usr/share/nginx/html
EXPOSE 3000
