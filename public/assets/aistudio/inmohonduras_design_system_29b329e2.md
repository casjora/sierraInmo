---
name: "InmoHonduras Design System"
description: "Modern, trustworthy real estate portal design system for Honduras, pairing deep corporate navy and royal blue with crisp white and soft slate surfaces."
---

## Overview

InmoHonduras is a modern, trustworthy real estate portal tailored for buyers, renters, and investors across Honduras (Tegucigalpa, San Pedro Sula, Roatán, Valle de Ángeles, and La Ceiba). The visual language blends a **Corporate / Modern** foundation with generous whitespace, crisp photography, and clear typographic hierarchy so property discovery feels effortless, transparent, and reliable.

## Colors

The palette anchors on a deep corporate navy (`#0B3B6E`) for primary actions and authority, paired with royal blue (`#155EEF`) for interactive accents, status badges, and highlights. Crisp white (`#FFFFFF`) and soft slate (`#F8FAFC`) alternate cleanly across page sections, while dark slate (`#0F172A`) grounds all primary typography. A dedicated WhatsApp green (`#25D366`) powers the floating contact action.

- **Primary (`#0B3B6E`):** Deep corporate navy used for primary search buttons, active navigation states, and key CTAs.
- **Accent (`#155EEF`):** Royal blue used for transaction badges ("Venta", "Alquiler"), navbar CTA pill, and interactive highlights.
- **Surfaces (`#FFFFFF` / `#F8FAFC`):** Crisp white cards and primary canvas alternating with soft slate secondary sections.
- **On-Surface (`#0F172A`):** Dark slate for high-contrast, legible headlines and property details.
- **WhatsApp (`#25D366`):** Signature green reserved exclusively for the floating bottom-right WhatsApp contact button.

```yaml
colors:
  primary: "#0B3B6E"
  on-primary: "#FFFFFF"
  primary-container: "#D5E3FF"
  on-primary-container: "#001C3B"
  accent: "#155EEF"
  on-accent: "#FFFFFF"
  accent-container: "#DBE1FF"
  on-accent-container: "#00174B"
  surface: "#FFFFFF"
  on-surface: "#0F172A"
  surface-secondary: "#F8FAFC"
  on-surface-secondary: "#0F172A"
  on-surface-muted: "#565E74"
  outline: "#C3C6D1"
  outline-variant: "#DFE2ED"
  whatsapp: "#25D366"
  on-whatsapp: "#002109"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
```

## Typography

**Instrument Sans** brings contemporary architectural clarity to headlines and hero statements, **Alata** provides clean, approachable legibility for property descriptions and UI labels, and **Red Hat Mono** gives property codes (`HN-104`) and financial figures (`USD` / `HNL`) crisp tabular precision.

```yaml
typography:
  display-lg:
    fontFamily: "Instrument Sans"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 54px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Instrument Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Instrument Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Instrument Sans"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Alata"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Alata"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The portal uses a **Fixed-Max-Width Grid** (`1280px` container) on desktop with full-bleed hero and alternating section backgrounds, collapsing gracefully to a single-column **Fluid Grid** on mobile (`390px`). A strict 8px base spacing rhythm keeps card interiors, search controls, and section vertical cadence balanced.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on clean tonal separation between `#FFFFFF` cards and `#F8FAFC` secondary sections, subtle `1px` `outline-variant` borders, and soft ambient shadows on floating elements (the hero search bar and property cards on hover). The hero subtitle uses a translucent frosted container over photography for legibility without heavy dark overlays.

## Shapes

Architectural, approachable radii: `8px` default for inputs and buttons, `12px`–`16px` for property and category cards, and `9999px` pill geometry for navigation CTAs, transaction badges, and the floating WhatsApp action.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp and understated: buttons and card hovers respond within `150ms` using `ease-out`, while tab switches and modal/drawer transitions decelerate smoothly over `250ms`. Only `transform`, `opacity`, and `color` animate.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, transparent, and professional in Spanish ("Encuentra tu próxima propiedad en Honduras", "Calcula tu cuota mensual en HNL o USD"). Avoid hype or vague slogans.
- **Capitalisation:** Sentence case for headlines, descriptions, and form labels; uppercase reserved for the navbar CTA pill (`¿NECESITAS VENDER O ALQUILAR?`) and minimal footer links (`VER MÁS ▷`).
- **Numbers & Currency:** Prices display in USD and/or HNL with `tabular-nums` (`$285,000 USD · L 7,125,000`), and property codes use `HN-XXX` format in monospace.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
