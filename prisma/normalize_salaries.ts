import { PrismaClient } from '@prisma/client'
import {
  computeTypicalMidCareerLPA,
  isExecutiveOrLeadershipRole,
  roundToOneDecimal,
} from '../src/lib/formatters'

function buildSafeDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL
  if (!raw) return undefined
  if (raw.includes('-pooler') && !raw.includes('pgbouncer=true')) {
    const sep = raw.includes('?') ? '&' : '?'
    return `${raw}${sep}pgbouncer=true`
  }
  return raw
}

const dbUrl = buildSafeDatabaseUrl()
const prisma = new PrismaClient(dbUrl ? { datasources: { db: { url: dbUrl } } } : undefined)

function normalizeCareerMin(rawMin: number): number {
  let minVal = rawMin

  if (minVal >= 10000) {
    minVal = minVal / 100000
  } else if (minVal > 0 && minVal < 1) {
    const scaled = minVal < 0.05 ? minVal * 1000 : minVal * 100
    minVal = Math.min(12, Math.max(3, scaled))
  }

  if (!Number.isFinite(minVal) || minVal < 2.5) {
    return 2.5
  }

  if (minVal > 18) {
    if (minVal >= 40) return 15
    if (minVal >= 25) return 12
    return 10
  }

  return roundToOneDecimal(minVal)
}

function normalizeCareerMax(rawMax: number, normalizedMin: number, careerName: string): number {
  let maxVal = rawMax

  if (maxVal >= 10000) {
    maxVal = maxVal / 100000
  } else if (maxVal > 0 && maxVal < 1) {
    const scaled = maxVal < 0.05 ? maxVal * 1000 : maxVal * 100
    maxVal = Math.min(12, Math.max(6, scaled))
  }

  const ceiling = isExecutiveOrLeadershipRole(careerName) ? 60 : 45
  if (!Number.isFinite(maxVal) || maxVal <= 0) {
    maxVal = normalizedMin + 6
  }

  if (maxVal > ceiling) {
    maxVal = ceiling
  }

  if (maxVal < normalizedMin + 4) {
    maxVal = Math.min(ceiling, normalizedMin + 4)
  }

  return roundToOneDecimal(maxVal)
}

function normalizeCollegePlacement(rawPlacement: number): number {
  let val = rawPlacement

  if (!Number.isFinite(val) || val <= 0) {
    return 0
  }

  if (val >= 10000) {
    val = val / 100000
  }

  if (val > 45) {
    val = 45
  }

  return roundToOneDecimal(val)
}

async function runInBatches<T>(items: T[], batchSize: number, fn: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += batchSize) {
    await Promise.all(items.slice(i, i + batchSize).map(fn))
  }
}

async function main() {
  console.log('Starting salary & placement normalization against Neon database...')

  // Clear any stale prepared statement plans if running through a connection pooler
  try {
    await prisma.$executeRawUnsafe('DEALLOCATE ALL')
  } catch {
    // Ignore if pooler disables prepared statements
  }

  // 1. Normalize Colleges (College.placements)
  const colleges = await prisma.college.findMany({
    select: { id: true, name: true, placements: true },
  })

  const collegeUpdates: { id: string; name: string; prev: number; next: number }[] = []
  for (const college of colleges) {
    const nextPlacement = normalizeCollegePlacement(college.placements)
    if (nextPlacement !== college.placements) {
      collegeUpdates.push({
        id: college.id,
        name: college.name,
        prev: college.placements,
        next: nextPlacement,
      })
    }
  }

  await runInBatches(collegeUpdates, 20, async (u) => {
    await prisma.college.update({
      where: { id: u.id },
      data: { placements: u.next },
    })
  })

  const collegesCleaned = collegeUpdates.length
  const collegeSamples = collegeUpdates
    .slice(0, 8)
    .map((u) => `  - ${u.name}: ${u.prev} -> ${u.next} LPA`)

  // 2. Normalize Careers (Career.salaryRangeMin, salaryRangeMax, avg_salary_lpa)
  const careers = await prisma.career.findMany({
    select: {
      id: true,
      name: true,
      salaryRangeMin: true,
      salaryRangeMax: true,
      avg_salary_lpa: true,
    },
  })

  const careerUpdates: {
    id: string
    name: string
    prevMin: number
    prevMax: number
    prevAvg: number | null
    nextMin: number
    nextMax: number
    nextAvg: number
  }[] = []

  for (const career of careers) {
    const nextMin = normalizeCareerMin(career.salaryRangeMin)
    const nextMax = normalizeCareerMax(career.salaryRangeMax, nextMin, career.name)
    const nextAvg = computeTypicalMidCareerLPA(nextMin, nextMax)

    if (
      nextMin !== career.salaryRangeMin ||
      nextMax !== career.salaryRangeMax ||
      nextAvg !== career.avg_salary_lpa
    ) {
      careerUpdates.push({
        id: career.id,
        name: career.name,
        prevMin: career.salaryRangeMin,
        prevMax: career.salaryRangeMax,
        prevAvg: career.avg_salary_lpa,
        nextMin,
        nextMax,
        nextAvg,
      })
    }
  }

  await runInBatches(careerUpdates, 20, async (u) => {
    await prisma.career.update({
      where: { id: u.id },
      data: {
        salaryRangeMin: u.nextMin,
        salaryRangeMax: u.nextMax,
        avg_salary_lpa: u.nextAvg,
      },
    })
  })

  const careersCleaned = careerUpdates.length
  const careerSamples = careerUpdates
    .slice(0, 10)
    .map(
      (u) =>
        `  - ${u.name}: [${u.prevMin}, ${u.prevMax}, avg=${u.prevAvg}] -> [${u.nextMin}, ${u.nextMax}, avg=${u.nextAvg}] LPA`
    )

  console.log('\n=== Normalization Summary ===')
  console.log(`Colleges inspected: ${colleges.length} | Cleaned: ${collegesCleaned}`)
  if (collegeSamples.length > 0) {
    console.log('Sample College updates:')
    collegeSamples.forEach((s) => console.log(s))
  }

  console.log(`\nCareers (Course) inspected: ${careers.length} | Cleaned: ${careersCleaned}`)
  if (careerSamples.length > 0) {
    console.log('Sample Career updates:')
    careerSamples.forEach((s) => console.log(s))
  }
}

main()
  .catch((err) => {
    console.error('Normalization failed:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
