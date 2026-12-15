'use client'

import { ghostButtonClass } from '@/components/cv/fields'

export function ConfirmSubmit({ message, children, className = ghostButtonClass }: { message: string; children: React.ReactNode; className?: string }) {
  return (
    <button type="submit" className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault() }}>
      {children}
    </button>
  )
}
