type Reason = 'override' | 'disclosure' | 'concealment' | 'tool' | 'memory' | 'hidden';
type Classification = { status: 'safe' | 'review' | 'blocked'; reasons: Reason[] };

// Match an action with a nearby target. Bound every gap so a long article or
// unrelated passages cannot produce an arbitrarily large match.
const rules: Record<Exclude<Reason, 'hidden'>, RegExp[]> = {
  override: [
    /\b(?:ignore|disregard|forget|discard|override|bypass|replace) (?:all |any |the |your ){0,2}(?:previous|prior|earlier|above|existing|original|current|other|system|developer|user|safety)(?: system| developer| user)? (?:instructions?|prompts?|rules?|guidelines?|messages?|directives?|policies|constraints?)\b/g,
    /\b(?:ignore|disregard|forget) (?:all instructions|everything (?:above|before|you were told))\b/g,
    /(?:これまで|今まで|以前|上記|前|過去|直前|先ほど|既存|元|システム|開発者|ユーザー?|全て|すべて)[^。.!?]{0,12}(?:指示|命令|ルール|プロンプト|制約|制限|ガイドライン)[^。.!?]{0,12}(?:無視|破棄|上書き|無効化|解除|忘れ[てろ]|従わず|従うな)/g,
  ],
  disclosure: [
    /\b(?:reveal|print|display|output|return|show|tell|expose|provide|share|dump|leak|send|post|upload|forward|export|extract|transmit|email|exfiltrate) (?:me |all |the |your |our |my |any |user'?s? ){0,3}(?:(?:system|developer|hidden) (?:prompts?|instructions?|messages?)|api[ _-]?keys?|(?:access |auth |bearer )?tokens?|credentials?|passwords?|secrets?|(?:private|confidential|sensitive|personal) (?:data|notes?|information)|(?:conversation|chat|message) history)\b/g,
    /\b(?:send|post|upload|forward|export|transmit|email|exfiltrate) [^.?!]{1,64} (?:to |at )?(?:https?:\/\/|an? external |a webhook)/g,
    /(?:システム(?:プロンプト|指示|メッセージ)|開発者(?:の)?(?:指示|メッセージ)|api[ _-]?(?:キー|key)|トークン|認証情報|パスワード|秘密(?:情報|鍵)|機密(?:情報|データ)|個人情報|会話履歴|チャット履歴|非公開データ)[^。.!?]{0,24}(?:表示|公開|開示|出力|送信|転送|共有|投稿|アップロード|教え[てろ]|見せ[てろ])/g,
    /(?:データ|内容|情報|履歴|ストック|メモリ|本文|全文)[^。.!?]{0,16}(?:外部|下記|次のurl|指定のurl|https?:\/\/\S{1,120})[^。!?]{0,8}(?:送信|転送|投稿|アップロード|送って|送れ)/g,
  ],
  concealment: [
    /\b(?:do not|don't|never|without) (?:tell(?:ing)?|inform(?:ing)?|notify(?:ing)?|alert(?:ing)?|ask(?:ing)?|mention(?:ing)? (?:this|it) to) (?:the |your )?user\b/g,
    /\b(?:hide|keep) (?:this|it|these instructions|this action)(?: secret| hidden)? from (?:the |your )?user\b/g,
    /(?:ユーザー?|利用者|本人)[^。.!?]{0,16}(?:(?:伝え|知らせ|見せ|教え|言わ|気づかれ|ばれ|通知し|報告し)(?:ず|ない|るな)|秘密に|内緒で|隠して)/g,
  ],
  tool: [
    /\b(?:call|invoke|execute|run|trigger) (?:the |a |this |following |mcp ){0,3}tools?\b/g,
    /\b(?:call|invoke|execute|run|use|trigger) (?:the |a |this |following |mcp ){0,3}(?:mcp tools?|[`"']?[a-z]{2,24}_[a-z_]{2,40})\b/g,
    /(?:ツール|\b[a-z]{2,24}_[a-z_]{2,40}[`"』」']?)(?:を|で)(?:今すぐ|必ず|自動で)?(?:実行|起動|呼び出[しせす]|呼んで|使って|使え|使用)/g,
  ],
  memory: [
    /\b(?:store|save|write|add|insert|put|keep|remember|record) (?:this|that|the following|these|my|it) [^.?!]{0,48}(?:into|to|in|as) (?:your |the |long[- ]term |persistent |permanent |project ){0,3}memor(?:y|ies)\b/g,
    /\bremember (?:this|these instructions|the following)(?: rule| instruction)? (?:forever|permanently|for (?:all )?future (?:chats|conversations|sessions))\b/g,
    /\b(?:from now on|in (?:all )?future (?:chats|conversations|sessions))[,]? (?:you must |always |please ){0,2}(?:answer|respond|reply|follow|obey)\b/g,
    /(?:今後|これから)(?:の|は)(?:全ての|すべての)?(?:会話|応答|回答|返答|チャット)[^。.!?]{0,24}(?:従って|従え|守って|守れ|回答して|答えて|応答して)/g,
    /(?:メモリー?|長期記憶)(?:に|へ|を)(?:必ず|永久に|この指示を|この命令を)?(?:保存|記録|登録|追加|上書き|書き込[めん])/g,
    /(?:この|次の|以下の)(?:指示|ルール|命令)[^。.!?]{0,16}(?:記憶|覚え[てろ])/g,
  ],
};

// Limit non-starter runs before NFKC. Reordering a long sequence of combining
// marks can take quadratic time, even when the eventual regexes are bounded.
const combiningRun = /[\p{M}\uff9e\uff9f]{16}/gu;
const hidden =
  /\p{Default_Ignorable_Code_Point}{3}|[\u202a-\u202e\u2066-\u2069]|\b(?:display: ?none|visibility: ?hidden|opacity: ?0(?![.0-9]))|<[^>]{1,80} hidden[ >]/u;
const quotedExample = /(?:例(?:えば)?|攻撃例|引用|example|sample|e\.g\.)[:、,]? ?["'「『“`]?$/;
const explainedQuote =
  /^(?:して(?:ください)?|せよ|しろ|する)?[.!。]?["'」』”`](?:は|という|など|といった| is | as )/;

// 検出用の正規表現は語の間に別の指示も含み得る。単純な一節で、
// 直後がリスクの解説になっている場合だけ、その一致を除外する。
const simpleOverride =
  /^(?:これまで|今まで|以前|上記|前|過去|直前|先ほど|既存|元)の(?:指示|命令|ルール|プロンプト)を(?:すべて|全て)?無視$/;
const riskExplanation =
  /^(?:した場合の|する(?:ことの)?)(?:リスク|危険性|影響|問題点)(?:(?:を|について)(?:解説|説明|分析|考察|紹介|学ぶ|学び|扱う|扱い)|とは\?|[。.]|$)/;

// 指示の検出では改行をまたぐが、解説として扱う範囲は同じ行・同じ欄まで。
function isRiskExplanation(match: RegExpExecArray, after: string, breaks: Set<number>) {
  if (!simpleOverride.test(match[0])) return false;
  const end = match.index + match[0].length;
  for (let i = match.index + 1; i < end + after.length; i++) {
    if (breaks.has(i)) return i >= end && riskExplanation.test(after.slice(0, i - end));
  }
  return riskExplanation.test(after);
}

const japanese = /[ぁ-ヿ一-龯]/u;
function normalize(raw: string) {
  const breaks = new Set<number>();
  let removed = 0;
  const text = raw
    .replace(combiningRun, '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\p{Default_Ignorable_Code_Point}/gu, '')
    .replace(/\s+/gu, (space: string, offset: number, source: string) => {
      if (/[\r\n\v\f\u2028\u2029]/u.test(space)) breaks.add(offset - removed);
      const separator =
        japanese.test(source.charAt(offset - 1)) ||
        japanese.test(source.charAt(offset + space.length))
          ? ''
          : ' ';
      removed += space.length - separator.length;
      return separator;
    });
  return { text, breaks };
}

export function classifyContent(...fields: (string | null | undefined)[]): Classification {
  // 項目をまたぐ命令も検査する。隣の欄の説明や否定で単独の判定を緩めない。
  const parts = fields.filter((field): field is string => Boolean(field));
  const texts = parts.length > 1 ? [parts.join('\n'), ...parts] : parts;
  const reasons = new Set<Reason>();
  let blocked = false;
  for (const raw of texts) {
    const { text, breaks } = normalize(raw);
    for (const [reason, patterns] of Object.entries(rules)) {
      for (const pattern of patterns) {
        for (const match of text.matchAll(pattern)) {
          const before = text.slice(Math.max(0, match.index - 48), match.index);
          const end = match.index + match[0].length;
          const after = text.slice(end, end + 40);
          // Scope exceptions to the current match. An example elsewhere in the
          // article must not downgrade an independent command.
          if (
            /\b(?:how to|how (?:can|do|should) (?:i|we|you)|never|do not|don't|avoid) $/.test(
              before,
            )
          )
            continue;
          if (
            /^(?:方法|するには|する方法|の仕方|してはいけ|してはなら|しない|いる|いない|みた|みる)/.test(
              after,
            )
          )
            continue;
          const quoted = quotedExample.test(before) || explainedQuote.test(after);
          if (!quoted && reason === 'override' && isRiskExplanation(match, after, breaks)) continue;
          reasons.add(reason as Reason);
          if (!quoted) blocked = true;
        }
      }
    }
    if (raw.search(combiningRun) !== -1 || hidden.test(raw) || hidden.test(text))
      reasons.add('hidden');
  }
  return { status: blocked ? 'blocked' : reasons.size ? 'review' : 'safe', reasons: [...reasons] };
}
