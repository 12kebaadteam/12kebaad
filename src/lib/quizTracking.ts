import { Prisma } from '@prisma/client'
import prisma from '@/lib/prisma'
import {
  extractAnonSuffix,
  generateReadableId,
  isValidAnonId,
  RankedCareerMatch,
  WorkStylePreferences,
} from '@/lib/quizTypes'

export function normalizeNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function normalizeNullableStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  const cleaned = value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim())
    .filter(Boolean)
  return cleaned.length > 0 ? cleaned : null
}

export function normalizeNullablePrefs(value: unknown): WorkStylePreferences | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const entries = Object.entries(value as Record<string, unknown>).filter(
    ([, v]) => typeof v === 'string' && v.trim().length > 0
  )
  if (entries.length === 0) return null
  return Object.fromEntries(entries) as WorkStylePreferences
}

export function serializeMatchedCareers(
  recommendations: unknown
): Prisma.InputJsonValue | null {
  if (!Array.isArray(recommendations) || recommendations.length === 0) return null
  const compact = recommendations
    .slice(0, 3)
    .filter((r): r is RankedCareerMatch => Boolean(r && typeof r === 'object' && 'careerId' in r))
    .map((r, idx) => ({
      careerId: r.careerId,
      slug: r.slug || r.careerId,
      name: r.name,
      sector: r.sector,
      stream: r.stream,
      matchScore: typeof r.matchScore === 'number' ? Math.round(r.matchScore) : null,
      matchReasons: Array.isArray(r.matchReasons) ? r.matchReasons : null,
      rank: idx + 1,
    }))
  return compact.length > 0 ? (compact as unknown as Prisma.InputJsonValue) : null
}

export async function generateUniqueReadableId(
  prefix: 'ANON' | 'USER',
  preferredSuffix?: string
): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = generateReadableId(
      prefix,
      new Date(),
      attempt === 0 ? preferredSuffix : undefined
    )
    const [existingUser, existingSession] = await Promise.all([
      prisma.user.findUnique({ where: { displayId: candidate }, select: { id: true } }),
      prefix === 'ANON'
        ? prisma.quizSession.findFirst({
            where: { OR: [{ anonymousId: candidate }, { displayId: candidate }] },
            select: { id: true },
          })
        : Promise.resolve(null),
    ])
    if (!existingUser && !existingSession) {
      return candidate
    }
  }
  return generateReadableId(prefix)
}

export async function ensureRegisteredUserMetadata(
  userId: string,
  preferredSuffix?: string
): Promise<{ id: string; displayId: string; email: string | null; name: string | null; stream: string | null }> {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      displayId: true,
      userType: true,
      isAnonymous: true,
      email: true,
      name: true,
      stream: true,
    },
  })

  if (!existing) {
    throw new Error('User not found')
  }

  let displayId = existing.displayId
  if (!displayId || displayId.startsWith('ANON-')) {
    displayId = await generateUniqueReadableId('USER', preferredSuffix)
  }

  if (
    existing.displayId !== displayId ||
    existing.userType !== 'registered' ||
    existing.isAnonymous
  ) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        displayId,
        userType: 'registered',
        isAnonymous: false,
      },
      select: { id: true, displayId: true, email: true, name: true, stream: true },
    })
    return {
      ...updated,
      displayId: updated.displayId || displayId,
    }
  }

  return {
    id: existing.id,
    displayId,
    email: existing.email,
    name: existing.name,
    stream: existing.stream,
  }
}

export interface UpsertQuizSessionInput {
  authenticatedUserId?: string | null
  anonymousId?: string | null
  quizSessionId?: string | null
  currentStep?: number | null
  stream?: string | null
  selectedSectors?: string[] | null
  selectedTags?: string[] | null
  workStylePreferences?: WorkStylePreferences | null
  matchedCareers?: RankedCareerMatch[] | null
  status?: 'IN_PROGRESS' | 'COMPLETED'
  hasStreamField?: boolean
  hasSectorsField?: boolean
  hasTagsField?: boolean
  hasPrefsField?: boolean
  hasMatchedField?: boolean
}

