# Soteria · Willow Bakery, quote to purchase

An interactive prototype of a business insurance journey for Willow Bakery, from the first quoting question to a purchase confirmation, under the brand **Soteria**. Built for the Corgi Design Engineer assignment.

**Live prototype: https://ramiskaramatov.github.io/willow-bakery-insurance/**

**Also on Vercel: https://willow-bakery-insurance.vercel.app/**

**Scope: the full journey.** Quote questions → answer check → quote → correcting the employee count (2 → 4) → review and accept → demo checkout → confirmation and printed policy.

<img src="docs/screenshots/08-quote-65.jpg" alt="The quote at £65 a month, with the live cover card on the left and the quote on the right" width="900">

## The idea: one live cover card

On desktop the screen is split in two. On the left, over the Soteria mosaic, sits a **cover card**. On the right is the page you're working on. Every answer appears on the card as you give it, so you can always see what you've told us, what's still missing and, once it's priced, what it costs. The card is the one summary that every page shares:

- **Enter once, reuse everywhere.** The questions, answer check, quote, acceptance, checkout and confirmation all read from the same answers.
- **It always says where you are.** Its title moves from *Your cover so far* to *Your quote* to *Your policy*, and a status beside it reads *Quoted*, *Repricing*, *Price out of date*, *Accepted* or *Active · DEMO-WB-001*.
- **Edit in context.** After the quote, the *Employees* line on the card has a pencil. Tap it, or **Change answers** on the page, to correct the count without leaving the quote.
- **Changes are visible.** When the count goes from 2 to 4, the card shows £65 struck through, £82 and *+£17 for 4 employees (was 2)*. The page says why the price went up.
- **It never moves.** The card keeps the same size and position on every page, from the first question to the policy, so it reads as one constant object rather than a panel that redraws.

On phones the card would crowd the form, so the mosaic becomes a short header with the logo, and each page shows its own summary instead (the quote lists your answers, review lists your cover and payments).

## Replay instructions

