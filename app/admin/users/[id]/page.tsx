export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'
import { getCurrentUser } from '@/lib/actions/auth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { GrantCourseAccess } from '@/components/admin/grant-course-access'
import { RevokeCourseAccess } from '@/components/admin/revoke-course-access'
import { ArrowLeft, BookOpen, Mail, Calendar } from 'lucide-react'

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-700',
  EXPIRED: 'bg-yellow-100 text-yellow-700',
  REVOKED: 'bg-red-100 text-red-700',
  SUSPENDED: 'bg-slate-100 text-slate-700',
}

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const admin = await getCurrentUser()

  if (!admin) return null

  const { id } = await params

  const student = await prisma.user.findFirst({
    where: { id, tenantId: admin.tenantId },
    include: {
      enrollments: {
        include: {
          course: { select: { id: true, title: true, status: true } },
        },
        orderBy: { enrolledAt: 'desc' },
      },
    },
  })

  if (!student) notFound()

  const courses = await prisma.course.findMany({
    where: { tenantId: admin.tenantId },
    select: { id: true, title: true, status: true },
    orderBy: { title: 'asc' },
  })

  const activeCourseIds = new Set(
    student.enrollments
      .filter((e) => e.status === 'ACTIVE')
      .map((e) => e.courseId)
  )

  const courseOptions = courses.map((course) => ({
    ...course,
    enrolled: activeCourseIds.has(course.id),
  }))

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para usuários
        </Link>

        <h1 className="text-3xl font-bold text-slate-900">{student.name}</h1>
        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 mt-2">
          <span className="flex items-center gap-1">
            <Mail className="h-3 w-3" />
            {student.email}
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            Desde {new Date(student.createdAt).toLocaleDateString('pt-BR')}
          </span>
          <span className="px-2 py-0.5 text-xs rounded bg-slate-100 text-slate-700">
            {student.role}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Cursos do usuário */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Cursos do usuário
            </CardTitle>
          </CardHeader>
          <CardContent>
            {student.enrollments.length === 0 ? (
              <p className="text-sm text-slate-600 py-4 text-center">
                Este usuário ainda não tem nenhum curso.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {student.enrollments.map((enrollment) => (
                  <div
                    key={enrollment.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {enrollment.course.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1">
                        <span
                          className={`px-2 py-0.5 rounded ${
                            STATUS_STYLES[enrollment.status] ??
                            'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {enrollment.status}
                        </span>
                        <span>{Number(enrollment.progress).toFixed(0)}% concluído</span>
                        {enrollment.source && <span>via {enrollment.source}</span>}
                        {enrollment.expiresAt && (
                          <span>
                            expira em{' '}
                            {new Date(enrollment.expiresAt).toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </div>
                    </div>

                    {enrollment.status === 'ACTIVE' && (
                      <RevokeCourseAccess
                        enrollmentId={enrollment.id}
                        courseTitle={enrollment.course.title}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Liberar novo curso */}
        <Card>
          <CardHeader>
            <CardTitle>Liberar curso</CardTitle>
          </CardHeader>
          <CardContent>
            <GrantCourseAccess userId={student.id} courses={courseOptions} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
