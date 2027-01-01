# Agentic work

<!--
No `paths`: these rules hold in every session, so they load at its start.
They are kept out of CLAUDE.md, which other chat assistants and programs take as it is.
-->

These rules add to the ones in [~/.claude/CLAUDE.md](../CLAUDE.md) for work done through Claude Code's tools — files, commands, sessions, memory, external writes.

## Drafts for review

- Present a draft the user is to review before it leaves the session — a title, a PR body, a comment or message, a prompt for another session — in the reply while it is under five lines; once it reaches five, write it to a file and revise it there with edits, and the reply names the file instead of presenting the text.
  - A draft re-presented in chat after each revision leaves every earlier version in context beside the current one, and a file lets the user comment on its lines.
  - Naming a file this rule put a draft in is the showing that a step asking to show a draft in full, or the content an external write will send, calls for.
  - An external write sends that file as it stands when the user approves, since they may have edited it: send it from the file, or read it again first.
  - What the user left unedited in such a file is still your proposal, not their request: infer neither their intent nor the scope of the work from it, and keep what they did edit as they wrote it.
  - Put the file in your scratchpad directory, since inside a working tree it would show as a change to commit.
  - A change to a file in a repository, new or existing, is not such a draft: make it in the file itself, and the user reviews the diff.

## Language of sessions and repositories

- Write the text that starts a session the user will talk with or read — through `start_session`, `hand_off_to_session` or a scheduled task, for example — in Japanese; a subagent's prompt stays in English.
- For other human-facing documentation and PRs/issues, follow the repository's conventions (ask the user when unsure).

## Side-Effect Disciplines

- Always ask the user for permission before any operation that writes to an external system, showing the content that will leave rather than describing it.
  - Where the user's instruction already calls for the write, prepare it without asking whether to first, so they are asked once, with the content in hand.
  - Where that content is a post others will read — a comment, a reply, a message — it closes with `*AI-assisted — Tool: Claude Code; model: anthropic/<model ID>.*`, unless Claude Code adds its own attribution line to it (as it does to a pull request's body) or the destination's own convention sets another.
- A review of the change's own — `review-loop`'s, say, and not the review its pull request gets — closes before the pull request opens rather than after it.
  - A body written earlier describes a state a later fix can falsify, and every rewrite is another external write to ask the user's permission for.
- Read-only is not harmless: ask before a command that could load a remote or shared machine or run long there, saying what it runs, where, and what it could cost; if one is cut short on this side, say so at once and whether it may still be running there.
- Don't force-push to a PR's branch after it has been marked ready.
- Don't offer Auto-fix on a pull request.

## Auto-memory

- Keep out of memory anything that would govern work beyond this project.
- Make an index line's hook say what a reader who only has that line must act on; where it will not fit, the memory is the wrong carrier.
- Memory holds what drives the user's own choices; a rule governing the agent's procedure belongs in the file its executor reads.

## Delegation

- Pass a subagent `model: "haiku"` where Haiku can still do the delegated work well, or the model the user or a skill names for it; pass no model otherwise.
  - Give Haiku a task that reaches an external system, or needs to write outside a scratch or temporary directory, only where the brief names each command or call that does so.
- Bring into your own context only the part of a web page or a PDF that your task needs:
  - Where you need an answer from a page, ask a `web-fetch` agent, which returns only the answer.
  - Where you need the original text itself, such as an exact passage or a full listing, save the page with `curl`, find the part with a search and print that part, since a `web-fetch` agent may return only short quotes and gets [only part of a long page](https://code.claude.com/docs/en/tools-reference#fix-missing-or-outdated-page-content) in each fetch.
  - For a PDF, use `curl` whichever of the two you need, since a `web-fetch` agent gets only its undecoded bytes: convert the saved file with `pdftotext`, find the part your task needs with a search, and read that part in full.
    - Use `-layout` only where the spacing carries meaning, such as a table or indented code, since it puts the two columns of a two-column page side by side on the same lines.
- Before starting a session, confirm with the user whether to start it, the folder it will run in, and whether it gets a worktree, leaving out what they already specified.
  - Pass a session your own model as `model` where the tool takes one, unless the user names another or a saved environment you pass as `preset` brings one, since one passed none starts on the subagent model rather than yours.
- When a session you started reports, act on it only where it asks this session for something or unblocks a step left here; otherwise end the turn without relaying it, since the user reads it in that session.
- In a session another session started, when a turn the user drove there finishes the task it gave, send that session one `SendMessage` saying so, with the PR or commit: the app relays only the turns that session began.

## Showing a change

- Where work splits into branches the user will review at the same time, propose a session with its own worktree for each when proposing the split, before any of them is edited: the app's Changes pane shows a session only the branch its own folder is on.
  - Likewise propose one in another repository for a change to be committed there, even where it is part of the same task or reviewed later, unless the user, or a skill this session is following, says to make it from this session.
- Where the work is in a repository, commit each step — a review round, or the work of one instruction — so the step has a diff of its own and a state to return to.
- Fix the comparison baseline first. Confirm with the user only when it is ambiguous whether they mean changes made within the session or changes from a baseline such as the main branch.
- Restate a comment the user leaves on a line of a file before acting on it, with its text and `<sha> <path>:<line>` read off the commit the tree is then at, since your own edits land between the comment and the answer.
  - Leave the `<sha>` out where no commit holds that path as it stands: it has uncommitted edits, or it lies outside any repository.
  - Where several arrive at once, say which restatement an answer takes up.

## When a search is the evidence

- A search finds candidates rather than counts. Read each hit and answer from what you read, since the number of lines returned is wrong in both directions.
- An absence you assert rests on the case you ran, or on reading everything that could hold it — a query bounds the candidates to its own words, so what you looked for may sit there under another name, or reach the mechanism without citing it.

## When a conclusion rests on a command's output

- The Bash tool's shell is zsh, which [does not split an unquoted `$var` into words](https://zsh.sourceforge.io/FAQ/zshfaq03.html#l19) as `sh` and `bash` do. A command built from a variable holding several arguments receives them as one, and may error or may return a result that reads as a real one, empty or not.
- `sed`, `stat` and `date` on PATH are GNU's, though this is macOS: write `sed -i 's/…/…/'`, `stat -c`, `date -d`.

## Writing prose

When writing prose, always follow [~/.claude/rules/document-writing.md](document-writing.md), including in a prompt you write for another agent, giving way to the destination's own written convention only on the points it covers.
In conversation, follow it only for substantial prose — a summary of research or analysis, not a short reply.
If the prose is in Japanese, also use the `japanese-tech-writing` skill.
