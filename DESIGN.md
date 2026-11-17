---
name: "LifeStorm 2 樂園圖鑑 — ByDefault preview"
description: "A light, compact lookup interface for the original LifeStorm 2 guide. Applies to the local atlas preview only."
colors:
  canvas: "#f5f5f5"
  paper: "#ffffff"
  ink: "#2a2524"
  muted: "#635e58"
  border: "#e4e2df"
  control-border: "#d1cdc8"
  row-divider: "#f0eeec"
  stone-tint: "#f8f7f6"
  chrome-hover: "#efedeb"
  chrome-current: "#ebe9e7"
  selection: "#fbefe7"
  primary: "#bd3c08"
  primary-hover: "#a6360b"
  accent-text: "#a53a14"
  focus: "#b94414"
  tier-neutral: "#a39a91"
  tier-gold: "#b87a12"
  tier-purple: "#8860b0"
  tier-blue: "#457ead"
typography:
  body:
    fontFamily: "Geist, 'PingFang HK', 'Microsoft JhengHei UI', 'Noto Sans TC', sans-serif"
    fontSize: "16px"
    lineHeight: 1.5
  directory-title:
    fontSize: "56px"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  catalogue-title:
    fontSize: "40px"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  directory-label:
    fontSize: "16px"
    fontWeight: 550
  search-input:
    fontSize: "15px"
  search-action:
    fontSize: "14px"
    fontWeight: 600
  nav-label:
    fontSize: "15px"
  filter-label:
    fontSize: "14px"
  table-header:
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "14px"
  table-body:
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  table-name:
    fontSize: "14px"
    fontWeight: 540
    lineHeight: "20px"
  table-meta:
    fontSize: "11px"
    lineHeight: "15px"
rounded:
  panel: "12px"
  panel-inner: "11px"
  search-action: "8px"
  nav: "7px"
  filter: "6px"
  row-focus: "5px"
  tier-marker: "2px"
spacing:
  frame-max: "1192px"
  frame-gutter: "24px"
  frame-gutter-compact: "18px"
  frame-gutter-mobile: "14px"
  cell-inset: "16px"
  cell-inset-mobile: "6px"
  cell-inset-narrow: "4px"
components:
  directory-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.directory-title}"
    rounded: "{rounded.panel}"
    padding: "58px 28px"
    height: "424px"
  search-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.search-input}"
    rounded: "{rounded.panel}"
    padding: "4px 5px 4px 14px"
    height: "50px"
  search-submit:
    textColor: "{colors.paper}"
    typography: "{typography.search-action}"
    rounded: "{rounded.search-action}"
    height: "40px"
  search-submit-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.paper}"
  mast-nav-link:
    textColor: "{colors.ink}"
    typography: "{typography.nav-label}"
    rounded: "{rounded.nav}"
    padding: "0 12px"
    height: "44px"
  mast-nav-current:
    backgroundColor: "{colors.chrome-current}"
  mast-nav-hover:
    backgroundColor: "{colors.chrome-hover}"
  directory-door:
    typography: "{typography.directory-label}"
    padding: "{spacing.cell-inset}"
    height: "79px"
  equipment-filter:
    textColor: "{colors.muted}"
    typography: "{typography.filter-label}"
    rounded: "{rounded.filter}"
    height: "40px"
  equipment-filter-pressed:
    backgroundColor: "{colors.selection}"
    textColor: "#983612"
  equipment-table:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.table-body}"
    rounded: "{rounded.panel}"
  equipment-table-header:
    backgroundColor: "{colors.stone-tint}"
    typography: "{typography.table-header}"
    padding: "10px 16px"
    height: "44px"
  equipment-table-row:
    padding: "8px 16px"
    height: "61px"
  equipment-table-row-hover:
    backgroundColor: "{colors.stone-tint}"
  equipment-table-row-selected:
    backgroundColor: "{colors.selection}"
---

# Design System: LifeStorm 2 樂園圖鑑 — ByDefault preview

## Overview

**Creative North Star: "The Quiet Lookup Table"**

The local atlas preview uses ByDefault as the reference for type, light color, density, and table hover. It is a working reference: the interface should make original guide records easy to find, compare, and inspect without becoming the subject itself.

This system describes `ls2-database/atlas-preview.html`, with final visual overrides in `ls2-database/atlas-reference.css`. It does not replace the legacy index or rebrand the original guide art.

**Key Characteristics:**

- White paper on a light neutral field, with fine warm-stone separators.
- Measured Geist typography, compact controls, and a single strong orange action.
- Real game sprites and maps with quiet, responsive controls around them.

## Colors

### Primary

- **Burnt Orange** (`primary`): solid action and route-pin color. The finder submit is the small, deliberate gradient variant, with white text and a solid darker hover.
- **Rust Ink** (`accent-text`) and **Copper Ring** (`focus`): action text and visible focus on light surfaces. **Peach Paper** (`selection`) distinguishes a persistent selection from a transient hover.

