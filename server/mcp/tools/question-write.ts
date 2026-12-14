import { z } from 'zod';
import type { McpToolContext } from '../tool-context';
import { add, id } from '../tool-schemas';
export function registerQuestionWriteTools(context: McpToolContext) {
  const { register, project, invoke, run, security } = context;
  register(
    'add_question',
    {
      title: '問い・気づき追加',
      description: 'mcp.question.add.description',
      inputSchema: z.object({
        project_id: id,
        stock_id: id.optional(),
        stock_ids: z.array(id).max(100).optional(),
        text: z.string().trim().min(1).max(500),
        note: z
          .string()
          .max(2000)
          .optional()
          .describe('問い・気づきに添える任意のメモ。省略時は空文字。'),
        request_id: z.uuid(),
      }),
      annotations: { ...add, openWorldHint: true },
      _meta: security('questions:write'),
    },
    (args) =>
      run('questions:write', async () => {
        project(args.project_id);
        const saved = (await invoke('questions', 'POST', args)) as {
          question: { id: string; stock_ids?: string[] };
        };
        const visibleIds = saved.question.stock_ids;
        if (!visibleIds) return { question: { id: saved.question.id } };
        const stockIds = [...new Set(args.stock_ids ?? (args.stock_id ? [args.stock_id] : []))]
          .filter((id) => visibleIds.includes(id))
          .sort();
        // 作成許可だけの接続へ、関連先や再送後に本人が編集した情報を返さない。
        return {
          question: {
            id: saved.question.id,
            project_id: args.project_id,
            source: 'user',
            stock_id: stockIds[0] ?? null,
            stock_ids: stockIds,
            text: args.text,
            note: args.note ?? '',
          },
        };
      }),
  );
}
