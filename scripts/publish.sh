#!/bin/sh
# Usage: publish.sh <image> <version> <nightly|test|stable>
# Pushes a build once, as `nightly`. Every later channel points to that same
# image in the registry, so its digest never changes.
set -eu
image=${1:?} version=${2:?} channel=${3:?}

move() { # <from tag> <to tag>
  skopeo copy --preserve-digests "docker://$image:$1" "docker://$image:$2"
}

# Only an image that package.yml built from main goes any further.
verify() { # <tag>
  gh attestation verify "oci://$image:$1" -R "${GITHUB_REPOSITORY:?}" --source-ref refs/heads/main \
    --signer-workflow "$GITHUB_REPOSITORY/.github/workflows/package.yml"
}

echo "${GH_TOKEN:?}" | docker login "${image%%/*}" -u "${GITHUB_ACTOR:?}" --password-stdin

case $channel in
  nightly)
    versions=users/$(echo "$image" | cut -d/ -f2)/packages/container/${image##*/}/versions
    replaced=$(gh api "$versions?per_page=100" --jq '.[] | select(.metadata.container.tags == ["nightly"]) | .id') || replaced=
    docker load -i "dist/solvent-$version.tar.gz"
    docker tag "$image:$version" "$image:nightly"
    docker push "$image:nightly"
    echo "digest=$(skopeo inspect --format '{{.Digest}}' "docker://$image:nightly")" >> "${GITHUB_OUTPUT:-/dev/stdout}"
    # A nightly image that never became a candidate has no other tag. Drop it.
    if [ -n "$replaced" ] && [ "$(gh api "$versions/$replaced" --jq '.metadata.container.tags | length')" = 0 ]; then
      gh api -X DELETE "$versions/$replaced" || echo "Could not delete the replaced nightly image."
    fi
    ;;
  test)
    held=$(skopeo inspect --format '{{index .Labels "org.opencontainers.image.version"}}' "docker://$image:nightly")
    if [ "$held" = "$version" ]; then
      verify nightly
      move nightly "$version"
    fi
    # Without a match, this works only if the build was a candidate before.
    verify "$version"
    move "$version" test
    ;;
  stable)
    verify "$version"
    move "$version" stable
    ;;
  *) echo "Unknown channel: $channel" >&2 && exit 1 ;;
esac
