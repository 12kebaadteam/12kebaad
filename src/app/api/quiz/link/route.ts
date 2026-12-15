import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions, getAuthenticatedUser } from '@/lib/auth'
import { linkAnonymousQuizToUser } from '@/lib/quizTracking'
import { isValidAnonId } from '@/lib/quizTypes'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const dbUser = await getAuthenticatedUser(session)

    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = (await req.json().catch(() => ({}))) as {
      anonymousId?: string | null
    }

    if (!isValidAnonId(body.anonymousId)) {
      return NextResponse.json({
        success: true,
        linked: false,
        quizSessionId: null,
      })
    }

    const result = await linkAnonymousQuizToUser(body.anonymousId, dbUser)

    return NextResponse.json({
      success: true,
      ...result,
    })
  } catch (error) {
    console.error('Quiz Link Error:', error)
    return NextResponse.json(
      { error: 'Failed to link anonymous quiz session' },
      { status: 500 }
    )
  }
}
