# dotfiles

This repository sets up a Mac: its shell, its tools, and the agent configuration every project on it loads.
This file covers using it: setting a Mac up, the commands run from time to time and what each changes, and what another repository takes from it.
How it works, and the conventions for changing it, are in [DEVELOPMENT.md](DEVELOPMENT.md).

## Setup

Install [Homebrew](https://brew.sh), have it install what the `Brewfile` lists, mise and gh among them, from a clone of this repository, and sign gh in:

```shell
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew bundle
gh auth login
```

Then have mise set up the rest:

```shell
mise trust
MISE_GITHUB_CREDENTIAL_COMMAND="$(brew --prefix)/bin/gh auth token" mise bootstrap
```

- gh is signed in before mise runs: mise installs most tools from GitHub, whose API limits requests without a token, and `MISE_GITHUB_CREDENTIAL_COMMAND` hands mise gh's token.
  - The first run sets that variable by hand, since `.zshenv` exports it only once this run has had it source the shell fragments.
  - Both name gh by absolute path, for the reason `zsh_fragments/zshenv.sh` gives beside its export.
- `mise trust` comes first, since [mise refuses to parse a `mise.toml` from a directory it has not been told to trust](https://mise.jdx.dev/cli/trust.html).
- [What `mise bootstrap` changes](#what-mise-bootstrap-changes) lists what the run writes, and [Steps left by hand](#steps-left-by-hand) what it leaves.

## Routine Operations

Each command below changes something outside the working tree, or the files that pin what this machine installs.

| When | Command | What it changes |
| --- | --- | --- |
| To apply this repository's changes on a Mac already set up | `brew bundle`, then `mise bootstrap` | What the `Brewfile` lists, then [what `mise bootstrap` changes](#what-mise-bootstrap-changes) |
| To upgrade mise tools | `mise run mise:multi-upgrade` | The tools of each directory, asking for each first |
| To update skills | `apm outdated`, then `mise run skills:update [package...]` | `apm.yml`, `apm.lock.yaml` and `.claude/skills/` |
| After editing a gist-sourced skill | `mise run skills:push <name>` | The gist (an external write), then the pin in `apm.lock.yaml` |
| To add or remove a skill | `apm install <package>`, `mise run skills:remove <package>...` | `apm.yml`, `apm.lock.yaml` and `.claude/skills/` |
| After a `git rebase` of `main` with nothing to replay | `mise run local:install` | `~/.local/bin/dotfiles-local` |
| After a pull request merges, in any repository | `git-sync-base`, `git-sweep-branches`, which the `sync-base`, `squash-merge` and `sweep-branches` skills run | Local and remote-tracking branches, and worktrees; each command's `--help` says how |
| To store an API key | `fnox-add-secret <NAME>` | The login keychain, `fnox.local.toml` and `CLAUDE.local.md` ([Secrets](#secrets)) |

- `brew bundle` comes before `mise bootstrap` because the latter installs nothing the `Brewfile` lists, gh included.
- The skill commands have notes of their own under [Agent skills](#agent-skills).

### Run by git hooks

`mise bootstrap` and `mise install` run the `postinstall` hook in `mise.toml`, which registers git hooks that every worktree of this repository shares.
Those hooks run the rest on their own:

- A commit runs the checks of `hk.pkl`'s `pre-commit` hook, among them the shared tasks that scan the staged change for secrets and broken links.
- A push runs `secrets:push-scan` on the commits it would send.
- A merge or a rebase of `main` that changes what the `dotfiles-local` build reads, and a switch that moves `HEAD` onto `main`, run `local:install` from the post-merge, post-rewrite and post-checkout hooks.
  - A `git rebase` of `main` with nothing to replay runs none of those hooks, which is why the table above lists `local:install`.
- Git before 2.54 ignores the `hook.*` keys that register the push scan and the `local:install` hooks, so there pushes go unscanned and `dotfiles-local` lags `main`.

## What the Commands Change

### What `mise bootstrap` changes

[`mise bootstrap`](https://mise.jdx.dev/bootstrap.html) applies what the root `mise.toml` declares, and a rerun changes only what has drifted.
Several of its steps write over what is there, so a hand edit to the files they name is lost at the next run.

- `[dotfiles]` writes the paths its entries in `mise.toml` name, which are the whole set; the notes below cover each one.
  - It symlinks the global mise config, the [agent instructions and subagent types](DEVELOPMENT.md#agent-instructions), and `~/.claude/skills`, which carries every skill and the [user-global hooks](DEVELOPMENT.md#user-global-hooks), into place.
  - It writes `~/.local/bin/notify_desktop` out from its `content`, over whatever is there.
  - It copies `.config/git/ignore` to `~/.config/git/ignore`, over whatever is there.
  - It writes uv's global Python pin, `~/.config/uv/.python-version`, from its `content`, over whatever is there.
  - It merges `.config/claude/settings.json` into `~/.claude/settings.json` key by key, but [replaces an array outright](https://mise.jdx.dev/dotfiles/edits.html), so the tracked file's `permissions.deny` is the whole of the machine-local one, and a deny rule added there by hand is gone after the run unless it is added to the tracked file ([what the list holds](DEVELOPMENT.md#mcp-servers-and-claude-code-settings)).
  - It sets cargo's [release window](DEVELOPMENT.md#release-window) in `~/.cargo/config.toml` from `.config/cargo/config.toml`, leaving the file's other keys as they are.
  - It links `.config/vscode/markdown-preview-style/` into `~/.vscode/extensions/` as a local extension that adds its stylesheet to VS Code's built-in Markdown preview in every folder.
  - It refuses to replace a file or directory already at a link's path, and changes nothing until that one is moved aside.
  - Each link points into the checkout it runs from, so a hook stops a run from a worktree before anything is written.
- It installs the tools that the global config and the root `mise.toml` pin.
  - The global config, `.config/mise/config.toml`, holds the tools and settings that reach every repository.
  - The root `mise.toml` pins the tools this repository's own tasks use.
  - This step runs the `postinstall` hook in `mise.toml` on every run, installing anything or not, which registers the [git hooks](#run-by-git-hooks) every worktree of this repository shares.
- The `bootstrap` task runs last, on every run, and its steps run in this order:
  - `local:install` installs `dotfiles-local` into `~/.local/bin` from `main`, and fails on any other branch, stopping the steps after it.
  - `dotfiles:setup` runs that binary, which does the following:
    - Drops `~/.dircolors`, overwritten with the LS_COLORS repository's file as its `master` branch has it, downloaded on every run.
    - Makes `~/.zshenv`, `~/.zprofile` and `~/.zshrc` source this repository's [shell fragments](DEVELOPMENT.md#shell-startup-zshenv-zprofile-and-zshrc).
    - Sets npm's release window in `~/.npmrc`.
    - Updates Hex and sets its release window in `~/.hex/hex.config`.
    - Encrypts rclone's config with a password it keeps in the login keychain.
  - `apm targets remove --local copilot cursor gemini` keeps `apm install` from copying the APM skills to `.agents/skills/` for those tools, and removes the copies it made there before.
  - `apm install` restores every skill to its pinned copy in `apm.lock.yaml`, [a gist-sourced skill's unpushed edit included](#agent-skills).
  - It registers the `basic-memory` MCP server in Claude Code's user scope with `claude mcp add-json -s user basic-memory '{"command":"uvx","args":["--exclude-newer","1 day","basic-memory","mcp"]}'` when it is not there yet; another client is wired by hand.

### Agent skills

- A package for `apm install` is `owner/repo` for a single-skill repo, and `owner/repo/path/to/skill` for a monorepo entry.
  - A gist-sourced skill is declared in `apm.yml` by hand instead, or it deploys under the gist's hash ([how](DEVELOPMENT.md#gist-sourced-skills)).
- `skills:remove` also strips the packages from `apm.yml` and `apm.lock.yaml`.
- `skills:update` holds back a skill whose upstream change merged, or whose release came out, under a day ago ([why](DEVELOPMENT.md#agent-skills)).
  - `apm update <package>` followed by `apm install` takes a held skill anyway.
- The gist is the only durable copy of a gist-sourced skill's content, and `apm install`, which `mise bootstrap` runs, restores the pinned copy over a local edit, so push the edit back to the gist with `skills:push` first.
  - Until the pin change `skills:push` makes reaches `main`, an `apm install` from `main` restores the old copy, and a push from it is refused ([how it pushes](DEVELOPMENT.md#gist-sourced-skills)).
- `apm audit` checks the deployed files against the lockfile, plus integrity and hidden characters, and changes nothing.

### Taking a release under a day old

Each package manager here waits a day before picking a newly published version ([Release window](DEVELOPMENT.md#release-window)).
To take a fix released within the day, override the window for that command.

- npm: `npm install --min-release-age=0`.
- uv: `UV_EXCLUDE_NEWER=false uvx …`.
- cargo: `CARGO_REGISTRY_GLOBAL_MIN_PUBLISH_AGE="0 seconds" cargo update -p <crate>`.
- cargo-binstall: `BINSTALL_MIN_PUBLISH_AGE=0 cargo binstall <crate>`.
  - To upgrade a `cargo:` tool in mise, which has a window of its own: `BINSTALL_MIN_PUBLISH_AGE=0 mise upgrade --minimum-release-age 0s cargo:<crate>`.
- Hex, in a project: `HEX_COOLDOWN=0d mix deps.update <dep>`.
- Hex, in a `Mix.install` script: `HEX_COOLDOWN=0d MIX_INSTALL_FORCE=1 elixir <script>`; without `MIX_INSTALL_FORCE` the script loads what it cached and resolves nothing.

## Steps Left by Hand

A few more steps stay by hand, since each needs a secret, a sign-in or a path only this machine knows:

- rclone's remotes, below;
- fnox keys, under [Secrets](#secrets);
- [K-Boat](#setting-up-k-boat)'s project registration and checkout path.

### rclone remotes

A remote added with [`rclone config`](https://rclone.org/drive/) is saved encrypted with the password `dotfiles:setup` keeps in the login keychain, and opens without a prompt in any shell ([how](DEVELOPMENT.md#zshenv)).

- A config already encrypted with another password stops opening, since a failing [password command](https://rclone.org/docs/#password-command) does not fall back to the prompt, and `dotfiles:setup` stops on it.
  - Decrypt it first with `env -u RCLONE_PASSWORD_COMMAND rclone config encryption remove`, which asks for that password; for a config copied from another Mac, the password command prints it there.
  - Without the password, as when the keychain item is gone, move the config aside and add the remotes again.

### Setting up K-Boat

[K-Boat](https://github.com/irisTa56/k-boat) is a skill package that reads sources through NotebookLM and matures them into a concept graph.
It owns the writing side; this repository only reads what it records, through two repo-tracked skills:

- `ask-kboat` answers a question from the concept notes and keeps what they say distinct from general knowledge.
- `find-kboat-repo` finds software for a stated need among the GitHub repositories K-Boat catalogues in the vault's `Repos/` folder.

Each needs a step of its own on this machine.

- K-Boat stores the graph as a [Basic Memory *project*](https://github.com/basicmachines-co/basic-memory) — a name bound to a directory of Markdown notes — and `ask-kboat` requires that project to be registered.
  - Registering the `basic-memory` MCP server is not enough on its own because project registration is per-machine local state that no clone carries.

    ```shell
    basic-memory project add k-boat-knowledge <KBOAT_KNOWLEDGE_PATH>
    basic-memory project list
    ```

- `find-kboat-repo` reads the catalogue through K-Boat's own `kboat-note` command, so it needs a k-boat checkout set up as K-Boat's README describes, and the path to it as `KBOAT_REPO` in the `env` of `~/.claude/settings.json`.
  - That file is machine-local, and `mise bootstrap` merges `.config/claude/settings.json` into it [key by key](https://mise.jdx.dev/dotfiles/edits.html), so the key survives while no tracked file names it.

    ```json
    "env": { "KBOAT_REPO": "<path to the k-boat checkout>" }
    ```

## Using from Other Repositories

The sections above set this Mac up; the two below are for work inside another repository.

- [Secrets](#secrets) works only on a Mac set up from here, since its command is an alias the shell fragments define for a subcommand of `dotfiles-local`.
- The [shared mise tasks](#shared-mise-tasks) come in through an include and run wherever mise does.

### Secrets

API keys stay out of every file a repository keeps, `.env` and mise's `[env]` included, so those hold only settings anyone may read, an agent included.
[fnox](https://fnox.jdx.dev), which the global mise config installs, keeps each key in the macOS login keychain and hands it to one command at a time.

- Store a key from anywhere in the repository, typing it at the prompt so it lands in neither shell history nor a process's arguments:

  ```shell
  fnox-add-secret <NAME>
  ```

  - The command declares a keychain provider named after the repository in a `fnox.local.toml` at the main checkout's root, which the global git ignore that `mise bootstrap` copies into place keeps out of every repository, and has fnox add the key's entry there.
  - It also creates the root's `CLAUDE.local.md`, likewise ignored, with a line telling an agent there to run what needs a key through fnox; if the file already exists without that line, the command prints it for you to place instead.
  - The login keychain does not sync through iCloud, so another Mac needs the key stored again.

- Run what needs the key as `fnox exec -- <command>`, which puts it in that command's environment alone; `fnox activate` would export it to everything run in the directory.

- A worktree has no `fnox.local.toml` of its own. Claude Code puts worktrees under the main checkout's `.claude/worktrees/`, where fnox finds the main checkout's by searching upward; a worktree placed elsewhere does not.

`.claude/rules/secrets.md` tells an agent the same when it opens `.env`, mise config or fnox config in any repository.

### Shared mise Tasks

`tasks/` holds the repository-agnostic tasks this repository lends to others:

- a gitleaks scan of a commit's staged changes;
- a networked check of the links in the files a commit stages;
- a trufflehog scan of the commits a push would send;
- a check that a consumer's pinned copy of these tasks is the current one.

This repository runs the first three itself, the same way a consumer would, from the `pre-commit` and `pre-push` hooks that `mise install` sets up.
[tasks/README.md](tasks/README.md) is where a repository taking them starts, and where the constraints on writing another are stated.
