'use client'

import { buttonClass } from '@/components/cv/fields'

export function PrintButton({ label = 'Télécharger en PDF', onPrint }: { label?: string; onPrint?: () => Promise<void> }) {
  return (
    <button
      type="button"
      className={buttonClass}
      onClick={async () => {
        window.print()
        await onPrint?.()
      }}
    >
      {label}
    </button>
  )
}
