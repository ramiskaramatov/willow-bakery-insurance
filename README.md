# Willow Bakery · quote to purchase

An interactive prototype of Corgi's business insurance journey for Willow Bakery, from the first quoting question to a purchase confirmation. Built for the Corgi Design Engineer assignment.

**Scope: the full journey.** Quote questions → answer check → quote → correcting the employee count (2 → 4) → review and accept → demo checkout → confirmation.

## The idea: a living policy slip

Next to every question sits a receipt-style **policy slip**. Each answer prints onto it as you go, so you can always see what you've told us, what's left and what it adds up to. The slip is the single source of truth for every screen:

- **Enter once, reuse everywhere.** The questionnaire, answer check, quote, acceptance, checkout and confirmation all read from the same answers.
- **Edit in context.** Tap a printed line to go back and change it. After the quote, tap *Employees* to correct it without leaving the quote.
- **Changes are visible.** When the count goes from 2 to 4, the slip reprints with `2 → 4` highlighted, £65 struck through, £82 and *+£17 for 4 employees (was 2)*.
- **Acceptance is a stamp.** Accepting stamps the slip. Any later edit voids the stamp, and you have to accept the new price again.
- **The receipt becomes the policy.** After payment the slip turns into the policy schedule, with reference `DEMO-WB-001` and a PAID stamp.

On phones the slip sits behind a bar at the bottom that shows how many lines have printed and the live price. Tapping it opens the full slip.

## Replay instructions

Open the link. It starts on the first quoting question, as a new visitor.

| To… | Do this |
|---|---|
| Move quickly | Every question has a **Demo · Fill with Willow Bakery's answers** button. |
| See validation | Press **Continue** on an empty step. For employees, try blank, `-1` or `2.5`. |
| Leave and resume | Reload or close the tab mid-way. You return to the next unfinished step with your answers kept. |
| Get the first quote | Enter **2** employees and finish. The quote comes back at **£65/month**. |
| Correct the quote | On the quote, tap **Change answers** (or the *Employees* line on the slip), set **4**, then **Update my quote**. The price goes to **£82/month**. |
| Cancel an edit | Open **Change answers**, type 4, then press **Cancel** or Esc. The quote stays at 2 / £65. |
| Void an acceptance | Accept the quote, then change your answers. The acceptance is cleared and the slip shows VOID. |
| Pay | Card **4242 4242 4242 4242**, any name, expiry **12/28**, CVC **123**. Tap the number on the page to fill it in. |
| Payment failure | Card **4000 0000 0000 0002** is always declined. Switch to 4242 and pay again. |
| Other failures | Open **Demo · Controls** (bottom left on desktop, top right on mobile) and turn on *Fail the next quote*, *Fail the next reprice* or *Fail the next payment*. The next attempt fails once, and retrying works. |
| Check for duplicates | **Controls** counts quotes created, payments taken and policies issued. Retries and double clicks never add extra ones. |
| Leave mid-quote | Tap the **Corgi logo**. The start screen shows what's saved, with **Continue your quote** or **Start a new quote**. It's locked while a quote or payment is in progress. |
| Save the policy | On the confirmation, **Save or print policy** prints a one-page policy schedule (or saves it as a PDF). |
| Reset | **Controls → Reset demo**, or **Start a new demo** on the confirmation. |

Everything is simulated in the browser. Rating uses only the two supplied responses (2 employees = £65, 4 = £82). Answers are saved in `localStorage` under `willow-quote:v1`. Card number, expiry and CVC are never saved: they stay in memory so a failed payment can be retried.

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # static site in dist/
SINGLE=1 npx vite build   # one self-contained HTML file in dist-single/
```

Built with React, TypeScript and Vite, using Geist and Geist Mono and Framer Motion. The motion respects `prefers-reduced-motion`.

All business details, prices, dates and references are fictional exercise data from the brief.
