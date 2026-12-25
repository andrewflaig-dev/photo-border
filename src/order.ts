/** Shuffles 0 to count - 1. `last` is never first, so the app doesn't open on the same photo twice in a row. */
export function shuffledOrder(count: number, last: number, random: () => number = Math.random): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order[0] === last) order.push(order.shift()!);
  return order;
}
