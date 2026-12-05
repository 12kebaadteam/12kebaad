export type ExamLevelFilter = 'UG' | 'PROFESSIONAL' | 'PG' | 'ALL'
export type ParsedExamLevel = 'UG' | 'PROFESSIONAL' | 'PG' | 'OTHER'

export interface EntranceTestRecord {
  id: string
  name: string
  fullForm: string
  suitability: string
  eligibility: string
  extraRemarks: string | null
  typicalExamMonth?: string | null
  officialPortalUrl?: string | null
}

export function formatOfficialPortalUrl(raw?: string | null): string | null {
  const trimmed = (raw || '').trim()
  if (!trimmed) return null
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

export interface ParsedExamMeta {
  level: ParsedExamLevel
  levelLabel: string
  heroBadgeLabel: string
  targetCourse: string
  slug: string
}

export function toExamSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function parseExamLevel(suitability: string): ParsedExamLevel {
  const s = (suitability || '').trim()
  if (/^UG(?:\s*[–—-]|\s|$)/i.test(s)) return 'UG'
  if (/^Professional(?:\s+Qualification)?(?:\s*[–—-]|\s|$)/i.test(s)) return 'PROFESSIONAL'
  if (/^PG(?:\s*[–—-]|\s|$)/i.test(s)) return 'PG'

  // Fallback heuristics for records without strict prefix
  if (/\bPG\b|postgraduate|m\.?tech|mba|md\/ms|master/i.test(s)) return 'PG'
  if (/professional qualification|chartered|fellowship/i.test(s)) return 'PROFESSIONAL'
  if (/\bUG\b|undergraduate|after\s*12th|class\s*12/i.test(s)) return 'UG'

  return 'OTHER'
}

export function extractTargetCourse(suitability: string): string {
  const s = (suitability || '').trim()
  if (!s) return 'Entrance Examination'
  const stripped = s
    .replace(/^(?:UG|PG|Professional(?:\s+Qualification)?)\s*[–—-]\s*/i, '')
    .trim()
  return stripped || s
}

export function parseExamMeta(test: Pick<EntranceTestRecord, 'id' | 'name' | 'suitability'>): ParsedExamMeta {
  const level = parseExamLevel(test.suitability)
  const targetCourse = extractTargetCourse(test.suitability)
  const slug = toExamSlug(test.name) || test.id

  if (level === 'UG') {
    return {
      level,
      levelLabel: 'UG • After 12th',
      heroBadgeLabel: 'NATIONAL / UG ENTRANCE EXAM',
      targetCourse,
      slug,
    }
  }

  if (level === 'PROFESSIONAL') {
    return {
      level,
      levelLabel: 'Professional',
      heroBadgeLabel: 'PROFESSIONAL QUALIFICATION EXAM',
      targetCourse,
      slug,
    }
  }

  if (level === 'PG') {
    return {
      level,
      levelLabel: 'PG',
      heroBadgeLabel: 'POSTGRADUATE (PG) ENTRANCE EXAM',
      targetCourse,
      slug,
    }
  }

  return {
    level,
    levelLabel: 'Entrance Exam',
    heroBadgeLabel: 'NATIONAL ENTRANCE EXAM',
    targetCourse,
    slug,
  }
}

export function getExamPriorityRank(name: string): number {
  const norm = name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  if (norm === 'cuet ug' || (norm === 'cuet' && !norm.includes('pg'))) return 0
  if (norm === 'jee main' || norm === 'jee mains') return 1
  if (norm === 'neet ug' || (norm === 'neet' && !norm.includes('pg') && !norm.includes('ss') && !norm.includes('mds'))) return 2
  if (norm === 'clat' && !norm.includes('pg')) return 3
  if (norm === 'bitsat') return 4
  return 999
}

export function sortExamsForDirectory<T extends Pick<EntranceTestRecord, 'name' | 'suitability'>>(
  tests: T[],
  activeTab: ExamLevelFilter
): T[] {
  return [...tests].sort((a, b) => {
    if (activeTab === 'UG') {
      const rankA = getExamPriorityRank(a.name)
      const rankB = getExamPriorityRank(b.name)
      if (rankA !== rankB) return rankA - rankB
    } else if (activeTab === 'ALL') {
      const levelA = parseExamLevel(a.suitability)
      const levelB = parseExamLevel(b.suitability)
      const levelWeight: Record<ParsedExamLevel, number> = {
        UG: 0,
        PROFESSIONAL: 1,
        PG: 2,
        OTHER: 3,
      }
      if (levelWeight[levelA] !== levelWeight[levelB]) {
        return levelWeight[levelA] - levelWeight[levelB]
      }
      if (levelA === 'UG') {
        const rankA = getExamPriorityRank(a.name)
        const rankB = getExamPriorityRank(b.name)
        if (rankA !== rankB) return rankA - rankB
      }
    }
    return a.name.localeCompare(b.name)
  })
}

const STREAM_PATTERNS: Record<string, RegExp> = {
  SCIENCE: /\b(science|pcm|pcb|pcmb|physics|chemistry|maths|mathematics|biology|b\.?tech|b\.?e|mbbs|bds|b\.?sc|engineering|medical|architecture|b\.?arch|nda|biotech|pharmacy)\b/i,
  COMMERCE: /\b(commerce|accountancy|economics|business|finance|bba|b\.?com|ca|cs|cma|management|ipmat|actuarial|banking)\b/i,
  ARTS: /\b(arts|humanities|law|llb|ba\s*llb|design|b\.?des|journalism|media|psychology|social|liberal|b\.?a|nid|nift|uceed|hotel)\b/i,
  VOCATIONAL: /\b(vocational|skill|diploma|polytechnic|iti|b\.?voc|hotel|hospitality|nchm|culinary)\b/i,
}

export function matchesExamStream(test: EntranceTestRecord, stream: string): boolean {
  if (!stream) return true
  const upper = stream.toUpperCase()
  const haystack = `${test.name} ${test.fullForm} ${test.suitability} ${test.eligibility} ${test.extraRemarks || ''}`

  if (haystack.toUpperCase().includes(upper)) return true
  if (/\ball streams\b|\bany stream\b|\bany 12th\b|\ball 12th\b/i.test(test.suitability + ' ' + test.eligibility)) {
    return true
  }

  const pattern = STREAM_PATTERNS[upper]
  return pattern ? pattern.test(haystack) : true
}
