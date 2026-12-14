export type McpSafety = {
  status: 'safe' | 'pending' | 'review' | 'blocked' | 'approved';
  reasons: string[];
  version: string;
};
