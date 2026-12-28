# Answer with the whole kitchen

**Context:** one change moves other things. Planning a dinner changes the shopping list, and finishing the milk changes it again. The phone also has to work with no signal.

**Choice:** every change answers with the whole kitchen, read in one query. The phone's [queue](../offline-queue.md) replaces its copy with it and puts any unsent changes back on top.

**Rejected**
- Sending only what changed. The phone would need to know every side effect, and would drift from the server when it got one wrong.
- A library that merges edits from several devices. It is built for people typing in the same document. Here the last change winning is what a household expects.

**Cost:** answers are bigger than they need to be. The caps in [kitchens](../kitchens.md) keep them small enough.
