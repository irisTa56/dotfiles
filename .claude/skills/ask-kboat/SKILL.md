---
name: ask-kboat
description: "Answer a question from the K-Boat knowledge base — the `k-boat-knowledge` Basic Memory project — rather than from general knowledge alone. Searches the concept graph, reads the notes bearing on the question, and states plainly what the base did and did not cover. Read-only; never writes to the base."
disable-model-invocation: true
---

# Ask the K-Boat knowledge base

K-Boat reads content through NotebookLM and distills it into concept notes.
Those notes are the reader's own accumulated understanding: what they actually read, what they questioned, and what they concluded.
This skill answers a question from that base rather than from general knowledge alone.

The value is not retrieval for its own sake.
The reader's base is often more specific, more current, and better reasoned on their topics than a generic answer, because it was built from sources they chose and dialogue they drove.
Where the two disagree, that disagreement is itself the interesting finding.

## Scope

Read-only: search and read, but never write, edit, or move a note.
Distillation into the base belongs to `kboat-distill`, and graph maintenance to `kboat-curate`.
Both are deliberately separate, so consulting the base can never mutate it as a side effect.
If the answer turns up something worth recording, say so and let the user decide; do not record it.
Where they decide to keep it, the path is K-Boat's `kboat-record-dialogue` skill, run from a session in the k-boat repository, the only place it is available.
Hand them what it takes: the question, your answer with the general-knowledge part marked apart from what came from the base, and today's date.

## Procedure

Basic Memory's tools are built for resuming recent work, which is a different job from this skill's.
Several of their defaults, and what some of them return when they find nothing, are wrong for asking timeless questions of a matured base.
Each is called out below at the point where it bites.

Pass `project="k-boat-knowledge"` on **every** call: a default project set elsewhere must never answer in its place.

### 1. Search

Build the query from the concepts in the question, **in English**.
The concept notes are written in English whatever language the user asks in, so a question about paged attention has to be searched as `PagedAttention KV cache paging`.

```text
bm_search(query="<English concept terms>", project="k-boat-knowledge")
```

The default mode is hybrid, which adds text matches to semantic ones, so **a full page of notes is not evidence of coverage**.
The semantic side drops only what falls under a floor set below the noise, and the text side lifts a note that matches a single word of the query, even as a prefix: a subject the base has nothing about still returns a full page, and `bread` matching "breadth" is enough to put its first note at 1.0, among the scores of genuine hits.

Dressing those notes up as "what your base says" is **the failure this skill is built to prevent**: it leaves the base looking as though it covers ground it does not.
It is also the easy mistake, because the results arrive looking like an answer.

Two things tell the cases apart:

- **Judge relevance by reading, not by rank.** Ask whether the note is about the question at all. This is what settles it, and it is what gets skipped when the ranking looks confident.
- **Read the shape of the distribution under `mode="semantic"`, never a threshold.** Re-run the query with that mode, since the hybrid scores do not separate the cases. A genuine hit stands clear of the tail behind it, while unrelated results arrive as a flat cluster, often a short one, with nothing rising above it. Do not turn that into a cutoff: the on-topic tail sits only a little above the noise, and both bands move with the embedding model.

Before concluding the base is silent, work at it.
Try the obvious alternates — the expanded form and the acronym, the vendor or library name, the adjacent concept.
Concept notes are titled by the concept, so a title-shaped query usually beats a sentence-shaped one.

Then cross-check lexically with `mode="text"`, **one term per call**.
Unlike the default it does return nothing for a term the base does not contain, which is what makes absence observable rather than inferred.
It matches word prefixes, so read what a hit matched, which `lines=0` shows: `tax` also finds the notes that say "taxonomy", and a term found only inside such longer, unrelated words counts as a miss.
Hand it the phrase from the search above instead, and it fails in whichever direction you are not braced for.
At two terms it ANDs, so it reports silence on concepts the base covers in depth whenever the terms never co-occur in one note.
At three or more terms — none quoted, none a bare number — it retries the empty result as an OR, so what comes back may share a single term with the query and reads as coverage the base does not have.
Only a single-term miss is evidence of absence.

The semantic side offers an independent confirmation: re-run the original query with `mode="semantic"` and `min_similarity=0.7`, which does come back empty when everything sits at the noise floor.
The mode is part of the check: under the default, one shared word carries an unrelated note past the same floor.
Keep it as corroboration rather than a verdict.
The number is calibrated to this base and its embedding model — in the queries tried, subjects the base does not cover topped out at 0.69 and the best match for a covered one scored 0.79 or more — so it drifts with either, and it drifts toward wrongly declaring silence.
Leave the retrieval search unfiltered and use this only to check an absence you already suspect.

Declare the base silent when both checks come back empty *and* nothing you read looked relevant.
Any one of the three alone is too weak to carry it.

### 2. Read

Read the notes that actually bear on the question, not everything that matched.

```text
bm_read(identifier="<path from the search result>", project="k-boat-knowledge")
```

