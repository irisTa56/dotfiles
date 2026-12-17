---
description: Break a long shell command in mise config before its operator
paths:
  - "**/mise*.toml"
  - "**/.mise*.toml"
  - "**/mise/**/*.toml"
  - "**/.mise/**/*.toml"
---

# Shell in mise config

- Where a shell command in mise config spans lines, as in a task's `run` or a hook, end the line with `\` and open the next with the operator (`&&`, `||`, `|`), as shfmt's `binary_next_line` lays out a `.sh` file.
  - A reader then sees at the line's start that it continues the command above, and no formatter reaches these scripts to hold them to it.
