'use client'

import { useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Loader2, Check } from 'lucide-react'

/**
 * Botao de salvar que confirma o resultado.
 *
 * Server action sem redirect nao muda nada visivel na tela, entao o admin
 * nao sabe se salvou. Aqui o proprio botao vira "Salvando..." e depois
 * "Salvo!", com um toast — sem depender de cookie.
 */
export function SaveButton({
  label = 'Salvar Alterações',
  successMessage = 'Alterações salvas com sucesso!',
  size,
  variant,
}: {
  label?: string
  successMessage?: string
  size?: 'default' | 'sm' | 'lg' | 'icon'
  variant?: 'default' | 'outline' | 'secondary' | 'ghost'
}) {
  const { pending } = useFormStatus()
  const [saved, setSaved] = useState(false)
  const wasPending = useRef(false)

  useEffect(() => {
    // Transicao de "enviando" para "parado" = a action terminou
    if (wasPending.current && !pending) {
      setSaved(true)
      toast.success(successMessage)
      const timer = setTimeout(() => setSaved(false), 2500)
      return () => clearTimeout(timer)
    }
    wasPending.current = pending
  }, [pending, successMessage])

  if (pending) {
    return (
      <Button type="submit" disabled size={size} variant={variant}>
        <Loader2 className="h-4 w-4 animate-spin" />
        Salvando...
      </Button>
    )
  }

  if (saved) {
    return (
      <Button
        type="submit"
        size={size}
        variant={variant}
        className={
          variant === 'outline' || variant === 'ghost'
            ? 'border-green-600 text-green-700 hover:bg-green-50'
            : 'bg-green-600 hover:bg-green-700 text-white'
        }
      >
        <Check className="h-4 w-4" />
        Salvo!
      </Button>
    )
  }

  return (
    <Button type="submit" size={size} variant={variant}>
      {label}
    </Button>
  )
}
