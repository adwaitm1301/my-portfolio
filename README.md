# my-portfolio

This is my personal site. Built it to actually show what I've been working on instead of just listing it on a resume. I'm a CS undergrad at BITS Pilani, mostly interested in machine learning and deep learning, and this repo is the Next.js app behind [adwait.site](https://adwait.site).

## what's on it

- **Argue Back**: a Chrome extension that takes an AI answer apart in place.
- **Cooperation Arena**: a multi-agent prisoner's dilemma simulation in plain Java, with a replication of an ICML 2025 Q-learning experiment.
- **1NE Level Up**: a coaching website with a self assessment and report.
- **Loophole Finder**: finds what AI-written rules allow by mistake, and closes the gap. First results are in.
- **Self-Healing NCA**: a small PyTorch model that grows a flower from one pixel. The trained model runs live on the homepage. Training it to repair damage comes next.
- **Emergent Babel**: two tiny bots invent a language, and I break the rules to see what happens. The homepage replays a recorded run.
- **Grokking Efficiency**: a smaller rebuild of a study on models that memorise first and understand later. In progress: first run done, longer runs with energy measurements under way.

Plus the pull requests I've had merged into Apache Superset, OpenAI Whisper, ffn and book-to-skill.

## stack

- Next.js (App Router) + TypeScript
- Tailwind for styling
- Framer Motion for the animations
- A hand-written WebGL shader for the background pattern. No library, wanted to actually understand how it works.
- Python, PyTorch, scikit-learn on the ML side
- Deployed on Vercel

## running it locally

```bash
git clone https://github.com/adwaitm1301/my-portfolio.git
cd my-portfolio
npm install
npm run dev
```

Then open `localhost:3000`. Needs Node 18+.

For production build:

```bash
npm run build
npm start
```

## layout

```
src/
├── app/              Next.js routes (home, project pages, the games)
├── components/
│   ├── sections/     the actual page blocks: hero, about, FAQ, etc.
│   ├── shared/        reusable bits: nav, shader background, command palette
│   └── layout/        header/footer
├── data/              project content
└── styles/            globals.css
```

## a few things worth poking at

- `Ctrl+K` opens a command palette for jumping around the site
- the background is an animated shader, not a video or gif

## why this exists

Mostly because I wanted a place that actually reflects how I think about building things, not a template with my name swapped in. Still adding to it as I ship more.

If something's broken or you just want to talk about ML, deep learning, or systems stuff, reach out. Contact info's on the site.
