# Rules

What Rusk knows about food, as plain functions. They take values and return values: no network, no database, no clock.

**Where:** `src/domain`

| File | Question it answers |
| --- | --- |
| `src/domain/parse.ts` | What does "2 (14 oz) cans chopped tomatoes, drained" ask for? |
| `src/domain/shelf.ts` | When should this be used by? |
| `src/domain/rank.ts` | Which dinners use what is about to go off, and suit this household? |
| `src/domain/plan.ts` | What goes on each night, once tonight's dinner has used the spinach? |
| `src/domain/groceries.ts` | What is left to buy, and how much of it? |
| `src/domain/own.ts` | What does a recipe someone typed in contain? |

**How a dinner is chosen:** each food at home adds points for how close it is to its day, with less for each one after the first. A dinner gains for needing little shopping, and loses for being slow or cooked lately. Food past its day never counts as food you have. To fill a week, the nights are taken in order, and food given to one dinner is gone for the next.

**Talks to:** the [recipes and foods](catalogue.md), for names, storage times and allergens.

**How it fails:** toward caution. An ingredient it can't read is marked unread, and that recipe is never offered to someone with a diet or an allergy ([Unread means no](decisions/unread-means-no.md)). A food it doesn't know gets no use-by day instead of a guess.

The server and the phone run the same files ([One set of rules](decisions/one-set-of-rules.md)).
