# Pixlr | Unlimited saves

Removes the save limit on **Pixlr**, allowing unlimited saves without restrictions.

## What it does
Intercepts the internal logic used during the save process and ignore the save limit counter.  

## Limitations
- May break if Pixlr changes its internal implementation
- Works only as long as the save logic relies on the current behavior

License: **GPL-3.0-only**