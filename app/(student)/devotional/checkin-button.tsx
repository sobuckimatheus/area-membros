'use client'

import { useState, useTransition } from 'react'
import { Sprout, Check, Loader2, Flame } from 'lucide-react'
import { checkinDevotional } from '@/lib/actions/devotional'

export function CheckinButton({ initialStreak, initialDone }: { initialStreak: number; initialDone: boolean }) {
  const [streak, setStreak] = useState(initialStreak)
  const [done, setDone] = useState(initialDone)
  const [pending, startTransition] = useTransition()

  function handleClick() {
    if (done) return
    startTransition(async () => {
      const res = await checkinDevotional()
      setStreak(res.streak)
      setDone(true)
    })
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {streak > 0 && (
        <div className="flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-sm font-medium text-primary">
          <Flame className="h-4 w-4 text-accent" />
          {streak} {streak === 1 ? 'dia seguido' : 'dias seguidos'}
        </div>
      )}

      {done ? (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-sm font-medium text-primary">
          <Check className="h-5 w-5 text-accent" />
          Devocional feito hoje 🌷
        </div>
      ) : (
        <button
          onClick={handleClick}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90 disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sprout className="h-5 w-5" />}
          Fiz meu devocional hoje
        </button>
      )}
    </div>
  )
}
