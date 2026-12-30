interface FAQItem {
  question: string
  answer: string
}

const FAQS: FAQItem[] = [
  {
    question: 'What projects have you shipped?',
    answer:
      'Argue Back, a Chrome extension that audits AI answers. Cooperation Arena, a multi-agent simulation in Java that also replicates a 2025 paper’s experiment. And a full-stack website for a coaching business. I also have three research projects with first results. Loophole Finder uses the Z3 solver to find errors in AI-written policy logic. Self-Healing NCA is a PyTorch model that grows an image from one cell and repairs damage to it. Grokking Efficiency tests how networks move from memorising to generalising. My newest one, Catch the Faker, looks at whether you can tell when an AI is failing a test on purpose. Its code is ready and the experiments are under way.',
  },
  {
    question: 'Can I see your code?',
    answer:
      'Yes, my research projects, Argue Back and Cooperation Arena are on GitHub under adwaitm1301. So are four changes I made or co-wrote for other people’s public projects, all accepted: Apache Superset, OpenAI Whisper, ffn and book-to-skill. Each one has a link, so you can see exactly what changed.',
  },
  {
    question: 'What are you currently learning?',
    answer:
      'Deep learning, with a focus on training dynamics: how and when a model starts to generalise. I am also studying transformers, the architecture behind models like ChatGPT, and how to run models efficiently.',
  },
  {
    question: 'What made you interested in ML?',
    answer:
      'The results can be tested. A model either works on data it has never seen or it does not, and the numbers show which. Building my own projects also taught me that clean data and fair evaluation matter as much as the model.',
  },
  {
    question: 'How do I connect with you?',
    answer:
      'Send an email or book a call. I reply within 24 hours. I am happy to talk about internships, projects or open source work.',
  },
  {
    question: 'What internships are you looking for?',
    answer:
      'Machine learning and AI internships, ideally with a research component. I am in my second year and graduate in 2029. I am based in Mumbai and available to work remotely.',
  },
  {
    question: 'What do you want to build long-term?',
    answer:
      'AI systems that are accurate, efficient and reliable enough for real use. I am open to pursuing that through research or in industry.',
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
