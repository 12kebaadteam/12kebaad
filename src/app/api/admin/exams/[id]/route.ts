import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { revalidatePath } from 'next/cache'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'

async function requireAdmin() {
  const session = await getServerSession(authOptions)
  if (!session || (session as { user?: { role?: string } }).user?.role !== 'admin') {
    return null
  }
  return session
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await req.json()
    const name = String(body.name || '').trim()
    const fullForm = String(body.fullForm || '').trim()
    const suitability = String(body.suitability || '').trim()
    const eligibility = String(body.eligibility || '').trim()
    const extraRemarks = body.extraRemarks ? String(body.extraRemarks).trim() : null
    const typicalExamMonth = body.typicalExamMonth ? String(body.typicalExamMonth).trim() : null
    const officialPortalUrl = body.officialPortalUrl ? String(body.officialPortalUrl).trim() : null

    if (!name || !fullForm || !suitability || !eligibility) {
      return NextResponse.json(
        { error: 'Name, Full Form, Suitability, and Eligibility are required.' },
        { status: 400 }
      )
    }

    const updated = await prisma.entranceTest.update({
      where: { id },
      data: {
        name,
        fullForm,
        suitability,
        eligibility,
        extraRemarks: extraRemarks || null,
        typicalExamMonth: typicalExamMonth || null,
        officialPortalUrl: officialPortalUrl || null,
      },
    })

    revalidatePath('/exams')
    revalidatePath('/admin/exams')

    return NextResponse.json(updated)
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update entrance exam'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    await prisma.entranceTest.delete({ where: { id } })

    revalidatePath('/exams')
    revalidatePath('/admin/exams')

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete entrance exam'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
