---
name: "DAYFORGE Soft Pastel Design System"
description: "A peaceful, motivating, soft-pastel productivity design system combining Finch's warmth, Headspace's calm organic shapes, and Apple/Notion's crisp organization."
---

## Overview

DAYFORGE is a personal productivity, habit tracking, and gentle gamification application built around the tagline *"Small steps. Beautiful progress."* Designed for students, creators, and lifelong learners (exemplified by our primary persona, Hashir), the interface avoids harsh corporate dashboards and overstimulating gaming UIs. Instead, it pairs a warm alabaster canvas (`#FFFCF8`) and crisp white cards (`#FFFFFF`) with harmonious pastel category surfaces—lavender, mint, peach, butter yellow, and sky blue—to create a serene, welcoming personal space.

The visual style blends **Minimalism** (generous breathing room, clean typographic hierarchy, subtle hairline borders) with **Tactile Softness** (generous corner radii, diffused pastel-tinted ambient shadows, and soft 3D organic illustrations).

## Colors

The palette is strictly light-mode first, anchored by the user's exact pastel color system. Pastel fills (`lavender`, `pastel-mint`, `pastel-peach`, `pastel-yellow`, `pastel-blue`) distinguish habit categories, timeline blocks, and gamification rewards without visual noise.

- **Primary & Lavender:** `#674BB5` (`primary`) provides WCAG AA contrast for primary buttons and active links, while `#E9E2FF` (`lavender`) and `#A78BFA` (`soft-purple`) serve as hero surfaces, active timeline highlights, and progress rings paired with `#353447` (`on-surface`) text.
- **Mint & Soft Green:** `#DDF5E7` (`pastel-mint`) and `#86C9A3` (`soft-green`) represent completed habits, streaks, and calendar heatmap progression, paired with `#276A4B` (`secondary`) for accessible text and icons.
- **Warm Neutrals:** `#FFFCF8` (`surface`) is the warm cream canvas background, `#FFFFFF` (`surface-container-lowest`) elevates cards, `#F0EDF4` (`outline-variant`) defines soft borders, `#353447` (`on-surface`) is primary ink, and `#9290A0` (`secondary-text`) is reserved for subtle metadata and inactive icons while `#5E5D6B` (`on-surface-variant`) handles readable secondary copy.

```yaml
colors:
  lavender: "#E9E2FF"
  soft-purple: "#A78BFA"
  pastel-mint: "#DDF5E7"
  soft-green: "#86C9A3"
  pastel-peach: "#FFE8D9"
  pastel-yellow: "#FFF2C6"
  pastel-blue: "#E1EEFF"
  secondary-text: "#9290A0"
  primary-10: "#21005E"
  primary-20: "#381385"
  primary-30: "#4F319C"
  primary-40: "#674BB5"
  primary-50: "#8065D0"
  primary-60: "#9B7FED"
  primary-70: "#B59CFF"
  primary-80: "#CEBDFF"
  primary-90: "#E8DDFF"
  primary-95: "#F5EEFF"
  secondary-20: "#003822"
  secondary-30: "#045234"
  secondary-40: "#276A4B"
  secondary-50: "#428462"
  secondary-60: "#5C9E7B"
  secondary-80: "#91D5AE"
  secondary-90: "#ADF2C9"
  tertiary-20: "#3B2E24"
  tertiary-40: "#6B5B50"
  tertiary-90: "#F5DECF"
  tertiary-95: "#FFEDE3"
  neutral-20: "#302F3C"
  neutral-40: "#5E5D6B"
  neutral-60: "#918F9F"
  neutral-90: "#E4E0F2"
  neutral-95: "#F2EFFF"
  light:
    primary: "#674BB5"
    on-primary: "#FFFFFF"
    primary-container: "#E9E2FF"
    on-primary-container: "#21005E"
    secondary: "#276A4B"
    on-secondary: "#FFFFFF"
    secondary-container: "#DDF5E7"
    on-secondary-container: "#003822"
    tertiary: "#6B5B50"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFE8D9"
    on-tertiary-container: "#251910"
    surface: "#FFFCF8"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F9F6FC"
    surface-container: "#F5F2F9"
    surface-container-high: "#F0EDF4"
    on-surface: "#353447"
    on-surface-variant: "#5E5D6B"
    outline: "#9290A0"
    outline-variant: "#F0EDF4"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#410002"
```

## Typography

DAYFORGE pairs **Mona Sans** for friendly, crisp display headlines and section titles with **Commissioner** for warm, highly legible body copy and UI controls. **Source Code Pro** is used for tabular metrics, XP counters, timestamps, and streak numbers.

```yaml
typography:
  display-lg:
    fontFamily: "Mona Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Mona Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Mona Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Mona Sans"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Mona Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop layouts use a persistent left navigation rail (`240px` wide) paired with a fluid main workspace (`max-w-1280px`) organized in an asymmetric 12-column grid (8 columns primary content, 4 columns right summary rail on the Dashboard). Mobile layouts (`390px`) collapse to a single-column stack with a fixed bottom navigation bar (Home, Habits, Planner, Goals, Profile) and `20px` horizontal page padding. A `4px`/`8px` spatial grid governs all padding and gaps.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  gutter-2xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal layering** and **extra-diffused ambient shadows** rather than heavy drop shadows or dark borders. Cards sit on `#FFFFFF` (`surface-container-lowest`) over the `#FFFCF8` (`surface`) canvas, framed by a `1px` `#F0EDF4` (`outline-variant`) hairline border and a soft lavender-tinted shadow (`0 8px 24px -6px rgba(53, 52, 71, 0.05)`). Interactive cards lift gently (`translateY(-2px)`) on hover.

## Shapes

Generous, organic corner radii give DAYFORGE its approachable, Apple-meets-Finch character. Outer hero containers and feature cards use `24px` (`xl`), standard habit/goal cards use `16px` (`lg`), inner icon tiles and inputs use `12px` (`md`), and pills, avatars, and progress bars use `9999px` (`full`).

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calm, tactile, and rewarding—never frantic or bouncy. Interactive presses respond in `120ms` with subtle scale feedback (`scale(0.98)`), cards fade and slide into view gently (`280ms`), and habit completions trigger a smooth SVG checkmark draw, an upward-floating `+XP` toast, and an animated circular progress ring update.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  card-hover:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  progress-fill:
    duration: 500ms
    delay: 60ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, encouraging, and grounded—never bossy, corporate, or overly childish. Example: *"You're making wonderful progress!"* or *"Make today count, one small step at a time."*
- **Capitalisation:** Sentence case for greetings, encouraging messages, and habit descriptions; Title Case for habit/goal titles and navigation labels.
- **Action Labels:** Clear verb-first actions (*Add Habit*, *Claim Reward*, *Start Focus*, *Log Progress*).
- **Numbers & Formatting:** Always use `tabular-nums` for percentages (`62%`), XP (`+45 XP`), Forge Coins (`420`), streaks (`14 days`), and scheduled times (`07:30 AM`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
