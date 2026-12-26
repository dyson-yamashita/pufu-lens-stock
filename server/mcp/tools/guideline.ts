import {
  getPufuGuideline,
  pufuGuidelineSchema,
} from '../../features/pufu/generation/pufu-guideline';
import { result } from '../results';
import type { McpToolContext } from '../tool-context';
import { read } from '../tool-schemas';
export function registerGuidelineTools(context: McpToolContext) {
  const { language, register } = context;
  register(
    'get_pufu_guideline',
    {
      title: 'プ譜の記述ガイドライン',
      description: 'mcp.get_pufu_guideline.description',
      inputSchema: pufuGuidelineSchema,
      annotations: read,
      _meta: { securitySchemes: [{ type: 'oauth2', scopes: [] }] },
    },
    (args) => result(getPufuGuideline(args, language)),
  );
}
