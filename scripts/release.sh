#!/usr/bin/env bash
# Tags the current commit of main and pushes the tag, which starts the release pipeline.
# Usage: scripts/release.sh v1.2.3
set -euo pipefail

version=${1:-}
regex='^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$'

[[ $version =~ $regex ]] || { echo "Usage: $0 vMAJOR.MINOR.PATCH (for example v1.2.3)" >&2; exit 1; }
[[ $(git branch --show-current) == main ]] || { echo "Switch to main first." >&2; exit 1; }
[[ -z $(git status --porcelain) ]] || { echo "Commit your changes first." >&2; exit 1; }

git tag -a "$version" -m "Release $version"
git push origin main "$version"
