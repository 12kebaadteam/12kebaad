import { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  Briefcase,
  GraduationCap,
  MapPin,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { parseExamMeta } from '@/lib/examUtils'
import { rankCareers, rankColleges, rankExams } from '@/lib/searchRanker'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Search Careers, Colleges & Exams | 12kebaad',
  robots: {
    index: false,
    follow: true,
  },
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>
}) {
  const resolved = await searchParams
  const query = resolved.q?.trim() || ''
  const rawTab = (resolved.tab || 'all').toLowerCase()
  const tab = ['all', 'careers', 'colleges', 'exams'].includes(rawTab) ? rawTab : 'all'

  if (!query) {
    return (
      <div className="animate-fade-in" style={{ maxWidth: '960px', margin: '0 auto' }}>
        <h1 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '2rem', fontWeight: 800 }}>
          Search 12kebaad
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
          Enter a keyword in the top search bar (e.g., CA, CUET, Data Scientist, Delhi) to find careers, colleges, and entrance exams.
        </p>

        <Link href="/quiz" className="exam-quiz-bridge">
          <div className="exam-quiz-bridge-copy">
            <span className="exam-quiz-bridge-tag">
              <Sparkles size={14} aria-hidden="true" />
              60-Second Career Match
            </span>
            <h3>Not sure what to search for?</h3>
            <p>Take our 3-step Career Test and get personalized Top 3 career matches in under 60 seconds.</p>
          </div>
          <span className="exam-quiz-bridge-cta">
            Take the Career Test
            <ArrowRight size={16} aria-hidden="true" />
          </span>
        </Link>
      </div>
    )
  }

  const [allCareers, allColleges, allExams] = await Promise.all([
    prisma.career.findMany({
      select: {
        id: true,
        slug: true,
        name: true,
        stream: true,
        sector: true,
        description: true,
        interestTags: true,
        salaryRangeMin: true,
        salaryRangeMax: true,
        avg_salary_lpa: true,
        demand: true,
        entryExam: true,
      },
    }),
    prisma.college.findMany({
      select: {
        id: true,
        name: true,
        state: true,
        location: true,
        address: true,
        ranking: true,
        placements: true,
        realityScore: true,
        courses: {
          select: {
            course: {
              select: {
                title: true,
                stream: true,
              },
            },
          },
        },
      },
    }),
    prisma.entranceTest.findMany({
      select: {
        id: true,
        name: true,
        fullForm: true,
        suitability: true,
        eligibility: true,
        extraRemarks: true,
      },
    }),
  ])

  const careers = rankCareers(allCareers, query)
  const colleges = rankColleges(allColleges, query)
  const exams = rankExams(allExams, query)
  const total = careers.length + colleges.length + exams.length

  const renderCareerCard = (career: (typeof careers)[number]) => (
    <Link
      key={career.id}
      href={`/career/${career.slug || career.id}`}
      className="exam-card h-full justify-between"
    >
      <div className="exam-card-body">
        <div className="exam-card-top">
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span className="exam-level-badge exam-level-badge--pro">{career.stream}</span>
            <span className="exam-level-badge exam-level-badge--pg">{career.sector}</span>
          </div>
        </div>
        <h3 className="exam-card-title">{career.name}</h3>
        <div className="dir-metrics-row">
          <span className="dir-metric-chip dir-metric-chip--amber">
            <TrendingUp size={13} aria-hidden="true" />
            {career.avg_salary_lpa
              ? `₹${career.avg_salary_lpa}L avg`
              : `₹${career.salaryRangeMin}–${career.salaryRangeMax}L`}
          </span>
          <span className="dir-metric-chip dir-metric-chip--blue">
            <Zap size={13} aria-hidden="true" />
            {career.demand}/10 Demand
          </span>
        </div>
        {career.description && <p className="exam-card-overview">{career.description}</p>}
      </div>
      <div className="exam-card-footer">
        <span className="exam-card-cta">
          View Career Roadmap
          <ArrowRight size={15} aria-hidden="true" />
        </span>
      </div>
    </Link>
  )

  const renderCollegeCard = (college: (typeof colleges)[number]) => (
    <Link
      key={college.id}
      href={`/college/${college.id}`}
      className="exam-card h-full justify-between"
    >
      <div className="exam-card-body">
        <div className="exam-card-top">
          {college.ranking ? (
            <span className="exam-level-badge exam-level-badge--ug">Rank #{college.ranking}</span>
          ) : (
            <span className="exam-level-badge exam-level-badge--pro">
              Reality {college.realityScore}/10
            </span>
          )}
          {college.placements > 0 && (
            <span className="dir-metric-chip dir-metric-chip--amber">
              <Briefcase size={12} aria-hidden="true" />
              ₹{college.placements}L avg
            </span>
          )}
        </div>
        <h3 className="exam-card-title">{college.name}</h3>
        <div className="exam-course-chip">
          <MapPin size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>
            {college.location && college.location !== 'Unknown'
              ? `${college.location}, ${college.state}`
              : college.state}
          </span>
        </div>
        {college.address && <p className="exam-card-overview">{college.address}</p>}
      </div>
      <div className="exam-card-footer">
        <span className="exam-card-cta">
          View College Details
          <ArrowRight size={15} aria-hidden="true" />
        </span>
      </div>
    </Link>
  )

  const renderExamCard = (exam: (typeof exams)[number]) => {
    const meta = parseExamMeta(exam)
    const overviewText = exam.extraRemarks?.trim() || exam.eligibility?.trim() || ''
    const badgeClass =
      meta.level === 'UG'
        ? 'exam-level-badge exam-level-badge--ug'
        : meta.level === 'PROFESSIONAL'
          ? 'exam-level-badge exam-level-badge--pro'
          : 'exam-level-badge exam-level-badge--pg'

    return (
      <Link
        key={exam.id}
        href={`/exams/${meta.slug}`}
        className="exam-card h-full justify-between"
      >
        <div className="exam-card-body">
          <div className="exam-card-top">
            <span className={badgeClass}>{meta.levelLabel}</span>
          </div>
          <h3 className="exam-card-title">{exam.name}</h3>
          <p className="exam-card-subtitle">{exam.fullForm}</p>
          <div className="exam-course-chip">
            <GraduationCap size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span>{meta.targetCourse}</span>
          </div>
          {overviewText && <p className="exam-card-overview">{overviewText}</p>}
        </div>
        <div className="exam-card-footer">
          <span className="exam-card-cta">
            View Details
            <ArrowRight size={15} aria-hidden="true" />
          </span>
        </div>
      </Link>
    )
  }

  const tabs = [
    { key: 'all', label: `All (${total})` },
    { key: 'careers', label: `Careers (${careers.length})` },
    { key: 'colleges', label: `Colleges (${colleges.length})` },
    { key: 'exams', label: `Exams (${exams.length})` },
  ]

  const isCurrentTabEmpty =
    (tab === 'all' && total === 0) ||
    (tab === 'careers' && careers.length === 0) ||
    (tab === 'colleges' && colleges.length === 0) ||
    (tab === 'exams' && exams.length === 0)

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1160px', margin: '0 auto' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1
          style={{
            fontSize: 'clamp(1.75rem, 3.8vw, 2.35rem)',
            fontWeight: 800,
            color: 'var(--primary)',
            marginBottom: '0.35rem',
            letterSpacing: '-0.02em',
          }}
        >
          Search Results
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.98rem' }}>
          Showing <strong style={{ color: 'var(--text-main)' }}>{total}</strong> relevant matches for &ldquo;
          <strong style={{ color: 'var(--text-main)' }}>{query}</strong>&rdquo;
        </p>
      </div>

      {/* Category Tabs */}
      <div className="exam-tabs" style={{ marginBottom: '1.75rem' }} role="tablist" aria-label="Search result categories">
        {tabs.map((t) => {
          const isActive = tab === t.key
          return (
            <Link
              key={t.key}
              href={`/search?q=${encodeURIComponent(query)}&tab=${t.key}`}
              role="tab"
              aria-selected={isActive}
              className={`exam-tab ${isActive ? 'active' : ''}`}
              style={{ textDecoration: 'none' }}
            >
              {t.label}
            </Link>
          )
        })}
      </div>

      {/* ALL OVERVIEW TAB */}
      {tab === 'all' && total > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          {careers.length > 0 && (
            <section>
              <div className="search-section-header">
                <h2>Careers ({careers.length})</h2>
                {careers.length > 6 && (
                  <Link
                    href={`/search?q=${encodeURIComponent(query)}&tab=careers`}
                    className="search-view-all"
                  >
                    View all {careers.length} careers →
                  </Link>
                )}
              </div>
              <div className="exam-grid">{careers.slice(0, 6).map(renderCareerCard)}</div>
            </section>
          )}

          {exams.length > 0 && (
            <section>
              <div className="search-section-header">
                <h2>Entrance Exams ({exams.length})</h2>
                {exams.length > 6 && (
                  <Link
                    href={`/search?q=${encodeURIComponent(query)}&tab=exams`}
                    className="search-view-all"
                  >
                    View all {exams.length} exams →
                  </Link>
                )}
              </div>
              <div className="exam-grid">{exams.slice(0, 6).map(renderExamCard)}</div>
            </section>
          )}

          {colleges.length > 0 && (
            <section>
              <div className="search-section-header">
                <h2>Colleges ({colleges.length})</h2>
                {colleges.length > 6 && (
                  <Link
                    href={`/search?q=${encodeURIComponent(query)}&tab=colleges`}
                    className="search-view-all"
                  >
                    View all {colleges.length} colleges →
                  </Link>
                )}
              </div>
              <div className="exam-grid">{colleges.slice(0, 6).map(renderCollegeCard)}</div>
            </section>
          )}
        </div>
      )}

      {/* CAREERS TAB */}
      {tab === 'careers' && careers.length > 0 && (
        <div className="exam-grid">{careers.slice(0, 40).map(renderCareerCard)}</div>
      )}

      {/* COLLEGES TAB */}
      {tab === 'colleges' && colleges.length > 0 && (
        <div className="exam-grid">{colleges.slice(0, 40).map(renderCollegeCard)}</div>
      )}

      {/* EXAMS TAB */}
      {tab === 'exams' && exams.length > 0 && (
        <div className="exam-grid">{exams.slice(0, 40).map(renderExamCard)}</div>
      )}

      {/* Empty / Fallback CTA */}
      {isCurrentTabEmpty && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-panel" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
            <p style={{ color: 'var(--text-main)', fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.4rem' }}>
              No {tab === 'all' ? 'results' : tab} found for &ldquo;{query}&rdquo;
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Try another keyword, check spelling, or switch category tabs above.
            </p>
          </div>

          <Link href="/quiz" className="exam-quiz-bridge">
            <div className="exam-quiz-bridge-copy">
              <span className="exam-quiz-bridge-tag">
                <Sparkles size={14} aria-hidden="true" />
                60-Second Career Match
              </span>
              <h3>Not sure what to search for?</h3>
              <p>Take our 3-step Career Test to discover your Top 3 career paths, degrees, and exams.</p>
            </div>
            <span className="exam-quiz-bridge-cta">
              Take the 60s Career Test
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </Link>
        </div>
      )}
    </div>
  )
}
