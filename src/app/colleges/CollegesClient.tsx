'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, MapPin, ArrowRight, Briefcase } from 'lucide-react'
import { formatLPA } from '@/lib/formatters'

export interface CollegeDirectoryItem {
  id: string
  name: string
  state: string
  location: string
  address: string | null
  ranking: number | null
  placements: number
  realityScore: number
  courses: {
    course: {
      title: string
      stream: string
    }
  }[]
}

type CollegeSortOption = 'featured' | 'placements_desc' | 'name_asc' | 'state_asc'
type CollegeShowcaseBucket = 'engineering' | 'medical' | 'management' | 'law' | 'commerce_arts'

function classifyCollegeBucket(college: CollegeDirectoryItem): CollegeShowcaseBucket {
  const courseStreams = (college.courses || [])
    .map((cc) => cc.course?.stream?.toUpperCase() || '')
    .join(' ')
  const name = college.name

  if (/\b(nl[su]|nlsiu|nalsar|wbnujs|gnlu|hnlu|cnlu|mnlu|rmlnlu|nuals|law|jindal global law|op jindal)\b/i.test(name)) {
    return 'law'
  }
  if (/\b(aiims|medical|cmc vellore|jipmer|pgimer|nimhans|kgmc|sri ramachandra|maulana azad|seth gs|stanley|kasturba)\b/i.test(name)) {
    return 'medical'
  }
  if (/\b(iim|isb|xlri|fms|spjimr|sp jain|mdi|nmims|iift|imt|great lakes|irma)\b/i.test(name)) {
    return 'management'
  }
  if (/\b(iit|nit|bits|iisc|iiser|isi|tifr|jadavpur|vit|srm|shiv nadar|manipal academy)\b/i.test(name)) {
    return 'engineering'
  }
  if (courseStreams.includes('COMMERCE') || courseStreams.includes('ARTS')) {
    return 'commerce_arts'
  }
  if (courseStreams.includes('SCIENCE')) {
    return 'engineering'
  }
  return 'commerce_arts'
}

function sortByRankAndImpact(a: CollegeDirectoryItem, b: CollegeDirectoryItem): number {
  const rankA = a.ranking ?? 99999
  const rankB = b.ranking ?? 99999
  if (rankA !== rankB) return rankA - rankB
  if (b.realityScore !== a.realityScore) return b.realityScore - a.realityScore
  if (b.placements !== a.placements) return b.placements - a.placements
  return a.name.localeCompare(b.name)
}

function buildFeaturedShowcaseOrder(items: CollegeDirectoryItem[]): CollegeDirectoryItem[] {
  const buckets: Record<CollegeShowcaseBucket, CollegeDirectoryItem[]> = {
    engineering: [],
    medical: [],
    management: [],
    law: [],
    commerce_arts: [],
  }

  for (const item of items) {
    buckets[classifyCollegeBucket(item)].push(item)
  }

  const order: CollegeShowcaseBucket[] = [
    'engineering',
    'medical',
    'management',
    'law',
    'commerce_arts',
  ]
  for (const key of order) {
    buckets[key].sort(sortByRankAndImpact)
  }

  const result: CollegeDirectoryItem[] = []
  let index = 0
  let added = true
  while (added) {
    added = false
    for (const key of order) {
      if (index < buckets[key].length) {
        result.push(buckets[key][index])
        added = true
      }
    }
    index++
  }

  return result
}

