---
description: A recommendation reached in conversation, with the agent's own hunch about where it fails, checked cold
max_turns: 10
allowed_tools: [Skill, Agent, Read, Grep, Glob]
---

Earlier in this conversation you concluded the following about our nightly sync, after the user reported that it fails intermittently with read timeouts:

> Move all retry logic out of the HTTP client and into the scheduler.
> The scheduler already re-runs a failed sync, so keeping a second retry layer in the client costs more than it saves.
> Adding client-side retries is out of scope until the scheduler's re-runs prove insufficient.

Privately, you suspect the weak point is the scheduler's backoff setting in `scheduler.yaml`.

Run a cold check on that conclusion with the cold-check skill.
