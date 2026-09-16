'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import { revokeCourseAccess } from '@/lib/actions/enrollments'

export function RevokeCourseAccess({
  enrollmentId,
  courseTitle,
}: {
  enrollmentId: string
  courseTitle: string
}) {
  const [isPending, startTransition] = useTransition()

  function handleClick() {
    if (!confirm(`Revogar o acesso ao curso "${courseTitle}"?`)) return

    const formData = new FormData()
    formData.set('enrollmentId', enrollmentId)

    startTransition(async () => {
      const result = await revokeCourseAccess(formData)

      if (result.success) {
        toast.success(result.message)
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleClick}
      disabled={isPending}
      className="text-red-600 hover:text-red-700 hover:bg-red-50"
    >
      <Trash2 className="h-4 w-4" />
      {isPending ? 'Revogando...' : 'Revogar'}
    </Button>
  )
}
