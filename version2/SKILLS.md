# Version 2 Design Skills — Zen Linen

This is the visual source of truth for future Version 2 development.

## Design character

Zen Linen is a quiet, editorial interface system for technical learning products. It uses warm linen text, near-black surfaces, restrained gray layers, and one clear red destructive accent. The interface should feel calm, precise, and deliberate—not glossy, neon, or overly decorative.

## Color tokens

```css
--background: #111111;
--card: #1b1b1b;
--card-elevated: #202020;
--secondary: #242424;
--accent: #383838;
--muted: #2b2b2b;
--border: #303030;
--foreground: #eeece2;
--muted-foreground: #96948c;
--primary: #d9d6c7;
--primary-foreground: #171717;
--destructive: #f04446;
--destructive-foreground: #ffffff;
```

Use `--background` for the page canvas, `--card` for panels, `--primary` for main actions, and `--foreground` for essential text. Use `--muted-foreground` for supporting copy only. Reserve `--destructive` for errors and destructive actions. Do not add new accent colors without a product decision.

## Typography

- Display and headings: `Space Grotesk` or the project display font.
- Body copy: `DM Sans`.
- Technical labels, metadata, and module numbers: `DM Mono`.
- Keep headings tight and body text comfortable at 14–18px.
- Use uppercase only for small metadata labels.

## Shape and spacing

```css
--radius-sm: 0.25rem;
--radius-md: 0.5rem;
--radius-lg: 0.75rem;
--radius-pill: 9999px;
```

Prefer subtle 1px borders over heavy shadows. Use compact radii for controls and cards. Keep major sections spacious but syllabus rows scannable.

## Component language

- Primary buttons use a linen background with dark text.
- Secondary buttons use a transparent or dark surface with a subtle border.
- Active roadmap steps use high contrast, not glow.
- Roadmaps use numbered steps and thin connecting lines.
- Accordions expose essential course information without requiring hover.

## Motion

```css
--ease-standard: cubic-bezier(0.2, 0.8, 0.2, 1);
--duration-fast: 160ms;
--duration-base: 260ms;
--duration-slow: 520ms;
```

Use opacity, transform, and surface transitions. Keep hover movement under 4px. Never use scroll-jacking for the curriculum. Always support `prefers-reduced-motion: reduce`.

## Responsive behavior

- Design from 320px upward.
- Keep touch controls at least 44px tall.
- Collapse two-column layouts before text becomes narrow.
- Convert horizontal roadmaps into vertical timelines on mobile.
- Keep the theme light/dark choice explicit; system preference must not change the product unexpectedly.

## Quality checklist

- Is the selected course obvious?
- Is the primary action obvious?
- Can learners scan the syllabus without opening every item?
- Does the UI remain readable at 390px wide?
- Do animation and contrast improve comprehension?
