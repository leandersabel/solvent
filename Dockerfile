FROM node:24-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM python:3.14-slim
RUN useradd --system --uid 10001 --home-dir /app solvent && mkdir /data && chown solvent /data
WORKDIR /app
COPY server/pyproject.toml server/uv.lock ./
COPY server/solvent ./solvent
RUN pip install --no-cache-dir .
COPY --from=web /web/dist /app/static
ENV SOLVENT_DB=/data/solvent.db SOLVENT_STATIC=/app/static SOLVENT_HOST=0.0.0.0 SOLVENT_PORT=8000
VOLUME /data
EXPOSE 8000
USER solvent
CMD ["sh", "-c", "exec gunicorn --no-control-socket --workers 1 --threads 4 --bind $SOLVENT_HOST:$SOLVENT_PORT 'solvent.app:create_app()'"]
