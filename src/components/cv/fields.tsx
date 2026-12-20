import type { FieldSpec } from '@/lib/cv/sections'
import { MarkdownField } from '@/components/cv/MarkdownField'

export const inputClass =
  'mt-1 w-full bg-canvas border border-line rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:border-accent'

export const buttonClass =
  'bg-accent-strong text-white text-sm px-4 py-2 rounded-lg hover:bg-accent disabled:opacity-40 transition-colors cursor-pointer'

export const ghostButtonClass =
  'text-sm px-3 py-1.5 rounded-md border border-line text-muted hover:text-fg hover:border-line-strong transition-colors cursor-pointer disabled:opacity-40'

export function Field({ spec, defaultValue, prefix = 'f' }: { spec: FieldSpec; defaultValue?: string | boolean; prefix?: string }) {
  const id = `${prefix}-${spec.name}`
  if (spec.type === 'checkbox') {
    return (
      <label className={`flex items-center gap-2 text-sm text-fg/90 ${spec.wide ? 'sm:col-span-2' : ''}`}>
        <input type="checkbox" name={spec.name} defaultChecked={defaultValue === true} className="accent-accent-strong" />
        {spec.label}
      </label>
    )
  }

  const value = typeof defaultValue === 'string' ? defaultValue : ''
  if (spec.type === 'markdown') {
    return (
      <div className={spec.wide ? 'sm:col-span-2' : ''}>
        <MarkdownField id={id} name={spec.name} label={spec.label} defaultValue={value} placeholder={spec.placeholder} className={inputClass} />
      </div>
    )
  }

  const label = (
    <label htmlFor={id} className="text-xs font-medium text-muted">
      {spec.label}
      {spec.required && ' *'}
    </label>
  )

  let control: React.ReactNode
  if (spec.type === 'textarea' || spec.type === 'lines') {
    control = <textarea id={id} name={spec.name} defaultValue={value} rows={spec.type === 'lines' ? 4 : 3} placeholder={spec.placeholder} className={`${inputClass} resize-y`} />
  } else if (spec.type === 'select') {
    control = (
      <select id={id} name={spec.name} defaultValue={value} required={spec.required} className={inputClass}>
        {!spec.required && <option value="">—</option>}
        {spec.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    )
  } else {
    control = (
      <input
        id={id}
        name={spec.name}
        type={spec.type === 'month' ? 'month' : spec.type === 'url' ? 'url' : 'text'}
        defaultValue={value}
        required={spec.required}
        placeholder={spec.placeholder}
        className={inputClass}
      />
    )
  }

  return (
    <div className={spec.wide ? 'sm:col-span-2' : ''}>
      {label}
      {control}
    </div>
  )
}
