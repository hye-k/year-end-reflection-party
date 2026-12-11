import type { SheetName } from '../ui/Sprite'

// One creature per person, fixed by the person's position in the names tab (so a card always shows the same sprite).
// width/height are the drawn size in px (frame size x scale), used to centre it in the card's sprite box.
interface PersonSprite {
  sheet: SheetName
  width: number
  height: number
  scale: number
}

export const SPRITE_BOX = { width: 96, height: 64 } as const

export const PERSON_SPRITES: readonly PersonSprite[] = [
  { sheet: 'fish', scale: 4, width: 64, height: 64 },
  { sheet: 'squid', scale: 3, width: 96, height: 48 },
  { sheet: 'clam', scale: 4, width: 64, height: 64 },
  { sheet: 'jelly', scale: 3, width: 96, height: 48 },
  { sheet: 'fish2', scale: 3, width: 96, height: 48 },
  { sheet: 'shrimp', scale: 2, width: 32, height: 64 },
  { sheet: 'fish3', scale: 3, width: 96, height: 48 },
  { sheet: 'swordfish', scale: 2, width: 96, height: 64 },
]

export function spriteForPerson(personIndex: number): PersonSprite {
  return PERSON_SPRITES[((personIndex % PERSON_SPRITES.length) + PERSON_SPRITES.length) % PERSON_SPRITES.length]
}

// Decorative creature by the card's position on the board (the order is shuffled per question),
// so the same person gets a different creature on each question and cannot be recognised by sprite.
export function positionSprite(position: number): PersonSprite {
  return spriteForPerson(position)
}
