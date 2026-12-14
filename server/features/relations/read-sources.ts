import type { Principal } from '../../env';

export const allSources = { stocks: 'stocks', questions: 'questions' } as const;
const mcpSources = { stocks: 'mcp_safe_stocks', questions: 'mcp_safe_questions' } as const;
export type ReadSources = typeof allSources | typeof mcpSources;

// 認証済みの主体だけで参照先を選ぶ。所有者・接続先の条件は各クエリで引き続き適用する。
export function readSources(principal: Principal): ReadSources {
  return principal.kind === 'mcp' ? mcpSources : allSources;
}
