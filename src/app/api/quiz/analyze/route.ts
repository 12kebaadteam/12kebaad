import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { Career } from '@prisma/client'
import prisma from '@/lib/prisma'
import { authOptions, getAuthenticatedUser } from '@/lib/auth'
import { upsertQuizSessionRecord } from '@/lib/quizTracking'
import { STREAM_LABELS, WorkStylePreferences, RankedCareerMatch } from '@/lib/quizTypes'

interface AnalyzeRequestBody {
  stream?: string
  selectedSectors?: string[]
  selectedTags?: string[]
  workStylePreferences?: WorkStylePreferences
  anonymousId?: string | null
  quizSessionId?: string | null
  // Legacy fallback fields
  interests?: string[]
  selections?: string[]
}

function buildMatchReasons(
  career: Career,
  userStream: string,
  selectedSectors: string[],
  selectedTags: string[],
  prefs: WorkStylePreferences
): string[] {
  const streamText = STREAM_LABELS[userStream] || userStream || 'All Streams'
  const matchedTags = (career.interestTags || []).filter((t: string) =>
    selectedTags.includes(t)
  )

  // Reason 1: Stream + Tag / Sector overlap
  let reason1 = ''
  if (matchedTags.length > 0 && userStream && userStream !== 'Any') {
    reason1 = `Matches your ${streamText} stream + ${matchedTags.slice(0, 2).join(' & ')} interests`
  } else if (matchedTags.length > 0) {
    reason1 = `Matches your ${career.sector} focus + ${matchedTags.slice(0, 2).join(' & ')} interests`
  } else if (selectedSectors.includes(career.sector) && userStream && userStream !== 'Any') {
    reason1 = `Aligns with your ${streamText} stream & ${career.sector} sector choice`
  } else {
    reason1 = `Strong ${career.sector} match compatible with ${streamText}`
  }

  // Reason 2: Concrete Step 3 Work-Style / Market Fit
  const hasNoExam =
    !career.entryExam ||
    career.entryExam === 'Not Applicable' ||
    career.entryExam === 'None'

  let reason2 = ''
  if (prefs.timeline === 'fast_entry' && career.years_to_first_job && career.years_to_first_job <= 4) {
    reason2 = `Fits your ${career.years_to_first_job}-year timeline to first job`
  } else if (prefs.timeline === 'long_study' && career.years_to_first_job && career.years_to_first_job >= 6) {
    reason2 = `Matches your ${career.years_to_first_job}-year specialized study track`
  } else if (
    prefs.location === 'remote_yes' &&
    (career.work_from_home_possible === 'Yes' || career.work_from_home_possible === 'Partial')
  ) {
    reason2 = `Offers ${career.work_from_home_possible === 'Yes' ? 'full remote' : 'hybrid/partial WFH'} work flexibility`
  } else if (prefs.independence === 'self_emp_yes' && career.self_employment_possible === 'Yes') {
    reason2 = 'Supports freelancing or starting your own practice'
  } else if (prefs.exams === 'exam_no' && hasNoExam) {
    reason2 = 'Merit & skill-based admission without heavy national entrance exams'
  } else if (prefs.exams === 'exam_yes' && !hasNoExam) {
    reason2 = `Structured competitive entry via ${career.entryExam}`
  } else if (prefs.trajectory === 'trend_growing' && career.job_demand_trend === 'Growing') {
    reason2 = `Fast-growing ${career.sector} demand (${career.demand}/10) & future scope`
  } else if (prefs.location === 'remote_no' && career.work_from_home_possible === 'No') {
    reason2 = `Hands-on ${career.sector.toLowerCase()} environment with ${career.demand}/10 demand`
  } else {
    reason2 = `${career.job_demand_trend || 'Strong'} demand (${career.demand}/10) with ${career.years_to_first_job || 4}-year entry path`
  }

  return [reason1, reason2]
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AnalyzeRequestBody
    const rawStream = body.stream || 'Any'
    const userStream = rawStream === 'NotSure' ? 'Any' : rawStream
    const selectedSectors = Array.isArray(body.selectedSectors) ? body.selectedSectors : []
    const selectedTags = Array.isArray(body.selectedTags)
      ? body.selectedTags
      : Array.isArray(body.interests)
        ? body.interests
        : []
    const prefs: WorkStylePreferences = body.workStylePreferences || {}

    // 1. Hard Stream Filter
    const whereClause =
      userStream && userStream !== 'Any'
        ? {
            OR: [{ stream: userStream }, { stream: 'Any' }],
          }
        : {}

    const candidates = await prisma.career.findMany({
      where: whereClause,
    })

    if (candidates.length === 0) {
      return NextResponse.json({
        quizRunId: crypto.randomUUID(),
        recommendations: [],
      })
    }

    // 2. Score every eligible career
    const tagCountMax = Math.max(selectedTags.length, 1)

    const scored = candidates.map((career) => {
      const careerTags = career.interestTags || []
      const overlapCount = selectedTags.filter((t) => careerTags.includes(t)).length
      const sectorMatch = selectedSectors.includes(career.sector) ? 1 : 0

      // Base Tag Score + Secondary Sector Boost + subtle market quality signal
      const baseScore =
        20 +
        overlapCount * 24 +
        sectorMatch * 22 +
        (career.demand + career.growth) * 0.5

      // Step 3 Preference Multiplier
      let multiplier = 1.0
      let prefMatches = 0

      // Timeline (years_to_first_job)
      if (prefs.timeline === 'fast_entry' && career.years_to_first_job !== null) {
        if (career.years_to_first_job <= 4) {
          multiplier += 0.15
          prefMatches++
        } else if (career.years_to_first_job >= 6) {
          multiplier -= 0.15
        }
      } else if (prefs.timeline === 'long_study' && career.years_to_first_job !== null) {
        if (career.years_to_first_job >= 6) {
          multiplier += 0.15
          prefMatches++
        } else if (career.years_to_first_job <= 4) {
          multiplier -= 0.15
        }
      }

      // Location (work_from_home_possible)
      if (prefs.location === 'remote_yes') {
        if (career.work_from_home_possible === 'Yes' || career.work_from_home_possible === 'Partial') {
          multiplier += 0.15
          prefMatches++
        }
      } else if (prefs.location === 'remote_no') {
        if (career.work_from_home_possible === 'No') {
          multiplier += 0.15
          prefMatches++
        }
      }

      // Independence (self_employment_possible)
      if (prefs.independence === 'self_emp_yes') {
        if (career.self_employment_possible === 'Yes') {
          multiplier += 0.15
          prefMatches++
        }
      } else if (prefs.independence === 'self_emp_no') {
        if (career.self_employment_possible === 'No') {
          multiplier += 0.15
          prefMatches++
        }
      }

      // Exams (entryExam)
      const hasNoExam =
        !career.entryExam ||
        career.entryExam === 'Not Applicable' ||
        career.entryExam === 'None'
      if (prefs.exams === 'exam_no') {
        if (hasNoExam) {
          multiplier += 0.15
          prefMatches++
        }
      } else if (prefs.exams === 'exam_yes') {
        if (!hasNoExam) {
          multiplier += 0.15
          prefMatches++
        }
      }

      // Work Nature (physical_demand)
      if (prefs.workNature === 'physical_low') {
        if (career.physical_demand === 'Low' || career.physical_demand === 'Medium') {
          multiplier += 0.10
          prefMatches++
        }
      } else if (prefs.workNature === 'physical_high') {
        if (career.physical_demand === 'High') {
          multiplier += 0.10
          prefMatches++
        }
      }

      // Trajectory (job_demand_trend)
      if (prefs.trajectory === 'trend_growing') {
        if (career.job_demand_trend === 'Growing') {
          multiplier += 0.15
          prefMatches++
        }
      } else if (prefs.trajectory === 'trend_stable') {
        if (career.job_demand_trend === 'Stable') {
          multiplier += 0.15
          prefMatches++
        }
      }

      const finalScore = baseScore * Math.max(0.25, multiplier)

      return {
        career,
        overlapCount,
        sectorMatch,
        prefMatches,
        tagOverlapRatio: Math.min(1, overlapCount / Math.min(tagCountMax, 4)),
        prefMatchRatio: prefMatches / 6,
        finalScore,
      }
    })

    // 3. Sort descending and pick Top 3
    scored.sort((a, b) => {
      if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore
      if (b.overlapCount !== a.overlapCount) return b.overlapCount - a.overlapCount
      return b.career.demand - a.career.demand
    })

    const top3 = scored.slice(0, 3)

    // 4. Normalize Top 3 into realistic Match Percentage (86%–97%)
    const topRaw = top3[0]?.finalScore || 1
    const rank1Pct = Math.min(
      97,
      Math.max(
        93,
        Math.round(93 + top3[0].tagOverlapRatio * 2.5 + top3[0].prefMatchRatio * 1.5)
      )
    )

    const recommendations: RankedCareerMatch[] = top3.map((item, idx) => {
      let matchScore = rank1Pct
      if (idx === 1) {
        const rel = item.finalScore / topRaw
        matchScore = Math.min(
          rank1Pct - 1,
          Math.max(89, Math.round(rank1Pct - 2 - (1 - rel) * 14))
        )
      } else if (idx === 2) {
        const prevScore = Math.min(
          rank1Pct - 1,
          Math.max(89, Math.round(rank1Pct - 2 - (1 - top3[1].finalScore / topRaw) * 14))
        )
        const rel = item.finalScore / topRaw
        matchScore = Math.min(
          prevScore - 1,
          Math.max(86, Math.round(prevScore - 2 - (1 - rel) * 12))
        )
      }

      const matchReasons = buildMatchReasons(
        item.career,
        userStream,
        selectedSectors,
        selectedTags,
        prefs
      )

      return {
        careerId: item.career.id,
        slug: item.career.slug || item.career.id,
        name: item.career.name,
        sector: item.career.sector,
        stream: item.career.stream,
        description: item.career.description,
        matchScore,
        matchReasons,
        whyItFits: matchReasons.join(' • '),
        avg_salary_lpa: item.career.avg_salary_lpa,
        salaryRangeMin: item.career.salaryRangeMin,
        salaryRangeMax: item.career.salaryRangeMax,
        difficulty: item.career.difficulty,
        demand: item.career.demand,
        growth: item.career.growth,
        entryExam: item.career.entryExam,
        degreeRequired: item.career.degreeRequired,
        topColleges: item.career.topColleges,
        roadmapSteps: item.career.roadmapSteps || [],
        keySkills: item.career.keySkills || [],
        years_to_first_job: item.career.years_to_first_job,
        work_from_home_possible: item.career.work_from_home_possible,
        self_employment_possible: item.career.self_employment_possible,
        physical_demand: item.career.physical_demand,
        job_demand_trend: item.career.job_demand_trend,
        gender_diversity_index: item.career.gender_diversity_index,
      }
    })

    let trackedSessionId: string | null = null
    let trackedAnonymousId: string | null = body.anonymousId ?? null
    try {
      const session = await getServerSession(authOptions)
      const dbUser = await getAuthenticatedUser(session)

      const tracked = await upsertQuizSessionRecord({
        authenticatedUserId: dbUser?.id || null,
        anonymousId: body.anonymousId ?? null,
        quizSessionId: body.quizSessionId ?? null,
        currentStep: 3,
        stream: userStream,
        selectedSectors,
        selectedTags,
        workStylePreferences: prefs,
        matchedCareers: recommendations,
        status: 'COMPLETED',
        hasStreamField: true,
        hasSectorsField: true,
        hasTagsField: true,
        hasPrefsField: true,
        hasMatchedField: true,
      })

      trackedSessionId = tracked.quizSession.id
      trackedAnonymousId = tracked.anonymousId

      if (recommendations.length > 0) {
        await prisma.quizResult.deleteMany({
          where: { sessionId: tracked.quizSession.id },
        })
        await prisma.quizResult.createMany({
          data: recommendations.map((r, idx) => ({
            sessionId: tracked.quizSession.id,
            careerId: r.careerId,
            matchScore: Math.round(r.matchScore || 90),
            matchReason:
              r.matchReasons?.join(' • ') || r.whyItFits || 'Strong profile match',
            rank: idx + 1,
          })),
        })
      }
    } catch (trackErr) {
      console.error('Non-blocking quiz analyze DB logging error:', trackErr)
    }

    return NextResponse.json({
      quizRunId: trackedSessionId || crypto.randomUUID(),
      quizSessionId: trackedSessionId,
      anonymousId: trackedAnonymousId,
      stream: userStream,
      selectedSectors,
      selectedTags,
      workStylePreferences: prefs,
      recommendations,
    })
  } catch (error) {
    console.error('Quiz Analysis Error:', error)
    return NextResponse.json({ error: 'Failed to analyze quiz' }, { status: 500 })
  }
}
