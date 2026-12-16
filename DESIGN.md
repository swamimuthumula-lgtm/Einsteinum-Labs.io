---
name: EinsteinumLabs.io
description: Applied Monograph & Lab Press design system for EinsteinumLabs.io curriculum explorer
colors:
  prussian-cobalt: "#0F2557"
  cobalt-elevated: "#16326E"
  archival-vellum: "#F6F4EE"
  archival-band: "#ECE8DE"
  vellum-surface: "#FFFFFF"
  ink-charcoal: "#111827"
  ink-slate: "#374151"
  amber-signal: "#F59E0B"
  cobalt-action: "#163C8C"
  midnight-footer: "#0B1324"
typography:
  display:
    fontFamily: "'Bricolage Grotesque', 'Public Sans', system-ui, sans-serif"
    fontSize: "clamp(38px, 4.4vw, 56px)"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  body:
    fontFamily: "'Public Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0em"
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt-action}"
    textColor: "{colors.vellum-surface}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "44px"
  button-hero-primary:
    backgroundColor: "{colors.amber-signal}"
    textColor: "{colors.midnight-footer}"
    rounded: "{rounded.pill}"
    padding: "0 22px"
    height: "48px"
---

# Design System: EinsteinumLabs.io

## Overview

**Creative North Star: "Applied Monograph & Lab Press"**

EinsteinumLabs.io uses a committed, high-contrast academic prospectus aesthetic rather than neutral SaaS card templates. The opening viewport commits to a full-bleed Prussian Cobalt field (`#0F2557`) paired with warm amber actions (`#F59E0B`) and an unboxed live syllabus specimen, transitioning below the fold to warm archival vellum (`#F6F4EE`) ruled with crisp `1px` hairlines. Three switchable themes (`Cobalt`, `Obsidian` dark, `Pine` warm) remap semantic CSS custom properties in `src/index.css` while preserving contrast and structural discipline.

**Key Characteristics:**
- Full-bleed dark-hero bookend (`--bg-hero`) paired with archival light reading bands (`--bg-page` / `--bg-band-alt`) and a deep midnight footer (`--bg-footer`).
- Unboxed hairline-ruled ledger lists for syllabus modules, topics, capstone projects, and FAQs—avoiding nested cards and one-sided accent bars.
- Tabular monospace (`JetBrains Mono`) strictly reserved for module indices, topic numbers, durations, and hands-on lab deliverables.

## Colors

Committed chromatic hero + warm vellum reading canvas, with semantic track tints for Data Analyst (`#163C8C`), Data Scientist (`#6D28D9`), and Snowflake AI (`#0E7490`).

### Primary & Hero Field
- **Prussian Cobalt** (`#0F2557`): Full-bleed hero canvas and integrated navigation bar (`--bg-hero`, `--bg-nav`).
- **Amber Signal** (`#F59E0B`): Primary hero CTA fill, active specimen highlights, and navigation CTA (`--accent-hero`) paired with `#0B1324` text (`--on-accent-hero`).
- **Cobalt Action** (`#163C8C`): Primary interactive actions on light vellum surfaces (`--brand-primary`).

### Neutral Surfaces & Ink
- **Archival Vellum** (`#F6F4EE`) / **Band Alt** (`#ECE8DE`): Alternating page reading bands (`--bg-page`, `--bg-band-alt`).
- **Vellum Surface** (`#FFFFFF`): Elevated form, table, and expanded module surfaces (`--bg-surface`).
- **Ink Charcoal** (`#111827`) / **Ink Slate** (`#374151`): Primary and secondary reading ink (`--text-primary`, `--text-secondary`).

**The Single-Elevation Rule.** Containers declare elevation once—either a crisp `1px` structural border or a single soft offset shadow on floating popovers/sticky header, never both.

## Typography

**Display / Body / Mono Fonts:** `Bricolage Grotesque` (weights 500–700) for expressive, authoritative display headings; `Public Sans` (weights 400–600) for clean, high-legibility body copy; `JetBrains Mono` (weights 400–500) for module indices, timings, and hands-on lab specs.

### Hierarchy
- **Hero Display** (700, `clamp(38px, 4.4vw, 56px)`, line-height `1.04`, tracking `-0.03em`, `text-wrap: balance`): Opening thesis headline.
- **Section Title** (600, `clamp(28px, 3.2vw, 38px)`, line-height `1.12`, tracking `-0.025em`): Major section headers without eyebrow kickers.
- **Body** (400, `16px`, line-height `1.6`, measure `<=68ch`, `text-wrap: pretty`): Overviews, topic summaries, and FAQ answers.
- **Data / Lab Mono** (`12px`–`13px`, `font-variant-numeric: tabular-nums`): Module numbers (`01`), topic codes (`01.1`), durations, and lab callouts.

## Layout

Centered `1200px` container (`24px` desktop / `16px` mobile horizontal padding) with alternating vertical bands (`72px`–`88px` desktop padding, `56px` mobile). Sticky `64px` top bar, asymmetric 2-column hero (`1.05fr` / `0.95fr`) with an interactive module-coverage blueprint, and a 2-column sticky curriculum workbench (`340px` sticky track dossier rail + `1fr` fluid syllabus & capstone canvas).

## Elevation & Depth

Flat hairline-divided ledgers (`1px solid var(--border-subtle)`) carry structural hierarchy across modules, topics, projects, and FAQs. Floating popovers (`theme-popover`) and scrolled sticky navigation use `--shadow-elevated` (`0 12px 28px rgba(11, 19, 36, 0.10)`).

## Shapes

- Small tags, badges, and tool pills: `4px` (`--radius-sm`).
- Inputs, segmented controls, and hero specimen container: `8px` (`--radius-md`).
- Outer track selector cells, aside panels, comparison wrapper, and form card: `12px` (`--radius-lg`).
- Primary pill CTAs and status pills: `9999px` (`--radius-pill`).

## Components

- **Primary & Hero Pill Buttons**: Full pill radius, `44px`–`48px` height, `0 18px`–`22px` horizontal padding, exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`), subtle `scale(0.98)` press feedback.
- **Syllabus Ledger Rows**: Full-width interactive headers separated by `1px` horizontal rules, tabular mono module index (`34px` square), single-line description preview, duration/topic badges, and flat indented topic sub-rows with `.topic-lab-callout` boxes.
- **Inputs & Forms**: `1px solid var(--border-strong)`, `--bg-page` resting fill transitioning to `--bg-surface` on focus with a `3px` `--focus-ring-color` ring and inline + summary error validation.

## Do's and Don'ts

### Do:
- **Do** use alternating committed bands (`--bg-hero`, `--bg-page`, `--bg-band-alt`, `--bg-footer`) and hairline rules to separate content without nested card shells.
- **Do** keep every theme (`1` Cobalt, `2` Obsidian, `3` Pine) compliant with `>=4.5:1` body contrast and `>=3:1` UI control contrast.
- **Do** reserve `JetBrains Mono` and `tabular-nums` for structured indices, durations, and hands-on lab descriptions.

### Don't:
- **Don't** add eyebrow/kicker labels above headings or big-number hero-metric strips.
- **Don't** place one-sided colored bars (`border-left` / `border-top` stripes) on rounded cards.
- **Don't** use gradient text, blurred background orbs, pulsing static dots, or `transition: all`.
