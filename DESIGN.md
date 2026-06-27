# Design

## Intent

A dark, restrained portfolio app: an evaluation console for a senior remote mobile and integration engineer. The interface should feel closer to Linear/Raycast/Stripe dashboard clarity than to a marketing landing page.

## Color

Use a restrained dark product palette.

- App background: `#070B12`
- Sidebar / topbar: `#0B1220`
- Panel: `#0F172A`
- Panel raised: `#111C2E`
- Border: `rgba(148, 163, 184, 0.14)`
- Text primary: `#F8FAFC`
- Text secondary: `#CBD5E1`
- Text muted: `#94A3B8`
- Accent: `#38BDF8`
- Accent secondary: `#A78BFA`
- Success: `#34D399`
- Warning: `#FBBF24`

Accent is for primary action, selected state, status, and small data emphasis only. Avoid broad decorative gradients.

## Typography

Use one UI family: Inter / Noto Sans TC / system-ui. Use mono only for command labels, short tags, and technical identifiers. Keep headings fixed-scale, not huge fluid marketing type. Avoid ultra-tight tracking.

## Layout

Desktop app shell:
- Sticky top bar.
- Left sidebar profile/navigation.
- Main workspace with dashboard-like panels.
- Right rail for AI assistant and contact status where width permits.

Mobile:
- Collapse sidebar into a compact top identity strip.
- Stack panels in logical order.
- Keep controls touch-friendly and avoid horizontal overflow.

## Components

- Shell: topbar, sidebar, workspace, right rail.
- Panels: 14–16px radius, subtle border, minimal shadow.
- Buttons: consistent pill radius, primary accent fill, secondary bordered.
- Segmented controls/tabs: selected state uses accent tint.
- Chat panel: production-looking message surface with input and quick prompts.
- Contact panel: direct cooperation form, no developer notes.

## Motion

Use fast 150–200ms transitions for hover/focus/selected states only. No page-load choreography. Respect `prefers-reduced-motion`.
