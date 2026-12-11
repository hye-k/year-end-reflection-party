export interface FitBox {
  width: number
  height: number
}

// Largest font whose estimated wrapped height fits the box. Korean glyphs are roughly one font-size wide.
// If even the smallest does not fit, the smallest is returned and the caller scrolls.
export function fitFontSize(lines: string[], numbered: boolean, box: FitBox, choices: readonly number[]): number {
  const width = box.width - (numbered ? 32 : 0)
  for (const font of choices) {
    const perLine = Math.max(1, Math.floor(width / font))
    const rows = lines.reduce((sum, line) => sum + line.split('\n').reduce((n, part) => n + Math.max(1, Math.ceil(part.length / perLine)), 0), 0)
    if (rows * font * 1.45 + (numbered ? lines.length * 12 : 0) <= box.height) return font
  }
  return choices[choices.length - 1]
}
