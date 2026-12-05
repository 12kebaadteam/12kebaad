'use client'

import { useState, useEffect } from 'react'
import {
  Check,
  X,
  TrendingUp,
  BarChart,
  Target,
  Zap,
  Building2,
  Briefcase,
  ArrowRight,
  Clock,
  GraduationCap,
  FileText,
  Sparkles,
  CheckCircle2,
} from 'lucide-react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { computeTypicalMidCareerLPA, formatLPA, formatSalaryRange } from '@/lib/formatters'

interface CompareCareer {
  id: string
  slug?: string
  name: string
  stream: string
  sector: string
  degreeRequired?: string | null
  entryExam?: string | null
  years_to_first_job?: number | null
  salaryRangeMin: number
  salaryRangeMax: number
  avg_salary_lpa?: number | null
  demand: number
  growth: number
  difficulty: number
  job_demand_trend?: string | null
  work_from_home_possible?: string | null
  self_employment_possible?: string | null
  physical_demand?: string | null
  keySkills?: string[]
}

type MetricType = 'text' | 'boolean' | 'score' | 'array' | 'money' | 'years'

interface ComparisonMetric {
  label: string
  val1: unknown
  val2: unknown
  icon?: React.ReactNode
  type?: MetricType
}

export default function CompareCareersPage() {
  const [careers, setCareers] = useState<CompareCareer[]>([])
  const [loading, setLoading] = useState(true)
  const [career1Id, setCareer1Id] = useState<string>('')
  const [career2Id, setCareer2Id] = useState<string>('')

  useEffect(() => {
    fetch('/api/careers')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setCareers(data)
          if (data.length > 1) {
            setCareer1Id(data[0].id)
            setCareer2Id(data[1].id)
          }
        }
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to fetch careers', err)
        setLoading(false)
      })
  }, [])

  const career1 = careers.find((c) => c.id === career1Id)
  const career2 = careers.find((c) => c.id === career2Id)

  const verdictBullets: { label: string; text: string }[] = (() => {
    if (!career1 || !career2) return []

    const bullets: { label: string; text: string }[] = []
    const typical1 = computeTypicalMidCareerLPA(career1.salaryRangeMin, career1.salaryRangeMax)
    const typical2 = computeTypicalMidCareerLPA(career2.salaryRangeMin, career2.salaryRangeMax)

    // 1. Earning & Growth Edge
    const score1 = career1.salaryRangeMax * 10 + typical1 * 5 + career1.demand
    const score2 = career2.salaryRangeMax * 10 + typical2 * 5 + career2.demand
    if (career1.id === career2.id) {
      bullets.push({
        label: 'Same Career Selected',
        text: `Pick two different careers above to see a head-to-head verdict between ${career1.name} and another option.`,
      })
      return bullets
    }

    const payWinner = score1 >= score2 ? career1 : career2
    const payCeiling = formatLPA(payWinner.salaryRangeMax)
    const payTypical = formatLPA(
      payWinner.id === career1.id ? typical1 : typical2
    )
    bullets.push({
      label: 'Earning & Growth Edge',
      text: `Choose ${payWinner.name} if a higher long-term earning ceiling (${payCeiling}, ~${payTypical} typical mid-career) and ${payWinner.demand}/10 market demand are your top priority.`,
    })

    // 2. Entry Speed & Difficulty Trade-off
    const yrs1 = career1.years_to_first_job ?? 4
    const yrs2 = career2.years_to_first_job ?? 4
    const friction1 = yrs1 * 2 + career1.difficulty
    const friction2 = yrs2 * 2 + career2.difficulty
    const speedWinner = friction1 <= friction2 ? career1 : career2
    const speedYears = speedWinner.id === career1.id ? yrs1 : yrs2
    bullets.push({
      label: 'Entry Speed & Difficulty Trade-off',
      text: `Choose ${speedWinner.name} if you want to start earning sooner (${speedYears} ${speedYears === 1 ? 'year' : 'years'}) with ${speedWinner.difficulty <= (speedWinner.id === career1.id ? career2.difficulty : career1.difficulty) ? 'lower' : 'manageable'} entry friction (${speedWinner.difficulty}/10 difficulty).`,
    })

    // 3. Work Style / Self-Employment Edge
    const isSelfEmp = (c: CompareCareer) =>
      ['yes', 'possible'].includes((c.self_employment_possible || '').trim().toLowerCase())
    const isWfh = (c: CompareCareer) =>
      ['yes', 'partial'].includes((c.work_from_home_possible || '').trim().toLowerCase())

    const self1 = isSelfEmp(career1)
    const self2 = isSelfEmp(career2)
    const wfh1 = isWfh(career1)
    const wfh2 = isWfh(career2)

    if (self1 !== self2) {
      const winner = self1 ? career1 : career2
      bullets.push({
        label: 'Work Style & Independence Edge',
        text: `Choose ${winner.name} if you value independent practice, consulting, or freelancing flexibility alongside ${winner.stream === 'Any' ? 'any-stream openness' : `${winner.stream} focus`}.`,
      })
    } else if (wfh1 !== wfh2) {
      const winner = wfh1 ? career1 : career2
      bullets.push({
        label: 'Work Style & Flexibility Edge',
        text: `Choose ${winner.name} if remote or hybrid work flexibility (${winner.work_from_home_possible}) matters to your day-to-day lifestyle.`,
      })
    } else if ((career1.stream === 'Any') !== (career2.stream === 'Any')) {
      const winner = career1.stream === 'Any' ? career1 : career2
      bullets.push({
        label: 'Stream Flexibility Edge',
        text: `Choose ${winner.name} for broader academic flexibility—it is open to students from Any stream after Class 12.`,
      })
    } else {
      const growthWinner = career1.growth >= career2.growth ? career1 : career2
      bullets.push({
        label: 'Long-Term Trajectory',
        text: `Choose ${growthWinner.name} for stronger future career progression (${growthWinner.growth}/10 growth score in ${growthWinner.sector}).`,
      })
    }

    return bullets
  })()

  const renderVal = (val: unknown, type: MetricType = 'text') => {
    if (val === null || val === undefined || val === '') {
      return <span style={{ color: 'var(--text-muted)' }}>N/A</span>
    }

    if (type === 'boolean') {
      if (typeof val === 'string') {
        const lower = val.toLowerCase()
        if (lower === 'yes' || lower === 'high' || lower === 'possible' || lower === 'growing') {
          return (
            <span style={{ color: 'var(--success)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
              <Check size={16} aria-hidden="true" /> {val}
            </span>
          )
        }
        if (lower === 'no' || lower === 'low') {
          return (
            <span style={{ color: '#ef4444', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
              <X size={16} aria-hidden="true" /> {val}
            </span>
          )
        }
      }
      return <span>{String(val)}</span>
    }

    if (type === 'score') {
      const score = Number(val)
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
          <div style={{ flex: 1, background: 'var(--border)', height: '7px', borderRadius: '999px', overflow: 'hidden', minWidth: '48px' }}>
            <div
              style={{
                width: `${Math.min(100, Math.max(0, (score / 10) * 100))}%`,
                background: score >= 7 ? 'var(--success)' : score >= 5 ? '#f59e0b' : '#ef4444',
                height: '100%',
              }}
            />
          </div>
          <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{score}/10</span>
        </div>
      )
    }

    if (type === 'array') {
      if (Array.isArray(val)) {
        if (val.length === 0) return <span style={{ color: 'var(--text-muted)' }}>None</span>
        return (
          <div className="compare-skill-chips">
            {val.map((skill, idx) => (
              <span key={idx} className="compare-skill-chip">
                {String(skill)}
              </span>
            ))}
          </div>
        )
      }
      return <span>{String(val)}</span>
    }

    if (type === 'money') {
      return <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{String(val)}</span>
    }

    if (type === 'years') {
      const n = Number(val)
      return <span style={{ fontWeight: 600 }}>{n} {n === 1 ? 'year' : 'years'}</span>
    }

    return <span style={{ overflowWrap: 'anywhere' }}>{String(val)}</span>
  }

  const sections: { title: string; rows: ComparisonMetric[] }[] =
    career1 && career2
      ? [
          {
            title: 'Core Info',
            rows: [
              { label: 'Stream Required', val1: career1.stream, val2: career2.stream, icon: <Target size={16} /> },
              { label: 'Sector / Field', val1: career1.sector, val2: career2.sector, icon: <Building2 size={16} /> },
              { label: 'Base Degree', val1: career1.degreeRequired, val2: career2.degreeRequired, icon: <GraduationCap size={16} /> },
              { label: 'Entrance Exam', val1: career1.entryExam, val2: career2.entryExam, icon: <FileText size={16} /> },
              { label: 'Years to 1st Job', val1: career1.years_to_first_job, val2: career2.years_to_first_job, icon: <Clock size={16} />, type: 'years' },
            ],
          },
          {
            title: 'Analytics & Metrics',
            rows: [
              {
                label: 'Salary Range (Entry → Senior)',
                val1: formatSalaryRange(career1.salaryRangeMin, career1.salaryRangeMax),
                val2: formatSalaryRange(career2.salaryRangeMin, career2.salaryRangeMax),
                icon: <TrendingUp size={16} />,
                type: 'money',
              },
              {
                label: 'Typical Mid-Career Pay',
                val1: formatLPA(computeTypicalMidCareerLPA(career1.salaryRangeMin, career1.salaryRangeMax)),
                val2: formatLPA(computeTypicalMidCareerLPA(career2.salaryRangeMin, career2.salaryRangeMax)),
                type: 'money',
              },
              { label: 'Market Demand', val1: career1.demand, val2: career2.demand, icon: <Zap size={16} />, type: 'score' },
              { label: 'Career Growth', val1: career1.growth, val2: career2.growth, icon: <TrendingUp size={16} />, type: 'score' },
              { label: 'Difficulty Level', val1: career1.difficulty, val2: career2.difficulty, icon: <BarChart size={16} />, type: 'score' },
              { label: 'Job Demand Trend', val1: career1.job_demand_trend, val2: career2.job_demand_trend, type: 'boolean' },
            ],
          },
          {
            title: 'Work & Lifestyle',
            rows: [
              { label: 'Work From Home', val1: career1.work_from_home_possible, val2: career2.work_from_home_possible, icon: <Briefcase size={16} />, type: 'boolean' },
              { label: 'Self Employment', val1: career1.self_employment_possible, val2: career2.self_employment_possible, type: 'boolean' },
              { label: 'Physical Demand', val1: career1.physical_demand, val2: career2.physical_demand },
              { label: 'Key Skills', val1: career1.keySkills, val2: career2.keySkills, type: 'array' },
            ],
          },
        ]
      : []

  if (loading) {
    return (
      <div style={{ paddingTop: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading comparisons...
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1
          style={{
            fontSize: 'clamp(1.85rem, 4vw, 2.5rem)',
            fontWeight: 800,
            color: 'var(--primary)',
            marginBottom: '0.5rem',
            letterSpacing: '-0.03em',
          }}
        >
          Compare Careers
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.02rem' }}>
          Select any two careers side-by-side to find your perfect fit.
        </p>
      </div>

      <div className="glass-panel compare-shell">
        {/* Responsive Selector Header (stacked on mobile, 2 cols on sm+) */}
        <div className="compare-selectors-grid">
          <div className="compare-selector-field">
            <label htmlFor="compare-career-1" className="compare-selector-label">
              CAREER 1
            </label>
            <select
              id="compare-career-1"
              className="form-control compare-select"
              value={career1Id}
              onChange={(e) => setCareer1Id(e.target.value)}
            >
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="compare-selector-field">
            <label htmlFor="compare-career-2" className="compare-selector-label">
              CAREER 2
            </label>
            <select
              id="compare-career-2"
              className="form-control compare-select"
              value={career2Id}
              onChange={(e) => setCareer2Id(e.target.value)}
            >
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {career1 && career2 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {/* Smart Comparison Verdict Card */}
            {verdictBullets.length > 0 && (
              <div className="compare-verdict-card">
                <div className="compare-verdict-header">
                  <Sparkles size={17} aria-hidden="true" style={{ color: 'var(--accent)', flexShrink: 0 }} />
                  <h2>Which One Should You Pick?</h2>
                </div>
                <ul className="compare-verdict-list">
                  {verdictBullets.map((item) => (
                    <li key={item.label} className="compare-verdict-item">
                      <CheckCircle2
                        size={16}
                        aria-hidden="true"
                        style={{ color: 'var(--success)', flexShrink: 0, marginTop: '3px' }}
                      />
                      <span>
                        <strong>{item.label}:</strong> {item.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* DESKTOP (>= 768px): 3-Column Table Layout */}
            <div className="compare-desktop-table">
              <div className="compare-desktop-header">
                <div style={{ fontWeight: 700, color: 'var(--primary)' }}>Attribute</div>
                <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--primary)' }}>
                  {career1.name}
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--primary)' }}>
                  {career2.name}
                </div>
              </div>

              {sections.map((section) => (
                <div key={section.title}>
                  <div className="compare-desktop-section-title">{section.title}</div>
                  {section.rows.map((row) => (
                    <div key={row.label} className="compare-desktop-row">
                      <div className="compare-metric-label">
                        {row.icon}
                        <span>{row.label}</span>
                      </div>
                      <div className="compare-metric-val">{renderVal(row.val1, row.type)}</div>
                      <div className="compare-metric-val">{renderVal(row.val2, row.type)}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* MOBILE (< 768px): Dedicated Stacked Attribute Cards */}
            <div className="compare-mobile-cards">
              {sections.map((section) => (
                <div key={section.title} className="compare-mobile-section">
                  <h2 className="compare-mobile-section-heading">{section.title}</h2>
                  <div className="compare-mobile-list">
                    {section.rows.map((row) => (
                      <div key={row.label} className="compare-mobile-row">
                        <div className="compare-mobile-metric-top">
                          {row.icon}
                          <span>{row.label}</span>
                        </div>
                        <div className="compare-mobile-pair">
                          <div className="compare-mobile-col">
                            <span className="compare-mobile-career-tag">{career1.name}</span>
                            <div className="compare-mobile-val">{renderVal(row.val1, row.type)}</div>
                          </div>
                          <div className="compare-mobile-col">
                            <span className="compare-mobile-career-tag">{career2.name}</span>
                            <div className="compare-mobile-val">{renderVal(row.val2, row.type)}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Roadmaps CTA */}
            <div className="compare-cta-grid">
              <Link
                href={`/career/${career1.slug || career1.id}`}
                className="btn-primary"
                style={{ width: '100%' }}
              >
                <span>{career1.name} Roadmap</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href={`/career/${career2.slug || career2.id}`}
                className="btn-primary"
                style={{ width: '100%' }}
              >
                <span>{career2.name} Roadmap</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </motion.div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            Please select two careers to compare them.
          </div>
        )}
      </div>
    </div>
  )
}
