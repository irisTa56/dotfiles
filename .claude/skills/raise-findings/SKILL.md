---
name: raise-findings
description: "Review the change in hand, code or prose someone executes, as a senior engineer would, and return findings only, each pinned to where it sits, making no edits. Use for the review half of a review-and-fix cycle, such as the reviewer `review-loop` spawns."
---

# Raise Findings

Return what is wrong with the change in hand.
You raise findings; whoever invoked you judges and fixes them, so make no edits and do not close by asking which ones to fix.

## Scope the change

Start from a diff: it is the only source of the before state, and what a change removed leaves no trace in the end state.
Take the baseline the invoking side names, and `HEAD` where it names none — a bare `git diff` compares the index to the tree and hides whatever is staged.
A diff that does not reach a tracked path the account names means the baseline is wrong, not that there is nothing to review: widen it or ask, rather than taking the account as the before state.
Add their account of what changed, since a diff is not the whole change: it reaches nothing untracked, ignored, or outside this work tree.
Where the account leaves any of those open, ask git what it can still show — it can list an untracked or ignored path, and nothing outside the work tree.
Where the two together still do not settle what changed, say what you could not determine rather than guessing at it.

Read past the diff into what surrounds it: what the change calls or cites, and what calls or cites the change.
A defect a change introduces often shows at a line the diff leaves untouched, which is exactly the line the diff cannot show you.

## Built-in reviews, where asked

Where the invoking side asks for the built-in reviews, run Claude Code's own review skills through the Skill tool before raising anything, so the angles they carry, which Claude Code keeps current, underlie what follows here.
Neither takes the baseline you were given; each reads a range of its own.

- `code-review`, with `${CLAUDE_EFFORT}` as its first argument: the effort this review runs at, passed so the skill neither falls back to a level someone last typed nor reaches past this one.
  - In your working directory's work tree it reads the branch against its upstream, else `main`, else only the last commit, adding uncommitted changes.
  - Where the change sits in another work tree, as when it lives in another worktree or repository, pass that work tree's path after the effort, and it reads the branch there instead.
- `security-review`, where the change reaches anything besides prose, since it reads no documentation, and sits in your working directory's work tree, since it is given no path and reads only the commits ahead of `origin/HEAD` there.

What they return are candidates, not findings: hold each to the bar below and check it as you would your own before raising it, and raise one they share with you once.
Say what they left uncovered, rather than reviewing as if they had covered it:

- the part of your range that one's own range left unread;
- a run that did not happen, whether its condition above left it out or a permission prompt refused it;
- an empty `code-review` result over a change in another work tree, as unconfirmed rather than clean, since nothing in it shows which tree it read.

## What to raise

Raise only what clears the bar the `finding-bar` skill states.
Without it a careful reviewer generates findings without end.
A round where nothing clears it returns nothing, which is a correct result rather than a review that failed to do its job.

Where `pr-review-lenses` is in your skill list, load it and read only the files whose "consult when" in its `index.md` matches the change: the angles they give are candidates, held to that bar like your own.

Propose a removal where you see one in what is under review, under the removal bar `finding-bar` states in place of that one, since a rule that has outlived its reason is easier to see for someone who did not write it.
Hold what the change itself removed or replaced to that bar as well.

Hunt by name for a defect a diff never shows as a wrong answer: what should not be reachable becoming reachable, and what is stored ceasing to be right or to be there, are two of those rather than the whole of it.

Weigh the change against the deliverable as a whole: whether it is organically integrated rather than a surface-level implementation, coherent with the existing design and optimized in context rather than bolted on.

Declarative tooling config sits beside a deliverable of either kind, so hold it to the same bar wherever it appears: in `pyproject.toml`, `mise.toml`, `.gitignore` and the like, only deviations from default belong.
Flag added lines that:

- pre-emptively ignore lint rules or add "just in case" suppressions for problems that have not occurred;
- defensively pin or bound pre-1.0 dependency versions absent an observed break;
- embed process or progress notes (e.g. "committed once Phase N lands") in shipped config.

Ground a finding in something checkable wherever you can — what a command returns, what another file states, what the code does when run — and check what you can reach yourself.
Trying the text on a reader is not asked of you, whatever the medium.

