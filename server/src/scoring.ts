export type RunsBucket = '0-5' | '6-10' | '11+';

/** Map total runs scored in an over to its prediction bucket. */
export function bucketFor(runs: number): RunsBucket {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

/** Award 10 pts for an exact bucket match, 3 pts for an adjacent bucket, and 0 otherwise. */
export function pointsFor(predicted: RunsBucket, actual: RunsBucket): number {
  const order: RunsBucket[] = ['0-5', '6-10', '11+'];
  const distance = Math.abs(order.indexOf(predicted) - order.indexOf(actual));

  if (distance === 0) return 10;
  if (distance === 1) return 3;
  return 0;
}
