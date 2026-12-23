---

name: saas-ui-design
description: Visual design system, layout rhythm, motion craft, and responsive/accessibility rules for this AI SaaS starter (Monochrome Obsidian Dark + Crisp Light Mode, Tailwind CSS v4). Use whenever designing or editing pages, sections, cards, modals, dashboards, or marketing components.
---

# SaaS UI & Visual Design Skill

## 1. Visual Identity & Aesthetic Direction

- **Theme Language**: Vercel / Cursor / Resend inspired **pure monochrome obsidian** (`#000000` canvas, `#0A0A0C` elevated surface, crisp white high-contrast CTAs, silver specular hairlines) paired with a first-class **Light Mode** (`#FAFAFA` canvas, `#FFFFFF` surface, `#09090B` primary CTA).
- **Color Discipline**:
  - Always use semantic CSS variables from `src/app/globals.css`:
    `--bg-canvas`, `--bg-surface`, `--bg-subtle`, `--text-primary`, `--text-secondary`, `--border-hairline`, `--border-strong`, `--cta-bg`, `--cta-text`, `--cta-hover`.
  - Reserve chromatic accents strictly for semantic status (emerald for active/success, amber for warning/demo notice, red for destructive/error). Avoid purple-indigo rainbow gradients or noisy decorative clutter.
- **Typography**:
  - UI Sans: `Plus Jakarta Sans` (loaded via `<link>` in `src/app/layout.tsx`, never `next/font/google`).
  - Code / Metrics / Keys: `JetBrains Mono` with `tabular-nums` on all prices, credit balances, and counters.

## 2. Layout & Component Craft

- **Punchy Homepage Rhythm**: Keep the landing page focused (Hero + interactive AI workbench above the fold, proof marquee, spotlight bento / pipeline, pricing, testimonials, newsletter/FAQ). Do not pad pages with filler sections.
- **Signature Surfaces**:
  - Elevated recommended pricing card: `.border-beam-wrap` subtle rotating specular border.
  - Interactive capability cards: mouse-tracked radial spotlight (`SpotlightBento`).
  - Dashboards (`/dashboard`, `/admin`): Linear/Vercel left-sidebar tab layout with clean density, clear empty states, and inline confirmation for destructive actions.
- **Icon-First Buttons**: Use clean Lucide icons with explicit `aria-label` wherever the icon alone is unambiguous (close, copy, delete, theme toggle, language switch). Avoid verbose stacked text buttons.
- **Motion Rules**:
  - **NEVER use `transition-all`** (blocked by `scripts/verify.mjs`). Name explicit properties (`transition-colors`, `transition-opacity`, `transition-[border-color,background-color]`).
  - Keep hover/press transitions crisp (`150ms`–`200ms`).

## 3. Non-Negotiable UI QA Gates

1. **Zero-FOUC Theme**: Theme class is set synchronously before hydration via `THEME_INIT_SCRIPT`; never render theme-dependent markup that causes hydration mismatch.
2. **Bilingual Parity**: Every user-visible string belongs in both `src/lib/i18n/en.ts` and `src/lib/i18n/zh.ts` (enforced by unit test).
3. **390px Mobile Safety**: Zero horizontal overflow; use `whitespace-nowrap shrink-0` on pills/badges, responsive grids (`grid-cols-1 lg:grid-cols-*`), and scrollable tab bars.
4. **Accessibility**: Semantic HTML (`<section>`, `<fieldset>`, `<button type="button">`), visible focus rings, WCAG AA contrast in both Dark and Light modes, `aria-hidden="true"` on purely decorative SVGs.
