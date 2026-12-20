'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'
import { deleteItem, deleteVersionItem, duplicateItem, duplicateVersionItem, moveItem, moveVersionItem, saveItem } from '@/app/cv/actions'
import { Field, buttonClass, ghostButtonClass } from '@/components/cv/fields'
import { SECTIONS, type SectionItem, type SectionKind } from '@/lib/cv/sections'
import { toMonth } from '@/lib/cv/format'

function toFieldValue(value: unknown, type: string): string | boolean {
  if (type === 'checkbox') return value === true
  if (value instanceof Date) return toMonth(value) ?? ''
  if (Array.isArray(value)) return value.join(type === 'lines' ? '\n' : ', ')
  return typeof value === 'string' ? value : ''
}

function ItemForm({ kind, item, versionId, onClose }: { kind: SectionKind; item?: SectionItem; versionId?: string; onClose: () => void }) {
  const [state, action, pending] = useActionState(saveItem, null)
  const spec = SECTIONS[kind]
  const values = item && spec.prepare ? spec.prepare(item) : item

  useEffect(() => {
    if (state?.ok) onClose()
  }, [state, onClose])

  return (
    <form action={action} className="bg-canvas/60 border border-line-strong rounded-lg p-4 space-y-4">
      <input type="hidden" name="kind" value={kind} />
      {versionId && <input type="hidden" name="versionId" value={versionId} />}
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {spec.fields.map((f) => (
          <Field key={f.name} spec={f} defaultValue={values ? toFieldValue(values[f.name], f.type) : f.type === 'select' && f.required ? f.options?.[0]?.value : undefined} prefix={`${kind}-${item?.id ?? 'new'}`} />
        ))}
      </div>
      {state?.error && <p className="text-xs text-red-300">{state.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        <button type="button" onClick={onClose} className={ghostButtonClass}>
          Annuler
        </button>
      </div>
    </form>
  )
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} disabled={disabled}
      className="p-1.5 rounded text-subtle hover:text-fg hover:bg-raised disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer">
      {children}
    </button>
  )
}

function itemOps(kind: SectionKind, versionId?: string) {
  if (versionId) {
    return {
      move: (id: string, direction: -1 | 1) => moveVersionItem(versionId, kind, Number(id), direction),
      duplicate: (id: string) => duplicateVersionItem(versionId, kind, Number(id)),
      remove: (id: string) => deleteVersionItem(versionId, kind, Number(id)),
    }
  }
  return {
    move: (id: string, direction: -1 | 1) => moveItem(kind, id, direction),
    duplicate: (id: string) => duplicateItem(kind, id),
    remove: (id: string) => deleteItem(kind, id),
  }
}

export function SectionEditor({ kind, items, versionId }: { kind: SectionKind; items: SectionItem[]; versionId?: string }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const spec = SECTIONS[kind]
  const ops = itemOps(kind, versionId)
  const close = () => setEditing(null)

  const run = (fn: () => Promise<unknown>) => startTransition(async () => { await fn() })

  return (
    <div className={`space-y-2 ${pending ? 'opacity-60' : ''}`}>
      {items.length === 0 && editing !== 'new' && <p className="text-sm text-subtle">Aucun élément pour le moment.</p>}
      {items.map((item, index) =>
        editing === item.id ? (
          <ItemForm key={item.id} kind={kind} item={item} versionId={versionId} onClose={close} />
        ) : (
          <div key={item.id} className="flex items-center gap-3 bg-raised/40 border border-line rounded-lg px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-fg truncate">{spec.summary(item).title}</p>
              {spec.summary(item).subtitle && <p className="text-xs text-muted truncate">{spec.summary(item).subtitle}</p>}
            </div>
            <div className="flex items-center shrink-0">
              <IconButton label="Monter" disabled={index === 0} onClick={() => run(() => ops.move(item.id, -1))}>↑</IconButton>
              <IconButton label="Descendre" disabled={index === items.length - 1} onClick={() => run(() => ops.move(item.id, 1))}>↓</IconButton>
              <IconButton label="Dupliquer" onClick={() => run(() => ops.duplicate(item.id))}>⧉</IconButton>
              <IconButton label="Modifier" onClick={() => setEditing(item.id)}>✎</IconButton>
              <IconButton label="Supprimer" onClick={() => {
                if (confirm(`Supprimer « ${spec.summary(item).title} » ?`)) run(() => ops.remove(item.id))
              }}>✕</IconButton>
            </div>
          </div>
        ),
      )}
      {editing === 'new' ? (
        <ItemForm kind={kind} versionId={versionId} onClose={close} />
      ) : (
        <button type="button" onClick={() => setEditing('new')} className="text-sm text-accent hover:underline cursor-pointer">
          + {spec.addLabel}
        </button>
      )}
    </div>
  )
}
