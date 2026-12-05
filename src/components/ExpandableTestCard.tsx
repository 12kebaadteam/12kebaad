'use client'

import Link from 'next/link'
import { ArrowRight, Calendar, GraduationCap } from 'lucide-react'
import { EntranceTestRecord, parseExamMeta } from '@/lib/examUtils'

export default function ExpandableTestCard({ test }: { test: EntranceTestRecord }) {
  const meta = parseExamMeta(test)
  const overviewText = test.extraRemarks?.trim() || test.eligibility?.trim() || ''

  const badgeClass =
    meta.level === 'UG'
      ? 'exam-level-badge exam-level-badge--ug'
      : meta.level === 'PROFESSIONAL'
        ? 'exam-level-badge exam-level-badge--pro'
        : 'exam-level-badge exam-level-badge--pg'

  return (
    <Link href={`/exams/${meta.slug}`} className="exam-card h-full justify-between">
      <div className="exam-card-body">
        <div className="exam-card-top">
          <span className={badgeClass}>{meta.levelLabel}</span>
        </div>
        <h3 className="exam-card-title">{test.name}</h3>
        <p className="exam-card-subtitle">{test.fullForm}</p>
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
        {overviewText && <p className="exam-card-overview">{overviewText}</p>}
      </div>
      <div className="exam-card-footer">
        <span className="exam-card-cta">
          View Eligibility &amp; Details
          <ArrowRight size={15} aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
