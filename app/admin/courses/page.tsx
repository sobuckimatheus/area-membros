export const dynamic = 'force-dynamic'

import prisma from '@/lib/prisma'
import { getCurrentUser } from '@/lib/actions/auth'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { SortableCoursesList } from '@/components/admin/sortable-courses-list'
import Link from 'next/link'
import { Plus, BookOpen } from 'lucide-react'

export default async function AdminCoursesPage() {
  const user = await getCurrentUser()

  if (!user) return null

  const courses = await prisma.course.findMany({
    where: { tenantId: user.tenantId },
    include: {
      category: true,
      _count: {
        select: {
          enrollments: true,
          modules: true,
        },
      },
    },
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
  })

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Cursos</h1>
          <p className="text-slate-600 mt-2">
            Gerencie os cursos da plataforma
          </p>
        </div>
        <Link href="/admin/courses/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Novo Curso
          </Button>
        </Link>
      </div>

      {courses.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">
              Nenhum curso cadastrado
            </h3>
            <p className="text-slate-600 mb-6">
              Comece criando seu primeiro curso
            </p>
            <Link href="/admin/courses/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeiro Curso
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <SortableCoursesList
          courses={courses.map((course) => ({
            id: course.id,
            title: course.title,
            description: course.description,
            thumbnailUrl: course.thumbnailUrl,
            status: course.status,
            instructorName: course.instructorName,
            estimatedDuration: course.estimatedDuration,
            categoryName: course.category?.name ?? null,
            enrollmentCount: course._count.enrollments,
            moduleCount: course._count.modules,
          }))}
        />
      )}
    </div>
  )
}
