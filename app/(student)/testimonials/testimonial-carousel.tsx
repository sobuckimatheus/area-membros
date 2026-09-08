'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, Trash2, Quote } from 'lucide-react'
import { deleteTestimonial } from '@/lib/actions/testimonials'
import type { TestimonialItem } from './page'

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function Avatar({ name, url }: { name: string; url: string | null }) {
  if (url) return <img src={url} alt={name} className="h-9 w-9 rounded-full object-cover" />
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sidebar text-sm font-medium text-sidebar-foreground">
      {name.charAt(0).toUpperCase()}
    </div>
  )
}

function Card({ item, canModerate, onDeleted }: { item: TestimonialItem; canModerate: boolean; onDeleted: (id: string) => void }) {
  const [deleting, setDeleting] = useState(false)
  async function handleDelete() {
    if (!confirm('Excluir este depoimento?')) return
    setDeleting(true)
    try { await deleteTestimonial(item.id); onDeleted(item.id) } catch { setDeleting(false) }
  }
  return (
    <div className="group relative flex w-[280px] shrink-0 snap-start flex-col rounded-2xl border border-border bg-card p-5 md:w-[320px]">
      {(item.mine || canModerate) && (
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="absolute right-2 top-2 rounded-full p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-destructive group-hover:opacity-100"
          aria-label="Excluir depoimento"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}

      {item.mediaType === 'VIDEO' && item.mediaUrl && (
        <video src={item.mediaUrl} controls className="mb-3 max-h-64 w-full rounded-lg bg-black" />
      )}
      {item.mediaType === 'AUDIO' && item.mediaUrl && (
        <audio src={item.mediaUrl} controls className="mb-3 w-full" />
      )}
      {item.imageUrl && (
        <img src={item.imageUrl} alt="" className="mb-3 max-h-64 w-full rounded-lg object-cover" />
      )}

      {item.content && (
        <div className="flex-1">
          <Quote className="mb-1 h-5 w-5 text-accent/60" />
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground">{item.content}</p>
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
        <Avatar name={item.author.name} url={item.author.avatarUrl} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-card-foreground">{item.author.name}</p>
          <p className="text-xs text-muted-foreground">{dateLabel(item.createdAt)}</p>
        </div>
      </div>
    </div>
  )
}

export function TestimonialCarousel({ items, canModerate }: { items: TestimonialItem[]; canModerate: boolean }) {
  const [list, setList] = useState(items)
  const scroller = useRef<HTMLDivElement>(null)

  function scroll(dir: number) {
    scroller.current?.scrollBy({ left: dir * 340, behavior: 'smooth' })
  }

  if (list.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center text-muted-foreground">
        Ainda não há depoimentos. Seja a primeira a compartilhar a sua história. 🌷
      </div>
    )
  }

  return (
    <div className="relative">
      <div className="mb-2 flex justify-end gap-2">
        <button onClick={() => scroll(-1)} className="rounded-full border border-border bg-card p-2 text-primary hover:bg-muted" aria-label="Anterior">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button onClick={() => scroll(1)} className="rounded-full border border-border bg-card p-2 text-primary hover:bg-muted" aria-label="Próximo">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div ref={scroller} className="flex snap-x snap-mandatory gap-4 overflow-x-auto scrollbar-hide pb-2">
        {list.map((item) => (
          <Card key={item.id} item={item} canModerate={canModerate} onDeleted={(id) => setList((l) => l.filter((x) => x.id !== id))} />
        ))}
      </div>
    </div>
  )
}
