# Agents define every target on the first build. The workflows call them.
.PHONY: check merge nightly package publish

check: ## Formatter check, linter, tests and scanners. Green means done.
	@echo "check is not defined yet" && exit 1

merge: ## Runs after check on every push to main.

nightly: ## Runs every night.

package: ## Builds the release files for VERSION into dist/.
	@echo "package is not defined yet" && exit 1

publish: ## Publishes VERSION to CHANNEL, test or stable, with GH_TOKEN or PUBLISH_TOKEN.
	@echo "publish is not defined yet" && exit 1
