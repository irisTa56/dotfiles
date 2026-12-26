---
name: measurement-design
description: Design a measurement whose numbers will decide something — a benchmark, a performance or configuration comparison, a load test, a capacity or ceiling check, a replay or backtest of a stage against its past production decisions — before it runs, and draw conclusions from its results. Use whenever planning such a run, whether you or a person will run it, whenever choosing what to run next after seeing a result, and whenever saying what measured numbers show about a comparison or a decision, even when nobody says "experiment" or "benchmark".
---

# Designing a measurement

A number counts only if a reader who was not in the conversation reaches the same conclusion from it.

Take every decision in the design, before the first measured run.
The run and the reading then use what the design fixed, and anything it leaves open becomes a choice made after seeing a result.
Write the design down; a number from a step that was not written down is not a result the measurement can report.

When a person executes the run from a page, write that page with the `runbook-writing` skill.
Write the prose of a plan by [document-writing.md](../../rules/document-writing.md), and when it is in Japanese, compose it with the `japanese-tech-writing` skill as well.

## Design

### What to vary

- Vary one factor per condition. A change that is going out anyway gets a condition of its own or stays out.
- Vary only factors that have a counterpart in the system the decision is about, such as a setting it can be given or a version it can run.

### What to measure

- Prefer a quantity read directly, such as a counter the system keeps or a ceiling measured with the tool that measures the demand, over one inferred from data already at hand.
- A vendor's published figure is not evidence about this environment.
- Keep an instrument that the no-difference branch would need, such as a counter showing the changed path was exercised, so "no difference" can be told apart from "the change never took effect".
- Before listing the runs, write the table the results will fill: a row per condition, a column per quantity the report states for it.
  - Give each row the runs that fill its columns; where a row leaves a column empty, or lacks a kind of run its analogous rows have, such as a profiled run, state why in the design.

### How the conditions are run

- Re-run the baseline in the same sequence as the other conditions rather than reusing an earlier result.
- [Interleave the conditions](https://research.spec.org/icpe_proceedings/2017/proceedings/p287.pdf) in a shuffled order each round rather than running each as one block, and write the order for every round into the design before the first run.
- Decide how [warm-up is handled](https://dri.es/files/oopsla07-georges.pdf), and handle it the same way in every condition.
- In a replay or backtest of a stage against its past production decisions, give the stage each input from where production took it, and ask of each stored value whether that stage produced it: an earlier output of the stage fed back as its input moves agreement for a reason production never had.
- Where a condition was adjusted on some inputs, such as a prompt reworded until three articles passed, decide on inputs it was not adjusted on: a pass on the inputs it was fitted to does not show that it holds for others.

### How many runs

- Size the run so that the uncertainty of the difference between conditions is small next to the threshold, taking the run-to-run spread from earlier runs or a pilot.
- Write the count into the design as one number. "10 runs, or 20 if the first runs scatter widely" is not yet a count, since whoever runs it then picks the count from results. Where no spread is known, the guess is the count: tell whoever approves the design that it is a guess, and keep that caveat off the executor's page.
- Give every compared condition the same repeat count: the largest any of them needs, rounded up to a round number, so the reader sees it was set in advance rather than where the runs stopped.
- Where more than one comparison in the design runs a condition's settings, fix whether that condition's number pools all of those runs or only the ones listed for it.
- State what a time estimate assumes, such as the time per run.

### What the results will decide

- Fix what each outcome leads to, the threshold a difference must clear, and what has to clear it: the interval of the difference for a stated statistic, built in a stated way, not the point estimate alone.
- Fix what makes a run unusable, such as the load generator reaching its own limit or a service restarting mid-run, and have the check that runs after each run decide it, record it with its cause, and exit non-zero, so nobody judges a printed verdict; the next scheduled run goes ahead.
  - Where a run hands a model material, such as a document or a tool result, have that check confirm from the run's record that all of it arrived: a harness can [replace an oversized tool result with a file path](https://code.claude.com/docs/en/mcp#mcp-output-limits-and-warnings), and the run still finishes with an answer.
    - Such a cut falls on the largest inputs, so the runs it spared cover only the smaller ones: fix the delivery in a revision rather than deciding from them.
- A check that compares a run with an earlier value, such as a baseline step time, takes its limit from the run-to-run spread of that condition's earlier runs.
  - A percentage over one earlier run is not that spread.
  - Nor is a spread that leaves out what differs between the earlier value and this run, such as that of the iterations within a run, or that of runs from one session where the earlier value comes from another.
  - Where the earlier runs are too few to show that spread, the limit is a guess, handled as a guessed run count is under [How many runs](#how-many-runs).
  - Where the check is there to catch a change in the environment rather than in the condition, run it on the condition whose earlier runs spread least relative to their level, among those that the change would move.

## Run

- Run what the design lists and nothing else. A result never adds a run, a repeat or a condition; what it suggests goes into a revision of the design, written before any further run, which can be a few lines added to this one. The runs under a revision are read on their own against its outcomes, not pooled with the runs that prompted it.
- An unusable run is not read and not replaced. Report each condition's usable and unusable counts, since a condition whose runs keep failing may be showing what that condition does; where too few runs are usable to decide, that goes into a revision.

## Reading

- Before reporting a number derived from raw data, check what the derivation assumes about that data, such as what each row or series stands for, which run it comes from and what period it covers, against the data itself.
  - Where the number contradicts an earlier check, suspect the derivation before the system: re-check it before offering a cause for the contradiction.
- Say which outcome fixed before the run the result fell in. A result that fits none sends you back to the design.
- Attribute a difference to a factor only where the runs compared differ in that factor alone and come from the same sequence. Otherwise say what they cannot show, and name the run that would show it.
- Give a quantity as the measured number or range with the number of runs behind it, and a difference with its interval, rather than an adjective such as "faster".
- Treat results gathered with no outcomes fixed beforehand, such as numbers someone pastes, a pilot, or a run you just made, as exploration: they may suggest the next design, but only its own runs count as evidence for it.
  - A run with a condition's settings that the design did not pool into that condition's number, such as one made for another comparison, is exploration for that number too: list such runs from the run record by the condition's settings, not by the names a runsheet gave them, and report what they show apart from the pooled number.
