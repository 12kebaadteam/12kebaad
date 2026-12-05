import { getExamPriorityRank } from './examUtils'

export interface SearchableCareer {
  id: string
  slug: string
  name: string
  stream: string
  sector: string
  description: string
  interestTags: string[]
  salaryRangeMin: number
  salaryRangeMax: number
  avg_salary_lpa: number | null
  demand: number
  entryExam: string | null
}

export interface SearchableCollege {
  id: string
  name: string
  state: string
  location: string
  address: string | null
  ranking: number | null
  placements: number
  realityScore: number
  courses?: { course: { title: string; stream: string } }[]
}

export interface SearchableExam {
  id: string
  name: string
  fullForm: string
  suitability: string
  eligibility: string
  extraRemarks: string | null
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildSearchMatchers(rawQuery: string) {
  const q = rawQuery.trim()
  const qLower = q.toLowerCase()
  const escaped = escapeRegExp(qLower)

  return {
    q,
    qLower,
    tokenRegex: new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i'),
    wordStartRegex: new RegExp(`(?:^|[^a-z0-9])${escaped}`, 'i'),
  }
}

function scoreFieldSet(
  name: string,
  tier3Values: string[],
  tier4Values: string[],
  matchers: ReturnType<typeof buildSearchMatchers>
): number {
  const { qLower, tokenRegex, wordStartRegex } = matchers
  if (!qLower) return 0

  const nameLower = (name || '').trim().toLowerCase()

  // Tier 1: Exact / Acronym / Word-Boundary Title Match
  if (nameLower === qLower) return 500
  if (tokenRegex.test(nameLower)) return 420

  // Tier 2: Title Starts With / Contains
  if (nameLower.startsWith(qLower)) return 340
  if (qLower.length >= 3) {
    if (nameLower.includes(qLower)) return 300
  } else {
    // For short queries (< 3 chars like "CA", "CS", "AI"), require word-start match on title
    // so "Medical" does NOT match "CA".
    if (wordStartRegex.test(nameLower)) return 280
  }

  // Tier 3: Tags / Sector / Stream / City / State / FullForm
  for (const raw of tier3Values) {
    const val = (raw || '').trim()
    if (!val) continue
    if (tokenRegex.test(val)) return 240
    if (qLower.length >= 3 && val.toLowerCase().includes(qLower)) return 200
  }

  // Tier 4: Long description / remarks fallback ONLY for queries >= 4 chars
  if (qLower.length >= 4) {
    for (const raw of tier4Values) {
      const val = (raw || '').trim()
      if (!val) continue
      if (tokenRegex.test(val)) return 120
      if (val.toLowerCase().includes(qLower)) return 100
    }
  }

  return 0
}

export function rankCareers(careers: SearchableCareer[], rawQuery: string): SearchableCareer[] {
  const matchers = buildSearchMatchers(rawQuery)
  if (!matchers.qLower) return []

  const scored: { item: SearchableCareer; score: number }[] = []
  for (const career of careers) {
    const score = scoreFieldSet(
      career.name,
      [
        ...(career.interestTags || []),
        career.sector,
        career.stream,
        career.entryExam || '',
      ],
      [career.description || ''],
      matchers
    )
    if (score > 0) {
      scored.push({ item: career, score })
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if (b.item.demand !== a.item.demand) return b.item.demand - a.item.demand
    return a.item.name.localeCompare(b.item.name)
  })

  return scored.map((entry) => entry.item)
}

export function rankColleges(colleges: SearchableCollege[], rawQuery: string): SearchableCollege[] {
  const matchers = buildSearchMatchers(rawQuery)
  if (!matchers.qLower) return []

  const scored: { item: SearchableCollege; score: number }[] = []
  for (const college of colleges) {
    const courseStreams = college.courses?.map((c) => c.course?.stream || '') || []
    const courseTitles = college.courses?.map((c) => c.course?.title || '') || []

    const score = scoreFieldSet(
      college.name,
      [college.location, college.state, college.address || '', ...courseStreams],
      courseTitles,
      matchers
    )
    if (score > 0) {
      scored.push({ item: college, score })
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    const rankA = a.item.ranking ?? 99999
    const rankB = b.item.ranking ?? 99999
    if (rankA !== rankB) return rankA - rankB
    return a.item.name.localeCompare(b.item.name)
  })

  return scored.map((entry) => entry.item)
}

export function rankExams(exams: SearchableExam[], rawQuery: string): SearchableExam[] {
  const matchers = buildSearchMatchers(rawQuery)
  if (!matchers.qLower) return []

  const scored: { item: SearchableExam; score: number }[] = []
  for (const exam of exams) {
    const score = scoreFieldSet(
      exam.name,
      [exam.fullForm, exam.suitability],
      [exam.eligibility, exam.extraRemarks || ''],
      matchers
    )
    if (score > 0) {
      scored.push({ item: exam, score })
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    const prioA = getExamPriorityRank(a.item.name)
    const prioB = getExamPriorityRank(b.item.name)
    if (prioA !== prioB) return prioA - prioB
    return a.item.name.localeCompare(b.item.name)
  })

  return scored.map((entry) => entry.item)
}
