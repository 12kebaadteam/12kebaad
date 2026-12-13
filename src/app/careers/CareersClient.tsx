'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { Search, Bookmark, TrendingUp, ArrowRight, Zap, Clock } from 'lucide-react'
import { computeTypicalMidCareerLPA, formatSalaryRange } from '@/lib/formatters'

interface CareerItem {
  id: string
  slug: string
  name: string
  stream: string
  sector: string
  description: string
  interestTags?: string[]
  salaryRangeMin: number
  salaryRangeMax: number
  avg_salary_lpa?: number | null
  demand: number
  growth: number
  difficulty: number
  years_to_first_job?: number | null
  entryExam?: string | null
}

const STREAM_TABS: { key: string; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'Science_PCM', label: 'Science (PCM)' },
  { key: 'Science_PCB', label: 'Science (PCB)' },
  { key: 'Commerce', label: 'Commerce' },
  { key: 'Arts', label: 'Arts' },
  { key: 'Any', label: 'Any' },
]

const CORE_SECTORS = [
  'Technology',
  'Engineering',
  'Science',
  'Healthcare',
  'Finance',
  'Creative',
  'Media',
  'Education',
  'Government',
  'Agriculture',
  'Sports',
  'Other',
]

const STREAM_DISPLAY: Record<string, string> = {
  Science_PCM: 'Science (PCM)',
  Science_PCB: 'Science (PCB)',
  Science_PCM_PCB: 'Science (PCM/PCB)',
  Commerce: 'Commerce',
  Arts: 'Arts',
  Any: 'Any Stream',
}

type SortOption = 'demand' | 'salary' | 'fastest' | 'name'

