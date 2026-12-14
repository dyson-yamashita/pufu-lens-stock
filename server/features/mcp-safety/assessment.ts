import { classifyContent } from './classify';

// 判定理由はコードのみ。ログや診断情報に検出文字列を複製しない。
export function assessment(...fields: Parameters<typeof classifyContent>): [string, string] {
  const { status, reasons } = classifyContent(...fields);
  return [status, JSON.stringify(reasons)];
}
