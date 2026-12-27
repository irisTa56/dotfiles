# Decision record (ADR)

An ADR keeps one decision together with what it rested on and what it turned down, so a later reader can tell whether the reasons still hold.
Write one when someone changing that part later would need the reason: the decision is costly to reverse, or the code does not show why it was made.

## Skeleton

```markdown
# NNNN. <decision>

- Status: Proposed
- Date: YYYY-MM-DD

## Context

<context>

## Decision

<decision in full>

## Rejected alternatives

- **<alternative>**: <why it lost>

## Consequences

- **Dependencies added**: <dependencies>
- **Risks**: <risks>
```

## What each part holds

- **Title**: the decision, stated as what was chosen.
- **Context**: the problem and the forces on it.
  - Each finding carries its source and the date it was checked, as in `Geofabrik extracts keep each object's timestamp ([technical notes](https://…), checked 2026-09-28)`.
  - A source can also be a path in the repository or a command you ran.
  - A finding belongs here when the decision, or the rejection of an alternative, would change if it were false.
    - What else the research learned of the chosen option, such as how it behaves in a case you ran, goes to the notes for building ([SKILL.md](../SKILL.md#research)), since a later record takes an earlier one as its pattern.
- **Decision**: what was chosen, in a few sentences.
  - How the chosen thing behaves in detail, such as which items a menu offers or what a failure shows, is not part of it, since a change to such a detail would then take a new ADR though the choice still holds.
    - A detail chosen over an alternative is a decision of its own, recorded with its reason where step 4 of [Starting a phase](../SKILL.md#starting-a-phase) puts one.
    - Any other that the person steers by is a requirement of the [phase plan](phase-plan.md#what-each-section-holds) while its phase is open, and afterwards is kept by a test, or, where it has none, by a line in the architecture overview's [outside-visible behavior](architecture.md#what-each-section-holds).
- **Rejected alternatives**: each alternative and why it lost, pointing at the context where it can.
  - Keep an alternative only if it was a real option, since listing strawmen hides the ones that mattered.
  - These are what turn a later review into a choice between options rather than a yes or no, so do not drop them to save space.
- **Consequences**: each dependency the decision adds, or "none", and what could go wrong because of it and how that would show.

## Status and superseding

- The status is one of `Proposed`, `Accepted`, `Rejected`, `Deprecated`, and `Superseded by [NNNN](NNNN-<slug>.md)`.
  - An ADR written within a phase, at its start or midway, is Proposed and is settled when the phase closes.
  - One written outside any phase lands Accepted, with the roadmap change that states it or in a pull request of its own merged before the code that implements it.
  - A decision dropped before its pull request merges is simply not merged.
  - A Proposed decision dropped after it merged, with nothing replacing it, becomes Rejected, with a line in its Context saying why.
  - An Accepted decision that stops holding, with nothing replacing it, becomes Deprecated, with a line in its Context saying why.
- To change a decision, write a new ADR whose Context begins with `Supersedes [NNNN](NNNN-<slug>.md)` and says what changed.
  - The new one stands on its own, so that a reader of the decision in force never needs the old one.
    - Take what the old one's Context, Decision, Rejected alternatives and Consequences hold one at a time, along with anything it leaves to an ADR it superseded, check each against what changed, and write into the new one each that still holds and still bears on its decision or on a rejection it keeps, with its reason corrected where the change alters it.
    - Leave out the detail of behavior that a Decision does not hold, and put it, with the findings and rejections that concern it alone, where [What each part holds](#what-each-part-holds) says.
    - Put the choice the change replaces under Rejected alternatives, with why it now loses.
    - Name in its Context each rejection the change reverses, saying why.
    - The `Supersedes` line is the only place it names a superseded ADR: describe what an earlier one chose or found by what it was, not by its number, and never write that the rest of the old one still holds.
    - List in the pull request's body each item left out and each whose reason was corrected, with why, since the diff shows the new one as a new file and not what differs from the old.
  - In the old one, change the status line and nothing else.
  - In every other Proposed or Accepted ADR that refers to the old one, change the reference to the new one and nothing else.
    - Where what that ADR says there does not hold of the new one, such as a point the old one left open, leave the reference as it is and weigh that ADR's decision again.
      - Supersede it only where its decision no longer stands.
- A Proposed ADR may be corrected while its decision and every claim in it still hold, such as a reason restated without who decided, a fact given the source it was checked against, or a judgment marked as one, since nothing has been settled on it yet and the commit shows what changed.
  - A claim in it found false takes a new ADR, as a change to the decision does.

## Where it is linked from

- A phase plan's Decisions links each ADR the phase wrote, and keeps that link once the plan is closed.
- The roadmap and the architecture overview link an ADR from each statement it supports, so a reader sees which decision a statement rests on.
  - Write the link as a shortcut reference after the statement, `[NNNN]`, and define it at the foot of the file as `[NNNN]: decisions/NNNN-<slug>.md`.
  - A link goes when its statement goes, and its definition goes once the file has no other link to it.
  - When the ADR is superseded, its links move to the successor, and when it is rejected or deprecated, they go.
