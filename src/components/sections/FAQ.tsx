interface FAQItem {
  question: string
  answer: string
}

const FAQS: FAQItem[] = [
  {
    question: 'What projects have you shipped?',
    answer:
      'Argue Back, a Chrome extension that audits AI answers in place. Cooperation Arena, a multi-agent prisoner\u2019s dilemma simulation in plain Java. A client site with a scored self assessment. And AntarYatra, a mental wellness platform I built solo and have since retired. Loophole Finder, my current research, uses the Z3 solver to close gaps in policy logic written by language models.',
  },
  {
    question: 'Can I see your code?',
    answer:
      'All of it is on GitHub at adwaitm1301, including four pull requests merged into projects I did not start: Apache Superset, OpenAI Whisper, ffn and book-to-skill. Each of those links to the pull request, so you can read exactly what changed.',
  },
  {
    question: 'What are you currently learning?',
    answer:
      'Deep learning architectures beyond the basics: attention, transformers, and how they actually behave when you train them. Model optimization and inference speed. Getting better at the systems side of ML, from data pipelines to deployment.',
  },
  {
    question: 'What made you interested in ML?',
    answer:
      'It is the rare field where you cannot fool yourself. A model either generalizes on data it has never seen or it does not, and the metrics tell you which. Building AntarYatra taught me that the interesting problems are not the architecture, they are the messy parts: data quality, evaluation, and making it work outside a notebook. Loophole Finder comes from the same instinct: making what an LLM writes hold up to a solver.',
  },
  {
    question: 'How do I connect with you?',
    answer:
      'Email or Calendly. Respond within 24 hours. Interested in research-focused internships, open source collaboration, or just talking about interesting CS and ML problems.',
  },
  {
    question: 'What internships are you looking for?',
    answer:
      'Research-focused ML and software internships. I graduate in 2029, so I am looking for work where I can go deep on a hard problem rather than pick up small tickets. Based in Mumbai, happy to work remotely.',
  },
  {
    question: 'What do you want to build long-term?',
    answer:
      'Deep learning systems that hold up outside a demo: accurate, fast, and useful to real people. Still exploring whether that looks like startups, research, or a larger team. The technical challenge matters more than the format.',
  },
]

export default function FAQ() {
  return (
    <section id="faq" className="h-faq">
      <h2 className="h-title font-display">Questions</h2>
      <div>
        {FAQS.map((f) => (
          <details key={f.question} name="faq">
            <summary>{f.question}</summary>
            <p>{f.answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