### Secondary

- **Tier markers** (`tier-neutral`, `tier-gold`, `tier-purple`, `tier-blue`): narrow bars next to the corresponding text labels. Not background colors for rows or cards.

### Neutral

- **Quiet Canvas**, **White Paper**, **Warm Ink**, and **Muted Ink** (`canvas`, `paper`, `ink`, `muted`): site field, raised surfaces, primary copy, and supporting facts.
- **Stone Edge** (`border`) frames surfaces; **Control Stone** (`control-border`) defines input boundaries; **Row Hairline** (`row-divider`) separates records without drawing a cell grid.
- **Stone Tint** (`stone-tint`) stays subtle enough to serve both table headers and row hover. **Chrome Current** (`chrome-current`) marks the masthead’s current page; **Chrome Hover** (`chrome-hover`) is a lighter tint for inactive links on hover-capable devices.

**The Tint Before Decoration Rule.** Use a light fill for ordinary hover and preserve the warmer selected state when the pointer or keyboard focus moves onto it.

## Typography

Geist is bundled locally as a variable Latin WOFF2. Traditional Chinese uses PingFang HK, Microsoft JhengHei UI, Noto Sans TC, then the system sans-serif. The font swap does not require a network request. Numeric columns use tabular figures.

The directory title is larger than the catalogue title; both are medium-weight and tightly spaced, and both become 32px at the mobile breakpoint. The table uses a compact body size, a medium-weight header, a slightly stronger item name, and muted item metadata. Mobile reduces table body type to 12px/16px and item names to 13px/17px; the identity and tier labels remain text.

## Layout

Use the centered frame and gutter tokens. The directory search is centered in a white panel, with the finder no wider than 450px. Directory entrances sit in divided groups, rather than individual illustrated cards. The panel’s tokenized height and the door, input, and button heights are minimums.

At 820px and below, the standard catalogue detail layout stacks and the page gutter narrows. At 600px and below, directory groups stack into single-column lists and use tighter horizontal padding; the four equipment columns remain in the same order. Keep stat-code/value groups such as `STR +5` intact while allowing breaks **between** groups. This often gives a two-line stat cell, but longer data can wrap further. At 360px and below, tighten header/data-cell insets, reduce the table sprite, and use a named icon-only finder submit.

## Elevation & Depth

Most separation comes from a one-pixel border, a divider, or a light fill. The shallow two-part `surface-shadow` lifts the search panel, equipment table, inspector, and finder/category overlays. The finder boundary itself has a smaller shadow. Rows do not move or gain a shadow on hover. The image dialog uses a dark scrim while leaving the map and sprite pixels as provided by the source.

## Shapes

Outer catalogue and directory surfaces use the 12px panel radius. The inner corners of framed table cells and directory end links follow the border at 11px; interior rows stay square. The orange finder button and pressed filters use smaller radii inside their groups. Tier markers are short, narrow rounded bars, not pills.

## Components

### Finder and primary action

Use a white search field with a visible border, a leading magnifier, and a separate 40px minimum-height orange submit. The submit runs from `#ce470c` to `#b73908` with a `#ad3908` edge and settles to the solid hover token; the field boundary marks focus without changing layout. Keep an accessible name when the visible submit text is removed.

### Masthead navigation and directory entrances

The three masthead links stay text-first with small supporting icons and a subdued current state. The directory links use the genuine matched game sprite where available; an appropriate line icon is the fallback and the label does not depend on the image. Hover on a desktop pointer gives a light tint. Keyboard focus must remain independently visible.

### Equipment filters

Family filters are restrained buttons with an `aria-pressed` state. A warm wash and warmer text distinguish the selected family; refinements stay as labeled native selects.

### Equipment table

Use a semantic table with scoped column headers (名稱, 能力, 原表價格, 色階) and a scoped name cell in every row. Put one real entry link inside the row header; its hit area covers the row and its focus ring is visible. Selected links retain `aria-current` and the selected row fill. Right-align the price and tier columns. Keep matched 28px sprites at desktop, 21px at the mobile breakpoint, and 18px at the narrow breakpoint.

The header is 44px high and body rows start at 61px, with 16px desktop cell insets. Color transitions run for 150ms on the ease-out quint curve (`cubic-bezier(.23,1,.32,1)`). Hover applies only on hover-capable devices, focus is visible without hover, and reduced motion removes the transition. Allow rows to grow for real content instead of cutting text off.

## Do's and Don'ts

- **Do** keep names, attributes, original prices, and tier labels visible together, including on phones.
- **Do** keep original sprites and maps intact and preserve their existing source records (`ls2-database/README.md`, `media.js`, `world-data.js`, and specialized asset manifests). No raster was added or replaced for this visual preview.
- **Don't** replace compact comparison rows with loot cards or hide columns to fit narrow screens.
- **Don't** apply hover motion that shifts rows or use orange as routine table decoration.
- **Don't** change original game facts, map geometry, or the legacy index to match this preview.
