import AdminLayout from '@/components/AdminLayout'
import prisma from '@/lib/prisma'
import AdminExamsClient from './AdminExamsClient'

export const dynamic = 'force-dynamic'

export default async function AdminExamsPage() {
  const exams = await prisma.entranceTest.findMany({
    orderBy: { name: 'asc' },
  })

  return (
    <AdminLayout>
      <AdminExamsClient initialExams={exams} />
    </AdminLayout>
  )
}
