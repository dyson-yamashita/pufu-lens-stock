import { z } from 'zod';

const targetId = z.string().min(1).max(100);
const generation = { mode: z.enum(['auto', 'regenerate', 'check']), attempt: z.uuid().optional() };
export const resonanceRequestSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('project'), ...generation }),
    z.strictObject({ kind: z.literal('stock'), id: targetId, ...generation }),
    z.strictObject({ kind: z.literal('question'), id: targetId, ...generation }),
    z.strictObject({
      kind: z.literal('pufu'),
      id: targetId,
      phase: z.int().positive(),
      ...generation,
    }),
  ])
  .refine((request) => (request.mode === 'check') === (request.attempt !== undefined));

type WithoutGeneration<T> = T extends { mode: unknown } ? Omit<T, 'mode' | 'attempt'> : never;
export type ResonanceRequest = z.infer<typeof resonanceRequestSchema>;
export type ShareTarget = WithoutGeneration<ResonanceRequest>;
export type ResonanceResult =
  | { status: 'ready'; tags: string[] }
  | { status: 'pending'; attempt: string }
  | { status: 'registration_required' }
  | { status: 'unavailable' };

export const resonanceTagLength = 32;

export function normalizeResonanceTag(value: string) {
  const tag = value
    .trim()
    .replace(/^[#＃]/, '')
    .normalize('NFC');
  return tag.length <= resonanceTagLength &&
    /^[\p{L}\p{M}\p{N}_]+$/u.test(tag) &&
    /\p{L}/u.test(tag) &&
    !/[\p{Extended_Pictographic}\u20e3]/u.test(tag)
    ? tag
    : '';
}

export function resonanceTags(values: string[]) {
  const tags = new Map<string, string>();
  for (const value of values) {
    const tag = normalizeResonanceTag(value);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (!tags.has(key)) tags.set(key, tag);
  }
  return [...tags.values()];
}
