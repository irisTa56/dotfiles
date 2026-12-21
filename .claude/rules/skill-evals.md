---
description: When an edit to a skill calls for running its eval suites
paths:
  - "**/.claude/skills/*/SKILL.md"
---

# Skill Evals

A repository may keep eval suites for its skills under `.claude/evals/<suite>/`, each a plugin whose `skills/` links the skills the suite loads and whose `evals/` holds the cases.
Before editing a skill, list the suites that load it with `ls -d .claude/evals/*/skills/<name>` from the root of the repository holding the skill.

Once the edit is done, run each such suite with `claude plugin eval .claude/evals/<suite> --trust-plugin --no-publish --judge-model sonnet -j 6` where the edit could change what its graders check, or rewrites the skill at large.
Before that run, read the graders and cases that test each rule the edit changed, and update any whose pass condition still follows the old rule or rejects a form the new rule allows.
Before the first run of a new or reworded LLM grader, have a subagent judge two replies by it: one it must pass, and the near miss it is there to fail.
Each case runs as a `claude` child on the CLI's own login, so where `claude auth status` reports `"loggedIn": false`, ask the user to run `claude auth login` before the first run.
A run spends plan usage, so weigh the edit against what the cases can see:

- A rule a grader tests is something they see.
- The `description` is seen only by a case whose prompt does not name the skill, since there it decides whether the skill fires.
- A skill the suite loads only for another skill to call is reached in some runs and not others; its `<name>-fired` grader shows whether a run reached it.

Read a run by the gap between the with-skill and without-skill arms on each grader, not by whether a case passed: a sound skill still fails some runs, and the without-skill arm shows what the model does unaided.

With `--keep-temp`, each case's trace (`tracePath` in the run's `aggregate-result.json`) stays in the directory the run's output lists as `kept temp:`.
Once read, remove each such directory by that name with `chmod -R u+rwx <dir> && rm -rf <dir>`: its `sealed/` subdirectory is mode 000, which `u+w` alone cannot enter, and a `/private/tmp/e-*` glob also matches other runs' directories.
