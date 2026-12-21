import { CvMarkdown } from '@/components/cv/CvMarkdown'
import { FONTS, type CvStyle } from '@/lib/cv/format'
import { fillPlaceholders, formatLetterDate } from '@/lib/cv/letter'

type Sender = { fullName: string; title: string | null; email: string | null; phone: string | null; location: string | null }

type Letter = {
  company: string | null
  position: string | null
  recipientName: string | null
  recipientAddress: string | null
  subject: string | null
  body: string
  place: string | null
  letterDate: Date | null
}

export function LetterRender({ letter, sender, style }: { letter: Letter; sender: Sender; style: Pick<CvStyle, 'accentColor' | 'fontFamily'> }) {
  const fontFamily = FONTS.find((f) => f.id === style.fontFamily)?.css ?? FONTS[0].css
  const fill = (value: string) => fillPlaceholders(value, letter)
  const dateLine = [letter.place, letter.letterDate && `le ${formatLetterDate(letter.letterDate)}`].filter(Boolean).join(', ')
  const recipient = [letter.company, letter.recipientName, letter.recipientAddress].filter(Boolean)

  return (
    <div className="cv-sheet" style={{ fontFamily }}>
      <div className="text-[10.5pt] leading-relaxed text-neutral-800 space-y-8">
        <div className="flex justify-between gap-8">
          <div className="space-y-0.5">
            <p className="text-[13pt] font-semibold" style={{ color: style.accentColor }}>
              {sender.fullName || 'Nom Prénom'}
            </p>
            {sender.title && <p className="text-neutral-600">{sender.title}</p>}
            {[sender.location, sender.email, sender.phone].filter(Boolean).map((line) => (
              <p key={line} className="text-neutral-600">{line}</p>
            ))}
          </div>
          {recipient.length > 0 && (
            <div className="w-[42%] pt-10 space-y-0.5">
              {letter.company && <p className="font-semibold text-neutral-900">{letter.company}</p>}
              {letter.recipientName && <p>{letter.recipientName}</p>}
              {letter.recipientAddress && <p className="whitespace-pre-line">{letter.recipientAddress}</p>}
            </div>
          )}
        </div>

        {dateLine && <p className="text-right">{dateLine}</p>}

        {letter.subject && (
          <p>
            <span className="font-semibold">Objet : </span>
            {fill(letter.subject)}
          </p>
        )}

        <div className="text-justify">
          <CvMarkdown source={fill(letter.body)} className="space-y-3" />
        </div>

        <p className="text-right font-medium pt-2">{sender.fullName}</p>
      </div>
    </div>
  )
}
