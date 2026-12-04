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
export const QUIZ_RESULTS_KEY = '12kb_quiz_results'

export const STREAM_LABELS: Record<string, string> = {
  Science_PCM: 'Science (PCM)',
  Science_PCB: 'Science (PCB)',
  Commerce: 'Commerce',
  Arts: 'Arts / Humanities',
  Any: 'Not Sure / Any Stream',
}
