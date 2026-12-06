import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Calendar, ClipboardCheck, ExternalLink, FileText, Globe, GraduationCap, Sparkles } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { formatOfficialPortalUrl, parseExamMeta, toExamSlug } from '@/lib/examUtils'
import DetailFaqSection, { FaqItem } from '@/components/DetailFaqSection'

export const dynamic = 'force-dynamic'

async function findExamBySlugOrId(slugOrId: string) {
  const normalized = decodeURIComponent(slugOrId).trim().toLowerCase()

  // 1. Direct ID lookup
  const byId = await prisma.entranceTest.findUnique({ where: { id: slugOrId } })
  if (byId) return byId

  // 2. Slug or case-insensitive name lookup
  const allTests = await prisma.entranceTest.findMany()
  return (
    allTests.find(
      (t) =>
        toExamSlug(t.name) === normalized ||
        t.name.trim().toLowerCase() === normalized
    ) || null
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const test = await findExamBySlugOrId(slug)

  if (!test) return { title: 'Entrance Exam Not Found | 12kebaad' }

  const meta = parseExamMeta(test)
  const canonicalUrl = `https://12kebaad.in/exams/${meta.slug}`

  return {
    title: `${test.name} (${test.fullForm || ''}) — Exam Guide | 12kebaad`,
    description: `Complete guide to ${test.name}${test.fullForm ? ` (${test.fullForm})` : ''}. Eligibility criteria, target courses (${meta.targetCourse}), and exam pattern details.`,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${test.name} Entrance Exam Guide | 12kebaad`,
      description: `Everything about ${test.name} — eligibility, target courses, and exam overview.`,
      url: canonicalUrl,
      type: 'article',
    },
  }
}

export default async function ExamDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const test = await findExamBySlugOrId(slug)

  if (!test) notFound()

  const meta = parseExamMeta(test)
  const canonicalUrl = `https://12kebaad.in/exams/${meta.slug}`
  const portalUrl = formatOfficialPortalUrl(test.officialPortalUrl)
  const examWindow = test.typicalExamMonth?.trim() || 'Conducted Annually — Check Official Portal'
  const faqItems: FaqItem[] = [
    {
      question: `What is the eligibility criteria for ${test.name}?`,
      answer: test.eligibility,
    },
    {
      question: `When is ${test.name} typically conducted?`,
      answer: test.typicalExamMonth?.trim()
        ? `${test.name} is typically conducted in ${test.typicalExamMonth.trim()}. Check the official notification for exact dates and application windows.`
        : `${test.name} is conducted annually — check the official notification for exact dates and application windows.`,
    },
    {
      question: `Which courses or colleges accept ${test.name} scores?`,
      answer: `${test.name}${test.fullForm ? ` (${test.fullForm})` : ''} scores are used for admission to ${meta.targetCourse} (${meta.levelLabel}).`,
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
  const badgeClass =
    meta.level === 'UG'
      ? 'exam-level-badge exam-level-badge--ug'
      : meta.level === 'PROFESSIONAL'
        ? 'exam-level-badge exam-level-badge--pro'
        : 'exam-level-badge exam-level-badge--pg'

  return (
    <div className="animate-fade-in" style={{ maxWidth: '920px', margin: '0 auto' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Link href="/exams" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to all entrance exams
      </Link>

      {/* Top Hero Header Card: Level Badge, Acronym, Full Form, Target Course ONLY */}
      <div className="glass-panel animate-slide-up exam-detail-hero">
        <div className="exam-detail-hero-top">
          <span className={badgeClass}>{meta.heroBadgeLabel}</span>
        </div>

        <h1 className="exam-detail-title">{test.name}</h1>
        <p className="exam-detail-fullform">{test.fullForm}</p>

        <div className="exam-detail-target">
          <span className="exam-detail-target-label">Target Course</span>
          <div className="exam-detail-target-value">
            <GraduationCap size={18} aria-hidden="true" style={{ color: 'var(--accent)', flexShrink: 0 }} />
            <span>{meta.targetCourse}</span>
          </div>
        </div>
      </div>

      {/* Exam Schedule & Official Portal Strip */}
      <section className="glass-panel animate-slide-up exam-schedule-strip">
        <div className="exam-schedule-meta">
          <span className="exam-detail-target-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Calendar size={14} aria-hidden="true" style={{ color: 'var(--primary)' }} />
            Typical Exam Window
          </span>
          <p className="exam-schedule-window">{examWindow}</p>
        </div>

        <div className="exam-portal-action">
          {portalUrl ? (
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary exam-portal-btn"
            >
              <span>Visit Official Portal</span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          ) : (
            <span className="exam-portal-soon">
              <Globe size={15} aria-hidden="true" />
              Official Portal Link Coming Soon
            </span>
          )}
        </div>
      </section>

      {/* Clean Two-Card Body */}
      <div className="exam-detail-grid">
        <section className="glass-panel animate-slide-up exam-detail-card">
          <div className="exam-detail-card-header">
            <span className="exam-detail-icon exam-detail-icon--blue">
              <ClipboardCheck size={19} aria-hidden="true" />
            </span>
            <h2>Eligibility Criteria</h2>
          </div>
          <p className="exam-detail-card-text">{test.eligibility}</p>
        </section>

        <section className="glass-panel animate-slide-up exam-detail-card">
          <div className="exam-detail-card-header">
            <span className="exam-detail-icon exam-detail-icon--amber">
              <FileText size={19} aria-hidden="true" />
            </span>
            <h2>Exam Overview &amp; Pattern</h2>
          </div>
          <p className="exam-detail-card-text">
            {test.extraRemarks?.trim() ||
              'Official exam pattern, marking scheme, and schedule details are published in the conducting body’s information bulletin.'}
          </p>
        </section>
      </div>

      {/* Quiz Bridge Card */}
      <Link href="/quiz" className="exam-quiz-bridge animate-slide-up">
        <div className="exam-quiz-bridge-copy">
          <span className="exam-quiz-bridge-tag">
            <Sparkles size={14} aria-hidden="true" />
            60-Second Career Match
          </span>
          <h3>Not sure which exam suits your strengths?</h3>
          <p>Answer 3 quick steps and discover your Top 3 career paths, degrees, and target exams.</p>
        </div>
        <span className="exam-quiz-bridge-cta">
          Take the 60s Career Match
          <ArrowRight size={16} aria-hidden="true" />
        </span>
      </Link>

      {/* Server-rendered FAQ Section */}
      <DetailFaqSection items={faqItems} />

      {/* Footer Back Link */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '2rem' }}>
        <Link href="/exams" className="btn-secondary">
          ← Back to All Exams
        </Link>
      </div>
    </div>
  )
}
