# CAREX PILOT — Design Notes

> **Resolved (Section 4.1):**
> The four reference PDFs (`UI.pdf`, `login UI.pdf`, `Mapping.pdf`, `Payment.pdf`) and their 10 extracted JPG panels are our visual references. The user confirmed proceeding with these four PDFs and the brand visual identity tokens defined below (no separate website reference image will be supplied). The flow-diagram workflow is transcribed in Section 25 of the Master Build Prompt.

## 1. Brand Visual Identity Tokens (Section 4.2)

| Token | Hex | Usage |
| :--- | :--- | :--- |
| Deep Forest | `#163832` | Primary brand accent, primary buttons on light grounds, Patient active nav |
| Darkest Green | `#051F20` | High-contrast headings on light grounds, dark leaf depth |
| Deep Pine *(from palette swatch PDF)* | `#0B2B26` | Secondary dark surface, layered leaf mid-dark tone |
| Mid Green | `#235347` | Hover states, secondary buttons, data series |
| Sage | `#8EB69B` | Caretaker dashboard ground, Admin accent on dark navy |
| Mint | `#DAF1DE` | Soft highlights, verified/success tint backgrounds, active subtle pills |
| Dark Navy | `#0B1F2A` | Admin dashboard ground |
| Muted Teal | `#2F7F79` | Caretaker dashboard accent, secondary chart series |
| Warm Off-white | `#F6F4EE` | Patient dashboard ground, landing page alternating surface |
| White | `#FFFFFF` | Card surfaces on Warm Off-white / Sage |
| Light Gray | `#E6E8E6` | Hairline borders, dividers, table rules |
| Deep Charcoal | `#1E2623` | Body text on light surfaces |

**Typography:** Display `Manrope` (600–700), Body `DM Sans` (400–600), self-hosted via `@fontsource`. Fallbacks: `ui-sans-serif, system-ui` only in CSS fallback chain. Never Inter or Geist.

**Radius hierarchy:**
- Small controls (inputs, buttons, small selects): `10px` (`--radius-sm`)
- Standard cards & inner tiles: `16px` (`--radius-md`)
- Hero panels, login split container, feature containers: `28px` (`--radius-lg`)
- Pills, status badges, filter chips, avatars: `9999px` (`--radius-pill`)
- Dense tables: tighter padding (`py-2.5 px-3`) and `10–12px` container radius.

**Motion:** Restrained transitions (`120–200ms`) on explicit properties only (`transform`, `opacity`, `background-color`, `box-shadow`, `border-color`). Never `transition: all`. Skeleton loaders instead of spinners. Honor `@media (prefers-reduced-motion: reduce)`.

**WCAG AA Check (Target ≥ 4.5:1 for body text):**
- `#1E2623` on `#F6F4EE` → ~13.9:1 (Pass)
- `#1E2623` on `#FFFFFF` → ~15.4:1 (Pass)
- `#FFFFFF` on `#163832` → ~13.0:1 (Pass)
- `#051F20` on `#DAF1DE` → ~14.7:1 (Pass)
- `#051F20` on `#8EB69B` → ~7.9:1 (Pass)
- `#F6F4EE` on `#0B1F2A` → ~15.6:1 (Pass)
- `#DAF1DE` on `#0B1F2A` → ~14.0:1 (Pass)
- `#FFFFFF` on `#2F7F79` → ~4.8:1 (Pass — verify button text weight/size; darken hover to `#246661` ~6.6:1)
- Avoid light gray text below `#52605B` on `#F6F4EE` (~5.8:1).

## 2. Analysis of Attached Reference PDFs

### 2.1 `UI.pdf` — Dashboards
- **Page 1 Top ("Be.run"):** Clean warm off-white shell (`~#F5F3EE`), narrow floating white icon rail on the left with rounded-pill active indicator, greeting header + search pill + primary action button top right, asymmetric 2-column Bento grid (hero summary tile + dark calendar tile on top; circular progress widget + linear progress bar + dense list with segmented completion indicators below).
  - **Adopt:** Asymmetric grid rhythm, dark calendar/schedule card contrast on Caretaker dashboard, clean pill search & header actions, segmented session indicators.
  - **Substitute (Rule 4.3):** Replace yellow/coral blobs & gradients with flat Forest/Sage/Mint/Teal data blocks and Recharts visualizations; replace dark slate `#1A1D21` with `#051F20` / `#163832`.
