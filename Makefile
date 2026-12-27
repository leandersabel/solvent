# Agents define every target on the first build. The workflows call them.
.PHONY: check merge nightly package publish install

SERVER = uv run --project server
IMAGE = ghcr.io/leandersabel/solvent

install:
	cd server && uv sync --frozen
	cd web && npm ci && npx playwright install --with-deps chromium

check: ## Formatter check, linter, tests and scanners. Green means done.
	cd web && npm ci && npx playwright install --with-deps chromium
	ln -sfn ../web/node_modules tests/node_modules
	$(SERVER) ruff format --check server
	$(SERVER) ruff check server
	cd server && uv run mypy solvent tests
	cd server && uv run pytest -q
	cd web && npm run lint
	cd web && npm test
	cd web && npm run build
	cd web && npx playwright test
	python3 scripts/compare-scenarios.py
	gitleaks dir . --no-banner
	osv-scanner scan source --lockfile server/uv.lock --lockfile web/package-lock.json
	uvx --from semgrep==1.190.0 semgrep scan --config p/python --config p/flask --error --quiet server/solvent

merge: ## Runs after check on every push to main. The cadence is nightly, so check is all it needs.
	@echo "Nothing more on a push: the full build runs in the nightly build."

nightly: ## Runs every night: the full build and the dependency and security scans.
	docker build -t $(IMAGE):build .
	gitleaks dir . --no-banner
	osv-scanner scan source --lockfile server/uv.lock --lockfile web/package-lock.json
	uvx --from semgrep==1.190.0 semgrep scan --config p/python --config p/flask --error --quiet server/solvent

package: ## Builds the release files for VERSION into dist/.
	mkdir -p dist
	docker build -t $(IMAGE):$(VERSION) .
	docker save $(IMAGE):$(VERSION) | gzip > dist/solvent-$(VERSION).tar.gz

publish: ## Publishes VERSION to CHANNEL, test or stable, with GH_TOKEN or PUBLISH_TOKEN.
	@test -n "$(VERSION)" && test -n "$(CHANNEL)"
	docker build -t $(IMAGE):$(VERSION) .
	docker tag $(IMAGE):$(VERSION) $(IMAGE):$(CHANNEL)
	echo "$$GH_TOKEN" | docker login ghcr.io -u "$$GITHUB_ACTOR" --password-stdin
	docker push $(IMAGE):$(VERSION)
	docker push $(IMAGE):$(CHANNEL)
