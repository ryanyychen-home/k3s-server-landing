FROM nginxinc/nginx-unprivileged:alpine

LABEL org.opencontainers.image.source="https://github.com/ryanyychen-home/k3s-server-landing"
LABEL org.opencontainers.image.description="Architecture landing page for the k3s-server homelab"

COPY --chown=101:101 nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --chown=101:101 site/ /usr/share/nginx/html/

# New asset URLs also bypass copies cached before revalidation was enabled.
USER root
RUN set -eu; \
    cd /usr/share/nginx/html; \
    for asset in styles.css favicon.svg freshness.js architecture.js theme.js; do \
      hash="$(sha256sum "$asset" | cut -c1-16)"; \
      versioned="${asset%.*}.${hash}.${asset##*.}"; \
      cp "$asset" "$versioned"; \
      sed -i "s|/${asset}|/${versioned}|g" index.html; \
    done
USER 101
