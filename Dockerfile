FROM node:24-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM python:3.14-slim
RUN mkdir /data && chown 10001:10001 /data \
    && find / -xdev -type f \( -perm -4000 -o -perm -2000 \) -exec chmod a-s {} +
WORKDIR /app
COPY server/pyproject.toml server/uv.lock ./
COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /usr/local/bin/uv
COPY server/solvent ./solvent
RUN uv sync --frozen --no-dev --no-editable
ENV PATH=/app/.venv/bin:$PATH PYTHONDONTWRITEBYTECODE=1
COPY --from=web /web/dist /app/static
ENV SOLVENT_DB=/data/solvent.db SOLVENT_STATIC=/app/static SOLVENT_HOST=0.0.0.0 SOLVENT_PORT=8000
VOLUME /data
EXPOSE 8000
USER 10001:10001
CMD ["solvent", "serve"]
