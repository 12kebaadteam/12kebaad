import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { rankCareers, rankColleges, rankExams } from '@/lib/searchRanker'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const query = req.nextUrl.searchParams.get('q')?.trim() || ''
    if (!query) {
      return NextResponse.json({ careers: [], colleges: [], exams: [] })
    }

    const [allCareers, allColleges, allExams] = await Promise.all([
      prisma.career.findMany({
        select: {
          id: true,
          slug: true,
          name: true,
          stream: true,
          sector: true,
          description: true,
          interestTags: true,
          salaryRangeMin: true,
          salaryRangeMax: true,
          avg_salary_lpa: true,
          demand: true,
          entryExam: true,
        },
      }),
      prisma.college.findMany({
        select: {
          id: true,
          name: true,
          state: true,
          location: true,
          address: true,
          ranking: true,
          placements: true,
          realityScore: true,
          courses: {
            select: {
              course: {
                select: {
                  title: true,
                  stream: true,
                },
              },
            },
          },
        },
      }),
      prisma.entranceTest.findMany({
        select: {
          id: true,
          name: true,
          fullForm: true,
          suitability: true,
          eligibility: true,
          extraRemarks: true,
        },
      }),
    ])

    const careers = rankCareers(allCareers, query).slice(0, 30)
    const colleges = rankColleges(allColleges, query).slice(0, 30)
    const exams = rankExams(allExams, query).slice(0, 30)

    return NextResponse.json({ careers, colleges, exams })
  } catch (error) {
    console.error('Search API Error:', error)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }
}
