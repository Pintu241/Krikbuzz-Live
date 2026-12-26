export type RunsBucket = '0-5' | '6-10' | '11+';
export function bucketFor(runs:number):RunsBucket { return runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+'; }
export function pointsFor(predicted:RunsBucket, actual:RunsBucket):number { const order:RunsBucket[]=['0-5','6-10','11+']; const distance=Math.abs(order.indexOf(predicted)-order.indexOf(actual)); return distance===0?10:distance===1?3:0; }
