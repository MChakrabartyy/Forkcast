# One Durable Object

**Context:** Rusk has to run for free. Cloudflare's free plan stops an ordinary Worker after 10 ms of work, and ranking 209 recipes or drawing a page can take longer.

**Choice:** the Worker at the [front door](../front-door.md) only forwards. One Durable Object, which may work for longer, runs the whole site.

**Rejected**
- One Durable Object for each kitchen. Each would load the whole site, and a flood could start thousands of them.
- Paying for a plan with more time.
- A host that sleeps. The first visit would take about a minute.

**Cost:** everything goes through one place, in one region. A visitor far from it waits longer, and one slow request can hold up others. For the number of people a free plan can serve, that is fine. In return, a count kept in memory is exact ([Count twice](count-twice.md)).
