## Decisions

- The full image build moves from `make merge` to `make nightly`, because the cadence in `product.md` is nightly.
- The container log test builds the image with Docker, starts it with a published port and reads its output with `docker logs`, so it runs the image's real start command.
- Lower-level tests that only repeat a new scenario test are deleted with it.
