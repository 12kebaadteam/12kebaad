import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions, getAuthenticatedUser } from '@/lib/auth'
import { upsertQuizSessionRecord } from '@/lib/quizTracking'
import { RankedCareerMatch, WorkStylePreferences } from '@/lib/quizTypes'

interface SessionRequestBody {
  anonymousId?: string | null
  quizSessionId?: string | null
  currentStep?: number | null
  stream?: string | null
  selectedSectors?: string[] | null
  selectedTags?: string[] | null
  workStylePreferences?: WorkStylePreferences | null
  matchedCareers?: RankedCareerMatch[] | null
  status?: 'IN_PROGRESS' | 'COMPLETED'
}

async function handleSessionUpsert(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const dbUser = await getAuthenticatedUser(session)

    let body: SessionRequestBody = {}
    try {
      body = (await req.json()) as SessionRequestBody
    } catch {
      body = {}
    }

    const result = await upsertQuizSessionRecord({
      authenticatedUserId: dbUser?.id || null,
      anonymousId: body.anonymousId ?? null,
      quizSessionId: body.quizSessionId ?? null,
      currentStep: body.currentStep ?? null,
      stream: body.stream ?? null,
      selectedSectors: body.selectedSectors ?? null,
      selectedTags: body.selectedTags ?? null,
      workStylePreferences: body.workStylePreferences ?? null,
      matchedCareers: body.matchedCareers ?? null,
      status: body.status === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS',
      hasStreamField: Object.prototype.hasOwnProperty.call(body, 'stream'),
      hasSectorsField: Object.prototype.hasOwnProperty.call(body, 'selectedSectors'),
      hasTagsField: Object.prototype.hasOwnProperty.call(body, 'selectedTags'),
      hasPrefsField: Object.prototype.hasOwnProperty.call(body, 'workStylePreferences'),
      hasMatchedField: Object.prototype.hasOwnProperty.call(body, 'matchedCareers'),
    })

    return NextResponse.json({
      success: true,
      quizSessionId: result.quizSession.id,
      anonymousId: result.anonymousId,
      displayId: result.displayId,
      userType: result.userType,
    })
  } catch (error) {
    console.error('Quiz Session Tracking Error:', error)
    return NextResponse.json(
      { error: 'Failed to track quiz session' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  return handleSessionUpsert(req)
}

export async function PATCH(req: NextRequest) {
  return handleSessionUpsert(req)
}
