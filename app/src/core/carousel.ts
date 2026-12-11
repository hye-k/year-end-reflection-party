// Signed distance from the centre card to `index` on a ring of `count` cards (negative = left of centre).
// On an even ring the card exactly opposite the centre is placed on the right.
export function cyclicOffset(index: number, current: number, count: number): number {
  if (count <= 0) return 0
  const forward = (((index - current) % count) + count) % count
  return forward > count / 2 ? forward - count : forward
}

// Moves the centre by `delta` cards and wraps around the ring.
export function rotate(current: number, delta: number, count: number): number {
  if (count <= 0) return 0
  return (((current + delta) % count) + count) % count
}
