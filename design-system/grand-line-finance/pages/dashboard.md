# Dashboard — Page Specification

This page override specializes the Grand Line Finance master design system.

## Visual composition

1. Header: dashboard title, online/sync state, date, notifications, profile. Keep one compact horizontal bar.
2. Hero: original cinematic ship-at-sea SVG with a dark left-side scrim for title readability. Height about 190–230px desktop and 150–175px mobile. The ship is atmospheric background art, not the main content.
3. KPI strip: Total Saldo, Tabungan, Total Hutang, Kekayaan Bersih. Four columns desktop, two columns tablet/mobile.
4. Analytics row:
   - Monthly income/expense chart takes about 55–60% width.
   - Monthly summary takes about 18–22%.
   - Savings targets take about 22–27%.
5. Recent transactions: full-width ledger panel with a compact, readable table.
6. Financial insight: one small status panel; do not let it displace the recent transaction list.

## Component details

- Use blue for total balance and chart income series.
- Use green for savings and positive cash flow.
- Use red only for expenses, debt alerts, and destructive actions.
- Use gold sparingly for the maritime brand signature and active navigation trim.
- Use SVG line icons from one family with a consistent 1.75–2px stroke.
- Currency values use tabular numerals and right alignment in tables.
- Empty chart state should say that no data is available for the selected period; do not draw repeated zero tick labels as if there were meaningful data.
- Every chart must have a text legend and readable axis labels.
- Recent transaction actions must have accessible labels and adequate hit areas.

## Responsive rules

- At 1200px and above: desktop sidebar + 4 KPI columns + 3-panel analytics row.
- At 760–1199px: hide/collapse sidebar without leaving a reserved margin; full-width content; KPI 2×2.
- Below 760px: bottom navigation; KPI 2×2; all analytics panels stacked.
- The fixed bottom navigation must include safe-area padding and never cover the final content.

## Do not

- Use character mascots, cartoon illustrations, emoji icons, oversized pirate props, or noisy parchment panels.
- Force all dashboard panels into one column on desktop.
- Force three narrow panels into one row on a phone.
- Crop or truncate essential currency, transaction, or savings labels.
