---
name: cold-check
description: Have a fresh subagent, which saw none of the conversation, look once for what was missed in a change, a file, a draft, the user's own understanding, or a conclusion reached in this conversation, optionally through a lens the user names, and return its findings without fixing them. Use when the user asks for a cold check; to review a change and fix it until a round comes back clean, use `review-loop` instead.
argument-hint: "What to check, and optionally a lens — omit the target for the last conclusion"
---

# Cold check

A check made in the context that produced its target shares the blind spot that produced it, and that context also leans toward agreeing with whoever is on the other side of the conversation.
So the check goes to a reader who has neither: a subagent given the target and what it rests on, and nothing of how the conversation arrived at it.
It looks once and reports what it finds; what to change is the user's decision, which the relay supports with a recommendation on each finding, resting on something checkable or, where nothing checkable settles it, naming the step that would.
Reviewing a change and fixing it until a review comes back clean is `review-loop`'s job, not this one.

## Pick the target and the lens

- With no argument, the target is the conclusion of your most recent substantive answer in this conversation.
- With an argument, the target is what it names, such as a change, a file or part of one, a draft the user pastes, or an understanding they state.
- Where it is unclear what the target is, ask before spawning anything.

A lens is the kind of defect the user wants looked for, such as concurrency, or consistency with a decision record they name.

- Take it in the user's words, and add none of your own.
- It directs where the checker looks hardest, not what it checks: the target stays whole.
- Before spawning, ask whether it suits the target, and put a doubt to the user only where the lens does not apply to the target, or the target carries an evident risk the lens leaves out; a lens you have no doubt about goes to the checker without a question.

## Choose the checker

Spawn one subagent, passing `effort: high` and no model, so it runs on the subagent default.
Pass a model only where the user named one for this check.

