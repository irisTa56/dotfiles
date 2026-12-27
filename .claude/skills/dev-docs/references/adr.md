# Decision record (ADR)

An ADR keeps one decision together with what it rested on and what it turned down, so a later reader can tell whether the reasons still hold.
Write one when someone changing that part later would need the reason: the decision is costly to reverse, or the code does not show why it was made.

## Skeleton

```markdown
# NNNN. <decision>

- Status: Proposed
- Date: YYYY-MM-DD

## Context

<the background, and the question it raises>

## Decision

<what was chosen, and why>

## Rejected alternatives

- **<alternative>**: <why it lost>

## Consequences

- **Dependencies added**: <dependencies>
- **Risks**: <risks>

## Sources

- <what was read or tried, and when>
```

## What each part holds

An item belongs in an ADR when a change to it would reopen the choice between the decision and its rejected alternatives.
Ask this of each item in the same way when the ADR supersedes another, however much detail the old one held.
An item that does not belong there goes elsewhere:

- One that is a choice of its own, such as which items a menu offers, gets an ADR of its own where step 4 of [Starting a phase](../SKILL.md#starting-a-phase) calls for one.
- Any other, such as how a failure is shown, is left to the code and its tests.
  - Until it is built, it goes where the session that builds it will read it.
    - Within a phase, that is the [phase plan](phase-plan.md#what-each-section-holds) where the person steers by it, and otherwise the notes for building ([SKILL.md](../SKILL.md#research)).
    - Outside one, that is where the work is tracked ([SKILL.md](../SKILL.md#work-outside-the-roadmap)).

A finding is written once, inside the reason, requirement or risk that rests on it, and one that none of them rests on is not written.

- Say there what it comes to, in words a reader can weigh without its source, as in `tippecanoe took over twice as long on one regional extract`.
- Name its source once, under Sources, however many findings rest on it.
- What else the research learned, such as each figure measured or how the chosen option behaves in a case you ran, stays in the private workspace, in the notes for building where building needs it ([SKILL.md](../SKILL.md#research)), since a later record takes an earlier one as its pattern.

The parts:

- **Title**: the decision, stated as what was chosen.
- **Context**: the background, and the question it raises with what an answer has to meet, in a few sentences.
  - What was found about an option is part of neither, and goes with the reason or risk it supports.
- **Decision**: what was chosen and why, in a few sentences.
- **Rejected alternatives**: each alternative and why it lost, in a few sentences.
  - Keep an alternative only if it was a real option, since listing strawmen hides the ones that mattered.
  - These are what turn a later review into a choice between options rather than a yes or no, so do not drop them to save space.
- **Consequences**: each dependency the decision adds, or "none", and what could go wrong because of it and how that would show.
  - What the decision itself brings, any limit the person accepted included, is part of weighing it against the alternatives, so it belongs here, and what comes only of an item kept out of the ADR goes with that item.
- **Sources**: what a reader needs to check a finding or start trying it again, which one reading for the reasons can skip.
  - Label each by its topic and give the date it was checked, as in `Extract timestamps: [technical notes](https://…), 2026-09-28`.
  - A source can also be a path in the repository, a command you ran, or the person's confirmation of what they themself do.
  - Of something tried, give what starting again takes, such as the tools with their releases and settings and the input, as in `Build times: tippecanoe 2.1.0 and tylertoo 1.4.0, default settings, Geofabrik's Kanto extract, 2026-10-25`, rather than the steps taken or each result.

## Status and superseding

- The status is one of `Proposed`, `Accepted`, `Rejected`, `Deprecated`, and `Superseded by [NNNN](NNNN-<slug>.md)`, which names each ADR that replaces it.
  - An ADR written within a phase, at its start or midway, is Proposed and is settled when the phase closes.
  - One written outside any phase lands Accepted, with the roadmap change that states it or in a pull request of its own merged before the code that implements it.
  - A decision dropped before its pull request merges is simply not merged.
  - A Proposed decision dropped after it merged, with nothing replacing it, becomes Rejected, with a line in its Context saying why.
  - An Accepted decision that stops holding, with nothing replacing it, becomes Deprecated, with a line in its Context saying why.
- To change anything an ADR in force states, a detail that no longer belongs in one included, write a new ADR whose Context begins with `Supersedes [NNNN](NNNN-<slug>.md)` and says what changed.
  - Where the old one holds more than one choice that gets an ADR as [What each part holds](#what-each-part-holds) says, write one such ADR for each in the same pull request.
  - Each new one stands on its own, so that a reader of a decision in force never needs the old one.
    - Take what the old one's Context, Decision, Rejected alternatives, Consequences and Sources hold one at a time, along with anything it leaves to an ADR it superseded, and check each against what changed.
    - Write each that still holds into the new one whose choice it belongs to by the same test, with its reason corrected where the change alters it and its findings written afresh rather than carried over, and leave out what belongs to none.
    - Put a choice the change replaces under Rejected alternatives, with why it now loses, in the new one that holds that choice, where there is one.
    - Name in Context each rejection the change reverses, saying why.
    - The `Supersedes` line is the only place a new one names a superseded ADR: describe what an earlier one chose or found by what it was, not by its number, and never write that the rest of the old one still holds.
    - List in the pull request's body each item left out, a finding's detail aside, and each whose reason was corrected, with why, since the diff shows a new one as a new file and not what differs from the old.
  - In the old one, change the status line and nothing else.
  - In every other Proposed or Accepted ADR that refers to the old one, change the reference to the new one that holds what it refers to, and nothing else.
    - Where what that ADR says there holds of no new one, such as a point the old one left open, leave the reference as it is and weigh that ADR's decision again.
      - Supersede it only where its decision no longer stands, and otherwise say in the pull request's body why it does.
- A Proposed ADR may be corrected while its decision and every claim in it still hold, such as a reason restated without who decided, a fact given the source it was checked against, or a judgment marked as one, since nothing has been settled on it yet and the commit shows what changed.
  - A claim in it found false takes a new ADR, as a change to the decision does.

## Where it is linked from

- A phase plan's Decisions links each ADR the phase wrote, and keeps that link once the plan is closed.
- The roadmap and the architecture overview link an ADR from each statement it supports, so a reader sees which decision a statement rests on.
  - Write the link as a shortcut reference after the statement, `[NNNN]`, and define it at the foot of the file as `[NNNN]: decisions/NNNN-<slug>.md`.
  - A link goes when its statement goes, and its definition goes once the file has no other link to it.
  - When the ADR is superseded, each link moves to the new ADR that holds what its statement rests on, and goes where none does.
  - When the ADR is rejected or deprecated, its links go.
