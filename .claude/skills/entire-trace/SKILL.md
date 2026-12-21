---
name: entire-trace
description: Trace why a line reads as it does, or when and why a decision was reversed, back to the agent conversation behind it, in a repository that uses Entire (one with an `.entire/` directory). Use whenever asked where a line, setting or rule came from, what it was for, why it changed, or what was tried and rejected before it, in such a repository, including after a squash merge and for a line that has since been removed.
allowed-tools: Bash(~/.local/bin/dotfiles-local pr-head-why *)
---

# Tracing a line to its conversation with Entire

[Entire](https://github.com/entireio/cli) records agent sessions as checkpoints and adds an `Entire-Checkpoint: <id>` trailer to each commit a session makes, so a commit leads to the conversation that made it.
The work is to find the commit that matters, read its checkpoint, and read that checkpoint's whole session.

Leave out `entire search`, which needs a login and Entire's cloud.

## Finding the commit

### A line that is still there

Lead the line to the commit that added it:

```shell
~/.local/bin/dotfiles-local pr-head-why <file>:<line>
```

It blames the line, and where the commit's subject ends in `(#<N>)`, as a squash merge's does, it fetches that pull request's head (`git fetch origin pull/<N>/head`, which GitHub keeps after the branch is deleted), finds the line there through a diff, since later commits on the base branch move its number, and blames it again.
`<line>` is the line's number as committed at `HEAD`, so where the file has uncommitted edits, take it from `git show HEAD:./<file>`.
It prints one JSON object a line:

- `branch_commit` is the pull request's commit that added the line, and `checkpoints` the ones it carries.
  - An empty list means that commit was made without Entire, by hand or before Entire was enabled, so no conversation is recorded for the line: say so rather than reading a neighbouring commit's checkpoint as its own.
- `result` appears where it stopped short:
  - The commit's subject names no pull request: the line came from a commit that is not a squash merge, one pushed straight to the base branch or, under `--rev` below, another commit of the same pull request, and `checkpoints` are that commit's own, an empty list meaning the same as for `branch_commit`.
  - The line is not at the pull request's head: the squash commit holds a version of the line the head does not, as after resolving a conflict, so search for its text at the head as for a removed line below; `checkpoints` are the squash commit's, which do not single out the line, empty or not.

Do not run `entire why` on a squash-merged line instead.
Of the checkpoints a squash commit gathers from the pull request's commits, it picks the first that touched the file, whichever commit added the line ([`attribution.go`](https://github.com/entireio/cli/blob/main/cmd/entire/cli/attribution.go)), so it can return the checkpoint of an approach the pull request later rejected, which then reads as the current decision.
Even a squash commit with one checkpoint does not settle the line, since a commit made without Entire may have added it.

Where the commit that added the line, `branch_commit` or else `commit`, only reworded or moved it, the decision lies further back: run the command again from that commit's parent, `--rev <commit>^ <file>:<line>`, with the line's number in `git show <commit>^:./<file>`.

### A line that is gone

A line that was removed has no line to blame, so search the history for its text:

```shell
git log -S'<string>' -- <file>
git log -G'<regex>' -- <file>
```

Both list the commits that added and removed it, newest first, which is the reversal itself as a list.
`-S` lists a commit that changes how many times the string occurs, and `-G` one whose diff has a line matching the regex, which also catches a line edited in place.
Read the checkpoint off the trailer of the commit that removed it, and of the one that added it for the side that lost.

```shell
git log -1 --format='%(trailers:key=Entire-Checkpoint,valueonly)' <commit>
```

Where that commit is a squash merge, whose subject ends in `(#<N>)`, run the same search over the pull request's own commits, for the same reasons as for a line still there:

```shell
git fetch origin pull/<N>/head
git log -S'<string>' FETCH_HEAD --not <squash commit>^ -- <file>
```

## Reading the checkpoint

```shell
entire checkpoint explain <id> --full
```

Read the whole session with `--full`.
Without it, the view covers only the checkpoint's own span, whose `Intent` can read `no prompt recorded` with nothing of how the decision was reached.
The transcript can run long, so write it to a file in your scratchpad and search that for the line's text and the alternatives it names.

A session that another session started holds only the background its starting agent wrote into its first message.
The discussion with the user that led to the decision lies in the starting session, so say so where the trail ends there rather than presenting the background as the user's reasoning.

## Reporting

Name the commit and checkpoint the answer rests on, and tell apart what the transcript adds from what the pull request's body and commit messages already say, such as a reason the user gave or an alternative weighed and dropped.
Where a checkpoint's session describes an approach the code no longer has, say which side of the reversal it is on.
