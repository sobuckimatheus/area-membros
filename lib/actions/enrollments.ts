'use server'

import { revalidatePath } from 'next/cache'
import prisma from '@/lib/prisma'
import { getCurrentUser } from '@/lib/actions/auth'

type ActionResult = { success: boolean; message: string }

async function requireAdmin() {
  const admin = await getCurrentUser()

  if (!admin || admin.role !== 'ADMIN') {
    throw new Error('Unauthorized')
  }

  return admin
}

/**
 * Concede acesso manual de um curso específico a um usuário.
 * Se já existir matrícula (mesmo REVOKED/EXPIRED), ela é reativada.
 */
export async function grantCourseAccess(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin()

  const userId = formData.get('userId') as string
  const courseId = formData.get('courseId') as string
  const accessDaysRaw = formData.get('accessDays') as string | null

  if (!userId || !courseId) {
    return { success: false, message: 'Selecione um curso para liberar o acesso.' }
  }

  // Garantir que usuário e curso pertencem ao mesmo tenant do admin
  const [student, course] = await Promise.all([
    prisma.user.findFirst({
      where: { id: userId, tenantId: admin.tenantId },
      select: { id: true },
    }),
    prisma.course.findFirst({
      where: { id: courseId, tenantId: admin.tenantId },
      select: { id: true, title: true },
    }),
  ])

  if (!student) {
    return { success: false, message: 'Usuário não encontrado.' }
  }

  if (!course) {
    return { success: false, message: 'Curso não encontrado.' }
  }

  const accessDays = accessDaysRaw ? parseInt(accessDaysRaw, 10) : NaN
  const expiresAt =
    Number.isFinite(accessDays) && accessDays > 0
      ? new Date(Date.now() + accessDays * 24 * 60 * 60 * 1000)
      : null

  const existing = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: student.id, courseId: course.id } },
    select: { id: true, status: true },
  })

  if (existing) {
    if (existing.status === 'ACTIVE' && !expiresAt) {
      return {
        success: false,
        message: `O usuário já tem acesso ativo a "${course.title}".`,
      }
    }

    await prisma.enrollment.update({
      where: { id: existing.id },
      data: {
        status: 'ACTIVE',
        expiresAt,
        source: 'manual',
        sourceId: admin.id,
      },
    })

    revalidatePath(`/admin/users/${student.id}`)
    revalidatePath('/admin/users')

    return { success: true, message: `Acesso a "${course.title}" reativado.` }
  }

  await prisma.enrollment.create({
    data: {
      tenantId: admin.tenantId,
      userId: student.id,
      courseId: course.id,
      status: 'ACTIVE',
      progress: 0,
      enrolledAt: new Date(),
      expiresAt,
      source: 'manual',
      sourceId: admin.id,
    },
  })

  revalidatePath(`/admin/users/${student.id}`)
  revalidatePath('/admin/users')

  return { success: true, message: `Acesso a "${course.title}" liberado.` }
}

/**
 * Revoga o acesso de um usuário a um curso (mantém histórico/progresso).
 */
export async function revokeCourseAccess(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin()

  const enrollmentId = formData.get('enrollmentId') as string

  if (!enrollmentId) {
    return { success: false, message: 'Matrícula inválida.' }
  }

  const enrollment = await prisma.enrollment.findFirst({
    where: { id: enrollmentId, tenantId: admin.tenantId },
    select: { id: true, userId: true, course: { select: { title: true } } },
  })

  if (!enrollment) {
    return { success: false, message: 'Matrícula não encontrada.' }
  }

  await prisma.enrollment.update({
    where: { id: enrollment.id },
    data: { status: 'REVOKED' },
  })

  revalidatePath(`/admin/users/${enrollment.userId}`)
  revalidatePath('/admin/users')

  return { success: true, message: `Acesso a "${enrollment.course.title}" revogado.` }
}
