import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { toExamSlug } from '@/lib/examUtils'

export default async function EntranceTestRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const test = await prisma.entranceTest.findUnique({ where: { id } })
  if (test) {
    redirect(`/exams/${toExamSlug(test.name) || test.id}`)
  }
  redirect(`/exams/${id}`)
}