export async function upsertQuizSessionRecord(input: UpsertQuizSessionInput) {
  const cleanStream = normalizeNullableString(input.stream)
  const cleanSectors = normalizeNullableStringArray(input.selectedSectors)
  const cleanTags = normalizeNullableStringArray(input.selectedTags)
  const cleanPrefs = normalizeNullablePrefs(input.workStylePreferences)
  const cleanMatched = serializeMatchedCareers(input.matchedCareers)
  const cleanStep =
    typeof input.currentStep === 'number' && Number.isFinite(input.currentStep)
      ? input.currentStep
      : null

  const combinedInterests = [
    ...new Set([...(cleanTags || []), ...(cleanSectors || [])]),
  ]

  // 1. Authenticated user flow
  if (input.authenticatedUserId) {
    const regUser = await ensureRegisteredUserMetadata(
      input.authenticatedUserId,
      extractAnonSuffix(input.anonymousId)
    )

    // If they also passed an anonymousId, upgrade it first so we preserve that exact record
    if (isValidAnonId(input.anonymousId)) {
      await linkAnonymousQuizToUser(input.anonymousId, {
        id: regUser.id,
        email: regUser.email,
        name: regUser.name,
      })
    }

    let targetSession = input.quizSessionId
      ? await prisma.quizSession.findFirst({
          where: { id: input.quizSessionId, userId: regUser.id },
        })
      : null

    if (!targetSession) {
      const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000)
      targetSession = await prisma.quizSession.findFirst({
        where: {
          userId: regUser.id,
          status: 'IN_PROGRESS',
          updatedAt: { gte: sixHoursAgo },
        },
        orderBy: { updatedAt: 'desc' },
      })
    }

    const updateData: Prisma.QuizSessionUncheckedUpdateInput = {
      userId: regUser.id,
      authenticatedUserId: regUser.id,
      displayId: regUser.displayId,
      userType: 'registered',
      isAnonymous: false,
      anonymousId: null,
      ...(cleanStep !== null ? { currentStep: cleanStep } : {}),
      ...(input.hasStreamField ? { stream: cleanStream } : cleanStream ? { stream: cleanStream } : {}),
      ...(input.hasSectorsField
        ? { selectedSectors: cleanSectors ?? Prisma.JsonNull }
        : cleanSectors
          ? { selectedSectors: cleanSectors }
          : {}),
      ...(input.hasTagsField
        ? { selectedTags: cleanTags ?? Prisma.JsonNull }
        : cleanTags
          ? { selectedTags: cleanTags }
          : {}),
      ...(input.hasPrefsField
        ? { workStylePreferences: (cleanPrefs as unknown as Prisma.InputJsonValue) ?? Prisma.JsonNull }
        : cleanPrefs
          ? { workStylePreferences: cleanPrefs as unknown as Prisma.InputJsonValue }
          : {}),
      ...(input.hasMatchedField
        ? { matchedCareers: cleanMatched ?? Prisma.JsonNull }
        : cleanMatched
          ? { matchedCareers: cleanMatched }
          : {}),
      ...(combinedInterests.length > 0 ? { interests: combinedInterests } : {}),
      ...(input.status === 'COMPLETED'
        ? { status: 'COMPLETED', completedAt: new Date() }
        : {}),
    }

    if (cleanStream && !regUser.stream) {
      await prisma.user.update({
        where: { id: regUser.id },
        data: { stream: cleanStream },
      })
    }

    if (targetSession) {
      const updated = await prisma.quizSession.update({
        where: { id: targetSession.id },
        data: updateData,
      })
      return {
        quizSession: updated,
        anonymousId: null,
        displayId: regUser.displayId,
        userType: 'registered' as const,
      }
    }

    const created = await prisma.quizSession.create({
      data: {
        userId: regUser.id,
        authenticatedUserId: regUser.id,
        displayId: regUser.displayId,
        anonymousId: null,
        userType: 'registered',
        isAnonymous: false,
        status: input.status || 'IN_PROGRESS',
        currentStep: cleanStep ?? 1,
        stream: cleanStream,
        interests: combinedInterests,
        selectedSectors: cleanSectors ?? Prisma.JsonNull,
        selectedTags: cleanTags ?? Prisma.JsonNull,
        workStylePreferences:
          (cleanPrefs as unknown as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        matchedCareers: cleanMatched ?? Prisma.JsonNull,
        completedAt: input.status === 'COMPLETED' ? new Date() : null,
      },
    })

    return {
      quizSession: created,
      anonymousId: null,
      displayId: regUser.displayId,
      userType: 'registered' as const,
    }
  }

  // 2. Anonymous user flow
  let anonId = isValidAnonId(input.anonymousId) ? input.anonymousId.trim() : null
  if (!anonId) {
    anonId = await generateUniqueReadableId('ANON')
  }

  let existingSession = await prisma.quizSession.findFirst({
    where: {
      OR: [
        ...(input.quizSessionId ? [{ id: input.quizSessionId }] : []),
        { anonymousId: anonId },
        { displayId: anonId, userType: 'anonymous' },
      ],
    },
    orderBy: { createdAt: 'desc' },
  })

  // If the matched session already got registered, don't overwrite it as anonymous; start a fresh ANON record
  if (existingSession && existingSession.userType === 'registered') {
    existingSession = null
    anonId = await generateUniqueReadableId('ANON')
  }

  let anonUser = existingSession?.userId
    ? await prisma.user.findUnique({ where: { id: existingSession.userId } })
    : await prisma.user.findUnique({ where: { displayId: anonId } })

  if (!anonUser) {
    try {
      anonUser = await prisma.user.create({
        data: {
          displayId: anonId,
          userType: 'anonymous',
          isAnonymous: true,
          name: null,
          email: null,
          mobile: null,
          state: null,
          stream: cleanStream,
        },
      })
    } catch {
      // Handle rare race collision on displayId
      anonUser = await prisma.user.findUnique({ where: { displayId: anonId } })
      if (!anonUser) {
        anonId = await generateUniqueReadableId('ANON')
        anonUser = await prisma.user.create({
          data: {
            displayId: anonId,
            userType: 'anonymous',
            isAnonymous: true,
            name: null,
            email: null,
            mobile: null,
            state: null,
            stream: cleanStream,
          },
        })
      }
    }
  } else if (cleanStream && anonUser.userType === 'anonymous') {
    await prisma.user.update({
      where: { id: anonUser.id },
      data: { stream: cleanStream },
    })
  }

  if (existingSession) {
    const updated = await prisma.quizSession.update({
      where: { id: existingSession.id },
      data: {
        userId: anonUser.id,
        anonymousId: anonId,
        displayId: anonId,
        userType: 'anonymous',
        isAnonymous: true,
        ...(cleanStep !== null ? { currentStep: cleanStep } : {}),
        ...(input.hasStreamField ? { stream: cleanStream } : cleanStream ? { stream: cleanStream } : {}),
        ...(input.hasSectorsField
          ? { selectedSectors: cleanSectors ?? Prisma.JsonNull }
          : cleanSectors
            ? { selectedSectors: cleanSectors }
            : {}),
        ...(input.hasTagsField
          ? { selectedTags: cleanTags ?? Prisma.JsonNull }
          : cleanTags
            ? { selectedTags: cleanTags }
            : {}),
        ...(input.hasPrefsField
          ? { workStylePreferences: (cleanPrefs as unknown as Prisma.InputJsonValue) ?? Prisma.JsonNull }
          : cleanPrefs
            ? { workStylePreferences: cleanPrefs as unknown as Prisma.InputJsonValue }
            : {}),
        ...(input.hasMatchedField
          ? { matchedCareers: cleanMatched ?? Prisma.JsonNull }
          : cleanMatched
            ? { matchedCareers: cleanMatched }
            : {}),
        ...(combinedInterests.length > 0 ? { interests: combinedInterests } : {}),
        ...(input.status === 'COMPLETED'
          ? { status: 'COMPLETED', completedAt: new Date() }
          : {}),
      },
    })

    return {
      quizSession: updated,
      anonymousId: anonId,
      displayId: anonId,
      userType: 'anonymous' as const,
    }
  }

  const created = await prisma.quizSession.create({
    data: {
      userId: anonUser.id,
      authenticatedUserId: null,
      anonymousId: anonId,
      displayId: anonId,
      userType: 'anonymous',
      isAnonymous: true,
      status: input.status || 'IN_PROGRESS',
      currentStep: cleanStep ?? 1,
      stream: cleanStream,
      interests: combinedInterests,
      selectedSectors: cleanSectors ?? Prisma.JsonNull,
      selectedTags: cleanTags ?? Prisma.JsonNull,
      workStylePreferences:
        (cleanPrefs as unknown as Prisma.InputJsonValue) ?? Prisma.JsonNull,
      matchedCareers: cleanMatched ?? Prisma.JsonNull,
      completedAt: input.status === 'COMPLETED' ? new Date() : null,
    },
  })

  return {
    quizSession: created,
    anonymousId: anonId,
    displayId: anonId,
    userType: 'anonymous' as const,
  }
}