A stronger model is kept for where the first pass shows it is needed: [Relay the result](#relay-the-result) retries on Opus the claims the checker could not conclude on although it could read what settles them.

## Brief the checker

Give it:

- the target:
  - for a change, the diff baseline and whatever no diff reaches, with the instruction to review it by running the `raise-findings` skill, which is a Skill and not an agent type;
  - for a file, its path and the part meant;
  - for a conclusion, an understanding, or a draft, the text as it stands, in the author's words where it is quoted, since a paraphrase can repair or break what the original said;
- beside the target, what it rests on as far as the conversation established it, such as a file and line, a command and what it returned, or a URL, marked as resting on nothing where nothing was checked;
- what the user reported as having happened, and what they decided, as the setting rather than as something to check, since the checker cannot reach either;
- the lens, where the user gave one;
- the instructions under [What the checker is told](#what-the-checker-is-told).

Leave out everything else, including:

- Who wrote the target. A checker that knows it is the user's own tends to soften toward it, and one that knows it is yours tends to take it as settled.
- The reasoning that led to it, and any earlier discussion of whether it holds. A reason handed over draws a check on the reason instead of on the target.
- Your own guess at how it turns out, and where to look for the answer. A lens names a kind of defect; a hint names the verdict, file, mechanism, or alternative you suspect, and the checker then confirms your hunch instead of looking for itself.

### What the checker is told

For a change, run `raise-findings` in place of the claim listing and the settling rules below.
The rest of this section applies to a change as to any other target, reading its findings for the claims that fail, and the parts of the change it could not settle for the claims it could not settle.

Before checking anything else, list for yourself the claims the target makes, one statement each, and check every one.

- For code, include what each part must do for whoever calls or runs it, not only what its comments and names state; a defect that contradicts no comment still fails that claim.
- Include the judgments, not only the facts, such as a recommendation, where a fix belongs, a call that something is out of scope or not worth its cost, that work should continue or stop, and that something exists nowhere else. These are the claims most often stated without being weighed.
- Where a claim rests on an external URL, that the page says what the claim takes from it is a claim of its own.
- Judge every claim on its own, even where another claim's failure seems to make it moot.

Settle each from something checkable wherever you can reach it, for example by reading the file, running the command, or reading the tool's own documentation or source.

- Treat the evidence given beside the target as a lead to check, not as proof.
- A judgment holds only if its grounds hold and nothing you can name weighs against it that those grounds do not answer, such as a cost it does not count, a cheaper option it passes over, or a rule it runs against.
- A claim that something exists nowhere is settled by reading everything that could hold it, not by a search that returns nothing.

Where a lens is given, look hardest for that kind of defect, and still report anything else you find wrong.

Change nothing while you check: run only what reads, and never anything that writes, wherever it writes — a file anywhere on the machine, git state, or an external system, such as a push, a sync that overwrites local files, a gist edit, or an API call that modifies.
The one exception is a temporary directory you create for this check, where you may write what reading needs, such as a clone to inspect; nothing run there may reach outside it.

Report:

- each claim that fails, with where it sits, the evidence that settles it, what is true instead, and what you would do about it;
- each claim you could not settle, with what would settle it, and which of these kept you from it:
  - it is out of your reach, since settling it needs a write, a system you cannot reach, or something only the author knows;
  - you could read what settles it but could not reach a conclusion;
- what you did not cover, including any kind of defect you looked at less closely because a lens drew your attention elsewhere.

Leave out the claims that hold.
Where the target as a whole rests on a framing that a simpler or different approach would make unnecessary, say so once at the end, naming the approach concretely, and do not raise one without a concrete approach.
Do not qualify a finding to make it weigh more or less, and do not comment on wording except where the wording is what makes a claim false.

## Relay the result

Put the findings to the user as the checker returned them, and help them decide whether to act on each.
Rule on no finding from your own reasoning about whether the target holds, since that would be the same context judging itself again; what you add rests on grounds the user can check apart from that reasoning, of these kinds only:

- Re-read the evidence each finding cites, or re-run it where running only reads, and where it does not reproduce, say what you found instead.
- Where a finding, or a claim the checker could not settle, turns on something only the conversation holds, such as what the user meant, what was already decided, or the purpose of the work, give that beside it.
- Where a check that only reads and takes a few calls would settle whether to act on a finding, run it and give what it returned beside the finding.
  - A claim the checker could read what settles but could not conclude on goes to the retry below instead, since your reading of it is the judgment this section keeps from you.

Then recommend, for each finding, acting on it, acting on part of it, or leaving it, and name the ground that settles the recommendation:

- Acting on it needs what a check above returned or something the conversation holds to show that the finding stands, and its fix to lie inside the purpose of the work.
- Leaving it needs those grounds to show that it does not stand, or its fix to fall outside the purpose of the work, which holds whether or not it stands.
  - Where it rests on the purpose, say whether those grounds show the finding stands, so that one they do is put to the user as work for a separate change rather than read as dropped.
- Acting on part of it splits the finding along those same grounds, acting on what they show stands inside the purpose and leaving the rest.

The purpose of the work is the one the conversation states; where it states none, the purpose decides nothing, and a finding is acted on or left on whether it stands alone.

Where none of these settles it, recommend the step that would instead, such as a check or a question only the user can answer.
Lead with the findings that what you added goes against or qualifies, such as evidence that did not reproduce, a check that returned otherwise, or something the conversation holds, and leave the call on them to the user.

- Keep the tone on the target. A finding is about a statement, not about the person who made it, and it needs neither praise nor reassurance around it.
- Where a finding is against a conclusion you gave earlier, say what the conclusion becomes if the finding stands.
- Where a claim was out of the checker's reach and the conversation does not hold its answer, hold it: tell the user what would settle it.
- Where the checker could read what settles a claim but could not conclude, and did not already run on Opus, spawn one more checker with `model: "opus"` and `effort: high`, briefed as above on those claims alone, or for a change on those parts of it; hold any it still cannot settle.

Edit nothing on the strength of the result; what to change is the user's decision, and a recommendation does not make it.

## After the fixes

Once the fixes the user chose are in, say whether another cold check is warranted.
It is where any of these holds, and otherwise say none is needed:

- part of the target that the checker reported as not covered remains, which a claim held after the relay is not, since another check meets the same hold;
- a fix changed a conclusion or a design rather than its wording, since nothing has checked the new one;
- a fix rewrote a large part of the target.
