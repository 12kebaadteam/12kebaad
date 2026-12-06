import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions, getAuthenticatedUser } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { sendTop3CareerMatchesEmail } from '@/lib/resend'
import { RankedCareerMatch } from '@/lib/quizTypes'

interface PersistBody {
  stream?: string
  selectedSectors?: string[]
  selectedTags?: string[]
  recommendations?: RankedCareerMatch[]
  sendEmail?: boolean
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const dbUser = await getAuthenticatedUser(session)

    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = (await req.json()) as PersistBody
    const stream = body.stream || 'Any'
    const selectedSectors = Array.isArray(body.selectedSectors) ? body.selectedSectors : []
    const selectedTags = Array.isArray(body.selectedTags) ? body.selectedTags : []
    const recommendations = Array.isArray(body.recommendations)
      ? body.recommendations.slice(0, 3)
      : []

    if (recommendations.length === 0) {
      return NextResponse.json({ error: 'No recommendations to persist' }, { status: 400 })
    }

    const combinedInterests = [...new Set([...selectedTags, ...selectedSectors])]

    // 1. Validate career IDs exist in DB before creating foreign keys
    const validCareers = await prisma.career.findMany({
      where: { id: { in: recommendations.map((r) => r.careerId) } },
      select: {
        id: true,
        slug: true,
        name: true,
        sector: true,
        stream: true,
        salaryRangeMin: true,
        salaryRangeMax: true,
        avg_salary_lpa: true,
        topColleges: true,
      },
    })
    const validMap = new Map(validCareers.map((c) => [c.id, c]))
    const validRecs = recommendations.filter((r) => validMap.has(r.careerId))

    if (validRecs.length === 0) {
      return NextResponse.json({ error: 'No valid careers found' }, { status: 400 })
    }

    // 1b. Server-side deduplication: skip if user's most recent QuizSession (<= 6h ago) has identical Top 3 career IDs
    const top3Ids = validRecs.map((r) => r.careerId)
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000)
    const recentSession = await prisma.quizSession.findFirst({
      where: {
        userId: dbUser.id,
        createdAt: { gte: sixHoursAgo },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        results: {
          orderBy: { rank: 'asc' },
          select: { careerId: true },
        },
      },
    })

    if (recentSession) {
      const existingTop3Ids = recentSession.results.slice(0, 3).map((r) => r.careerId)
      const isSameTop3 =
        existingTop3Ids.length === top3Ids.length &&
        top3Ids.every((id, idx) => existingTop3Ids[idx] === id)

      if (isSameTop3) {
        return NextResponse.json({
          success: true,
          quizSessionId: recentSession.id,
          emailSent: true,
          deduplicated: true,
        })
      }
    }

    // 2. Persist UserPreference + QuizSession + QuizResults
    await prisma.userPreference.upsert({
      where: { userId: dbUser.id },
      update: {
        stream,
        interests: combinedInterests,
      },
      create: {
        userId: dbUser.id,
        stream,
        marks: 0,
        interests: combinedInterests,
        educationLevel: 'Class 12',
      },
    })

    const quizSession = await prisma.quizSession.create({
      data: {
        userId: dbUser.id,
        stream,
        interests: combinedInterests,
        results: {
          create: validRecs.map((r, idx) => ({
            careerId: r.careerId,
            matchScore: Math.round(r.matchScore || 90),
            matchReason:
              r.matchReasons?.join(' • ') || r.whyItFits || 'Strong profile match',
            rank: idx + 1,
          })),
        },
      },
    })

    // 3. Send Top 3 Career Matches summary email via Resend if requested (non-blocking)
    let emailSent = false
    let errorCode: 'RESEND_LIMIT_REACHED' | 'EMAIL_FAILED' | undefined

    if (body.sendEmail !== false && dbUser.email) {
      const emailPayload = validRecs.map((r) => {
        const dbCareer = validMap.get(r.careerId)!
        return {
          name: dbCareer.name,
          slug: dbCareer.slug || dbCareer.id,
          sector: dbCareer.sector,
          stream: dbCareer.stream,
          matchScore: Math.round(r.matchScore || 90),
          matchReasons: r.matchReasons || (r.whyItFits ? [r.whyItFits] : []),
          salaryRangeMin: dbCareer.salaryRangeMin,
          salaryRangeMax: dbCareer.salaryRangeMax,
          avg_salary_lpa: dbCareer.avg_salary_lpa,
          topColleges: dbCareer.topColleges,
        }
      })

      try {
        const dateBucket = new Date().toISOString().slice(0, 13)
        const idempotencyKey = `${dbUser.id}-${top3Ids.join('-')}-${dateBucket}`
        const emailResult = await sendTop3CareerMatchesEmail(
          dbUser.email,
          dbUser.name || 'Student',
          emailPayload,
          idempotencyKey
        )
        emailSent = emailResult.sent
        if (!emailResult.sent) {
          errorCode = emailResult.errorCode || 'EMAIL_FAILED'
        }
      } catch (emailErr) {
        console.error('Non-blocking Resend error in /api/quiz/persist:', emailErr)
        emailSent = false
        errorCode = 'EMAIL_FAILED'
      }
    }

    return NextResponse.json({
      success: true,
      quizSessionId: quizSession.id,
      emailSent,
      ...(errorCode ? { errorCode } : {}),
    })
  } catch (error) {
    console.error('Quiz Persist Error:', error)
    return NextResponse.json({ error: 'Failed to save quiz results' }, { status: 500 })
  }
}