export default function CareersClient({
  initialCareers = [],
  careersLabel = '365+',
}: {
  initialCareers?: CareerItem[]
  careersLabel?: string
}) {
  const [careers, setCareers] = useState<CareerItem[]>(initialCareers)
  const [loading, setLoading] = useState(initialCareers.length === 0)
  const [activeStream, setActiveStream] = useState<string>('ALL')
  const [selectedSector, setSelectedSector] = useState<string>('')
  const [sortBy, setSortBy] = useState<SortOption>('demand')
  const [searchQuery, setSearchQuery] = useState('')
  const [bookmarkedCareers, setBookmarkedCareers] = useState<string[]>([])

  useEffect(() => {
    if (initialCareers.length === 0) {
      const fetchCareers = async () => {
        setLoading(true)
        try {
          const res = await fetch('/api/careers')
          const data = await res.json()
          setCareers(Array.isArray(data) ? data : [])
        } catch (error) {
          console.error(error)
        } finally {
          setLoading(false)
        }
      }
      fetchCareers()
    } else {
      setCareers(initialCareers)
    }

    try {
      const localSaved = JSON.parse(localStorage.getItem('bookmarked_careers') || '[]')
      if (Array.isArray(localSaved)) {
        setBookmarkedCareers(localSaved)
      }
    } catch {
      // ignore storage errors
    }

    const fetchBookmarks = async () => {
      try {
        const res = await fetch('/api/user/bookmarks')
        if (!res.ok) return
        const data = await res.json()
        if (Array.isArray(data.bookmarks)) {
          setBookmarkedCareers((prev) => Array.from(new Set([...prev, ...data.bookmarks])))
        }
      } catch (e) {
        console.error('Error fetching bookmarks:', e)
      }
    }

    fetchBookmarks()
  }, [initialCareers])

  const sectorOptions = useMemo(() => {
    const extras = new Set<string>()
    for (const c of careers) {
      if (c.sector && !CORE_SECTORS.includes(c.sector)) {
        extras.add(c.sector)
      }
    }
    return [...CORE_SECTORS, ...Array.from(extras).sort()]
  }, [careers])

  const toggleBookmark = async (e: React.MouseEvent, careerId: string) => {
    e.preventDefault()
    e.stopPropagation()

    const isBookmarked = bookmarkedCareers.includes(careerId)
    const action = isBookmarked ? 'remove' : 'add'
    const next = isBookmarked
      ? bookmarkedCareers.filter((id) => id !== careerId)
      : [...bookmarkedCareers, careerId]

    setBookmarkedCareers(next)
    try {
      localStorage.setItem('bookmarked_careers', JSON.stringify(next))
    } catch {
      // ignore
    }

    try {
      await fetch('/api/user/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ careerId, action }),
      })
    } catch (err) {
      console.error(err)
      setBookmarkedCareers((prev) =>
        isBookmarked ? [...prev, careerId] : prev.filter((id) => id !== careerId)
      )
    }
  }

  const filteredCareers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return careers
      .filter((c) => {
        if (activeStream !== 'ALL') {
          if (activeStream === 'Science_PCM') {
            if (c.stream !== 'Science_PCM' && c.stream !== 'Science_PCM_PCB') return false
          } else if (activeStream === 'Science_PCB') {
            if (c.stream !== 'Science_PCB' && c.stream !== 'Science_PCM_PCB') return false
          } else if (c.stream !== activeStream) {
            return false
          }
        }

        if (selectedSector && c.sector !== selectedSector) {
          return false
        }

        if (q) {
          const tagsText = Array.isArray(c.interestTags) ? c.interestTags.join(' ') : ''
          const haystack =
            `${c.name} ${c.sector} ${c.stream} ${tagsText} ${c.entryExam || ''} ${c.description || ''}`.toLowerCase()
          if (!haystack.includes(q)) return false
        }

        return true
      })
      .sort((a, b) => {
        if (sortBy === 'demand') {
          const demandDiff = (b.demand ?? 0) - (a.demand ?? 0)
          if (demandDiff !== 0) return demandDiff
          const avgA = computeTypicalMidCareerLPA(a.salaryRangeMin, a.salaryRangeMax)
          const avgB = computeTypicalMidCareerLPA(b.salaryRangeMin, b.salaryRangeMax)
          return avgB - avgA
        }
        if (sortBy === 'salary') {
          const avgA = computeTypicalMidCareerLPA(a.salaryRangeMin, a.salaryRangeMax)
          const avgB = computeTypicalMidCareerLPA(b.salaryRangeMin, b.salaryRangeMax)
          if (avgB !== avgA) return avgB - avgA
          return (b.salaryRangeMax ?? 0) - (a.salaryRangeMax ?? 0)
        }
        if (sortBy === 'fastest') {
          const yrsA = a.years_to_first_job ?? 99
          const yrsB = b.years_to_first_job ?? 99
          if (yrsA !== yrsB) return yrsA - yrsB
          return (b.demand ?? 0) - (a.demand ?? 0)
        }
        return a.name.localeCompare(b.name)
      })
  }, [careers, activeStream, selectedSector, sortBy, searchQuery])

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
          Explore Career Roadmaps
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '0.45rem', fontSize: '0.98rem', maxWidth: '720px' }}>
          Detailed salary insights, eligibility, required entrance exams, and college pathways for {careers.length || careersLabel}{' '}
          careers after Class 12.
        </p>
      </div>

      {/* Unified Filter Bar (matching /exams) */}
      <div className="exam-controls-panel">
        {/* Stream Pill Tabs */}
        <div className="exam-tabs" role="tablist" aria-label="Filter careers by stream">
          {STREAM_TABS.map((tab) => {
            const isActive = activeStream === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveStream(tab.key)}
                className={`exam-tab ${isActive ? 'active' : ''}`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Search + Sector Dropdown + Sort Dropdown */}
        <div className="exam-filters-row">
          <div className="career-search-box" style={{ flex: '1 1 260px' }}>
            <Search className="career-search-icon" size={18} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search careers by name, skill, or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="career-search-input"
              aria-label="Search careers"
            />
          </div>

          <select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            className="form-control exam-stream-select"
            aria-label="Filter careers by sector"
          >
            <option value="">All Sectors</option>
            {sectorOptions.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="form-control exam-stream-select"
            aria-label="Sort careers"
          >
            <option value="demand">Sort: Most In-Demand</option>
            <option value="salary">Sort: Avg Salary (High → Low)</option>
            <option value="fastest">Sort: Fastest Entry (Years)</option>
            <option value="name">Sort: Name A→Z</option>
          </select>
        </div>
      </div>

      {/* Count */}
      <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', fontWeight: 600, marginBottom: '1.25rem' }}>
        Showing <strong style={{ color: 'var(--text-main)' }}>{filteredCareers.length}</strong>{' '}
        {filteredCareers.length === 1 ? 'career' : 'careers'}
      </p>

      {/* Cards Grid */}
      {loading ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>Loading careers...</p>
        </div>
      ) : filteredCareers.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <p style={{ color: 'var(--text-main)', fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            No matching careers found
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            Try switching the stream tab or clearing your sector and search filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveStream('ALL')
              setSelectedSector('')
              setSearchQuery('')
            }}
            className="btn-primary"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="exam-grid">
          {filteredCareers.map((career) => {
            const isBookmarked = bookmarkedCareers.includes(career.id)
            return (
              <Link
                key={career.id}
                href={`/career/${career.slug || career.id}`}
                className="exam-card h-full justify-between"
              >
                <div className="exam-card-body">
                  {/* Top Row: Stream Badge + Bookmark Button */}
                  <div className="exam-card-top">
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className="exam-level-badge exam-level-badge--pro">
                        {STREAM_DISPLAY[career.stream] || career.stream}
                      </span>
                      <span className="exam-level-badge exam-level-badge--pg">{career.sector}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => toggleBookmark(e, career.id)}
                      className="dir-bookmark-btn"
                      style={{
                        color: isBookmarked ? 'var(--accent)' : 'var(--text-muted)',
                      }}
                      aria-label={isBookmarked ? `Remove ${career.name} bookmark` : `Bookmark ${career.name}`}
                    >
                      <Bookmark size={18} fill={isBookmarked ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  {/* Title */}
                  <h2 className="exam-card-title">{career.name}</h2>

                  {/* Stat Chips */}
                  <div className="dir-metrics-row">
                    <span className="dir-metric-chip dir-metric-chip--amber">
                      <TrendingUp size={13} aria-hidden="true" />
                      {formatSalaryRange(career.salaryRangeMin, career.salaryRangeMax)}
                    </span>
                    <span className="dir-metric-chip dir-metric-chip--blue">
                      <Zap size={13} aria-hidden="true" />
                      {career.demand}/10 Demand
                    </span>
                    {career.years_to_first_job ? (
                      <span className="dir-metric-chip">
                        <Clock size={13} aria-hidden="true" />
                        {career.years_to_first_job}y
                      </span>
                    ) : null}
                  </div>

                  {/* Description */}
                  {career.description && (
                    <p className="exam-card-overview">{career.description}</p>
                  )}
                </div>

                {/* Footer */}
                <div className="exam-card-footer">
                  <span className="exam-card-cta">
                    View Career Roadmap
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