- **Page 1 Bottom (Purple Dashboard):**
  - **Adopt:** Structural idea of top search bar, right-hand live activity/online list + mini map preview card, horizontal progress KPI row.
  - **Substitute (Rule 4.3):** Discard all purple/indigo/pink gradients completely. Use flat brand greens.
- **Page 2 ("InvestIQ"):** Warm off-white ground, dual navigation (floating left icon rail + top pill nav bar), crisp white header actions (`Filters`, `Exports`, primary CTA), 3-card Activity row with one dark hero card on the right, clean bar chart summary card, `Transactions history` table with circular avatars, colored dot status pills, monospace/tabular figures.
  - **Adopt:** Table styling, single dark emphasis KPI card, clean pill nav rhythm, tabular numbers for INR currency and metrics, sparkline layout.
  - **Substitute (Rule 4.3):** Replace orange `#F15A24` / brown `#3B200B` with Deep Forest `#163832`, Mid Green `#235347`, and Muted Teal `#2F7F79`.

### 2.2 `login UI.pdf` — Authentication & Palette
- **Page 1 Top ("note"):** Ultra-minimal centered login card flanked by simple monoline editorial people illustrations on pure white.
  - **Adopt:** Clean spacious form clarity, generous whitespace, calm distraction-free hierarchy.
  - **Substitute:** Do not copy copyrighted illustrations or Japanese text; drop unused social login icons unless OAuth is implemented.
- **Page 1 Bottom (Green Palette Swatch):** Displays exact brand progression `#051F20` -> `#0B2B26` -> `#163832` -> `#235347` -> `#8EB69B` -> `#DAF1DE`.
  - **Adopt:** Directly maps to our brand tokens and layered organic leaf depth.
- **Page 2 (Layered Paper-Cut Leaf Login):** Desktop split panel (`28px` radius): left white calm form area (heading, rounded inputs, show/hide password eye, solid green primary pill button, Forgot password link) beside right organic curved paper-cut layered green fern/leaf artwork. Mobile: visual fills background, crisp form card floats on top (form first, visual reduced).
  - **Adopt:** Signature composition for `/login` and `/register`. Draw the layered organic leaf/wave panel as **original inline SVG** using `#051F20`, `#0B2B26`, `#163832`, `#235347`, `#8EB69B`, `#DAF1DE`. One subtle tonal green wash behind the SVG is explicitly allowed by Rule 4.3 #1.

### 2.3 `Mapping.pdf` — Location & Discovery
- **Page 1 ("TwinSpehere" mobile):** Mobile top header, live status pill, compact 2×2 metric cards with mini sparklines, horizontal 4-step process strip, AI Insights card.
  - **Adopt:** 4-step care/booking flow strip and compact AI recommendation summary card on mobile.
  - **Substitute:** Remove blue/purple accents and isometric factory graphics.
- **Page 2 ("Warehouse" mobile):** Split map hero with floating ETA/progress bottom card and 2×2 zone selector grid.
  - **Adopt:** Floating distance/ETA card layout over map on mobile booking & Instant Care tracking.
  - **Substitute:** Replace blue accents and 3D warehouse graphics with Google Maps + clean Lucide markers in Deep Forest/Teal.
- **Page 3 ("Green Park" Ride Discovery):** Clean mobile discovery view — location pin header, bold short heading, pill search bar + circular filter icon button, split two-card action (`Book Later` vs `Instant Care` in dark green card), map with horizontal filter tabs (`Best Match`, `Nearest`, `Available Now`), clean stacked option cards with avatar, distance/ETA, rating, and price, plus a compact notes/request bottom sheet.
  - **Adopt:** Directly informs `/caretakers` mobile layout and Instant Care selector card.
  - **Substitute:** Replace black accent pills with Deep Forest `#163832` and replace car icons/copy with Caretaker profiles & caregiving categories.

