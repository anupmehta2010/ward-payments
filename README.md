# WARD

**Wallet · Activity · Receive · Details.** WARD is a phone-first, UPI-inspired payments prototype. It uses fictional contacts, billers, balances and receipts. The app runs entirely in the browser, stores demo activity locally, and never asks for a banking PIN or sends a real payment.

## Run locally

```powershell
npm ci
npm run dev
```

Open [WARD on localhost](http://localhost:3000). Run `npm run lint`, `npm run typecheck`, and `npm run build` to check the project. The build writes a static site to `out/` for any static host. The live viewfinder requires a secure browser context. On private Wi-Fi over HTTP, **Take QR photo** asks the phone to capture a still image with its rear camera. WARD then decodes the image in the browser. [Media capture input](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture) · [Live camera access](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)

## Try the flows

1. Choose **Send money** or a person, then type an amount or tap a quick amount. Review the recipient and amount before confirming. Download the receipt, or tap **Done** and reopen it under **Activity**. On the dashboard, **Sent** and **Received** filter the recent list in place.
2. Open the [demo merchant counter](http://localhost:3000/merchant/) on a second screen. Open **Scan & pay** on your phone, choose **Take QR photo** and capture either merchant code. After WARD reads it, review the merchant and amount to finish the demo payment. **Try sample** enters the same payment flow without a camera.
3. Open **Receive money** to view your demo QR, copy the demo ID, or copy an amount-specific request message. This action generates text to share.
4. Use **Pay bills** for a sample electricity bill, recharge, or broadband bill. Open **Payment follow-up** to see a pending payment and what to do next. **Pay again** opens a new reviewable draft, and WARD flags a matching local payment from the previous 10 minutes.
5. Search and filter **Activity**, then export the results as CSV. In **Account**, change your display name or hide the available balance. Demo data stays in the browser that created it.

## Research and design

- Google Pay India puts scanning, contact payments and UPI ID lookup close to the home screen. WARD uses a primary mobile Scan action and a separate recipient review step. [Google Pay India](https://support.google.com/pay/india/answer/7296045?hl=en-IN)
- PhonePe groups transfers, QR payments, bill payments and transaction history. WARD brings the actions into one panel and gives activity its own searchable view. [PhonePe Payments](https://www.phonepe.com/payments/)
- NPCI discontinued person-to-person UPI Collect in October 2025. WARD's Receive flow uses a demo QR and copyable payment details or a message. [NPCI circular coverage](https://teamleaseregtech.com/updates/article/45492/npci-issued-a-notification-regarding-the-discontinuation-of-the-service-of-collect-request-for-person-to-person-p2p-transactions/)
- People need to distinguish pending, successful and failed payments. WARD puts the status and reference in the receipt and updates the demo balance only after a completed payment. [Google Pay transaction statuses](https://support.google.com/pay/india/answer/16920039?hl=en-IN)
- Wrong recipients and uncertain payment outcomes are documented pain points. WARD combines visible recipient details, a recent duplicate check, and a follow-up entry point on the dashboard. The merchant names and statuses in the prototype come from demo data. [NPCI beneficiary-name guidance](https://www.npci.org.in/uploads/UPI_OC_No_101_A_FY_2025_26_Strengthening_beneficiary_name_verification_and_display_during_UPI_transactions_eb7bd7ed72.pdf#page=1) · [PhonePe guidance on pending or incorrect payments](https://www.phonepe.com/blog/trust-and-safety/how-to-reverse-upi-payments-when-money-is-wrongly-transferred-or-is-in-pending-status/)

### Dark appearance

- Revolut keeps the balance and money actions together on its mobile home screen. WARD uses the wallet card and Scan & Pay as the first two places to look. [Revolut 10](https://www.revolut.com/blog/post/revolut-10/) · [Revolut dark mode](https://www.revolut.com/blog/post/turn-down-the-lights-dark-mode-is-here/)
- Linear uses quieter navigation and softer separators to retain hierarchy in dense interfaces. WARD uses a subdued rail, muted account metadata, and a small set of shared colors for borders and controls. [Linear’s design refresh](https://linear.app/now/behind-the-latest-design-refresh)
- Apple’s appearance guidelines use brighter surfaces for foreground sheets in dark mode. WARD lifts payment, receipt, and scanner dialogs above the darker wallet. Statuses pair a text label with a color cue. [Apple dark mode guidance](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Mercury lets users select their appearance from its banking interface. WARD starts in dark mode and saves the setting from the sun or moon button on the dashboard and merchant counter. [Mercury appearance settings](https://support.mercury.com/hc/en-us/articles/37538153196948-Enabling-dark-mode)

The original folded W mark is available in [`public/mark.svg`](public/mark.svg). WARD uses Manrope for headings, DM Sans for controls, and an evergreen and soft lime palette. The wallet artwork was generated with the built-in image generation tool and is stored as a compressed WebP in [`app/hero-art.css`](app/hero-art.css).

> Produce a premium 3D studio photograph for the balance hero of a sophisticated Indian fintech web app named WARD. 3:2 landscape. Subject: a single sculptural angular letter W made from a continuous folded ribbon of translucent pale jade glass, with two bold folds and bright pale citrine highlights, slightly tilted in perspective. The W should feel like an abstract object and clearly legible as the geometric letter W, never a shield or a checkmark. Give it satisfying broad planes, frosted edges, and a diffuse shadow on a dark warm evergreen studio floor. Position the main sculpture at 65% of image width, 50% height, with a generously quiet empty left side and a bit of breathing room above and below the sculpture. Background uniformly very dark forest near #102e24 with an understated soft spotlight and tiny material grain. Directional natural photographic light, high craft, restrained contemporary fintech branding, premium editorial product photography. No other text or letters, no labels, no watermarks, no interface, no rings, no floating particles, no redundant design elements. The output will be softly cropped and blended into the right half of a slim dark green dashboard panel.
