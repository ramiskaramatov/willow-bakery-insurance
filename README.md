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

## Screenshots

The journey in order, from the first visit to the printed policy.

### 1. Start and resume

Tapping the Corgi logo opens the start screen. It shows what's saved and offers **Continue your quote** or **Start a new quote**.

<img src="docs/screenshots/01-start-screen.png" alt="Start screen with continue and start new options" width="720">

### 2. Questions and validation

Each answer prints onto the slip as you go. The slip marks the lines the current question will fill.

<img src="docs/screenshots/02-question-business.png" alt="Question 2 of 5 with the slip filling in" width="720">

Pressing **Continue** with missing answers shows a summary that links to each field, plus a message on the field itself.

<img src="docs/screenshots/03-validation-summary.png" alt="Error summary on question 1" width="720">
<img src="docs/screenshots/04-validation-inline.png" alt="Inline errors on the details step" width="420">

### 3. Getting the quote

While the quote is priced, the steps tick off and the slip waits for the price. If pricing fails, your answers are kept and you can try again.

<img src="docs/screenshots/05-pricing.png" alt="Pricing in progress" width="720">
<img src="docs/screenshots/06-pricing-failed.png" alt="Pricing failed with a retry option" width="520">

The first quote, for 2 employees, comes back at **£65 a month**.

<img src="docs/screenshots/07-quote-2-employees.png" alt="Quote at £65 a month for 2 employees" width="720">

### 4. Correcting the employee count (2 → 4)

**Change answers** opens an edit sheet over the quote. The count is checked before it reprices.

<img src="docs/screenshots/08-edit-employees.png" alt="Edit sheet with an invalid employee count" width="420">

The quote reprices to **£82 a month**, and the slip shows `2 → 4` with the old price struck through.

<img src="docs/screenshots/09-quote-repriced-4-employees.png" alt="Quote repriced to £82 for 4 employees" width="720">

### 5. When repricing fails

If the reprice fails, the £65 price is marked out of date and **Review and accept** is locked, so the old price can't be bought by mistake. You can try again or undo the change.

<img src="docs/screenshots/10-reprice-failed.png" alt="Reprice failed, quote marked out of date" width="720">

### 6. Accept and pay

Accepting stamps the slip, and checkout takes the first month. A declined card says what went wrong and keeps everything else, so you can switch card and pay again.

<img src="docs/screenshots/11-payment-declined.png" alt="Checkout with a declined card" width="720">

### 7. Confirmation and printed policy

After payment the slip becomes the policy, reference `DEMO-WB-001`, running 7 December 2026 to 6 December 2027.

<img src="docs/screenshots/12-confirmation.png" alt="Confirmation screen" width="620">

**Save or print policy** prints a clean one-page policy schedule.

<img src="docs/screenshots/13-printed-policy.png" alt="Printed policy schedule" width="520">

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

### Tests

```bash
npm run test:e2e     # Playwright, uses your installed Chrome
```

Ten end-to-end tests in `e2e/` cover the key paths: the full journey (2 → 4 correction, accept, pay, policy), validation, the edit sheet and Cancel, quote and reprice failures, a declined card then retry, resume after reload, browser Back, and a corrupt saved state. They also check that card details never reach `localStorage` and that retries don't create extra quotes, charges or policies.

Built with React, TypeScript and Vite, using Geist and Geist Mono and Framer Motion. The motion respects `prefers-reduced-motion`.

All business details, prices, dates and references are fictional exercise data from the brief.
