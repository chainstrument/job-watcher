'use client'

import { useActionState } from 'react'
import type { CoverLetter } from '@/generated/prisma/client'
import { saveLetter } from '@/app/cv/lettres/actions'
import { MarkdownField } from '@/components/cv/MarkdownField'
import { buttonClass, inputClass } from '@/components/cv/fields'
import { toDateInput } from '@/lib/application'
import { PLACEHOLDERS } from '@/lib/cv/letter'

type Option = { id: string; label: string }

type Props = {
  letter: CoverLetter
  applications: Option[]
  versions: Option[]
  jobs: Option[]
}

function LinkSelect({ name, label, value, options }: { name: string; label: string; value: string | null; options: Option[] }) {
  return (
    <label className="text-xs font-medium text-muted">
      {label}
      <select name={name} defaultValue={value ?? ''} className={inputClass}>
        <option value="">—</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

const BODY_PLACEHOLDER = `Madame, Monsieur,

Premier paragraphe : pourquoi {entreprise} et ce poste de {poste}.

Deuxième paragraphe : ce que j'apporte, avec **un ou deux résultats concrets**.

Troisième paragraphe : proposition d'entretien.

Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.`

export function LetterForm({ letter, applications, versions, jobs }: Props) {
  const [state, action, pending] = useActionState(saveLetter.bind(null, letter.id), null)
  const text = (name: string, label: string, value: string | null, placeholder?: string, wide = false) => (
    <label className={`text-xs font-medium text-muted ${wide ? 'sm:col-span-2' : ''}`}>
      {label}
      <input name={name} defaultValue={value ?? ''} placeholder={placeholder} className={inputClass} />
    </label>
  )

  return (
    <form action={action} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {text('title', 'Titre (pour toi) *', letter.title, 'ex : Acme — Dev full-stack')}
        <label className="flex items-center gap-2 text-sm text-fg/90 self-end pb-2">
          <input type="checkbox" name="isTemplate" defaultChecked={letter.isTemplate} className="accent-accent-strong" />
          Lettre type (modèle réutilisable)
        </label>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-fg mb-2">Destinataire</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {text('company', 'Entreprise', letter.company, 'ex : Acme')}
          {text('position', 'Poste visé', letter.position, 'ex : Développeur full-stack')}
          {text('recipientName', 'Contact', letter.recipientName, 'ex : Mme Marie Dupont, Responsable RH')}
          <label className="text-xs font-medium text-muted">
            Adresse
            <textarea
              name="recipientAddress"
              rows={2}
              defaultValue={letter.recipientAddress ?? ''}
              placeholder={'12 rue des Lilas\n59000 Lille'}
              className={`${inputClass} resize-y`}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-fg mb-2">Lettre</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {text('place', 'Lieu', letter.place, 'ex : Lille')}
          <label className="text-xs font-medium text-muted">
            Date
            <input name="letterDate" type="date" defaultValue={toDateInput(letter.letterDate)} className={inputClass} />
          </label>
          {text('subject', 'Objet', letter.subject, 'Candidature au poste de {poste}', true)}
        </div>
        <MarkdownField
          id="letter-body"
          name="body"
          label="Corps de la lettre"
          defaultValue={letter.body}
          placeholder={BODY_PLACEHOLDER}
          className={inputClass}
        />
        <p className="text-[11px] text-subtle">
          Champs remplacés automatiquement : {PLACEHOLDERS.map((p) => <code key={p.token} className="mr-2">{p.token}</code>)}
        </p>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-fg mb-2">Liens</legend>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <LinkSelect name="applicationId" label="Candidature (Postulé)" value={letter.applicationId} options={applications} />
          <LinkSelect name="cvVersionId" label="Version de CV jointe" value={letter.cvVersionId} options={versions} />
          <LinkSelect name="jobId" label="Annonce" value={letter.jobId} options={jobs} />
        </div>
      </fieldset>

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
