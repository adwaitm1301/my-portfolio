interface FAQItem {
  question: string
  answer: string
}

const FAQS: FAQItem[] = [
  {
    question: 'What projects have you shipped?',
    answer:
      'Argue Back, a Chrome extension that checks AI answers. Cooperation Arena, an experiment on trust written in Java. And a website for a coaching business, with a study self test. Right now I am working on three research projects. Loophole Finder finds mistakes when AI turns written rules into computer logic. Self-Healing NCA is a small model meant to grow a picture and repair it when it is damaged, and it is not trained yet. Grokking Efficiency looks at models that memorise first and understand later. Its first training run is done.',
  },
  {
    question: 'Can I see your code?',
    answer:
      'Yes, it is all on GitHub under adwaitm1301. That includes four changes I made or co-wrote for other people’s public projects, all accepted: Apache Superset, OpenAI Whisper, ffn and book-to-skill. Each one has a link, so you can see exactly what changed.',
  },
  {
    question: 'What are you currently learning?',
    answer:
      'Deep learning beyond the basics, especially transformers (the design behind tools like ChatGPT) and how they behave while training. I am also learning to make models faster, and how to get them from raw data to a working product.',
  },
  {
    question: 'What made you interested in ML?',
    answer:
      'You cannot fool yourself in it. A model either works on data it has never seen or it does not, and the numbers tell you which. Building my own projects taught me that the hard part is often not the model itself. It is messy data, fair testing, and making it work for real users.',
  },
  {
    question: 'How do I connect with you?',
    answer:
      'Send an email or book a call. I reply within 24 hours. I am happy to talk about research internships, open source work, or interesting computer science problems.',
  },
  {
    question: 'What internships are you looking for?',
    answer:
      'Machine learning and software internships with a research side. I graduate in 2029, so I want to spend real time on one hard problem instead of small odd tasks. I am based in Mumbai and happy to work remotely.',
  },
  {
    question: 'What do you want to build long-term?',
    answer:
      'AI that works outside a demo: accurate, fast and useful to real people. I am still deciding whether that means a startup, research or a bigger team. The problem matters more to me than the setting.',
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
