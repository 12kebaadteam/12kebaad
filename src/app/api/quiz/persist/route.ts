import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { Prisma } from '@prisma/client'
import { authOptions, getAuthenticatedUser } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { sendTop3CareerMatchesEmail } from '@/lib/resend'
import {
  ensureRegisteredUserMetadata,
  linkAnonymousQuizToUser,
  normalizeNullablePrefs,
  normalizeNullableString,
  normalizeNullableStringArray,
  serializeMatchedCareers,
} from '@/lib/quizTracking'
import { isValidAnonId, RankedCareerMatch, WorkStylePreferences } from '@/lib/quizTypes'

interface PersistBody {
  stream?: string
  selectedSectors?: string[]
  selectedTags?: string[]
  workStylePreferences?: WorkStylePreferences
  recommendations?: RankedCareerMatch[]
  sendEmail?: boolean
  anonymousId?: string | null
  quizSessionId?: string | null
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const dbUser = await getAuthenticatedUser(session)

    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = (await req.json()) as PersistBody
    const stream = normalizeNullableString(body.stream) || 'Any'
    const selectedSectors = normalizeNullableStringArray(body.selectedSectors) || []
    const selectedTags = normalizeNullableStringArray(body.selectedTags) || []
    const workStylePrefs = normalizeNullablePrefs(body.workStylePreferences)
    const recommendations = Array.isArray(body.recommendations)
      ? body.recommendations.slice(0, 3)
      : []

    if (recommendations.length === 0) {
      return NextResponse.json({ error: 'No recommendations to persist' }, { status: 400 })
    }

    const regUser = await ensureRegisteredUserMetadata(dbUser.id)

    let linkedSessionId: string | null = body.quizSessionId || null
    if (isValidAnonId(body.anonymousId)) {
      const linkRes = await linkAnonymousQuizToUser(body.anonymousId, dbUser)
      if (linkRes.quizSessionId) {
        linkedSessionId = linkRes.quizSessionId
      }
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

    // 1b. Locate existing session (by quizSessionId or recent <= 6h)
    const top3Ids = validRecs.map((r) => r.careerId)
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000)

    let targetSession = linkedSessionId
      ? await prisma.quizSession.findFirst({
          where: { id: linkedSessionId, userId: dbUser.id },
          include: {
            results: { orderBy: { rank: 'asc' }, select: { careerId: true } },
          },
        })
      : null

    if (!targetSession) {
      targetSession = await prisma.quizSession.findFirst({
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
    }

    const existingTop3Ids = targetSession
      ? targetSession.results.slice(0, 3).map((r) => r.careerId)
      : []
    const isSameTop3 =
      Boolean(targetSession) &&
      existingTop3Ids.length === top3Ids.length &&
      top3Ids.every((id, idx) => existingTop3Ids[idx] === id)

    if (targetSession && isSameTop3 && targetSession.emailSentAt) {
      return NextResponse.json({
        success: true,
        quizSessionId: targetSession.id,
        emailSent: true,
        deduplicated: true,
      })
    }

    // 2. Persist UserPreference + QuizSession (update exact record if it exists, otherwise create)
    await prisma.userPreference.upsert({
      where: { userId: dbUser.id },
      update: {
        stream,
        interests: combinedInterests,
      },
      create: {
        userId: dbUser.id,
        stream,
        marks: null,
        interests: combinedInterests,
        educationLevel: 'Class 12',
      },
    })

    const matchedCareersJson = serializeMatchedCareers(validRecs)
    const quizSession = targetSession
      ? await prisma.quizSession.update({
          where: { id: targetSession.id },
          data: {
            userId: dbUser.id,
            authenticatedUserId: dbUser.id,
            displayId: regUser.displayId,
            anonymousId: null,
            userType: 'registered',
            isAnonymous: false,
            status: 'COMPLETED',
            currentStep: 3,
            stream,
            interests: combinedInterests,
            selectedSectors: selectedSectors.length > 0 ? selectedSectors : undefined,
            selectedTags: selectedTags.length > 0 ? selectedTags : undefined,
            ...(workStylePrefs
              ? { workStylePreferences: workStylePrefs as unknown as Prisma.InputJsonValue }
              : {}),
            ...(matchedCareersJson ? { matchedCareers: matchedCareersJson } : {}),
            completedAt: targetSession.completedAt || new Date(),
            ...(!isSameTop3
              ? {
                  results: {
                    deleteMany: {},
                    create: validRecs.map((r, idx) => ({
                      careerId: r.careerId,
                      matchScore: Math.round(r.matchScore || 90),
                      matchReason:
                        r.matchReasons?.join(' • ') || r.whyItFits || 'Strong profile match',
                      rank: idx + 1,
                    })),
                  },
                }
              : {}),
          },
        })
      : await prisma.quizSession.create({
          data: {
            userId: dbUser.id,
            authenticatedUserId: dbUser.id,
            displayId: regUser.displayId,
            anonymousId: null,
            userType: 'registered',
            isAnonymous: false,
            status: 'COMPLETED',
            currentStep: 3,
            stream,
            interests: combinedInterests,
            selectedSectors: selectedSectors.length > 0 ? selectedSectors : undefined,
            selectedTags: selectedTags.length > 0 ? selectedTags : undefined,
            ...(workStylePrefs
              ? { workStylePreferences: workStylePrefs as unknown as Prisma.InputJsonValue }
              : {}),
            ...(matchedCareersJson ? { matchedCareers: matchedCareersJson } : {}),
            completedAt: new Date(),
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
        if (emailResult.sent) {
          await prisma.quizSession
            .update({
              where: { id: quizSession.id },
              data: { emailSentAt: new Date() },
            })
            .catch(() => {})
        } else {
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
