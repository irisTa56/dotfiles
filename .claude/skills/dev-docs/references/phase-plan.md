# Phase plan

A phase plan is for the person steering the phase: it fixes what the phase must achieve, what it takes for granted, what was decided, and how anyone will know it is done.
It leaves how to build to the session that builds it, so it has no implementation steps and no per-task test list.
A model that can read the code does not need them, and a person reading the plan is slowed down by them.
The test for a detail is who needs it: it stays when the person steers by it, as one of those four, and it goes to the notes for building ([SKILL.md](../SKILL.md#research)) when it is only the building session that would settle or find it while building.
A true statement is held to that test as well, so a review finding about how a tool behaves adds a line only where it changes one of those four.

Use bullets and subheadings, not tables: a table cell cannot wrap a sentence that grows.
Give requirements and assumptions short IDs so Done when can point at them.
The IDs are local to the plan.

## Skeleton

```markdown
# Phase NN: <name>

- Status: In progress
- Roadmap: [phase NN](../ROADMAP.md#phases)

## Goal

<goal>

## Requirements & Constraints

- **R001**: <requirement>
- **R002**: <constraint>

### Out of scope

- <left out>

## Assumptions & Risks

- **A001**: <assumption> Source: [<name>](https://…), checked YYYY-MM-DD.
  - Risk: <what breaks if it is false>, noticed by <observation>.
- **A002**: <assumption> Unverified.
  - Risk: <what breaks if it is false>, noticed by <observation>.

## Decisions

- [NNNN. <title>](../decisions/NNNN-<slug>.md)
- <X rather than Y, because Z.>

## Dependencies

- **<name>**: <purpose, and how it is installed or pinned>

## Done when

- **<what is observed>** — verifies R001, A002.
  - Check: <how it is observed>
- **<what several observations show together>** — verifies R003, R004.
  - <one observation>
  - <another observation>
  - Check: <how they are observed>

## Open questions

- <question>
```

## What each section holds

- **Goal**: one or two sentences on what the phase establishes.
- **Requirements & Constraints**: the boundary conditions of what the phase delivers, which the person reads to see the edges of the deliverable before any code exists.
  - A requirement is an outcome the phase must deliver, stated so it can be observed.
  - A constraint limits how, such as "runs offline".
  - A limit a dependency puts on the outcome belongs to the requirement it narrows: say in one line what is not delivered because of it, with the cases known as examples, rather than listing how the dependency behaves.
  - **Out of scope**: what this phase deliberately leaves out, and where it goes instead if anywhere.
- **Assumptions & Risks**: each fact the plan relies on, with its source and the date it was checked, as [SKILL.md](../SKILL.md#research) says, or the word Unverified where that section lets its check wait.
  - Under each, the risk: what breaks if it is false, and the observation that would reveal it.
    - The observation is the building session's signal to stop and come back to the plan, which is why the line names a sign rather than a countermeasure.
  - An unverified assumption the phase cannot proceed without is a question to settle now, not later.
- **Decisions**: a link to each ADR, and a line for each decision kept in the plan, in the form "X rather than Y, because Z".
  - A choice of how to build, such as the options a command runs with, is not kept here, even where the research already made it.
- **Dependencies**: only what the phase adds, since each one adds complexity and risk the person should see.
  - Where the exact package is chosen while building, name the purpose, so that a dependency for any other purpose reads as a change to the plan.
- **Done when**: what someone observes, not what was built, with the R and A items it verifies.
  - Write "the page shows the area coloured by last-edit date" rather than "the renderer is implemented", since the phase is done when its outcomes are observable, not when its tasks are complete.
  - Where one item holds more observations than a short sentence carries, its head says in one sentence what they show together, and each observation is a line under it, above the Check.
  - The Check says how someone outside the code can observe it, such as a command and its expected output, or a page and what it shows.
    - What the check supplies, such as the reference a result is compared with or the input it is run on, is the Check's to say and not the item's, and what the person would see stays in the item.
    - It stops at what is observed and by what kind of check, and leaves which cases a fixture holds to the building session.
    - Before a Check is left to someone's eyes, take the R and A items it verifies one at a time and look for a reference a test can compare each with, such as a published table or a standard's worked example.
    - A Check that no use of an old name remains names where it searches and each form the name takes, such as a task name, a path and a module name, and leaves mentions in prose to a reading of the diff, since a search cannot tell them from other uses of a common word.
    - Before committing the plan, name for each Check the result that would mean the item failed, and look for what could decide that result whether or not the item holds, since a Check so decided verifies nothing and is restated or dropped.
      - Such a path is a present state that already reads as passing on an outcome the phase has yet to deliver, or another item or constraint of the phase that forces the pass or keeps the Check from ever running.
      - Where the Check only reads and finishes in minutes, run it once on the tree as it stands; a pass now on such an outcome is the first of those paths.
  - Every R and every unverified A appears in at least one item, or the plan says why not.
- **Open questions**: only questions whose answer will not change this plan.
  - One that could change a requirement, a decision, or a Done when item cannot wait, so resolve it before committing the plan.

## Closing

When the phase closes, add the evidence under each Done when item, set the status to `Closed YYYY-MM-DD`, and do not edit the plan again:

```markdown
- **<what is observed>** — verifies R001, A002.
  - Check: <how it is observed>
  - Evidence: <the test that verifies it and its result, or a command and its output, a screenshot, a link>
```