### 2.4 `Payment.pdf` — Finance, Checkout & Receipt
- **Page 1 ("Cashly" mobile):** Balance hero, quick action strip, recent payment list with avatars, status badge, date, INR formatting (`₹`), and floating bottom nav.
  - **Adopt:** Transaction history row layout, Indian Rupee formatting (`₹`), chart timeframe selector (`1D/7D/30D/All`), mobile bottom nav concept.
  - **Substitute (Rule 4.3):** Completely discard the purple/indigo styling and `@siren.uix` branding/emoji. Restyle strictly in Deep Forest, Sage, Mint, and White.
- **Page 2 (Green Checkout & Finish):** Crisp step progress bar across the top (green filled segments), itemized subtotal/discount/tax/total summary, single full-width green `Continue to Payment ->` CTA; completion screen with large checkmark icon, bold confirmation headline, subtle email note, bordered reference code box with `Copy` button, and paired `Track Booking` / `Back to Dashboard` pills.
  - **Adopt:** Exact checkout stepper and confirmation receipt pattern for Subscriptions, Instant Care, and paid bookings.

## 3. Forced Dashboard Divergence (Rule 4.3 #9)

| Role | Ground | Primary Accent | Layout Emphasis | Key Structural Pattern |
| :--- | :--- | :--- | :--- | :--- |
| **Patient / Guardian** (`/patient`) | Warm Off-white `#F6F4EE` | Deep Forest `#163832` | **Card-led** | Left collapsible rail + warm Bento cards, active care card, matched caretaker preview cards, upcoming appointments |
| **Caretaker** (`/caretaker`) | Sage `#8EB69B` *(with crisp White `#FFFFFF` cards & `#051F20` text for AA contrast)* | Muted Teal `#2F7F79` | **Schedule-led** | Prominent weekly calendar/availability strip, dark schedule contrast tile, incoming request queue, earnings summary |
| **Administrator** (`/admin`) | Dark Navy `#0B1F2A` *(cards `#122B3A`, light text `#F6F4EE`)* | Sage `#8EB69B` | **Table & chart-led** | Dense KPI metric strip, Recharts analytics row, filterable verification & audit tables, mock-mode system banner |

## 4. Hard Rules Substitution Checklist

- [x] No purple/indigo gradients (stripped from `UI.pdf` p1 bottom and `Payment.pdf` p1).
- [x] No orange/blue/yellow unbranded accents (remapped to `#163832`, `#235347`, `#2F7F79`, `#8EB69B`, `#DAF1DE`, plus accessible semantic amber/red only for warnings/errors).
- [x] No Inter, Geist, or bare system fonts (Manrope + DM Sans).
- [x] No emoji icons (Lucide React uniform stroke width).
- [x] No fabricated stats, testimonials, or fake avatars (DB-backed or explicit `"Demo data"` labels).
- [x] Original inline SVG for login leaf panel and brand logo mark.

## 5. Website Layout Direction (Derived from 4 PDFs + Brand Tokens)

- **Landing page (`/`):** Clean warm off-white ground (`#F6F4EE`) alternating with crisp white (`#FFFFFF`) and occasional deep forest (`#163832`) anchor panels (`28px` radius). Content-driven section rhythm (not generic hero + 3 cards + pricing + footer). Single calm header with CAREX PILOT mark, clean navigation links, `Login` and `Get Started` pill buttons.
- **Auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`):** Inspired by `login UI.pdf` page 2 — calm white left form panel beside an original inline-SVG layered paper-cut green leaf/fern composition (`#051F20` -> `#0B2B26` -> `#163832` -> `#235347` -> `#8EB69B` -> `#DAF1DE`). Mobile shows form first with a reduced visual.
- **Discovery & Maps (`/caretakers`, Instant Care):** Inspired by `Mapping.pdf` page 3 — pill search + filter bar, split quick-action cards (`Schedule Care` vs dark forest `Instant Care`), map + stacked caretaker cards with approximate distance and computed match pills.
- **Checkout & Receipts (`/payments`):** Inspired by `Payment.pdf` page 2 — clean green step progress indicator, itemized summary, single forest CTA, confirmation state with copyable order reference.
