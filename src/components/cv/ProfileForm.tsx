'use client'

import { useActionState } from 'react'
import { saveProfile } from '@/app/cv/actions'
import { Field, buttonClass } from '@/components/cv/fields'
import type { FieldSpec } from '@/lib/cv/sections'

type Profile = {
  fullName: string
  email: string | null
  phone: string | null
  location: string | null
  title: string | null
  summary: string | null
  interests: string[]
}

const FIELDS: FieldSpec[] = [
  { name: 'fullName', label: 'Nom complet', type: 'text' },
  { name: 'title', label: 'Titre professionnel', type: 'text', placeholder: 'ex : Développeur Full-Stack' },
  { name: 'email', label: 'Email', type: 'text' },
  { name: 'phone', label: 'Téléphone', type: 'text' },
  { name: 'location', label: 'Localisation', type: 'text', wide: true },
  { name: 'summary', label: 'Résumé / accroche professionnelle', type: 'textarea', wide: true },
  { name: 'interests', label: "Centres d'intérêt (séparés par virgule)", type: 'text', wide: true },
]

export function ProfileForm({ profile, versionId }: { profile: Profile; versionId?: string }) {
  const [state, action, pending] = useActionState(saveProfile, null)
  const values: Record<string, string> = {
    ...Object.fromEntries(Object.entries(profile).map(([k, v]) => [k, typeof v === 'string' ? v : ''])),
    interests: profile.interests.join(', '),
  }

  return (
    <form action={action} className="space-y-4">
      {versionId && <input type="hidden" name="versionId" value={versionId} />}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {FIELDS.map((f) => <Field key={f.name} spec={f} defaultValue={values[f.name]} prefix="profile" />)}
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        {state?.ok && !pending && <span className="text-xs text-emerald-300">Enregistré</span>}
        {state?.error && <span className="text-xs text-red-300">{state.error}</span>}
      </div>
    </form>
  )
}
