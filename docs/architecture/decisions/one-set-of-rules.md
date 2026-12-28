# One set of rules

**Context:** the server ranks dinners, and the phone has to do the same offline. Two versions would disagree sooner or later, and the cook would see dinner change when the signal came back.

**Choice:** the [rules](../rules.md) are plain functions that import only each other, by relative path. Node, the server and the browser all run the same files. Today's date is always passed in, because the server doesn't know the cook's time zone.

**Rejected:** ranking only on the server. The app would have nothing to say in a kitchen with bad signal, which is where it is used.

**Cost:** the phone downloads the recipes and foods once. Nothing in `src/domain` may read the clock, the network or the database.