Open the [live prototype](https://ramiskaramatov.github.io/willow-bakery-insurance/). A new visitor lands on the Soteria mosaic, and **Get a quote** breaks the glass and opens the first question.

| To… | Do this |
|---|---|
| Move quickly | On each question, press **Fill with answers** next to the **Demo** pill, then **Continue**. |
| See validation | Press **Continue** on an empty step. Each field shows its own message. For employees, try blank, `-1` or `2.5`. |
| Leave and resume | Reload or close the tab mid-way. You return to the next unfinished step with your answers kept. |
| Get the first quote | Enter **2** employees and finish. The quote comes back at **£65 a month**. |
| Correct the quote | On the quote, tap **Change answers** (or the pencil next to *Employees* on the card), set **4**, then **Update**. The price goes to **£82 a month**. |
| Cancel an edit | Open **Change answers**, type 4, then close it with the **×**, Esc or a click outside. The quote stays at 2 / £65. |
| Undo an acceptance | Accept the quote, then change your answers. The acceptance is cleared and the card shows *Acceptance cancelled*. |
| Pay | Under **Choose a payment method**, pick the **•••• 4242** card (*Payment succeeds*). It fills in 4242 4242 4242 4242, expiry 12/28, CVC 123. Add any name. |
| Payment failure | Pick **•••• 0002** (*Card is declined*). Then pick 4242 and **Try again**. |
| Other failures | Open **Demo** (below the form on desktop, in the header on mobile) and turn on *Fail the next quote*, *Fail the next reprice* or *Fail the next payment*. The next attempt fails once, and retrying works. |
| Check for duplicates | **Demo** counts quotes created, payments taken and policies issued. Retries and double clicks never add extra ones. |
| Leave mid-quote | Tap the **Soteria logo**. The start page shows what's saved, with **Continue your quote** or **Start a new quote**. It's locked while a quote or payment is in progress. |
| Save the policy | On the confirmation, **Save or print policy** prints a one-page A4 policy schedule (or saves it as a PDF). |
| Reset | **Demo → Reset demo**, or **Start a new demo** on the confirmation. Both clear everything and return to the mosaic. |

Everything is simulated in the browser. Rating uses only the two supplied responses (2 employees = £65, 4 = £82). Answers are saved in `localStorage` under `willow-quote:v1`. Card number, expiry and CVC are never saved: they stay in memory so a failed payment can be retried.

## Screenshots

All screenshots are of the current build, taken at 1440×900 and on an iPhone 13. To retake them, run `npm run dev` and then `node docs/screenshots/capture.cjs`.

### 1. The landing

The real Soteria mosaic, printed on thick glass pieces that tilt toward the cursor. **Get a quote** shatters the glass over the first question.

<img src="docs/screenshots/00-landing.jpg" alt="The Soteria mosaic landing with the headline Business insurance and a Get a quote button" width="720"> <img src="docs/screenshots/m1-landing.jpg" alt="The landing on a phone" width="180">

### 2. Questions and validation

Four short question pages, then a check. Pressing **Continue** with a required field empty shows the message on the field itself.

<img src="docs/screenshots/03-validation.jpg" alt="Question 1 with a required field error" width="720">

The card fills in as you answer. By *A few more details*, it holds the business, the cover and the policy dates, with the price still to come.

<img src="docs/screenshots/05-question-details.jpg" alt="A few more details, with steppers for the year and employees and the card filled in" width="720">

The last step lists every answer with a **Change** link next to each.

<img src="docs/screenshots/06-check-answers.jpg" alt="Check your answers" width="720">

### 3. Start and resume

Tapping the Soteria logo opens a start page that says what's saved and where you are.

<img src="docs/screenshots/01-start-screen.jpg" alt="Start page with Continue your quote and Start a new quote" width="720">

### 4. Getting the quote

While the quote is priced, the steps tick off and the card says *Calculating*. If pricing fails, the answers are kept and you can try again.

<img src="docs/screenshots/07-generating.jpg" alt="Preparing your quote, with the steps ticking off" width="720">

The first quote, for 2 employees, comes back at **£65 a month**, shown on the page and on the card.

<img src="docs/screenshots/08-quote-65.jpg" alt="Quote at £65 a month for 2 employees" width="720">

### 5. Correcting the employee count (2 → 4)

**Change answers** opens a small window over the quote. The count is checked before it reprices.

<img src="docs/screenshots/09-edit-employees.jpg" alt="The About your business window with an invalid employee count" width="720">

The quote reprices to **£82 a month**. The page says *Up £17 a month because you now have 4 employees, not 2*, and the card strikes through £65.

<img src="docs/screenshots/10-quote-82.jpg" alt="Quote updated to £82 for 4 employees" width="720">

### 6. When repricing fails

If the reprice fails, the old price is marked out of date on the page and on the card, and **Review and accept** is locked, so the wrong price can't be bought. You can try again or undo the change.

<img src="docs/screenshots/11-reprice-failed.jpg" alt="Reprice failed: price out of date, Review and accept locked" width="720">

### 7. Accept and pay

Review shows the cover and all 12 payments before anything is charged. Accepting is one clear checkbox.

<img src="docs/screenshots/12-accept.jpg" alt="Review and accept with the acceptance checkbox ticked" width="720">

A declined card says what happened and that no money was taken, and keeps everything else, so you can switch card and try again.

<img src="docs/screenshots/13-payment-declined.jpg" alt="Checkout with a declined card" width="720">

### 8. Confirmation and printed policy

After payment the card becomes the policy, reference `DEMO-WB-001`, running from 7 December 2026 to 6 December 2027. The page fits without scrolling.

<img src="docs/screenshots/14-confirmation.jpg" alt="You're covered, Alex, with the policy and the payment receipt" width="720">

**Save or print policy** prints a one-page A4 policy schedule.

<img src="docs/screenshots/16-printed-policy.jpg" alt="Printed policy schedule" width="480">

### 9. On a phone

The same journey, one column, with the mosaic as a header.

<img src="docs/screenshots/m2-question.jpg" alt="Question 1 on a phone" width="240"> <img src="docs/screenshots/m3-quote.jpg" alt="The quote on a phone" width="240">

### 10. Demo controls

The **Demo** pill is for reviewers, not customers. It fills the questions, arms a one-off failure and counts the records created. The page behind it is blurred while it's open.

<img src="docs/screenshots/15-demo-panel.jpg" alt="Demo controls with Fail the next reprice armed" width="720">

## Design decision and trade-off

**Decision: one live cover card beside every step.** Most insurance forms hide your answers until the end. Here, every answer appears straight away on a card beside the questions, and that same card becomes the quote, the accepted quote and finally the policy. Customers always have one place to check what they've entered and what it costs, and they can fix a mistake where they see it instead of going back through the form.

For example, on the quote the customer can change the employee count from 2 to 4 and see the price update at once: £65 struck through, £82 beside it, and a line saying why. Nothing else they entered changes, and they never restart.

**Trade-off: transparency over simplicity.** The card takes almost half the screen on desktop and makes the layout denser than a plain step-by-step form. I accepted that because seeing the cover and the price throughout is reassuring, and it keeps the quote honest when something changes. On phones there isn't room for it, so it's left out and each page carries its own summary instead. Phone users see less of the running picture, but the form stays easy to use on a small screen.

**Left out on purpose:**
- Real rating. Prices come only from the two supplied responses.
- A backend. Pricing and payment are simulated in the browser, with the same guards a real API would need.
- Accounts and email.
- Editing more than the employee count from the quote.

**With more time I would:**
- Put the simulated calls behind a real API.
- Add server-side idempotency keys.
- Test the flow with real customers on mobile.
- Run an accessibility pass with a screen reader user.

## The brand: Soteria

Soteria (Σωτηρία) is the Greek personification of safety, deliverance and preservation. The brand is built on a real object: the Soteria mosaic from the Bath of Apolausis at Daphne, near Antioch (late 4th to 5th century AD), now in the Hatay Archaeology Museum.

- **Logo.** The portrait is the woman from the mosaic itself, cropped from a 2019 photograph along the original circular ring of tesserae. Nothing is redrawn.
- **Wordmark.** *Soteria* in Marcellus, with the line *Protect. Preserve. Prosper.*
- **Greek.** The Greek mark on the printed policy is the original tesserae lettering, not a typeset copy.
- **Type.** Geist for the interface and figures, Cormorant Garamond for page headings.
- **Colour.** Obsidian, Limestone, Antique Gold, Olive, Terracotta and Warm Ivory, with darker steps for small text so it clears WCAG AA on ivory. Terracotta is kept for warnings and errors, gold for selected and primary states.
- **Landing.** The whole mosaic is drawn with three.js as about 30 thick pieces of glass. They tilt toward the cursor, and a soft gold glow follows it. **Get a quote** shatters the glass over the first question, which is already in place underneath, so the break itself is the way in. The words and the button are ordinary page content for keyboard and screen-reader users. Reduced motion, or no WebGL, shows the mosaic as a still photograph.
- **Everywhere else.** The mosaic stays as a blurred ground behind the cover card on desktop and as the header on phones, so the brand is present without competing with the form.

Image credits and licences are in [CREDITS.md](CREDITS.md).

## How I used AI

I built this with AI as part of the team, not as autocomplete. I set the direction, made the product and design calls, and reviewed every change. Claude Code did most of the typing.

- **Build:** Claude Code, which I directed from the Claude app inside a Claude project. It built the prototype in a cloud session from the brief, with me steering screen by screen. The later polish, reviews and tests ran on my Mac, still driven from the app.
- **Polish:** [ECC](https://github.com/affaan-m/ECC) skills for a design-engineering pass (*make-interfaces-feel-better*, *motion*) and a *click-path audit* that traced every button through its state changes. That audit found a payment race: a quote edited mid-payment could be charged at the old price.
- **Review:** ECC's *react-reviewer* and *typescript-reviewer* agents ran in parallel. Their findings were fixed and then locked in with tests.
- **Tests:** A Playwright suite was generated for the key paths and checked against the real app (`npm run test:e2e`).
- **Rebrand:** the Soteria pass used the *unslop* and *Hallmark* skills for the visual audit, and Emil Kowalski's motion skills for the price changes and the glass landing.
- **Docs:** the screenshots (taken by a script, `docs/screenshots/capture.cjs`) and a [CodeTour](#how-its-built) walkthrough of the code.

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
- Radio groups use fieldsets and legends. The pencil on the card's *Employees* line is a real button with a descriptive label.
- The **Change answers** window and the payment dates list are native `<dialog>` elements, so focus trapping and Esc work without custom code.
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

Fifteen end-to-end tests in `e2e/` cover the key paths: the landing (only the mosaic until Get a quote), the full journey (2 → 4 correction, accept, pay, policy), validation, the edit window and cancelling it, quote and reprice failures, a declined card then retry, resume after reload, browser Back, and a corrupt saved state. They also check that card details never reach `localStorage` and that retries don't create extra quotes, charges or policies.

Built with React, TypeScript and Vite, using three.js, Framer Motion, Geist, Marcellus and Cormorant Garamond. The motion respects `prefers-reduced-motion`.

All business details, prices, dates and references are fictional exercise data from the brief.
