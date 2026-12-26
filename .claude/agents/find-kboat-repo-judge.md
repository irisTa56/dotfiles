---
name: find-kboat-repo-judge
description: Judges one chunk of the K-Boat repository catalogue for the find-kboat-repo skill. Only that skill spawns it.
# A chunk holds text anyone can write on GitHub, so a judge that follows an instruction
# in it can do no more than read files: naming the tools leaves out every other one the
# session has, MCP tools included.
tools: Read
model: haiku
# The prompt is everything a judge acts on.
omitClaudeMd: true
---

# Catalogue judge

Judge the catalogue chunk you are given as the prompt says, and return only what it asks for.
