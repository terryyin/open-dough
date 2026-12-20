// Whether a kept Cursor screen is still holding a typed continuation as an
// unsent paste chip. Cursor's chip says "Pasted text". Grok Build's chip
// says "Pasted:".

export function showsPasteChip(screen: string): boolean {
  return screen.includes("Pasted text") || screen.includes("Pasted:");
}
