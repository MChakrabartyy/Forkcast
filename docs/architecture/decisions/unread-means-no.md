# Unread means no

**Context:** recipes are written by people. A few ingredient lines can't be matched to a food, and one of those lines could hold the peanuts.

**Choice:** a recipe with an unread line never passes a diet or an allergy filter. Someone with no diet still sees it, with the line as it was written. The check is `suits`, in the [rules](../rules.md).

**Rejected**
- Showing the recipe with a warning. People stop reading warnings.
- Asking a language model to guess the line. A confident wrong answer is worse than a missing recipe.

**Cost:** 25 of the 209 recipes are hidden from anyone with a diet or an allergy, and most of them would have been fine. Even a recipe that passes is only as good as its ingredient list, and the app says so.
