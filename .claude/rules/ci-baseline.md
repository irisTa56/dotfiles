---
description: The CI baseline for irisTa56's public repositories
paths:
  - "**/.github/workflows/*.yml"
  - "**/.github/dependabot.yml"
---

# CI baseline

Hold a public repository owned by irisTa56 to this baseline when writing or editing its CI.
Elsewhere, a repository's own conventions come first, and this is only a reference.
A repository departs from it only where a comment in its workflow says why.

## Checks

- One file lists the repository's checks, and the commit hook and CI both run them from it, so what a check runs is said in one place.
  - In a repository that uses hk, the file is `hk.pkl`, whose `check` hook holds every check. A check that reads files one at a time is a step of its own, and a check of the whole project is a mise task a step calls. CI runs each step with `hk check --all --step <name>`.
  - In one that does not, the file is `mise.toml`. `pre-commit` depends on `qa:**`, and CI calls the same `qa:` tasks.
  - Every check runs in exactly one CI job, named there or reached through an aggregate, such as a `qa:py` that depends on `qa:py:*`. A check no job reaches runs only locally, so adding one means giving it a job, or saying beside it why CI leaves it out.
- Jobs that run a check install their tools with `jdx/mise-action` and `cache: false`, so a tool tracked at `latest` runs at its current release rather than at the one a cache was first saved with.
- Each job that sets up mise installs only the tools its check calls, hk included where it runs hk, named in `install_args`, or none with `install: false`, so a tool added to `mise.toml` for local use costs no job anything.
  - The workflow sets `MISE_TASK_RUN_AUTO_INSTALL: "false"`, so `mise run` does not install a tool its job left out, and the check fails on the missing command.
    - The runner image's own copy of a command hides that failure: a job that runs cargo without `rust` among its tools runs the image's toolchain, not `mise.toml`'s.
- Every job that gates a pull request is a required check in the main ruleset. A Dependabot PR that auto-merges waits on those checks and nothing else.
  - Each such job sets `timeout-minutes` well above its longest run, so a job that hangs ends its check unsuccessful instead of holding the pull request for GitHub's 360-minute default.

## Secret scanning

Secrets are scanned in three layers, each covering what the one before it cannot:

- **GitHub**: secret scanning and push protection are on. For a personal account's repository they cover provider tokens only; generic patterns such as private keys and database connection strings need an organization with Secret Protection ([GitHub docs](https://docs.github.com/en/code-security/how-tos/secure-your-secrets/detect-secret-leaks/enabling-secret-scanning-for-generic-patterns)).
- **Local hooks**: `secrets:commit-scan` and `secrets:push-scan`, the shared secret-scan tasks dotfiles lends ([tasks/README.md](../../tasks/README.md)).
- **CI**: for commits that never went through those hooks, two jobs scan each pull request's commits and each push to `main`:
  - `gitleaks/gitleaks-action` with `GITLEAKS_VERSION: latest` and `GITLEAKS_ENABLE_COMMENTS: "false"`. Its upstream limits are named in a comment, not worked around: a PR scan covers only the first 30 commits ([gitleaks-action#187](https://github.com/gitleaks/gitleaks-action/issues/187)) and skips what a merge commit brings in ([#236](https://github.com/gitleaks/gitleaks-action/issues/236)).
  - `trufflesecurity/trufflehog` with `--results=verified,unknown --fail-on-scan-errors`: the upstream-recommended results, plus failing when a commit could not be read rather than passing having scanned nothing.

## Code scanning

- A repository with workflows, or with code in another language CodeQL supports, runs CodeQL through either default or advanced setup.
  - Advanced setup is for a repository with either of these:
    - A language slow to analyze. [Default setup](https://docs.github.com/en/code-security/concepts/code-scanning/setup-types#about-default-setup) cannot skip a language by changed paths, so a pull request that touches none of that language still waits for its analysis.
      - Dotfiles gives the slow language a workflow with a path filter, [codeql-rust.yml](../../.github/workflows/codeql-rust.yml), and the workflows one without, [codeql-actions.yml](../../.github/workflows/codeql-actions.yml).
    - JavaScript or TypeScript in a hidden directory other than `.github`. CodeQL [skips such a directory](https://github.com/github/codeql/blob/codeql-cli/v2.27.7/javascript/extractor/src/com/semmle/js/extractor/AutoBuild.java#L1183-L1200) unless the `paths` of its configuration names it, and default setup takes a configuration file only through [a repository property that an organization defines](https://docs.github.com/en/code-security/concepts/code-scanning/repository-properties), which a personal account's repository cannot have.
      - Default setup [drops a language it finds no code for and goes on passing](https://github.com/irisTa56/dotfiles/pull/624), so compare the languages it analyzes with those the repository holds.
      - Dotfiles names the directory in [codeql-javascript.yml](../../.github/workflows/codeql-javascript.yml).

## Scheduled runs

- `ci.yml` also runs weekly. Every job then meets the current release of its tools even when no pull request comes in, and both secret scans cover the whole history with their current rules.
- The networked link check runs in a workflow of its own, weekly, and gates nothing; the offline link check is one of the checks above and gates every pull request. Both workflows fail on a problem, so that GitHub notifies whoever last edited the cron line.
- A repository whose Dependabot PRs auto-merge also runs a daily workflow that fails while an open Dependabot PR has a failed check, since GitHub notifies no one of the CI runs Dependabot triggers, and a scheduled run's failure reaches whoever last edited its cron line.

## Actions

- Every action is pinned to a full commit SHA with its version in a trailing comment, as [GitHub's guidance](https://docs.github.com/en/actions/reference/security/secure-use) recommends, and Dependabot's `github-actions` entry moves the pins.
  - The repository setting ["Require actions to be pinned to a full-length commit SHA"](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository) (`sha_pinning_required` in the API) is on, and enforces this. Without it, a change that references an action by tag still merges and runs once the required checks pass.
    - It does not cover reusable workflows, which can still be referenced by tag.
- Workflows grant `contents: read` and nothing more unless a job needs it.

## Dependency updates

- Every Dependabot entry for an ecosystem with a lockfile sets `allow: - dependency-type: "all"`, since a version update otherwise [moves only what the manifest names](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference#allow--).
  - Which ecosystems Dependabot reaches a lockfile-only dependency in differs and changes, so the line goes on every such entry rather than on the ones known to reach them.
- A group that takes every dependency of an ecosystem with a lockfile sets `update-types: ["minor", "patch"]`, so each major [arrives in a pull request of its own](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference#groups--) and one that cannot land yet holds back only itself.
  - For Cargo, Dependabot [counts a 0.x crate's `y` bump as a major](https://github.com/dependabot/dependabot-core/blob/main/cargo/lib/dependabot/cargo/version.rb); for uv it [counts it as a minor](https://github.com/dependabot/dependabot-core/blob/main/updater/lib/dependabot/updater/semver_grouping_rules.rb), which stays in the group.
  - A `github-actions` group leaves majors in: auto-merge runs on `GITHUB_TOKEN`, which [cannot merge a second pull request](https://github.com/irisTa56/dotfiles/pull/301) that touches a workflow file another has just changed.

## Releases

- A repository that publishes releases has [immutable releases](https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases) on, so the tag and assets of a release published while the setting is on cannot be changed.
  - Its workflow attaches the assets to a draft release and only then publishes it, as [release.yml](../../.github/workflows/release.yml) in dotfiles does.
