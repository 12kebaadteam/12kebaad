import { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import ExamsClient from './ExamsClient'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = {
  title: 'Entrance Exams After 12th in India | Complete Guide - 12kebaad',
  description:
    'Browse all major entrance exams after Class 12 — CUET UG, JEE Main, NEET UG, CLAT, BITSAT, and more. Filter by UG, Professional, or PG level and stream.',
  alternates: {
    canonical: 'https://12kebaad.in/exams',
  },
  openGraph: {
    title: 'Entrance Exams After 12th | 12kebaad',
    description:
      'Comprehensive directory of UG, Professional, and PG entrance exams for Indian students.',
    url: 'https://12kebaad.in/exams',
    type: 'website',
  },
}

export default async function ExamsPage() {
  const tests = await prisma.entranceTest.findMany({
    orderBy: { name: 'asc' },
  })

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Entrance Exams After 12th in India',
    description:
      'Directory of major Indian UG, Professional, and PG entrance examinations with eligibility and target courses.',
    url: 'https://12kebaad.in/exams',
    isPartOf: {
      '@type': 'WebSite',
      name: '12kebaad',
      url: 'https://12kebaad.in',
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ExamsClient tests={tests} />
    </>
  )
}
