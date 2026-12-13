# Soteria · Willow Bakery, quote to purchase

An interactive prototype of a business insurance journey for Willow Bakery, from the first quoting question to a purchase confirmation, under the brand **Soteria**. Built for the Corgi Design Engineer assignment.

**Live prototype: https://ramiskaramatov.github.io/willow-bakery-insurance/**

**Also on Vercel: https://willow-bakery-insurance.vercel.app/**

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

Open the [live prototype](https://ramiskaramatov.github.io/willow-bakery-insurance/). It starts on the first quoting question, as a new visitor.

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
| Leave mid-quote | Tap the **Soteria logo**. The start screen shows what's saved, with **Continue your quote** or **Start a new quote**. It's locked while a quote or payment is in progress. |
| Save the policy | On the confirmation, **Save or print policy** prints a one-page policy schedule (or saves it as a PDF). |
| Reset | **Controls → Reset demo**, or **Start a new demo** on the confirmation. |

Everything is simulated in the browser. Rating uses only the two supplied responses (2 employees = £65, 4 = £82). Answers are saved in `localStorage` under `willow-quote:v1`. Card number, expiry and CVC are never saved: they stay in memory so a failed payment can be retried.

## Screenshots

The opening hero, desktop and mobile.

<img src="docs/screenshots/00-landing.jpg" alt="Soteria landing at the end of the scroll: her open hand, the headline Business insurance and a glowing Get a quote button" width="720"> <img src="docs/screenshots/00-landing-mobile.jpg" alt="The landing on a phone, the film above and the offer beneath" width="200">

The journey in order, from the first visit to the printed policy.

### 1. Start and resume

Tapping the Soteria logo opens the start screen. It shows what's saved and offers **Continue your quote** or **Start a new quote**.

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

Accepting stamps the slip, and checkout takes the first month. A declined card says what went wrong and keeps everything else, so you can switch card and try again.

<img src="docs/screenshots/11-payment-declined.png" alt="Checkout with a declined card" width="720">

### 7. Confirmation and printed policy

After payment, the slip becomes the policy, reference `DEMO-WB-001`, running from 7 December 2026 to 6 December 2027.

<img src="docs/screenshots/12-confirmation.png" alt="Confirmation screen" width="620">

**Save or print policy** prints a clean one-page policy schedule.

<img src="docs/screenshots/13-printed-policy.png" alt="Printed policy schedule" width="520">

## Design decision and trade-off

**Decision: a living policy slip.** Most insurance forms keep your answers hidden until the end. I took a different approach: every answer appears on a receipt-style slip alongside the questions, which gradually becomes the quote, the accepted quote and finally the policy. This gives customers one place to review what they've entered and see how much their cover costs. They can also correct mistakes without having to go back through the entire form.

For example, tapping the Employees line allows the customer to change the number from 2 to 4 and see the price update immediately, with £65 struck through next to the new £82 price. The change is reflected throughout the quote, rather than requiring the customer to restart the process.

**Trade-off: transparency over simplicity.** The policy slip takes up considerable screen space and makes the interface denser than a conventional step-by-step form. I accepted this on desktop because the additional information provides reassurance and keeps the quote visible throughout the process. On mobile, the full slip collapses into a bottom bar showing the live price, which customers can tap to open. This keeps the form usable on smaller screens, although mobile users see less of the living policy slip by default.

**Left out on purpose:**
- Real rating. Prices come only from the two supplied responses.
- A backend. Pricing and payment are simulated in the browser, with the same guards a real API would need.
- Accounts and email.
- Editing more than the employee count from the quote.

**With more time I would:**
- Put the simulated calls behind a real API.
- Add server-side idempotency keys.
- Test the slip with real customers on mobile.
- Run an accessibility pass with a screen reader user.

## The brand: Soteria

Soteria (Σωτηρία) is the Greek personification of safety, deliverance and preservation. The brand is built on a real object: the 5th-century Soteria mosaic from the Bath of Apolausis at Daphne, near Antioch, now in the Hatay Archaeology Museum.

- **Logo.** The portrait is the woman from the mosaic itself, cropped from a 2019 photograph along the original circular ring of tesserae. Nothing is redrawn or framed.
- **Wordmark.** *Soteria* in Marcellus, outlined to SVG. Uppercase only for document lock-ups such as the printed policy.
- **Greek.** The Greek mark is the original tesserae lettering (the printed policy shows it), not a typeset copy. GFS Didot is reserved for any Greek that has to be typed.
- **Type.** Geist for the interface, Cormorant Garamond for the question headings and editorial lines.
- **Colour.** Obsidian, Limestone, Antique Gold, Olive, Terracotta and Warm Ivory, with darker gold, olive and terracotta steps for small text so it clears WCAG AA on ivory.
- **Landing film.** A visit opens on a 10-second film of Soteria, and nothing from the quote renders until **Get a quote**. Scrolling plays the film: down brings her arm out until her palm is open, up takes it back (the file is encoded with a keyframe every quarter second so it scrubs smoothly). Once her hand is out, the offer appears just above it, set straight onto the film over a soft left falloff, with an obsidian **Get a quote** pill lit by a slowly drifting pool of gold light. The lock-up carries the line *Protect. Preserve. Prosper.*, and a short note says who Soteria was, with the image credits one click away. The film is framed so her hand is never cropped. The words and button are in the page from the start for keyboard and screen-reader users. Reduced motion shows the last frame as a still with the offer in place. Anyone with saved answers goes straight back to their quote. **Get a quote** opens the existing first question; no new route or flow.
- **Scenes.** Only two: the landing film, and the baker resting in a peristyle courtyard on the confirmation. Both are generated illustrations, not historical records, and the phones are deliberate.

Image credits and licences are in [CREDITS.md](CREDITS.md) and in the footer of the app.

## How I used AI

I built this with AI as part of the team, not as autocomplete. I set the direction, made the product and design calls, and reviewed every change. Claude Code did most of the typing.

- **Build:** Claude Code, which I directed from the Claude app inside a Claude project. It built the prototype in a cloud session from the brief, with me steering screen by screen. The later polish, reviews and tests ran on my Mac, still driven from the app.
- **Polish:** [ECC](https://github.com/affaan-m/ECC) skills for a design-engineering pass (*make-interfaces-feel-better*, *motion*) and a *click-path audit* that traced every button through its state changes. That audit found a payment race: a quote edited mid-payment could be charged at the old price.
- **Review:** ECC's *react-reviewer* and *typescript-reviewer* agents ran in parallel. Their findings were fixed and then locked in with tests.
- **Tests:** A Playwright suite was generated for the key paths and checked against the real app (`npm run test:e2e`).
- **Rebrand:** the Soteria pass used the *unslop* and *Hallmark* skills for the visual audit, Emil Kowalski's motion skills for the seal and price animations, and Gemini (via the *banana* skill) for the two scenes.
- **Docs:** the screenshots section and a [CodeTour](#how-its-built) walkthrough of the code.

What I brought:
- **Testing as a customer.** I caught bugs the tools didn't: the browser back button on the first question gave a blank page, the confirmation heading overlapped, and the printed policy kept on-screen wording.
- **Priorities.** Card details should never be stored, so I asked for them to be kept in memory only. The policy dates needed to be more prominent.
- **Holding the brief.** The supplied prices, dates and required states stayed fixed throughout.

Each change went on a branch, and I approved every merge to the live site.

## How it's built

The app has two layers:

- **`src/domain/` is plain TypeScript.**
  - `store.ts` holds one `State` object for the whole journey. It's a tiny external store read through `useSyncExternalStore`, and it's saved to `localStorage` on every change.
  - `actions.ts` is the only place state changes: navigation, pricing, repricing and payment.
  - `steps.ts` holds the questions and validation.
  - `fixtures.ts` holds the brief's fixed numbers.
- **`src/ui/` holds the React screens.** They read state and call actions. They never change state themselves.

Every simulated server call follows the same pattern:
1. Guard against double clicks.
2. Mark the call as busy.
3. Wait.
4. Re-read state, and do nothing if the user changed something meanwhile.
5. Commit the result, writing it only once.

That pattern is what makes retries, edits mid-reprice and payments safe. Browser Back and Forward use hash history, with a guard that never lands on a screen the current state can't show.

For a guided walkthrough, open the repo in VS Code with the [CodeTour](https://marketplace.visualstudio.com/items?itemName=vsls-contrib.codetour) extension and start **Willow Bakery: how the quote journey works** (`.tours/`).

## Accessibility

- Every screen moves focus to its heading, so keyboard and screen-reader users start at the top.
- Validation shows an error summary that links to each field, with messages tied to the inputs (`aria-describedby`, `aria-invalid`).
- Radio groups use fieldsets and legends. Slip lines are real buttons with descriptive labels.
- The edit sheet and the mobile slip are native `<dialog>` elements, so focus trapping and Esc work without custom code.
- The animated price change is hidden from screen readers. They hear only the final price.
- All motion respects `prefers-reduced-motion`.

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

Eleven end-to-end tests in `e2e/` cover the key paths: the landing (only the film until Get a quote), the full journey (2 → 4 correction, accept, pay, policy), validation, the edit sheet and Cancel, quote and reprice failures, a declined card then retry, resume after reload, browser Back, and a corrupt saved state. They also check that card details never reach `localStorage` and that retries don't create extra quotes, charges or policies.

Built with React, TypeScript and Vite, using Geist, Marcellus, Cormorant Garamond and Framer Motion. The motion respects `prefers-reduced-motion`.

All business details, prices, dates and references are fictional exercise data from the brief.
