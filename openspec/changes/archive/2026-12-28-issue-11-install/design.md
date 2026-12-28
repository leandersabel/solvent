## Decisions

- **One process with threads:** the server runs under waitress, which serves threads inside one process. A forking server leaves a master and a worker.
- **Numeric user:** the image sets `USER 10001:10001`, so an orchestrator can verify it is not root without reading `/etc/passwd`.
- **Read-only code:** the application is installed as root and never chowned. Only `/data` belongs to the user. The image sets `PYTHONDONTWRITEBYTECODE` so nothing needs to write beside the code.
- **No setuid:** the image build strips the setuid and setgid bits from every file.
- **TrueNAS:** `truenas/app.yaml` is a compose definition for TrueNAS "Install via YAML". It has a required `SOLVENT_SECRET` with a message, and a volume for `/data`. The first administrator comes from `solvent admin` in the app's shell screen.
- **Tests:** image scenarios build the image once per test run and use `docker run` with only the secret.