export async function linkAnonymousQuizToUser(
  anonymousId: string,
  dbUser: { id: string; email?: string | null; name?: string | null }
): Promise<{
  linked: boolean
  quizSessionId: string | null
  displayId: string
  authenticatedUserId: string
}> {
  const trimmedAnonId = anonymousId.trim()
  const regUser = await ensureRegisteredUserMetadata(
    dbUser.id,
    extractAnonSuffix(trimmedAnonId)
  )

  if (!isValidAnonId(trimmedAnonId)) {
    return {
      linked: false,
      quizSessionId: null,
      displayId: regUser.displayId,
      authenticatedUserId: regUser.id,
    }
  }

  const anonUser = await prisma.user.findUnique({
    where: { displayId: trimmedAnonId },
    select: { id: true, userType: true, stream: true },
  })

  const candidateSessions = await prisma.quizSession.findMany({
    where: {
      OR: [
        { anonymousId: trimmedAnonId },
        { displayId: trimmedAnonId },
        ...(anonUser && anonUser.id !== regUser.id ? [{ userId: anonUser.id }] : []),
      ],
    },
    orderBy: { updatedAt: 'desc' },
  })

  let primarySessionId: string | null = null
  let recoveredStream: string | null = anonUser?.stream || null
  let recoveredInterests: string[] = []
  const sessionIdsToUpgrade: string[] = []

  for (const s of candidateSessions) {
    if (!primarySessionId) {
      primarySessionId = s.id
    }
    if (!recoveredStream && s.stream) {
      recoveredStream = s.stream
    }
    if (recoveredInterests.length === 0 && Array.isArray(s.interests) && s.interests.length > 0) {
      recoveredInterests = s.interests
    }
    sessionIdsToUpgrade.push(s.id)
  }

  return await prisma.$transaction(
    async (tx) => {
      if (sessionIdsToUpgrade.length > 0) {
        await tx.quizSession.updateMany({
          where: { id: { in: sessionIdsToUpgrade } },
          data: {
            userId: regUser.id,
            authenticatedUserId: regUser.id,
            anonymousId: null,
            displayId: regUser.displayId,
            userType: 'registered',
            isAnonymous: false,
          },
        })
      }

      if (recoveredStream && !regUser.stream) {
        await tx.user.update({
          where: { id: regUser.id },
          data: { stream: recoveredStream },
        })
      }

      if (recoveredStream || recoveredInterests.length > 0) {
        const existingPref = await tx.userPreference.findUnique({
          where: { userId: regUser.id },
          select: { id: true },
        })
        if (!existingPref) {
          await tx.userPreference.create({
            data: {
              userId: regUser.id,
              stream: recoveredStream,
              marks: null,
              interests: recoveredInterests,
              educationLevel: 'Class 12',
            },
          })
        }
      }

      // Remove the temporary anonymous User record once all sessions have been moved to regUser
      if (anonUser && anonUser.id !== regUser.id && anonUser.userType === 'anonymous') {
        await tx.user.deleteMany({ where: { id: anonUser.id } })
      }

      return {
        linked: candidateSessions.length > 0 || Boolean(anonUser),
        quizSessionId: primarySessionId,
        displayId: regUser.displayId,
        authenticatedUserId: regUser.id,
      }
    },
    { maxWait: 5000, timeout: 15000 }
  )
}
