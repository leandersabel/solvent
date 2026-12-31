FROM ghcr.io/astral-sh/uv:0.14.0@sha256:63f073253f2826c7776cfd6072c08003422c4ada0ed87c7edc734ad2358f2c7f AS uv

FROM node:26.15.1-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM python:3.14.11-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
RUN mkdir /data && chown 10001:10001 /data \
    && find / -xdev -type f \( -perm -4000 -o -perm -2000 \) -exec chmod a-s {} +
WORKDIR /app
COPY server/pyproject.toml server/uv.lock ./
COPY server/solvent ./solvent
RUN --mount=from=uv,source=/uv,target=/usr/local/bin/uv uv sync --frozen --no-dev --no-editable
ENV PATH=/app/.venv/bin:$PATH PYTHONDONTWRITEBYTECODE=1
COPY --from=web /web/dist /app/static
ENV SOLVENT_DB=/data/solvent.db SOLVENT_STATIC=/app/static SOLVENT_HOST=0.0.0.0 SOLVENT_PORT=8000
VOLUME /data
EXPOSE 8000
USER 10001:10001
CMD ["solvent", "serve"]
