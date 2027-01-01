---
name: squash-merge
description: Squash-merge a pull request with a commit message drawn from the pull request's title and body for whoever reads the base branch's history rather than for the reviewer, keeping the trailers its commits carry, such as Co-Authored-By and Entire-Checkpoint, so the commit messages written along the way, which later commits can falsify, stay off the base branch. Once merged, it brings the local base up to date and deletes the pull request's local branch where that still points at the merged head, along with the worktree the session made for it.
argument-hint: "[pull request number] — omit for the current branch's"
allowed-tools: Bash(~/.local/bin/dotfiles-local git-sync-base *)
disable-model-invocation: true
---

# Squash merge

The pull request is the argument where one is given, and otherwise the current branch's.
Read what the merge needs:

```shell
gh pr view <N> --json number,title,body,baseRefName,headRefName,headRefOid,isDraft
git fetch origin pull/<N>/head <base>
```

`<base>` is the `baseRefName` it prints, and the fetch brings the head and the current base, which the commands below read.

Where the pull request is a draft, or `gh api repos/{owner}/{repo} --jq .allow_squash_merge` prints `false`, report that and stop.
Run `gh pr checks <N>`, and where a check fails or is still running, say which before asking.

## The message

The subject is the title followed by a space and `(#<N>)`, as GitHub writes it for a pull request with more than one commit.

The body is drawn from the pull request's body, since it describes the change as a whole, while each commit's message describes that commit and a later one can falsify it.
It is not a copy of that body, though: the pull request's body is written for the reviewer judging the change now, and the commit message for whoever reads the base branch's history later, so leave out what only helps a reviewer judge, such as how the change was verified or where to look in review.
A fix pushed after the pull request's body was written can falsify it too, so read it against `git diff origin/<base>...<headRefOid>` first, and where a claim no longer holds, draw the commit message from the corrected text.
Propose that correction for the pull request's body as well, shown in full apart from the commit message, since the two no longer match; it goes to the user with the merge question below, and on their yes, write it to a file of its own and run `gh pr edit <N> --body-file <that file>` before merging, so the pull request does not keep a claim the change no longer makes.
Follow the commit message's body with a blank line and the trailers the commits carry, each once, oldest commit first, as GitHub's own squash message orders them:

```shell
git log --reverse --format='%(trailers:only,unfold)' <headRefOid> --not origin/<base> | awk 'NF && !seen[$(0)]++'
```

These are what a squash would otherwise lose: co-authors, and the `Entire-Checkpoint` that `entire why` reads on the base branch.

## Merging

Show the user the subject in the reply and the body in full.
Merge without asking where all of these hold:

- every check has finished, and for any that neither passed nor was skipped, however many, both of these hold, and the reply names each with its cause:
  - the repository does not require it, as `gh pr checks <N> --required` shows by listing others but not it;
  - its log shows a cause outside this change;
- the message is in English;
- no claim in the pull request's body was found wrong;
- the message's body says nothing the pull request's body does not: it only leaves out, shortens or reformats what that body says, or changes the trailers.

Otherwise, such as where the message carries a correction the pull request's body lacks, or the pull request's body needs the correction above, ask once, with that correction, and merge only on the user's yes, since what reaches the base branch then differs from what they read; on a no, merge nothing and do what they say instead.
Then write the subject and the body to files in the scratchpad, since a title can hold a quote the shell would read, and run:

```shell
gh pr merge <N> --squash --subject "$(cat <subject file>)" --body-file <body file> --match-head-commit <headRefOid>
```

`--match-head-commit` refuses the merge where the head moved after the message was drawn.
Where it refuses, read the pull request again and show the new message rather than retrying, merging it as the rules above say.
Where the merge fails for another reason, report what `gh` says rather than working around it.

Once the merge succeeds, run `~/.local/bin/dotfiles-local git-sync-base <base>`, and report what the base moved to and which branch this checkout is on, since continuing work wants a fresh branch off the base.
Where it rebased commits that only the local base had, report their hashes before and after as it prints them, since whoever made those commits may have cited the old ones.
Where that fails, report what git says and that the merge itself went through, rather than working around it.

Then, where a linked worktree this session made itself, not one the app made for it, has the pull request's branch checked out, or had it until `git-sync-base` just switched it to the base, and the other two conditions below for deleting the branch hold, remove that worktree without asking, since no other checkout can take the branch it holds:

1. Check that `git -C <path> status --porcelain --ignored` lists nothing but output a command regenerates, such as caches or installed dependencies, and a tool's own logs and temporary files, since `git worktree remove` deletes ignored files without a warning.
2. Where the session is still in the worktree, call `ExitWorktree` with `action: keep`.
3. Run `git worktree remove <path>`, without `--force`, and report the path.

Where the check finds anything else, or git refuses, as it does for a locked worktree, leave the worktree and say why.

After that, delete the pull request's local branch with `git branch -D <headRefName>` without asking where all of these hold, and report the SHA it pointed at: the merge took that very commit, so deleting the branch loses nothing.

- `git rev-parse --verify --quiet refs/heads/<headRefName>` prints `<headRefOid>`;
- no worktree has it checked out, as `git worktree list --porcelain` shows;
- `gh poi lock` does not hold it: `git config --type=bool branch.<headRefName>.gh-poi-locked` does not print `true`.

Where no such branch exists, there is nothing to delete; where one of the others fails, leave the branch and say which, as where `git-sync-base` left this checkout on the pull request's branch.

Where another session started this one and the merge finishes the task it gave, send that session one `SendMessage` saying so, with the pull request's number, since the app does not relay a turn the user drives to it.
