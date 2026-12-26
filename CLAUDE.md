# CLAUDE.md

## Project Guidelines

- This file loads only for sessions working inside this repository, so a rule that should hold in every project goes in `.claude/CLAUDE.md`, or in `.claude/rules/` when it is path-scoped or holds only in Claude Code.
- `~/.claude/skills`, `~/.claude/rules`, `~/.claude/agents`, and `~/.claude/CLAUDE.md` are symlinks into this repository, so editing what they point at changes agent behavior in every project rather than only here.
  - A worktree of this repository is not what those symlinks point at, so a skill, rule or the user-scoped instructions edited there are not what runs, even in that worktree's session.
    - An agent type is the exception: a session there runs the worktree's own `.claude/agents/`, which outranks `~/.claude/agents`.
- This repository is public: nothing published here, such as a file, branch name, commit message or pull request, carries content from a private repository or workspace, or refers to one by name, path or link.
  - Where the reason for a change comes from one, state the reason itself and not where it arose or is recorded.
- `tasks/` is published: other repositories clone it through `task_config.includes` and run what is in it, so a file added there reaches them. What may go in it, and what happens to a file that should not, is in [tasks/README.md](tasks/README.md#writing-one).
- Adding a shared script: [Where a script goes](DEVELOPMENT.md#where-a-script-goes) says whether it is a shell fragment or a command.
- Only the skill directories that `.gitignore` unignores are tracked here, so an edit to any other exists on this machine alone and no clone carries it.
  - A gist-sourced skill lives in its gist, so send an edit back with `mise run skills:push <name>`, an external write, before the next `apm install`, which `mise bootstrap` also runs, restores the pinned copy over it.
  - An APM-sourced skill is upstream's text restored from the `apm.lock.yaml` pin on every install, so correcting one means dropping it from `apm.yml` rather than editing the file.
  - A Copilot-authored one prints `.github/skills/<name>/…` paths that resolve nowhere here; its companion files sit beside the `SKILL.md` under `~/.claude/skills/<name>/`, and the wrong path text is knowingly left as it stands.
  - Search them with `command grep -r --exclude-dir=worktrees`; bare `grep` here is a harness wrapper around `ugrep --ignore-files`, so it shares `rg`'s blind spot and sees only the tracked ones, and a short result reads as an answer rather than as a failure.
    - Neither honors `.git/info/exclude`, which is where `.claude/worktrees/` is excluded, so its copy of every skill and rule comes back as hits unless the search drops that directory.
- Run `mise install` or `mise use` without `MISE_NO_HOOKS=1` only in the main checkout, and only when the user asks: mise then runs the `[hooks] postinstall` in `mise.toml`, which writes hook commands into the git config every worktree shares.
  - On a branch whose `[hooks]` differs from main's, set `MISE_NO_HOOKS=1` on every mise command, since `mise x` and `mise run` also run that hook when they install a missing tool, and it would install the branch's hooks for every checkout.
- Checks: `mise run check` from this repository's root.
  - It also leaves out skill evals, which spend plan usage; [skill-evals.md](.claude/rules/skill-evals.md) says when an edit to a skill calls for them.
  - Pass `rumdl` no path; an explicit `.claude/skills/*/SKILL.md` glob sweeps the vendored copies that `.gitignore` holds out of the default run.
- PR bodies are English prose, and there is no template to fill in.
- The squashed subject on `main` is the PR title, which `squash-merge` sets, so write the title as a Conventional Commit, and each commit's subject too, since a merge from GitHub's page takes a one-commit PR's subject from its commit.
