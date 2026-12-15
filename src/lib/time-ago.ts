export function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 3600) return `il y a ${Math.max(1, Math.floor(seconds / 60))} min`
  if (seconds < 86400) return `il y a ${Math.floor(seconds / 3600)} h`
  const days = Math.floor(seconds / 86400)
  if (days < 30) return `il y a ${days} j`
  return new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 86400 * 1000)
}
