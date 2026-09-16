'use client'

import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, BookOpen, Users, Clock } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import Link from 'next/link'

type Course = {
  id: string
  title: string
  description: string | null
  thumbnailUrl: string | null
  status: string
  instructorName: string | null
  estimatedDuration: number | null
  categoryName: string | null
  enrollmentCount: number
  moduleCount: number
}

function SortableCourse({ course, index }: { course: Course; index: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: course.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <Card
        className={`overflow-hidden hover:shadow-lg transition-shadow flex flex-col h-full ${
          isDragging ? 'shadow-xl' : ''
        }`}
      >
        {/* Barra de reordenação — fora do Link para não conflitar com a navegação */}
        <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border-b border-slate-100">
          <button
            {...attributes}
            {...listeners}
            className="p-1 text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing touch-none"
            title="Arrastar para reordenar"
          >
            <GripVertical className="h-5 w-5" />
          </button>
          <span className="text-xs font-medium text-slate-500">
            POSIÇÃO {index + 1}
          </span>
        </div>

        <Link href={`/admin/courses/${course.id}`} className="flex flex-col flex-1">
          {course.thumbnailUrl && (
            <div className="w-full bg-slate-200">
              <img
                src={course.thumbnailUrl}
                alt={course.title}
                className="w-full h-auto object-contain"
              />
            </div>
          )}
          <CardContent className="p-6 flex-1 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span
                className={`px-2 py-1 text-xs rounded whitespace-nowrap ${
                  course.status === 'PUBLISHED'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}
              >
                {course.status === 'PUBLISHED' ? 'Publicado' : 'Rascunho'}
              </span>
              {course.categoryName && (
                <span className="text-xs text-slate-500">{course.categoryName}</span>
              )}
            </div>

            <div className="flex-1">
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                {course.title}
              </h3>

              {course.description && (
                <p className="text-sm text-slate-600 line-clamp-3">
                  {course.description}
                </p>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-3 text-sm text-slate-500 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4 flex-shrink-0" />
                <span>{course.enrollmentCount}</span>
              </div>
              <div className="flex items-center gap-1">
                <BookOpen className="h-4 w-4 flex-shrink-0" />
                <span>{course.moduleCount}</span>
              </div>
              {course.estimatedDuration && (
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4 flex-shrink-0" />
                  <span>{course.estimatedDuration}h</span>
                </div>
              )}
            </div>

            {course.instructorName && (
              <div className="text-xs text-slate-500 pt-3 border-t border-slate-100">
                <span className="font-medium">Instrutor:</span> {course.instructorName}
              </div>
            )}
          </CardContent>
        </Link>
      </Card>
    </div>
  )
}

export function SortableCoursesList({ courses }: { courses: Course[] }) {
  const [items, setItems] = useState(courses)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const previous = items
    const oldIndex = items.findIndex(c => c.id === active.id)
    const newIndex = items.findIndex(c => c.id === over.id)
    const newItems = arrayMove(items, oldIndex, newIndex)
    setItems(newItems)

    // Salvar nova ordem na API
    setSaving(true)
    setSaved(false)
    try {
      const response = await fetch('/api/admin/courses/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderedIds: newItems.map(c => c.id),
        }),
      })

      if (!response.ok) throw new Error('Falha ao salvar')

      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch {
      // Reverter em caso de erro
      setItems(previous)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      {(saving || saved) && (
        <div className={`mb-4 p-3 rounded-lg text-sm font-medium transition-all ${
          saved
            ? 'bg-green-50 text-green-700 border border-green-200'
            : 'bg-blue-50 text-blue-700 border border-blue-200'
        }`}>
          {saving ? '⏳ Salvando nova ordem...' : '✅ Ordem salva com sucesso!'}
        </div>
      )}

      <p className="text-sm text-slate-500 mb-4 flex items-center gap-2">
        <GripVertical className="h-4 w-4" />
        Arraste os cursos para definir a ordem em que aparecem para os alunos
      </p>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={items.map(c => c.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((course, index) => (
              <SortableCourse key={course.id} course={course} index={index} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  )
}
