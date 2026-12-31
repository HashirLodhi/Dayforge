export function localDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isScheduled(weekdays: number[], frequency: string, date: Date): boolean {
  const day = date.getDay()
  if (frequency === 'daily') return true
  if (frequency === 'weekdays') return day >= 1 && day <= 5
  if (frequency === 'weekends') return day === 0 || day === 6
  return weekdays.includes(day)
}

export function lastDays(count: number, from = new Date()): Date[] {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate())
    date.setDate(date.getDate() - (count - 1 - index))
    return date
  })
}
