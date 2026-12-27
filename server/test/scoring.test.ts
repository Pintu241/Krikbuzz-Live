import { describe, expect, it } from 'vitest';
import { bucketFor, pointsFor } from '../src/scoring';

describe('over prediction scoring', () => {
  it('maps totals into the required buckets', () => {
    expect(bucketFor(0)).toBe('0-5');
    expect(bucketFor(5)).toBe('0-5');
    expect(bucketFor(6)).toBe('6-10');
    expect(bucketFor(10)).toBe('6-10');
    expect(bucketFor(11)).toBe('11+');
  });

  it('awards 10 for exact bucket, 3 for adjacent, 0 for distant', () => {
    expect(pointsFor('6-10', '6-10')).toBe(10);
    expect(pointsFor('0-5', '6-10')).toBe(3);
    expect(pointsFor('0-5', '11+')).toBe(0);
  });
});
