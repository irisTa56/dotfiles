# shellcheck shell=bash
# Sourced from ~/.zshenv, which every zsh reads,
# a tool's non-interactive one included,
# so what an agent's shell needs goes here.

# A tool's shell reads neither .zprofile, where brew shellenv sets this,
# nor .zshrc — but Claude Code's shell snapshot restores the ls alias
# that expands this, and the alias exits 127 when it is unset.
export HOMEBREW_PREFIX="${HOMEBREW_PREFIX:-/opt/homebrew}"

# A tool's shell reads this file and no other startup file:
# non-interactive rules out .zshrc, and .zprofile has not run —
# its login option is replayed by the harness snapshot, not earned.
# It runs commands written for bash, where an unmatched glob is inert.
[[ -o interactive ]] || setopt nonomatch

# Here rather than .zshrc,
# so a tool's shell handles characters the same way an interactive one does;
# Claude Code's snapshot does not carry it over.
export LC_CTYPE=ja_JP.UTF-8

# rclone reads its config password from the login keychain,
# so the config can stay encrypted without a prompt;
# `mise run dotfiles:setup` stores the password where this command reads it,
# so storing it elsewhere changes the item that task creates too.
# Here rather than mise's [env],
# which only `mise activate` in an interactive shell applies.
# pitchfork daemons get it too only with pitchfork's general.shell set to `/bin/zsh -c`:
# launchd starts the supervisor with no shell environment, and a non-interactive zsh
# still reads this file, while under the default `sh -c` a daemon that runs rclone
# stalls on the password prompt and fails.
export RCLONE_PASSWORD_COMMAND="/usr/bin/security find-generic-password -a rclone -s config -w"

# mise takes github.credential_command from its global config only,
# and a worktree or clone of this repository puts a copy of that config
# on the project path, where mise drops the setting with a warning;
# an environment variable does not depend on where mise runs.
# The absolute path keeps the command off mise's shims: a gh shim would run
# mise, which runs this command again, and each level waits on the next.
export MISE_GITHUB_CREDENTIAL_COMMAND="${HOMEBREW_PREFIX}/bin/gh auth token"

# cargo-binstall's release window (DEVELOPMENT.md, "Release window"),
# exported because its binstall.toml has no key for it.
# A value already set stays, so an override given to one command
# survives a zsh that command starts.
export BINSTALL_MIN_PUBLISH_AGE="${BINSTALL_MIN_PUBLISH_AGE:-1 day}"

# uv's release window (DEVELOPMENT.md, "Release window"),
# given only where no project lock is written:
# a user-wide one is baked into each project's uv.lock
# and then conflicts with anyone locking without it (astral-sh/uv#18775),
# so a project sets its own in pyproject.toml.
# The window goes as a flag rather than UV_EXCLUDE_NEWER,
# which the tool uvx launches would inherit
# and pass to a uv it runs in the project.
# Setting UV_EXCLUDE_NEWER (false to disable) replaces the flag.
uvx() {
  if [[ -v UV_EXCLUDE_NEWER ]]; then
    command uvx "$@"
  else
    command uvx --exclude-newer "1 day" "$@"
  fi
}
uv() {
  if [[ ${1-} == tool && ! -v UV_EXCLUDE_NEWER ]]; then
    case ${2-} in
    install | run | upgrade)
      command uv tool "$2" --exclude-newer "1 day" "${@:3}"
      return
      ;;
    esac
  fi
  command uv "$@"
}
