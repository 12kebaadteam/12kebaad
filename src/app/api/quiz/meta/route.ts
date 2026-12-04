import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const careers = await prisma.career.findMany({
      select: {
        sector: true,
        interestTags: true,
      },
    })

    const sectorCounts = new Map<string, number>()
    const sectorTagFreq = new Map<string, Map<string, number>>()

    for (const c of careers) {
      const sector = c.sector || 'Other'
      sectorCounts.set(sector, (sectorCounts.get(sector) || 0) + 1)

      if (!sectorTagFreq.has(sector)) {
        sectorTagFreq.set(sector, new Map())
      }
      const freqMap = sectorTagFreq.get(sector)!
      for (const tag of c.interestTags || []) {
        const cleanTag = tag.trim()
        if (!cleanTag) continue
        freqMap.set(cleanTag, (freqMap.get(cleanTag) || 0) + 1)
      }
    }

    // Order sectors cleanly: major domains first, 'Other' last
    const preferredOrder = [
      'Technology',
      'Engineering',
      'Science',
      'Healthcare',
      'Finance',
      'Creative',
      'Media',
      'Education',
      'Government',
      'Agriculture',
      'Sports',
      'Other',
    ]

    const sectors = [...sectorCounts.entries()]
      .sort((a, b) => {
        const idxA = preferredOrder.indexOf(a[0])
        const idxB = preferredOrder.indexOf(b[0])
        if (idxA !== -1 && idxB !== -1) return idxA - idxB
        if (idxA !== -1) return -1
        if (idxB !== -1) return 1
        return a[0].localeCompare(b[0])
      })
      .map(([name, count]) => ({ name, count }))

    // Convert tag frequency maps into ordered arrays of { tag, count }
    const sectorTags: Record<string, { tag: string; count: number }[]> = {}
    for (const [sector, freqMap] of sectorTagFreq.entries()) {
      sectorTags[sector] = [...freqMap.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([tag, count]) => ({ tag, count }))
    }

    return NextResponse.json({ sectors, sectorTags })
  } catch (error) {
    console.error('Quiz Meta API Error:', error)
    return NextResponse.json({ error: 'Failed to load quiz metadata' }, { status: 500 })
  }
}
