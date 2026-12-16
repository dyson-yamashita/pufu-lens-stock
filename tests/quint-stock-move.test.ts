import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { testApp } from './helpers';

const body = z.enum(['初稿', '改訂稿']);
const operation = z.discriminatedUnion('op', [
  z.object({ op: z.literal('saveSource'), source: body }),
  z.object({ op: z.literal('saveTarget'), target: body }),
  z.object({ op: z.literal('edit'), source: body }),
  z.object({ op: z.literal('move') }),
]);
type Operation = z.infer<typeof operation>;

// ITFからは操作とその入力だけを使う。違反したモデルの moved を期待値にしない。
function readTrace(): Operation[] {
  const trace = z
    .object({
      states: z.tuple([z.object({ op: z.literal('init') })]).rest(operation),
    })
    .parse(JSON.parse(readFileSync('stock-move.itf.json', 'utf8')));
  const [, ...steps] = trace.states;
  const ops = steps.map(({ op }) => op);
  if (
    ops.at(-1) !== 'move' ||
    ops.length !== 4 ||
    new Set(ops).size !== 4 ||
    ops.indexOf('edit') < ops.indexOf('saveSource')
  )
    throw new Error('保存2件・移動元の本文編集・移動からなる反例が必要です');
  const edit = steps.find((s) => s.op === 'edit');
  const target = steps.find((s) => s.op === 'saveTarget');
  if (!edit || edit.source !== target?.target)
    throw new Error('編集後の本文と移動先の本文が一致する反例が必要です');
  return steps;
}

const cases: { name: string; steps: Operation[] }[] = [
  {
    name: 'Quintの反例で、編集後と同じタイトル・本文がある保存先への移動を拒否する',
    steps: [
      { op: 'saveSource', source: '改訂稿' },
      { op: 'edit', source: '初稿' },
      { op: 'saveTarget', target: '初稿' },
      { op: 'move' },
    ],
  },
  {
    name: '編集なしで同じ本文なら移動を拒否する',
    steps: [
      { op: 'saveSource', source: '初稿' },
      { op: 'saveTarget', target: '初稿' },
      { op: 'move' },
    ],
  },
  {
    name: '編集後の本文が違えば移動できる',
    steps: [
      { op: 'saveSource', source: '初稿' },
      { op: 'saveTarget', target: '初稿' },
      { op: 'edit', source: '改訂稿' },
      { op: 'move' },
    ],
  },
];
if (import.meta.env.MODE === 'quint-replay') {
  cases.push({ name: 'Quintの反例を再生する', steps: readTrace() });
}

it.each(cases)('テキストの二重保存防止 | $name', async ({ steps }) => {
  const app = await testApp();
  const from = 'alice-project';
  const to = 'alice-second';
  const title = '検証メモ';
  const save = async (project_id: string, text: string) => {
    const res = await app.request('/api/v1/stocks', {
      method: 'POST',
      body: { type: 'text', title, text, project_id },
    });
    expect(res.status).toBe(202);
    return ((await res.json()) as { id: string }).id;
  };
  const content = async (id: string) => {
    const res = await app.request(`/api/v1/stocks/${id}/content`);
    expect(res.status).toBe(200);
    return (await res.json()) as { version: string; content: string };
  };
  let sourceText = '';
  let targetText = '';
  let sourceId = '';
  let targetId = '';
  try {
    for (const step of steps) {
      switch (step.op) {
        case 'saveSource':
          sourceText = step.source;
          sourceId = await save(from, sourceText);
          break;
        case 'saveTarget':
          targetText = step.target;
          targetId = await save(to, targetText);
          break;
        case 'edit': {
          const { version } = await content(sourceId);
          expect(step.source).not.toBe(sourceText);
          sourceText = step.source;
          const res = await app.request(`/api/v1/stocks/${sourceId}/content`, {
            method: 'PATCH',
            body: { version, text: step.source },
          });
          expect(res.status).toBe(202);
          break;
        }
        case 'move': {
          expect((await content(sourceId)).content).toBe(sourceText);
          expect((await content(targetId)).content).toBe(targetText);
          const duplicate = sourceText === targetText;
          const res = await app.request(`/api/v1/stocks/${sourceId}`, {
            method: 'PATCH',
            body: { project_id: to, note: '' },
          });
          const rows = await app.env.DB.prepare(
            'SELECT id,project_id FROM stocks WHERE id IN (?,?)',
          )
            .bind(sourceId, targetId)
            .all<{ id: string; project_id: string }>();
          expect({
            status: res.status,
            sourceProject: rows.results.find((s) => s.id === sourceId)?.project_id,
            targetProject: rows.results.find((s) => s.id === targetId)?.project_id,
          }).toEqual({
            status: duplicate ? 409 : 200,
            sourceProject: duplicate ? from : to,
            targetProject: to,
          });
          break;
        }
      }
    }
  } finally {
    await app.dispose();
  }
});
