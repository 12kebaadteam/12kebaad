export interface FaqItem {
  question: string
  answer: string
}

export default function DetailFaqSection({
  items,
  maxWidth,
}: {
  items: FaqItem[]
  maxWidth?: string
}) {
  if (!items || items.length === 0) return null

  return (
    <section
      className="glass-panel detail-faq-section"
      style={maxWidth ? { maxWidth, margin: '2rem auto 0' } : undefined}
    >
      <h2 className="detail-faq-heading">Frequently Asked Questions</h2>
      <div className="detail-faq-list">
        {items.map((item) => (
          <div key={item.question} className="detail-faq-item">
            <h3 className="detail-faq-question">{item.question}</h3>
            <p className="detail-faq-answer">{item.answer}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
