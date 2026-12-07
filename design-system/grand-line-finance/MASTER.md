# Grand Line Finance — Design System

Status: UI/UX Pro Max-based design direction  
Product: Personal Finance Tracker / Financial Dashboard  
Implementation: Existing vanilla HTML, CSS, and JavaScript application. Preserve current Firebase data model, authentication, transactions, calculations, and navigation behavior.

## Product and style decisions

The UI/UX Pro Max product profile for **Personal Finance Tracker** recommends Glassmorphism + Dark Mode (OLED), with Minimalism and Flat Design as secondary styles. The related **Financial Dashboard** profile recommends Dark Mode + Data-Dense Dashboard, high contrast, trust blue, and clear red/green financial states.

For Grand Line Finance, use a mature nautical identity as a restrained brand layer. Do not turn the application into a cartoon or imitate licensed One Piece character artwork. Use the existing original cinematic sailing-ship SVG and compass/skull emblem as optional decorative brand assets only.

## Design principles

1. Financial clarity first: balances, income, expense, debt, savings, and net worth must be immediately scannable.
2. Dense but calm: use a consistent grid, compact cards, aligned values, clear spacing, and restrained decoration.
3. Premium maritime identity: deep ocean navy, muted brass/gold accents, cinematic ship imagery, subtle compass/ledger details.
4. No childish styling: no character mascots, emoji icons, oversized cartoon ornaments, toy-like gradients, or excessive textures.
5. Functional hierarchy: charts, summaries, savings targets, and recent transactions should be visible without competing for attention.
6. Preserve existing app behavior and Firebase integration. This is a visual redesign, not a data migration.

## Color tokens

Derived from the UI/UX Pro Max Personal Finance Tracker palette, with a restrained gold brand accent:

| Token | Value | Use |
|---|---|---|
| Background | #0F172A | Main application canvas |
| Surface | #192134 | Cards and navigation surfaces |
| Surface raised | #202B40 | Menus, selected rows, elevated panels |
| Primary | #1E40AF | Primary actions and trust indicators |
| Primary bright | #3B82F6 | Links, chart series, focus accents |
| Positive | #059669 | Income, successful balance, savings progress |
| Negative | #DC2626 | Expense, debt alerts, destructive actions |
| Text | #F8FAFC | Main labels and values |
| Muted | #94A3B8 | Supporting text |
| Border | rgba(255,255,255,.08) | Quiet separators and card outlines |
| Maritime gold | #C9A66B | Brand trim, compass, selected decorative details only |

Financial meaning must never depend on color alone; pair status colors with labels, signs, or icons.

## Typography

Use **Inter** for headings, body copy, labels, and numeric UI. Use tabular numerals for currency and aligned financial columns. Avoid decorative display fonts in data-heavy areas. A restrained serif treatment may be used only in the brand wordmark or hero headline if it does not reduce legibility.

## Layout

### Desktop (>= 1200px)
- Fixed left navigation rail around 224–240px.
- Header height around 64–72px.
- Main content max width fluid with 16–24px gutters.
- Hero/banner is a shallow cinematic strip, not a large poster.
- Four KPI cards in one row.
- Main analytics row: monthly chart (wide), monthly summary (narrow), savings goals (narrow).
- Recent transactions table spans the primary content width.
- Keep decorative sidebar/brand details visually subordinate to financial data.

### Tablet (760–1199px)
- Collapse the desktop sidebar; do not reserve a blank left gutter.
- Use the full viewport width.
- KPI cards in a 2×2 grid.
- Chart full width; summary and savings targets may share the next row when readable.
- Recent transactions use a horizontally scrollable table region or a compact row layout without overflowing the page.

### Mobile (< 760px)
- Use the existing bottom navigation with no more than five primary destinations.
- KPI cards in a 2×2 grid.
- Stack analytics panels vertically.
- Use at least 16px body text where practical and 44px minimum touch targets.
- Respect top/bottom safe areas and ensure the fixed bottom bar never hides content.

## Components

- KPI cards: one consistent component shape, restrained blue/green/red/neutral variants, icon + label + prominent currency value + comparison.
- Panels: dark raised surfaces, thin low-contrast borders, consistent 10–14px radius, no heavy gold outlines.
- Charts: clear axis labels, visible legend, readable currency units, accessible series distinction and empty states.
- Savings goals: label, current/target values, progress bar, and percentage.
- Transactions: date, description, category, account, amount, actions; align numbers right and use clear positive/negative notation.
- Navigation: consistent SVG icon family, text labels, visible active state, keyboard focus.
- Empty/loading/error states: preserve layout space, explain the state, and provide a clear next action.

## Motion and interaction

- Use subtle 150–220ms transitions for hover, focus, and pressed states.
- No continuous decorative animation or parallax in the financial workspace.
- Respect prefers-reduced-motion.
- Every action must have visible feedback and accessible names.

## Accessibility and responsive acceptance

- Normal text contrast target >= 4.5:1; large text and meaningful UI boundaries >= 3:1.
- Visible keyboard focus; semantic controls and labels.
- Touch targets >= 44×44px on mobile.
- No horizontal page overflow at 375, 768, 1024, and 1440 CSS pixels.
- No fixed-height clipping of headings, balances, or transaction labels.
- Do not rely on hover-only actions.
- Preserve browser zoom and viewport meta behavior.

## Anti-patterns

- Cartoonish or childlike artwork.
- Licensed anime characters, logos, or copied artwork.
- Emoji as navigation or functional icons.
- Excessive gold borders, distressed parchment textures, glow, blur, or gradients.
- Multiple competing display fonts.
- Tiny low-contrast labels and clipped currency values.
- Fixed desktop margins that create empty gutters on tablets.
- CSS overrides that fight existing selectors without a clear component contract.

## Source profile

UI/UX Pro Max repository:
- Product profile: Personal Finance Tracker (product row 91).
- Related profile: Financial Dashboard (product row 6).
- Personal Finance Tracker palette (color row 91).
- Minimal Swiss typography: Inter / Inter (typography row 5).
- Core guidance: accessibility, touch/interaction, performance, style consistency, mobile-first responsive layout, typography/color, forms, navigation, and charts.
