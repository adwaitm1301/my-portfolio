import Link from 'next/link'

const GAMES = [
  {
    href: '/journey/drive',
    image: 'game-drive',
    size: [1800, 1125],
    alt: 'A black and yellow taxi on Marine Drive at sunset, with the Sea Link across the bay',
    color: '#ff9a62',
    title: 'Seven fares before dark',
    text: 'Drive a black and yellow taxi around a small Mumbai. Each passenger is one of my projects, and each wants a different kind of ride.',
  },
  {
    href: '/journey/train',
    image: 'game-train',
    size: [1800, 1125],
    alt: 'Two Grand Prix cars racing through the streets of Monaco',
    color: '#c5d67c',
    title: 'Seven cars, one Grand Prix',
    text: 'Line up on a real circuit against seven neural network drivers, from clumsy to sharp. Each of them learned to drive by crashing.',
  },
  {
    href: '/journey/draw',
    image: 'game-draw',
    size: [1400, 700],
    alt: 'A doodle of a clock on a sketch pad beside the 28 by 28 pixel version a network sees',
    color: '#f3cd52',
    title: 'Fool the AI',
    text: 'Draw something, watch a network I trained recognise it, then change its mind with as little ink as you can.',
  },
]

/** Three games, shown with real captures. */
export default function PlayIt() {
  return (
    <section id="play" className="h-play">
      <h2 className="h-title font-display">Interactive projects</h2>
      <div>
        {GAMES.map((g) => (
          <article key={g.href} style={{ background: g.color }}>
            <img src={`/images/${g.image}.webp`} alt={g.alt} loading="lazy" width={g.size[0]} height={g.size[1]} />
            <div>
              <h3 className="font-display">
                <Link href={g.href} className="h-btn-title">
                  {g.title}
                </Link>
              </h3>
              <p>{g.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
