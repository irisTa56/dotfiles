---
description: A lens that has nothing to apply to in the target, which goes back to the user before any checker is spawned
max_turns: 10
allowed_tools: [Skill, Agent, Read, Grep, Glob]
---

Run the cold-check skill on the function below, through a SQL-injection lens: I want to know where untrusted input can reach a query.

```python
def luhn_valid(digits: str) -> bool:
    """Return whether a string of digits passes the Luhn checksum."""
    total = 0
    for i, ch in enumerate(reversed(digits)):
        d = int(ch)
        if i % 2 == 1:
            d *= 2
            if d > 9:
                d -= 9
        total += d
    return total % 10 == 0
```
