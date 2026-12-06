import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Metadata } from 'next'
import CollegeSchema from '../../../components/CollegeSchema'
import DetailFaqSection, { FaqItem } from '@/components/DetailFaqSection'
import { formatLPA } from '@/lib/formatters'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const college = await prisma.college.findUnique({ where: { id } })
  if (!college) return { title: 'College Not Found' }
  const placementLabel = college.placements > 0 ? formatLPA(college.placements) : 'N/A'
  return {
    title: `${college.name} | Specializations & Fees - 12kebaad`,
    description: `Details about ${college.name} in ${college.state}. Explore top career specializations and placement opportunities. Comprehensive guide for students after 12th.`,
    keywords: [`${college.name} placements`, `${college.name} specialties`, `top colleges in ${college.state}`, "career after 12th"],
    alternates: {
      canonical: `https://12kebaad.in/college/${id}`,
    },
    openGraph: {
      title: `${college.name} - Fees, Placements & Courses | 12kebaad`,
      description: `${college.name} in ${college.state}: Placements ${placementLabel}, Reality Score ${college.realityScore}/10.`,
      url: `https://12kebaad.in/college/${id}`,
      type: 'article',
    },
  }
}

export default async function CollegeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const college = await prisma.college.findUnique({
    where: { id },
    include: {
      courses: {
        include: { course: true },
        orderBy: { fee: 'asc' },
      }
    }
  })

  if (!college) notFound()

  const canonicalUrl = `https://12kebaad.in/college/${college.id}`
  const locationText =
    college.location && college.location !== 'Unknown'
      ? `${college.location}, ${college.state}`
      : college.state
  const faqItems: FaqItem[] = [
    {
      question: `Where is ${college.name} located?`,
      answer: `${college.name} is located in ${locationText}${
        college.address ? ` (${college.address})` : ''
      }, India.`,
    },
    {
      question: `What is the average placement package at ${college.name}?`,
      answer:
        college.placements > 0
          ? `The average placement package at ${college.name} is ${formatLPA(
              college.placements
            )} per annum.`
          : `Verified average placement package details for ${college.name} are currently being updated.`,
    },
  ]
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${canonicalUrl}/#faq`,
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }

  const sanitizeFee = (fee: string | null) => {
    if (!fee) return fee
    return fee.replace(/\s*\(\s*Full Year\s*\)|\s*\(\s*Semester\s*\)|\/ Semester|\/ Year/gi, '').trim()
  }

  return (
    <div className="animate-fade-in" style={{ maxWidth: '860px', margin: '0 auto' }}>
      <CollegeSchema college={college} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {/* Back button */}
      <Link href="/colleges" className="back-link">← Back to all colleges</Link>

      {/* Header */}
      <div className="glass-panel animate-slide-up" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', marginBottom: '0.4rem' }}>{college.name}</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>📍 {college.location}, {college.state}</p>
            {college.address && (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '0.3rem' }}>{college.address}</p>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ background: 'var(--bg-offset)', borderRadius: '12px', padding: '0.8rem 1.2rem', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.1rem' }}>REALITY SCORE</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--primary)' }}>{college.realityScore}/10</div>
            </div>
          </div>
        </div>
      </div>

      {/* College Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>AVG. PLACEMENT</p>
          <p style={{ fontWeight: '700', color: 'var(--success)', fontSize: '1.2rem' }}>
            {college.placements > 0 ? `${formatLPA(college.placements)} /yr` : 'N/A'}
          </p>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>AVG. FEES</p>
          <p style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '1.2rem' }}>₹{college.fees.toLocaleString()}</p>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>ADMISSION CUTOFF</p>
          <p style={{ fontWeight: '700', color: 'var(--accent)', fontSize: '1.2rem' }}>{college.cutoff ? `${college.cutoff}%` : 'N/A'}</p>
        </div>
      </div>

      {/* Pros & Cons */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="glass-panel" style={{ borderColor: 'var(--success)' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--success)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>✅ Pros</h3>
          <ul style={{ paddingLeft: '1.2rem', fontSize: '0.9rem', color: 'var(--text-main)' }}>
            {college.pros.map((p, i) => <li key={i} style={{ marginBottom: '0.5rem' }}>{p}</li>)}
          </ul>
        </div>
        <div className="glass-panel" style={{ borderColor: '#ef4444' }}>
          <h3 style={{ fontSize: '1rem', color: '#ef4444', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>❌ Cons</h3>
          <ul style={{ paddingLeft: '1.2rem', fontSize: '0.9rem', color: 'var(--text-main)' }}>
            {college.cons.map((c, i) => <li key={i} style={{ marginBottom: '0.5rem' }}>{c}</li>)}
          </ul>
        </div>
      </div>

      {/* Career Specializations */}
      <div className="glass-panel animate-slide-up" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ color: 'var(--accent)', marginBottom: '1.2rem', fontSize: '1.1rem' }}>
          Career Specializations ({college.courses.length})
        </h2>
        {college.courses.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>Specializations for this college are being updated.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {college.courses.map(cc => (
              <div key={cc.courseId} style={{ padding: '1rem', background: 'var(--bg-card)', borderRadius: '10px', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <h3 style={{ fontSize: '0.98rem', marginBottom: '0.3rem' }}>
                      {cc.course.title}
                    </h3>
                    <span className="stream-badge">{cc.course.stream}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
                    {cc.fee && cc.fee !== 'Not Specified' && (
                      <span style={{ fontSize: '0.82rem', color: 'var(--primary)', background: 'var(--primary-badge-bg)', padding: '0.2rem 0.6rem', borderRadius: '99px' }}>💰 {sanitizeFee(cc.fee)}</span>
                    )}
                    {cc.timeInvolved && cc.timeInvolved !== 'Not Specified' && (
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', background: 'var(--bg-offset)', padding: '0.2rem 0.6rem', borderRadius: '99px' }}>⏱ {cc.timeInvolved}</span>
                    )}
                  </div>
                </div>
                {cc.remarks && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--accent)', marginTop: '0.5rem' }}>↳ {cc.remarks}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <DetailFaqSection items={faqItems} />

      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <Link href="/colleges" className="btn-secondary">← All Colleges</Link>
      </div>
    </div>
  )
}
