---
name: "BeatCloud Design System"
description: "Dark-first, high-contrast mobile music streaming design system with signature electric orange accents."
---

## Overview

BeatCloud is a premium mobile music streaming experience built around the tagline "Your Music. Your Mood. Your Cloud." The interface is unapologetically dark-first, using deep obsidian and charcoal surfaces so album artwork, editorial photography, and active playback controls command immediate visual focus.

The aesthetic blends **Minimalism** with **High-Contrast / Bold** accents: generous negative space, crisp typographic hierarchy, restrained corner radii, and disciplined use of signature orange strictly for active navigation, primary actions, playback progress, and selected states.

## Colors

Black and dark charcoal dominate every screen. Signature orange (`#FF7900` and `#FF9A3C`) is reserved exclusively for primary calls to action, active tab indicators, playback progress bars, favorite toggles, and live ranking highlights.

- **Primary:** `#FF7900` — Signature BeatCloud orange for primary play buttons, active navigation, and scrubber progress. Paired with `#0A0A0A` text/icons for crisp contrast.
- **Secondary:** `#FF9A3C` — Warm amber-orange for secondary highlights, subtle gradient accents on the full player, and hover/active states.
- **Surface Hierarchy:** `#0A0A0A` (base canvas), `#171717` (secondary sections, mini-player, bottom navigation), `#222222` (elevated cards, list containers, modals).
- **Text & Borders:** `#FFFFFF` primary text, `#A1A1AA` secondary metadata, and `#2A2A2A` hairline borders.

```yaml
colors:
  primary: "#FF7900"
  on-primary: "#0A0A0A"
  primary-container: "#321200"
  on-primary-container: "#FFDBC9"
  secondary: "#FF9A3C"
  on-secondary: "#0A0A0A"
  surface: "#0A0A0A"
  surface-container-low: "#171717"
  surface-container: "#222222"
  surface-container-high: "#2A2A2A"
  on-surface: "#FFFFFF"
  on-surface-variant: "#A1A1AA"
  outline: "#2A2A2A"
  outline-variant: "#313030"
  error: "#FF5449"
  on-error: "#0A0A0A"
  success: "#22C55E"
  on-success: "#0A0A0A"
```

## Typography

BeatCloud pairs **Alata** (a clean geometric sans-serif with subtle character) for display titles, section headings, and artist names with **Instrument Sans** for track lists, controls, and body copy. **Spline Sans Mono** is used for playback timestamps, track durations, and ranking numbers with `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Alata"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alata"
    fontSize: 30px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alata"
    fontSize: 34px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Alata"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Alata"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: -0.1px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Designed for a 390px mobile viewport (React Native / Expo target) with 16px horizontal page margins, 12px card gutters, and 24px vertical section rhythm. Persistent bottom navigation (64px) and floating mini-player (64px) sit fixed at the bottom with matching bottom padding on scrollable `<main>` containers so content never hides behind playback chrome.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 28px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on **Tonal Layers** (`#0A0A0A` → `#171717` → `#222222`) paired with **Low-Contrast Outlines** (`1px solid #2A2A2A`) rather than heavy drop shadows. Only the floating mini-player and primary orange play FAB use subtle ambient elevation to separate from scrolling track lists.

## Shapes

Restrained, modern corner radii keep the UI crisp and production-ready for React Native `borderRadius` tokens: 8px for album thumbnails and compact tiles, 12px for cards and input fields, 16px for featured banners and large player artwork, and pill (`9999px`) for primary buttons, category chips, and avatars.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate and tactile, matching native iOS and Android gesture expectations. Tap feedback and play/pause state transitions land in 120ms, while modal sheets and the full-screen player expand smoothly in 240ms.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, music-obsessed, concise, and direct. Let artist names, album titles, and curated moods lead.
- **Capitalisation:** Title Case for playlists, albums, and navigation tabs; Sentence case for descriptions, settings, and prompts.
- **Terminology:** Always use "Songs" (not "Tracks" in user-facing headings unless "Upcoming tracks" in Queue), "Liked Songs", "Playlists", and "BeatCloud Charts".
- **Numbers & Timestamps:** Track durations use `m:ss` (`3:42`) in `Spline Sans Mono` with `tabular-nums`. Play counts use compact notation (`1.4M plays`, `842K`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