The `## Relations` section lists neighbours as wikilinks.
Follow one when the question needs it, because a question about a trade-off usually lives in the relation between two concepts rather than inside either note.
`bm_context` pulls a whole neighbourhood in one call:

```text
bm_context(identifier="<path from the search result>",
           project="k-boat-knowledge", since="1 year ago", max_related=100,
           compact=True, output_format="text")
```

Paste the path from the search result verbatim, `.md` included; never compose one from the concept's name.
Notes sit under both `concepts/` and `meta/`, so a composed path is a guess, and `bm_context` does not report an identifier that resolves to nothing as an error.
It returns an empty result with no primary note, which says that the identifier is wrong and nothing about whether the base holds the concept.

Set `since` even though it has a default, because the default is the one that breaks this.
It is `7d`, which filters neighbours by recency — right for resuming recent work, wrong here, where the neighbours worth having are precisely the older notes.
Left alone the call returns `0 related` for a note whose `## Relations` lists several, and reports success while doing it.
A year is the widest the tool accepts, so this narrows the filter rather than removing it: as the base ages past that, neighbours will start dropping out the same silent way.
Set `max_related` for the same reason: it defaults to 10, and nothing in the response says that more were left out.
When the count looks short against the note's own `## Relations` list, fall back to `bm_read` on the wikilinks.

### 3. Answer, and say what the base earned

Answer the question, using the notes as the primary source, in the language the user asked in.

Read observation tags as evidence strength, because they record where a claim came from:

- `#grounded` — the source supported it, so treat it as the reader's verified material.
- `#dialogue` — not taken from a read source. A reading's provenance line follows its claims, so read the kind off the first `- [source]` line below the claim, before the next heading. Where that line names a source, the claim surfaced in reading-time conversation and was verified at distillation; where it reads `ask-kboat dialogue in Claude Code, … not a read source`, it is a model's general knowledge from an earlier `ask-kboat` answer, kept because the reader chose to. Both are usable and worth attributing when they carry the answer, but say which kind it is, since the second is not something the reader read. Where no such line follows, as with a claim added by hand, the note does not record where it came from: say so rather than borrowing the line above.

Only those two speak to evidence.
An observation may carry further tags on the same line, and a note's frontmatter carries its own set, but those categorise the subject and say nothing about how well-supported the claim is.

Cite the notes you used by title, with the path when the user may want to open one.
The reader wants to know *which* of their notes answered, so they can go back to it.

Then state how much of the answer actually came from the base, following the section below.
That is not a closing flourish: without it the citations above give the reader no way to tell their own knowledge from yours.

## Being honest about coverage

The reader cannot tell your general knowledge from their base unless you separate them.
Keep the boundary visible.

First, a state that is not a coverage answer at all: if a Basic Memory call **errors**, the base was never consulted, and nothing about its contents follows.
`bm_read` answering `NOT_FOUND` is the exception: the base was reached, and the identifier is wrong, so go back to the search result for it.
An unregistered project surfaces as `Project not found: '<name>'`, which is about the project and not about a note.
Report that the base is unreachable, name the likely cause — the `k-boat-knowledge` project is not registered here, and `basic-memory project list` shows what is — and stop.
Falling through to the silent branch would tell the reader their base lacks a topic it may in fact cover completely.

When the base did answer, place it in one of these:

- **The base answers.** Answer from it, cite the notes, and add general knowledge only as clearly-marked context.
- **The base is silent.** Say so in a sentence, then answer from general knowledge, marked as such. Left unmarked, this becomes the failure named in step 1 arriving from the other side: an answer that came from nowhere in the base still leaves the base looking broader than it is.
- **The base is partial.** Name which part it covers and which part it does not. This is the common case and the most useful one, because it shows the reader exactly where their next source should go.
- **The base and general knowledge disagree.** Surface the conflict rather than picking a winner silently. Either the base is stale, or the general knowledge is wrong or coarser, and only the reader can settle which. Give them the two positions and your read of why they differ.

Where the notes are richer or sharper than the generic answer — a concrete number, a measured trade-off, an implementation detail — lead with that.

## Tool behaviour this skill relies on

The claims above about how the tools behave were checked against Basic Memory 1.1.0 on 2026-12-23:

- hybrid search being the default, and its scores not separating an unrelated subject from a covered one;
- `mode="text"` being a case-insensitive prefix match, conjunctive across terms, and its relaxed-OR retry at three or more terms;
- the default similarity floor sitting below the noise (0.55 here), and `min_similarity=0.7` sitting above it under `mode="semantic"`;
- `bm_context`'s `7d` window, its one-year ceiling, its default of 10 related notes, and its empty result on an unresolvable identifier;
- the wording of the unregistered-project error, and `bm_read`'s `NOT_FOUND`;
- the call signatures in the code blocks.

They are the parts of this skill that can rot without anything failing loudly, so re-test them after an upgrade rather than trusting this section.
