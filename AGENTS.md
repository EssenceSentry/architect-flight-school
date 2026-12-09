# Architect Flight School: notes for coding agents

A personal flight school for AWS professional architecture decisions. A review app generated from
atelier, in the lumen direction.

## Curriculum

The five files under `src/content/` own lessons, recall prompts, and scenarios.
Keep question IDs stable for saved study records. Every option needs a rationale.
Link each question to the matching lesson and each teaching decision to an AWS source.
Run `npm test` after changing content, grading, persistence, or navigation.

## Commands

```bash
npm run dev          # hot reload
npm run fix          # format and apply safe lint fixes
npx lefthook run pre-commit --all-files   # every commit gate
npx lefthook run pre-push --all-files     # build, screenshots
```

`npm run check` writes screenshots to `checks/` (light and dark; desktop,
laptop and phone). It fails on broken charts, spilling panels, sideways
scrolling and chart labels that collide or overrun their panel. Look at the
screenshots after every visual change; the check catches breakage, not ugly
layouts. Before the app is shown or published,
offer the user reviews by Claude Code's `ui-critic` agent (visual polish) and
`hig-critic` agent (Apple's guidelines: purpose, legibility, states and
writing). Expect them to disagree sometimes, and settle those points with the
user.

## Rules

- Colours come from theme tokens only (`bg-card`, `text-ink-2`,
  `bg-primary-soft`, `text-good`, `var(--series-1)` and so on). Never write a
  hex value or a Tailwind palette colour such as `blue-500` in a component.
- Charts go through `PlotFigure` in `src/blocks/plot-figure.tsx`, which reads
  colours from the theme. Assign series slots in order and never cycle past the
  last one; fold extra series into "Other" or facet instead.
- Build from `src/blocks` and `src/components/ui` before writing new
  components. Add shadcn components with `npx shadcn add <name>`.
- Status always pairs a colour with an icon and a word (`StatusBadge`).
- Legibility over compliance: these are personal tools, so accessibility
  compliance is not a goal, but reading must be effortless. Text at least
  11px (13px for running text), about 4.5:1 contrast for text the user reads
  (`text-faint` is for decoration and large figures), controls comfortable to
  hit on phone layouts, keyboard paths for frequent actions, and status never
  carried by colour alone.
- Every view has its states: loading shows something at once, empty states
  invite the next action, and errors say what happened and how to fix it.
- Labels say what happens ("Release volume", not "Submit"), an action keeps
  its name through the flow, and capitalization is sentence case throughout.
- Change the direction only through `theme` in `app.config.json`
  (`lumen` is the only one); never edit `theme/`, which
  `copier update` replaces.
- Keep every gate green, and never weaken one to get there.
- Commit messages never credit an AI assistant as an author; a hook rejects
  them. Stage explicit paths, never `git add -A` or `git add .`.
