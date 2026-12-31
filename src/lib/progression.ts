export const LEVEL_NAMES = ['The Starter', 'The Builder', 'The Focused', 'The Disciplined', 'The Dedicated', 'The Advanced', 'The Elite', 'The Master', 'The Champion', 'The Legendary'] as const

export function xpForLevel(level: number): number {
  return 250 * level * (level + 1) / 2
}

export function progression(totalXp: number) {
  const safeXp = Math.max(0, totalXp)
  let level = 1
  while (level < 10 && safeXp >= xpForLevel(level)) level += 1
  const currentFloor = level === 1 ? 0 : xpForLevel(level - 1)
  const nextThreshold = level >= 10 ? xpForLevel(9) : xpForLevel(level)
  return {
    level,
    name: LEVEL_NAMES[level - 1],
    currentXp: safeXp - currentFloor,
    nextLevelXp: Math.max(0, nextThreshold - currentFloor),
    totalXp: safeXp,
    progress: level >= 10 ? 1 : Math.min(1, (safeXp - currentFloor) / (nextThreshold - currentFloor)),
  }
}
