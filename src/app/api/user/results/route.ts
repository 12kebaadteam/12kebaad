import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions, getAuthenticatedUser } from "@/lib/auth"
import prisma from "@/lib/prisma"

export async function GET() {
  const session = await getServerSession(authOptions)
  const dbUser = await getAuthenticatedUser(session)
  if (!dbUser) {
    return NextResponse.json({ results: null })
  }

  const latestSession = await prisma.quizSession.findFirst({
    where: {
      userId: dbUser.id,
      results: { some: {} },
    },
    orderBy: { createdAt: 'desc' },
    include: {
      results: {
        orderBy: { rank: 'asc' },
        include: {
          career: true,
        },
      }
    }
  })

  if (!latestSession) {
    return NextResponse.json({ results: null })
  }

  return NextResponse.json({ 
    results: {
      quizRunId: latestSession.id,
      quizSessionId: latestSession.id,
      stream: latestSession.stream || 'Any',
      selectedSectors: Array.isArray(latestSession.selectedSectors)
        ? (latestSession.selectedSectors as string[])
        : [],
      selectedTags: Array.isArray(latestSession.selectedTags)
        ? (latestSession.selectedTags as string[])
        : latestSession.interests || [],
      workStylePreferences:
        (latestSession.workStylePreferences as Record<string, string>) || {},
      persistedForEmail: dbUser.email?.trim().toLowerCase() || dbUser.id,
      emailSentForEmail: latestSession.emailSentAt
        ? dbUser.email?.trim().toLowerCase() || dbUser.id
        : undefined,
      createdAt: latestSession.createdAt.toISOString(),
      recommendations: latestSession.results.map(r => ({
        careerId: r.careerId,
        slug: r.career.slug || r.career.id,
        name: r.career.name,
        sector: r.career.sector,
        stream: r.career.stream,
        description: r.career.description,
        matchScore: r.matchScore ?? 90,
        matchReasons: r.matchReason ? r.matchReason.split(' • ') : ['Strong profile match'],
        whyItFits: r.matchReason || 'Strong profile match',
        avg_salary_lpa: r.career.avg_salary_lpa,
        salaryRangeMin: r.career.salaryRangeMin,
        salaryRangeMax: r.career.salaryRangeMax,
        difficulty: r.career.difficulty,
        demand: r.career.demand,
        growth: r.career.growth,
        entryExam: r.career.entryExam,
        degreeRequired: r.career.degreeRequired,
        topColleges: r.career.topColleges,
        roadmapSteps: r.career.roadmapSteps || [],
        keySkills: r.career.keySkills || [],
        years_to_first_job: r.career.years_to_first_job,
        work_from_home_possible: r.career.work_from_home_possible,
        self_employment_possible: r.career.self_employment_possible,
        physical_demand: r.career.physical_demand,
        job_demand_trend: r.career.job_demand_trend,
        gender_diversity_index: r.career.gender_diversity_index,
      }))
    }
  })
}
