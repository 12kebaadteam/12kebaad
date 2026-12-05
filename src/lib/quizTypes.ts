export type StreamOption =
  | 'Science_PCM'
  | 'Science_PCB'
  | 'Commerce'
  | 'Arts'
  | 'Any'

export interface WorkStylePreferences {
  timeline?: 'fast_entry' | 'long_study'
  location?: 'remote_yes' | 'remote_no'
  independence?: 'self_emp_yes' | 'self_emp_no'
  exams?: 'exam_yes' | 'exam_no'
  workNature?: 'physical_high' | 'physical_low'
  trajectory?: 'trend_growing' | 'trend_stable'
}

export interface QuizState {
  stream: StreamOption | ''
  selectedSectors: string[]
  selectedTags: string[]
  workStylePreferences: WorkStylePreferences
  currentStep: 1 | 2 | 3
}

export interface RankedCareerMatch {
  careerId: string
  slug: string
  name: string
  sector: string
  stream: string
  description: string
  matchScore: number
  matchReasons: string[]
  whyItFits: string
  avg_salary_lpa: number | null
  salaryRangeMin: number
  salaryRangeMax: number
  difficulty: number
  demand: number
  growth: number
  entryExam: string | null
  degreeRequired: string | null
  topColleges: string | null
  roadmapSteps: string[]
  keySkills: string[]
  years_to_first_job: number | null
  work_from_home_possible: string | null
  self_employment_possible: string | null
  physical_demand: string | null
  job_demand_trend: string | null
  gender_diversity_index: number | null
}

export interface StoredQuizResults {
  quizRunId: string
  stream: string
  selectedSectors: string[]
  selectedTags: string[]
  workStylePreferences: WorkStylePreferences
  recommendations: RankedCareerMatch[]
  persistedForEmail?: string
  emailSentForEmail?: string
  createdAt: string
}

export const QUIZ_STATE_KEY = '12kb_quiz_state'
export const QUIZ_STATE_STORAGE_ALIAS = '12kebaad_quiz_state'
export const QUIZ_RESULTS_KEY = '12kb_quiz_results'

export interface CompactQuizStateInput {
  stream: string
  selectedSectors: string[]
  selectedTags: string[]
  workStylePreferences: WorkStylePreferences
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(token: string): string {
  const base64 = token.replace(/-/g, '+').replace(/_/g, '/')
  const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4))
  const binary = atob(base64 + pad)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

export function encodeQuizStateToken(input: CompactQuizStateInput): string {
  try {
    const payload = {
      s: input.stream || 'Any',
      sc: Array.isArray(input.selectedSectors) ? input.selectedSectors : [],
      t: Array.isArray(input.selectedTags) ? input.selectedTags : [],
      w: input.workStylePreferences || {},
    }
    return toBase64Url(JSON.stringify(payload))
  } catch {
    return ''
  }
}

export function decodeQuizStateToken(
  token: string | null | undefined
): CompactQuizStateInput | null {
  if (!token || typeof token !== 'string') return null
  try {
    const parsed = JSON.parse(fromBase64Url(token.trim())) as {
      s?: unknown
      sc?: unknown
      t?: unknown
      w?: unknown
    }
    if (!parsed || typeof parsed !== 'object') return null
    const stream = typeof parsed.s === 'string' && parsed.s ? parsed.s : 'Any'
    const selectedSectors = Array.isArray(parsed.sc)
      ? parsed.sc.filter((x): x is string => typeof x === 'string')
      : []
    const selectedTags = Array.isArray(parsed.t)
      ? parsed.t.filter((x): x is string => typeof x === 'string')
      : []
    const workStylePreferences =
      parsed.w && typeof parsed.w === 'object'
        ? (parsed.w as WorkStylePreferences)
        : {}
    if (selectedSectors.length === 0 && selectedTags.length === 0 && !parsed.s) {
      return null
    }
    return { stream, selectedSectors, selectedTags, workStylePreferences }
  } catch {
    return null
  }
}

export const STREAM_LABELS: Record<string, string> = {
  Science_PCM: 'Science (PCM)',
  Science_PCB: 'Science (PCB)',
  Commerce: 'Commerce',
  Arts: 'Arts / Humanities',
  Any: 'Not Sure / Any Stream',
}

export function formatEntryExam(exam?: string | null): string {
  const trimmed = exam?.trim() || ''
  if (
    !trimmed ||
    trimmed.toLowerCase() === 'not applicable' ||
    trimmed.toLowerCase() === 'none'
  ) {
    return 'Merit / Portfolio-Based (No Central Exam)'
  }
  return trimmed
}

export function formatTopCollegesList(raw?: string | null, limit = 5): string[] {
  const trimmed = raw?.trim() || ''
  if (
    !trimmed ||
    trimmed.toLowerCase().includes('no specific head organisations') ||
    trimmed.toLowerCase().includes('no specific')
  ) {
    return ['Top State & Private Universities in India']
  }
  const items = trimmed
    .split(/[,|]/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (items.length === 0) {
    return ['Top State & Private Universities in India']
  }
  return items.slice(0, limit)
}

export function formatTopCollegesText(raw?: string | null): string {
  return formatTopCollegesList(raw, 6).join(', ')
}