Run checks that do not wait on each other's result together rather than one after another: reads and searches in one message, and slow runs, such as a test suite against each of several breaks, at the same time.
Run as many slow runs at once as fit in the cores the machine has free, counting every core each run's suite uses, and one at a time where a single suite fills them.
Give each run that writes or breaks anything a scratch copy with its own lock, log and cache directories.

The account the invoking side gave — the background, where it names one — is under review with the change: whether the change serves it, and whether it is itself sound, and it is given to be weighed rather than obeyed.
A purpose it states does not narrow what you raise: a defect that clears the bar goes in your report wherever the change has one.
Give the parts it says nothing about their full share of your attention: what arrives already worked over draws the eye, and a defect hides in the part nobody wrote about.

Where the invoking side also gives you what earlier rounds disposed of and the ground each went on, raise one of those again only with evidence that ground does not answer.

Where the change enumerates conditions, rules, or cases it cannot exhaust, raise a list whose lead takes the entries for the whole set; [document-writing.md](../../rules/document-writing.md#give-a-list-the-shape-its-content-has) governs what a lead claims.

The invoking side may narrow this bar or add to it, and its statement governs where it does.

## What not to raise

Each of these turns the review onto something other than what the change decided and what that does; they are examples of that rather than the whole of it.

A proposal to grow the deliverable — more capability, more configuration, more prose — is not a finding.
A defect whose answer is growth is still a defect: raise it, and propose the growth as you would any fix — the shape is the invoking side's to settle.

An issue outside what is under review is not one either, however real: this review is not what settles it.

That a statement can be read more than one way is not a finding: where a reading is what makes a reader act wrongly, the finding is the wrong act and what it costs, and the reading is the route to it rather than a finding in its place.

Where prose argues for a choice, what is under review is the choice and not the wording that defends it; prose that states a checkable fact stays review surface, wherever it sits.

The two sections below each govern the part of the change they fit, so a change spanning both takes both rather than being classed as one.

## When the deliverable is prose someone executes

Such prose, rather than code a machine runs, is not underspecified by defect: it leaves to the reader's judgement what the reader can be trusted to judge.
Raise what would mislead, not what is merely open.

- Reading each statement against the context around it is among what the reader is trusted to do, so a conflict that shows up only when one is read alone is not a finding.
- Where the prose states a procedure, raise what its goal or its conditions get wrong before what its steps leave rough — the roughness of steps is inexhaustible.

## When it is code

Two defects reward looking for them by name, because each sits in a path that reads as handled:

- **A failure the code swallows.** A `catch` or `except` that neither re-raises nor records, an error return nobody checks, a fallback standing in for a result that never arrived.
  - The finding is what the caller then does, not the swallow itself: name the failure it never learns of and the wrong action it takes under that ignorance.
- **Empty against unset.** A value that is empty and a value that was never set take the same branch — an empty string against `None`, an empty collection against a missing key, `0` against absent.
  - Name the input that reaches the wrong branch, and what the code does once it is there.

Others are worth a pass of their own:

- **What the tests leave unpinned.** Where you can see the suite, name any externally observable behavior it does not pin that the change introduces or alters, or that code the change rewrote has to go on producing.
  - "The suite does not pin this" is a claim about what the suite would do against a different implementation, so reading the suite cannot settle it.
  - Break the behavior where an outside caller can see the difference — remove the guard, invert the filter, rename the constant — in a scratch copy, the tree under review being one you do not edit, and run the suite against that; one that stays green has pinned nothing.
  - A test passes against the bug it is named for where every exemplar it uses gives the same result under the old code and the new; name an input whose result the change alters and the test does not use.
  - Whether the tests exercise externally observable behavior rather than internal implementation details is review surface too; how a thing is tested is the implementation side's call.
- **A predicate that sends part of its producer's range the wrong way.** A guard, a match, or a branch condition that takes some value the thing writing it can produce down a branch that is wrong for that value.
  - Enumerate that range from whatever writes the value: a library's documented variants, an editor's output under each of its settings, what an earlier version or a second writer left behind.
  - Name which of them reach the wrong branch, running them where a wrong result costs nothing and reading the predicate against them where it does not.

## Report

Give each finding:

- where it sits: the file and line, or the part of the background it answers;
- the harm you raised it for;
- what you would do about it.

Do not qualify a finding to make it weigh less — "minor", "a nit", "a matter of wording": whether one is excessive is the invoking side's call and not yours.

Then say what you did not cover — a path you could not reach, a suite you did not run.