export default function CollegesClient({
  colleges,
  stateList,
  initialState = '',
}: {
  colleges: CollegeDirectoryItem[]
  stateList: string[]
  initialState?: string
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedState, setSelectedState] = useState(initialState)
  const [selectedStream, setSelectedStream] = useState('')
  const [sortBy, setSortBy] = useState<CollegeSortOption>('featured')

  const hasCoursesData = useMemo(
    () => colleges.some((c) => c.courses && c.courses.length > 0),
    [colleges]
  )

  const filteredColleges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    const matching = colleges.filter((college) => {
      if (selectedState && college.state !== selectedState) {
        return false
      }

      if (selectedStream) {
        const upperStream = selectedStream.toUpperCase()
        const matchesCourseStream = college.courses?.some(
          (cc) => cc.course?.stream?.toUpperCase().includes(upperStream)
        )
        if (!matchesCourseStream) return false
      }

      if (q) {
        const courseTitles = college.courses?.map((cc) => cc.course?.title).join(' ') || ''
        const haystack =
          `${college.name} ${college.location} ${college.state} ${college.address || ''} ${courseTitles}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }

      return true
    })

    if (sortBy === 'featured') {
      return buildFeaturedShowcaseOrder(matching)
    }

    return [...matching].sort((a, b) => {
      if (sortBy === 'placements_desc') {
        if (b.placements !== a.placements) return b.placements - a.placements
        if (b.realityScore !== a.realityScore) return b.realityScore - a.realityScore
        return a.name.localeCompare(b.name)
      }
      if (sortBy === 'state_asc') {
        const stateDiff = a.state.localeCompare(b.state)
        if (stateDiff !== 0) return stateDiff
        return a.name.localeCompare(b.name)
      }
      return a.name.localeCompare(b.name)
    })
  }, [colleges, searchQuery, selectedState, selectedStream, sortBy])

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
          Top Colleges in India
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '0.45rem', fontSize: '0.98rem', maxWidth: '680px' }}>
          Explore top universities and institutions by state, rankings, placement records, and reality scores.
        </p>
      </div>

      {/* Instant Reactive Filter Bar (No Fees, No Submit Button) */}
      <div className="exam-controls-panel">
        <div className="exam-filters-row">
          <div className="career-search-box" style={{ flex: '1 1 260px' }}>
            <Search className="career-search-icon" size={18} aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by college name or city..."
              className="career-search-input"
              aria-label="Search colleges"
            />
          </div>

          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="form-control exam-stream-select"
            aria-label="Filter colleges by state"
          >
            <option value="">All States</option>
            {stateList.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {hasCoursesData && (
            <select
              value={selectedStream}
              onChange={(e) => setSelectedStream(e.target.value)}
              className="form-control exam-stream-select"
              aria-label="Filter colleges by stream"
            >
              <option value="">All Streams</option>
              <option value="SCIENCE">Science</option>
              <option value="COMMERCE">Commerce</option>
              <option value="ARTS">Arts</option>
              <option value="VOCATIONAL">Vocational</option>
            </select>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CollegeSortOption)}
            className="form-control exam-stream-select"
            aria-label="Sort colleges"
          >
            <option value="featured">Sort: Featured / Top Ranked</option>
            <option value="placements_desc">Sort: Highest Avg Package</option>
            <option value="name_asc">Sort: Name A→Z</option>
            <option value="state_asc">Sort: State A→Z</option>
          </select>
        </div>
      </div>

      {/* Count */}
      <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', fontWeight: 600, marginBottom: '1.25rem' }}>
        Showing <strong style={{ color: 'var(--text-main)' }}>{filteredColleges.length}</strong>{' '}
        {filteredColleges.length === 1 ? 'college' : 'colleges'}
        {selectedState ? ` in ${selectedState}` : ''}
      </p>

      {/* Unified Clickable Cards Grid */}
      {filteredColleges.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <p style={{ color: 'var(--text-main)', fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            No colleges found for the selected filters
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            Try clearing your state, stream, or search query.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setSelectedState('')
              setSelectedStream('')
            }}
            className="btn-primary"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="exam-grid">
          {filteredColleges.map((college) => {
            const uniqueStreams = Array.from(
              new Set(college.courses?.map((cc) => cc.course?.stream).filter(Boolean))
            )

            return (
              <Link
                key={college.id}
                href={`/college/${college.id}`}
                className="exam-card h-full justify-between"
              >
                <div className="exam-card-body">
                  {/* Top Badge */}
                  <div className="exam-card-top">
                    {college.ranking ? (
                      <span className="exam-level-badge exam-level-badge--ug">
                        Rank #{college.ranking}
                      </span>
                    ) : (
                      <span className="exam-level-badge exam-level-badge--pro">
                        Reality {college.realityScore}/10
                      </span>
                    )}
                    {college.placements > 0 && (
                      <span className="dir-metric-chip dir-metric-chip--amber">
                        <Briefcase size={12} aria-hidden="true" />
                        {formatLPA(college.placements)} avg
                      </span>
                    )}
                  </div>

                  {/* College Name */}
                  <h2 className="exam-card-title">{college.name}</h2>

                  {/* Location Chip */}
                  <div className="exam-course-chip">
                    <MapPin size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
                    <span>
                      {college.location !== 'Unknown' && college.location
                        ? `${college.location}, ${college.state}`
                        : college.state}
                    </span>
                  </div>

                  {/* Streams / Reality Info */}
                  <p className="exam-card-overview">
                    {uniqueStreams.length > 0
                      ? `Streams: ${uniqueStreams.join(', ')} • ${college.courses.length} course${college.courses.length === 1 ? '' : 's'} listed`
                      : college.address || `Reality Score: ${college.realityScore}/10 • ${college.state}`}
                  </p>
                </div>

                {/* Footer */}
                <div className="exam-card-footer">
                  <span className="exam-card-cta">
                    View College Details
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
