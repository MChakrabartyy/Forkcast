# Rusk's look

The values live in `src/app/globals.css`. Change both together.

## Where it comes from

Restaurant kitchens stick a colored dot on stored food, one color for each day, so anyone can see what to use first. Rusk takes the dots, the white containers and the black marker, and nothing else.

- **A color is a weekday.** Nothing else gets one, so there is no brand color and no colored button. The one exception is red text for food past its day.
- **The home page wears today's dot.** The top is blue on Monday and yellow on Tuesday. The day comes from the visitor's own clock, set by a one-line script in `layout.tsx` before the first paint. Without it the page is ink, which is Sunday.
- **Dots always carry two letters**, so nobody has to tell the colors apart. Food due in more than a week shows how long is left in a plain ring instead.

## Type

Commissioner, one variable file for everything. Headings, the logo and the dots turn its flare axis up (`'FLAR' 100`), which makes the strokes widen at the ends like lettering on a food packet. Body text keeps it at 0.

| Role | Size | Weight |
| --- | --- | --- |
| Home headline | 50 to 108 px | 800 |
| Home section heading | 38 to 68 px | 800 |
| Page title | 38 to 58 px | 800 |
| App heading | 32 px | 780 |
| Section heading | 20 to 24 px | 720 |
| Cook mode step | 23 to 32 px | 520 |
| Lead | 19 px | 400 |
| Body | 16 px | 400 |
| Small | 14 px | 400 |

Numbers are tabular everywhere. Labels are sentence case, never capitals.

## Color

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Page | `--ground` | `#eef1f2` | `#101315` |
| Card, field | `--sheet` | `#ffffff` | `#1a1e21` |
| Text, main button | `--ink` | `#15181a` | `#f1f4f5` |
| Second text | `--soft` | `#566067` | `#a3adb3` |
| Hairline | `--line` | `#d3dadd` | `#2f363a` |
| Past its day | `--alert` | `#b3141c` | `#ff8b87` |

| Day | Dot | Letters | Contrast |
| --- | --- | --- | --- |
| Monday | `#1d5fc4` | white | 6.0 |
| Tuesday | `#f4c80c` | ink | 11.1 |
| Wednesday | `#cf2029` | white | 5.4 |
| Thursday | `#7b4826` | white | 7.5 |
| Friday | `#1b8548` | white | 4.7 |
| Saturday | `#f0761a` | ink | 6.2 |
| Sunday | ink | page | 15.7 or more |

Second text is at least 5.7 to 1 on every surface it sits on. Everything else is higher.

## Shape and space

Cards and the search bar are 20 px round, lists 14, buttons and fields 12, chips 10. Buttons are at least 50 px high, and anything you can tap is at least 40. There are no shadows. A dot on a photo or on today's color gets a ring so it stays readable.

The website is 1,180 px wide with sides of at least 24. The app is one column of 560 px, or 660 beside its tabs on a screen of 900 and up.

## Movement

Buttons and cards shrink a little under the finger and spring back in 0.45 s. The action never waits for that. Sheets rise in 0.22 s. Nothing moves by itself, nothing appears on scroll, and people who ask for less motion get none.

## Pictures

Photos are the ones the recipe's own author gave away. A recipe without one shows its name large. Phone pictures in `public/phone` are the real app with a test kitchen in it.
