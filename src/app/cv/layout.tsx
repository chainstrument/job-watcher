import { CvNav } from '@/components/cv/CvNav'

export default function CvLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <div className="print:hidden mb-4">
        <h2 className="text-xl font-semibold">CV</h2>
        <p className="text-sm text-muted mt-1">Ton parcours professionnel, source unique de tous tes CV.</p>
      </div>
      <CvNav />
      {children}
    </div>
  )
}
