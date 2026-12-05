'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, ArrowRight, GraduationCap, Calendar } from 'lucide-react'
import {
  EntranceTestRecord,
  ExamLevelFilter,
  matchesExamStream,
  parseExamMeta,
  sortExamsForDirectory,
} from '@/lib/examUtils'

const LEVEL_TABS: { key: ExamLevelFilter; label: string }[] = [
  { key: 'UG', label: 'After 12th (UG)' },
  { key: 'PROFESSIONAL', label: 'Professional' },
  { key: 'PG', label: 'Postgraduate' },
  { key: 'ALL', label: 'All' },
]

export default function ExamsClient({ tests }: { tests: EntranceTestRecord[] }) {
  const [activeLevel, setActiveLevel] = useState<ExamLevelFilter>('UG')
  const [stream, setStream] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const filteredTests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const filtered = tests.filter((test) => {
      const meta = parseExamMeta(test)
      if (activeLevel !== 'ALL' && meta.level !== activeLevel) {
        return false
      }
      if (!matchesExamStream(test, stream)) {
        return false
      }
      if (query) {
        const haystack =
          `${test.name} ${test.fullForm} ${test.suitability} ${test.eligibility} ${test.extraRemarks || ''}`.toLowerCase()
        if (!haystack.includes(query)) {
          return false
        }
      }
      return true
    })

    return sortExamsForDirectory(filtered, activeLevel)
  }, [tests, activeLevel, stream, searchQuery])

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1160px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h1
          style={{
            fontSize: 'clamp(1.85rem, 4vw, 2.5rem)',
            fontWeight: 800,
            color: 'var(--primary)',
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
          }}
        >
          Entrance Exams Directory
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '0.45rem', fontSize: '0.98rem', maxWidth: '680px' }}>
          Explore major undergraduate, professional, and postgraduate entrance tests — eligibility, target courses, and key exam details.
        </p>
      </div>

      {/* Controls: Level Filter Tabs + Stream Dropdown + Instant Search */}
      <div className="exam-controls-panel">
        <div className="exam-tabs" role="tablist" aria-label="Filter exams by level">
          {LEVEL_TABS.map((tab) => {
            const isActive = activeLevel === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveLevel(tab.key)}
                className={`exam-tab ${isActive ? 'active' : ''}`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="exam-filters-row">
          <div className="career-search-box" style={{ flex: '1 1 280px' }}>
            <Search className="career-search-icon" size={18} aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exams (CUET, JEE, NEET, CLAT, BITSAT...)"
              className="career-search-input"
              aria-label="Search entrance exams"
            />
          </div>

          <select
            value={stream}
            onChange={(e) => setStream(e.target.value)}
            className="form-control exam-stream-select"
            aria-label="Filter exams by stream"
          >
            <option value="">All Streams</option>
            <option value="SCIENCE">Science</option>
            <option value="COMMERCE">Commerce</option>
            <option value="ARTS">Arts</option>
            <option value="VOCATIONAL">Vocational</option>
          </select>
        </div>
      </div>

      {/* Results Count */}
      <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', fontWeight: 600, marginBottom: '1.25rem' }}>
        Showing <strong style={{ color: 'var(--text-main)' }}>{filteredTests.length}</strong>{' '}
        {filteredTests.length === 1 ? 'exam' : 'exams'}
        {activeLevel === 'UG' ? ' after Class 12 (UG)' : activeLevel === 'PROFESSIONAL' ? ' (Professional)' : activeLevel === 'PG' ? ' (Postgraduate)' : ''}
      </p>

      {/* Grid */}
      {tests.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem' }}>No entrance exams in database yet.</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
            Admin can add them via the Admin panel.
          </p>
        </div>
      ) : filteredTests.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <p style={{ color: 'var(--text-main)', fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            No matching exams found
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            Try adjusting your stream filter or search across all exam levels.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            {activeLevel !== 'ALL' && (
              <button type="button" onClick={() => setActiveLevel('ALL')} className="btn-primary">
                Show All Exam Levels
              </button>
            )}
            {(stream || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStream('')
                  setSearchQuery('')
                }}
                className="btn-secondary"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="exam-grid">
          {filteredTests.map((test) => {
            const meta = parseExamMeta(test)
            const overviewText = test.extraRemarks?.trim() || test.eligibility?.trim() || ''

            const badgeClass =
              meta.level === 'UG'
                ? 'exam-level-badge exam-level-badge--ug'
                : meta.level === 'PROFESSIONAL'
                  ? 'exam-level-badge exam-level-badge--pro'
                  : 'exam-level-badge exam-level-badge--pg'

            return (
              <Link
                key={test.id}
                href={`/exams/${meta.slug}`}
                className="exam-card h-full justify-between"
              >
                <div className="exam-card-body">
                  {/* Top Badge */}
                  <div className="exam-card-top">
                    <span className={badgeClass}>{meta.levelLabel}</span>
                  </div>

                  {/* Heading: Acronym + Subtitle */}
                  <h2 className="exam-card-title">{test.name}</h2>
                  <p className="exam-card-subtitle">{test.fullForm}</p>

                  {/* Target Course + Schedule Strip */}
                  <div className="exam-card-chips-row">
                    <div className="exam-course-chip">
                      <GraduationCap size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
                      <span>{meta.targetCourse}</span>
                    </div>
                    <div className={`exam-schedule-chip ${test.typicalExamMonth?.trim() ? '' : 'exam-schedule-chip--muted'}`}>
                      <Calendar size={13} aria-hidden="true" style={{ flexShrink: 0 }} />
                      <span>{test.typicalExamMonth?.trim() || 'Annual • Date TBA'}</span>
                    </div>
                  </div>

                  {/* Overview: Clean 2-line clamp */}
                  {overviewText && (
                    <p className="exam-card-overview">{overviewText}</p>
                  )}
                </div>

                {/* Uniform Footer */}
                <div className="exam-card-footer">
                  <span className="exam-card-cta">
                    View Eligibility &amp; Details
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
