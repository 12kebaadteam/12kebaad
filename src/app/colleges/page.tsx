import { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import CollegesClient from './CollegesClient'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = {
  title: 'Top Colleges in India 2026 | Fees, Placements & Rankings - 12kebaad',
  description:
    'Explore top colleges in India across Science, Commerce, and Arts. Filter instantly by state, stream, and rankings.',
  alternates: {
    canonical: 'https://12kebaad.in/colleges',
  },
  openGraph: {
    title: 'Top Colleges in India | 12kebaad',
    description: 'Compare top colleges in India by rankings, placements, and courses.',
    url: 'https://12kebaad.in/colleges',
  },
}

export default async function CollegesPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>
}) {
  const resolvedParams = await searchParams

  const [colleges, allStates] = await Promise.all([
    prisma.college.findMany({
      orderBy: { name: 'asc' },
      include: {
        courses: {
          include: {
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
    prisma.college.groupBy({ by: ['state'], orderBy: { state: 'asc' } }),
  ])

  const stateList = allStates
    .map((s) => s.state)
    .filter((s): s is string => !!s && s !== 'Unknown')

  return (
    <CollegesClient
      colleges={colleges}
      stateList={stateList}
      initialState={resolvedParams.state || ''}
    />
  )
}
