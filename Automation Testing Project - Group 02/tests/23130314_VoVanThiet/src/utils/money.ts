/** "$1,200.50" -> 1200.5 ; "-$40.00" -> -40 ; "$-40.00" -> -40 */
export function parseMoney(text: string): number {
  const cleaned = text.replace(/[^0-9.-]/g, "");
  const value = Number.parseFloat(cleaned);
  if (Number.isNaN(value)) throw new Error(`Không parse được số tiền từ "${text}"`);
  return value;
}
