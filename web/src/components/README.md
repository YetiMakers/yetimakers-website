# Components

`ui/` holds components listed on [21st.dev](https://21st.dev) and adapted to this site. They all come from
[Magic UI](https://github.com/magicuidesign/magicui) (MIT, `ui/LICENSE-magicui.md`) and move with
[Motion](https://motion.dev), the current name of Framer Motion.

| File | Original | What changed |
| --- | --- | --- |
| `marquee.tsx` | Marquee | Nothing |
| `animated-list.tsx` | Animated List | Nothing |
| `magic-card.tsx` | Magic Card | Brand colours |
| `border-beam.tsx` | Border Beam | Brand colours |
| `animated-beam.tsx` | Animated Beam | Brand colours |
| `bento-grid.jsx` | Bento Grid | Text always visible, no icon set needed |
| `hover-link.jsx` | Interactive Hover Button | A link instead of a button |
| `reveal.jsx` | Blur Fade | Content is visible before JavaScript runs |

To add another one: copy its code from 21st.dev into `ui/`. Tailwind classes, `@/lib/utils` and
`motion/react` already work. Check its licence first and keep the notice.
