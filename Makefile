# Agents define every target on the first build. The workflows call them.
.PHONY: check quick merge nightly package publish install

SERVER = uv run --project server
IMAGE = ghcr.io/leandersabel/solvent

install:
	cd server && uv sync --frozen
	cd web && npm ci && npx playwright install --with-deps chromium

check: quick ## Everything in quick and the scenario tests. Green means done.
	cd web && npx playwright test

quick: ## Formatter check, linter, unit tests, build and scanners, in about a minute.
	cd web && npm ci && npx playwright install --with-deps chromium
	ln -sfn ../web/node_modules tests/node_modules
	$(SERVER) ruff format --check server
	$(SERVER) ruff check server
	cd server && uv run mypy solvent tests
	cd server && uv run pytest -q
	cd web && npm run lint
	cd web && npm test
	cd web && npm run build
	python3 scripts/compare-scenarios.py
	gitleaks dir . --no-banner
	osv-scanner scan source --lockfile server/uv.lock --lockfile web/package-lock.json
	uvx --from semgrep==1.190.0 semgrep scan --config p/python --config p/flask --error --quiet server/solvent

merge: ## Runs after check on every push to main. The cadence is nightly, so check is all it needs.
	@echo "Nothing more on a push: the build is made at night."

nightly: ## Runs every night before the build: the rate sources, the dependency and security scans.
	$(SERVER) python scripts/check-sources.py
	gitleaks dir . --no-banner
	osv-scanner scan source --lockfile server/uv.lock --lockfile web/package-lock.json
	uvx --from semgrep==1.190.0 semgrep scan --config p/python --config p/flask --error --quiet server/solvent

package: ## Builds the release files for VERSION into dist/.
	mkdir -p dist
	docker build --label org.opencontainers.image.version=$(VERSION) -t $(IMAGE):$(VERSION) .
	docker save $(IMAGE):$(VERSION) | gzip > dist/solvent-$(VERSION).tar.gz

publish: ## Moves VERSION to CHANNEL, nightly, test or stable, without building, with GH_TOKEN.
	scripts/publish.sh $(IMAGE) "$(VERSION)" "$(CHANNEL)"
