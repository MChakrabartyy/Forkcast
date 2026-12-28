# Keys

Decides who may open a kitchen. There are no accounts, names or passwords.

**Where:** `src/server/keys.ts`, with sign-in itself in `src/server/http.ts`.

| Key | Opens | Lasts |
| --- | --- | --- |
| Session cookie | Everything, on one phone | 400 days |
| Invite code | One new phone | One use, within a day |
| Recovery key | A new phone, when the others are lost | Until replaced |
| API key | The kitchen, for scripts and assistants | Until removed |
| Calendar link | Reading dinners and use-by days, nothing else | Until replaced |

**Talks to:** the [database](database.md), which stores a SHA-256 of each key and never the key.

**How it fails**
- A lost key can't be shown again. Another phone in the kitchen can make a new one.
- If every phone and the recovery key are lost, the kitchen is lost. [No accounts](decisions/no-accounts.md) says why that was accepted.
- A kitchen keeps its 30 newest signed-in phones and at most 10 API keys.
