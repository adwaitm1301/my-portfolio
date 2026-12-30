export interface Stop {
  name: string
  title: string
  body: string
  links?: { label: string; href: string }[]
}

export const stops: Stop[] = [
  {
    name: 'Start',
    title: 'Adwait M.',
    body: 'I’m a second-year computer science student at BITS Pilani, focused on machine learning.',
  },
  {
    name: 'Self-Healing NCA',
    title: 'Self-Healing NCA',
    body: 'Every pixel follows the same small PyTorch model. Together they grow a flower from one pixel and repair it after damage. Small holes heal well. Big cuts do not always.',
    links: [{ label: 'See the code', href: 'https://github.com/adwaitm1301/self-healing-nca' }],
  },
  {
    name: '1NE Level Up',
    title: '1NE Level Up',
    body: 'A live site for a coaching practice. Its self assessment scores a student across 27 categories and turns the result into a printable report.',
  },
  {
    name: 'Argue Back',
    title: 'Argue Back',
    body: 'A Chrome extension that takes an AI answer apart where it stands. Every sentence gets marked as something the model knows, infers, or is quietly guessing.',
    links: [{ label: 'Try Argue Back', href: 'https://argue-back.vercel.app' }],
  },
  {
    name: 'Cooperation Arena',
    title: 'Cooperation Arena',
    body: 'Prisoner’s dilemma strategies compete, evolve over generations and face a Q-learning agent. Includes a replication of an ICML 2025 experiment. Plain Java, no libraries.',
    links: [{ label: 'See the code', href: 'https://github.com/adwaitm1301/cooperation-arena' }],
  },
  {
    name: 'Open source',
    title: 'Four merged PRs',
    body: 'Fixes and features in projects other people rely on. The Superset change was co-authored with a maintainer.',
    links: [
      { label: 'Superset', href: 'https://github.com/apache/superset/pull/46848' },
      { label: 'Whisper', href: 'https://github.com/openai/whisper/pull/2815' },
      { label: 'ffn', href: 'https://github.com/pmorissette/ffn/pull/472' },
      { label: 'book-to-skill', href: 'https://github.com/virgiliojr94/book-to-skill/pull/88' },
    ],
  },
  {
    name: 'Loophole Finder',
    title: 'Loophole Finder',
    body: 'Language models turn written policies into logic that is often too loose. This uses the Z3 solver to find what the logic allows but the English rule forbids, then blocks it.',
    links: [{ label: 'Read the results', href: '/loophole-finder' }],
  },
  {
    name: 'Contact',
    title: 'Get in touch',
    body: 'I graduate in 2029, and I’m looking for research-focused ML internships.',
    links: [
      { label: 'Email me', href: 'mailto:adwait.m.1301@gmail.com' },
      { label: 'Book a call', href: 'https://calendly.com/adwait-m-1301' },
      { label: 'GitHub', href: 'https://github.com/adwaitm1301' },
    ],
  },
  {
    name: 'CSMT',
    title: 'Caught the local',
    body: 'Lunch will be on time. About your driver: I’m Adwait, I study computer science at BITS Pilani in the class of 2029, and I’m looking for research-focused ML internships.',
    links: [
      { label: 'Email me', href: 'mailto:adwait.m.1301@gmail.com' },
      { label: 'GitHub', href: 'https://github.com/adwaitm1301' },
    ],
  },
  {
    name: 'Grokking Efficiency',
    title: 'Grokking Efficiency',
    body: 'Some models memorise first and understand much later, which is called grokking. I rebuilt a study of whether that changes how efficiently they train. With a method called Orthograd it got 27% of new sums right, against 19% without it, but the sudden jump never came.',
    links: [{ label: 'See the code', href: 'https://github.com/adwaitm1301/grokking-efficiency' }],
  },
]
