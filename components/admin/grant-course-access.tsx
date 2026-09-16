'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Search } from 'lucide-react'
import { grantCourseAccess } from '@/lib/actions/enrollments'

type CourseOption = {
  id: string
  title: string
  status: string
  enrolled: boolean
}

export function GrantCourseAccess({
  userId,
  courses,
}: {
  userId: string
  courses: CourseOption[]
}) {
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [accessDays, setAccessDays] = useState('')
  const [isPending, startTransition] = useTransition()

  const term = search.trim().toLowerCase()
  const filtered = term
    ? courses.filter((c) => c.title.toLowerCase().includes(term))
    : courses

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedId) {
      toast.error('Selecione um curso.')
      return
    }

    const formData = new FormData()
    formData.set('userId', userId)
    formData.set('courseId', selectedId)
    if (accessDays) formData.set('accessDays', accessDays)

    startTransition(async () => {
      const result = await grantCourseAccess(formData)

      if (result.success) {
        toast.success(result.message)
        setSelectedId('')
        setAccessDays('')
        setSearch('')
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="course-search">Buscar curso</Label>
        <div className="relative mt-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            id="course-search"
            placeholder="Digite o nome do curso..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <p className="p-4 text-sm text-slate-500 text-center">
            Nenhum curso encontrado.
          </p>
        ) : (
          filtered.map((course) => (
            <label
              key={course.id}
              className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${
                selectedId === course.id ? 'bg-slate-100' : 'hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name="courseId"
                value={course.id}
                checked={selectedId === course.id}
                onChange={() => setSelectedId(course.id)}
                className="h-4 w-4 accent-slate-900"
              />
              <span className="flex-1 text-sm text-slate-900">{course.title}</span>
              {course.enrolled && (
                <span className="px-2 py-0.5 text-xs rounded bg-blue-100 text-blue-700">
                  já matriculado
                </span>
              )}
              {course.status !== 'PUBLISHED' && (
                <span className="px-2 py-0.5 text-xs rounded bg-slate-100 text-slate-600">
                  {course.status}
                </span>
              )}
            </label>
          ))
        )}
      </div>

      <div>
        <Label htmlFor="accessDays">Dias de acesso (opcional)</Label>
        <Input
          id="accessDays"
          type="number"
          min="1"
          placeholder="Deixe em branco para acesso vitalício"
          value={accessDays}
          onChange={(e) => setAccessDays(e.target.value)}
          className="mt-1"
        />
        <p className="text-xs text-slate-500 mt-1">
          Se preenchido, o acesso expira depois desse período.
        </p>
      </div>

      <Button type="submit" disabled={isPending || !selectedId}>
        <Plus className="h-4 w-4" />
        {isPending ? 'Liberando...' : 'Liberar acesso'}
      </Button>
    </form>
  )
}
