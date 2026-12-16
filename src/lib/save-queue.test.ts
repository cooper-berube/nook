import { describe, expect, it, vi } from 'vitest';
import { createSaveQueue } from './save-queue';

describe('createSaveQueue', () => {
  it('runs each save only after the one before it finishes', async () => {
    const enqueue = createSaveQueue(() => {});
    const order: string[] = [];
    let finishFirst = () => {};
    const first = enqueue(
      () =>
        new Promise<boolean>((resolve) => {
          order.push('first starts');
          finishFirst = () => {
            order.push('first ends');
            resolve(true);
          };
        }),
    );
    const second = enqueue(async () => {
      order.push('second starts');
      return false;
    });
    await Promise.resolve();
    expect(order).toEqual(['first starts']);
    finishFirst();
    expect(await first).toBe(true);
    expect(await second).toBe(false);
    expect(order).toEqual(['first starts', 'first ends', 'second starts']);
  });

  it('reports a save that throws as failed and keeps going', async () => {
    const onError = vi.fn();
    const enqueue = createSaveQueue(onError);
    const failed = enqueue(async () => {
      throw new Error('boom');
    });
    const next = enqueue(async () => true);
    expect(await failed).toBe(false);
    expect(onError).toHaveBeenCalledOnce();
    expect(await next).toBe(true);
  });
});
