import Link from 'next/link'
import { prisma } from '@/lib/prisma'

export async function DashboardStats() {
  const [newCount, savedCount] = await Promise.all([
    prisma.job.count({
      where: { OR: [{ userStatus: null }, { userStatus: { status: 'NEW' } }] },
    }),
    prisma.userJobStatus.count({ where: { status: 'SAVED' } }),
  ])

  return (
    <div className="space-y-1.5 text-xs">
      <Link href="/?status=todo" className="flex items-center justify-between text-muted hover:text-fg">
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-sky-400 rounded-full" />
          Nouvelles
        </span>
        <span className="tabular-nums">{newCount}</span>
      </Link>
      <Link href="/?status=saved" className="flex items-center justify-between text-muted hover:text-fg">
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
          Sauvegardées
        </span>
        <span className="tabular-nums">{savedCount}</span>
      </Link>
    </div>
  )
}
