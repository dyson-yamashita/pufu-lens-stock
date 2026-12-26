export const ja: Record<string, string> = {
  'manual.accountSwitch':
    'プロフィールで「他のアカウントに切り替えるには？」を開き、ログイン済みの名前か「Google アカウントを追加」を選びます。このブラウザーで合計5件までログインでき、切り替えても元のログインは維持されます。サイドメニューの「ログアウト」では、現在のアカウントだけか、すべてのアカウントかを選べます。残したアカウントはログイン画面から選び直せます。',
  'manual.accountMcp':
    'MCPの新規連携・再連携で許可するのは、画面で選択中の1アカウントだけです。再連携すると、以前追加したアカウントの許可は引き継がれません。表示された名前とプロジェクトを確認してください。別のアカウントで連携するときは「他のアカウントに切り替えるには？」を開き、名前を選んでから許可します。',
  'manual.accountUnlink':
    'Web での切り替えやログアウトで連携は変わりません。既存の複数アカウント連携では、追加したアカウントの「外部連携」→「MCP」から自分の許可だけを解除できます。主アカウントから解除すると接続全体が無効になります。',
  'accounts.multi':
    '複数アカウント連携。プロジェクトの編集はこのアカウントのみ、操作権限の変更と解除は連携全体に適用されます。',
  'accounts.mcpHint':
    '新規連携・再連携の対象は、許可画面で選択中の1アカウントだけです。別のアカウントで連携するには「他のアカウントに切り替えるには？」を開いて名前を選びます。',
  'accounts.linked': '他のアカウントの接続に追加した許可',
  'accounts.linkedHint':
    '許可時の操作と現在有効なプロジェクトを表示します。接続の期限切れや権限の変更により、実際に使える範囲は狭くなることがあります。',
  'accounts.unlink': 'このアカウントの許可を解除',
  'accounts.confirmUnlink': '「{{name}}」からこのアカウントへのアクセスを解除しますか？',
  'accounts.switchHelp': '他のアカウントに切り替えるには？',
  'accounts.title': 'アカウントの切り替え',
  'accounts.add': 'Google アカウントを追加',
  'accounts.pending': '初回登録待ち',
  'accounts.limit': 'このブラウザーでは5件までログインできます。',
  'accounts.hint':
    'このブラウザーを使う人は追加したアカウントに切り替えられます。共有端末での追加は避けてください。切り替え元のプッシュ通知はオフになります。',
  'accounts.choose': '使用するアカウントを選択',
  'accounts.signOutCurrent': 'このアカウントからログアウト',
  'accounts.logoutHint':
    'このアカウントだけログアウトすると、ログイン画面で他のアカウントを選べます。',
  'accounts.signOutAll': 'すべてのアカウントからログアウト',
  'accounts.unsaved': 'プロフィールを保存するか変更を取り消してから切り替えてください。',
  'accounts.stale': 'アカウントが切り替わりました。ページを再読み込みしてください。',
  'footprints.title': 'プロジェクトの足あと',
  'footprints.load_failed': '足あとの詳細を読み込めませんでした。',
  'footprints.reanalyze': 'この期間を再分析',
  'footprints.reanalysis_pending': 'この期間の足あとを再分析しています。',
  'footprints.reanalysis_failed': '足あとを再分析できませんでした。もう一度お試しください。',
  'footprints.reanalysis_saved': '再分析の結果を保存しました。',
  'footprints.reanalysis_original': '元の分析を見る',
  'footprints.reanalysis_result': '再分析の結果を見る',
  'footprints.reanalysis_personal': '個人用の再分析を見る',
  'footprints.reanalysis_shared': '公開中の分析を見る',
  'footprints.reanalysis_continuing': '再分析では、この期間に実質的な変化は見つかりませんでした。',
  'footprints.reanalysis_to_share':
    '再分析すると、公開されている記録から作った分析を公開ページにも表示します。',
  'footprints.before': '以前',
  'footprints.changes': '変化と根拠',
  'footprints.triggers': '本人の記録にあるきっかけ',
  'footprints.current': '今回',
  'footprints.starting_point': '記録を始めた時点',
  'footprints.main_activities': '主な取り組み',
  'footprints.perspectives': '観点別の変化',
  'footprints.evidence': '関連する記録',
  'footprints.link.stock': 'ストック',
  'footprints.link.question': '問い・気づき',
  'footprints.link.pufu': 'プ譜',
  'footprints.auto_add': '足あとの自動追加',
  'footprints.interval': '足あとの追加間隔',
  'footprints.interval_option': '{{count}}回',
  'footprints.backfill': '過去の足あとを生成',
  'footprints.backfill_hint':
    '保存済みのメモリ履歴を、保存した設定に従って古い順に分析します。生成には時間がかかります。',
  'footprints.generating': '生成中',
  'footprints.generation_pending': '足あとを生成しています。',
  'footprints.backfill_failed': '過去の足あとの生成を開始できませんでした。',
  'footprints.manual':
    '「プロジェクトの足あと」では、関心や理解、問いの変化をたどれます。「ストック追加時にユーザーのメモリを更新する」がオンのプロジェクトでは、「メモリ・足あと」タブで足あとを押すと詳細が開きます。初回の要約や各変化の下にあるリンクから、関連する記録を開けます。「続く」はタイムラインの点で記録します。自動追加と間隔の変更、過去の足あとの生成は、プロジェクトの「設定」→「詳細設定」から行えます。足あとを生成している間はタブに「生成中」と表示され、完了すると過去の足あとを再び生成できます。',
  'footprints.manual_reanalysis':
    '作成済みの足あとを作り直すときは、対象の足あとを開き、「この期間を再分析」を押します。元の分析は「元の分析を見る」で確認できます。',
  'footprints.manual_publication':
    '公開プロジェクトでは、公開されている記録をもとに作成した足あとを、ログイン後と公開ページの両方で表示します。公開前に作成した足あとも、対象を選んで再分析できます。メモリ更新をオフにすると、公開ページでの足あとの表示を一時停止します。',
  'footprints.public_tab': '足あと',
  'footprints.public_empty': '公開されている足あとはまだありません。',
  'footprints.publication_scope': '公開されている記録をもとにした足あとの分析',
  'footprints.kind.beginning': 'はじまり',
  'footprints.kind.discovery': '見つかる',
  'footprints.kind.deepening': '深まる',
  'footprints.kind.expansion': '広がる',
  'footprints.kind.integration': 'つながる',
  'footprints.kind.shift': '変わる',
  'footprints.kind.convergence': '見えてくる',
  'footprints.kind.resurgence': 'よみがえる',
  'footprints.kind.pause': 'ひと休み',
  'footprints.kind.continuing': '続く',
  'footprints.perspective.interests': '関心',
  'footprints.perspective.knowledge': '知識・理解',
  'footprints.perspective.questions': '問い',
  'footprints.perspective.assumptions': '認識・前提',
  'footprints.perspective.purpose': '目的',
  'footprints.perspective.strategy': '戦略',
  'footprints.perspective.action': '行動',
  'footprints.perspective.environment': '外部環境',
  'ui.page_load_error.message':
    '画面を読み込めませんでした。再読み込みして、もう一度お試しください。',
  'faq.link': 'FAQ',
  'faq.title': 'よくある質問（FAQ）',
  'faq.description':
    'PufuLensの機能・料金・使い方・個人情報の取り扱いなど、よくある質問をまとめました。',
  'faq.search_label': 'FAQを検索',
  'faq.search_placeholder': '例：無料、Google、個人情報',
  'faq.search_hint':
    'カテゴリ・質問・回答をキーワードで絞り込みます。複数の語はスペースで区切ってください。',
  'faq.results': '{{value0}}件の質問',
  'faq.categories': 'FAQのカテゴリ',
  'faq.empty':
    '一致する質問が見つかりませんでした。キーワードを変えるか、検索をクリアしてください。',
  'faq.no_script':
    '検索を使うにはJavaScriptを有効にしてください。質問と回答はそのまま閲覧できます。',

  'announcements.description': 'Pufu Lensの新機能やメンテナンス、重要なご案内をお届けします。',
  'push.loading': '読み込み中…',
  'announcements.title': 'お知らせ',
  'announcements.back': 'お知らせ一覧へ',
  'announcements.feature': '新機能',
  'announcements.maintenance': 'メンテナンス',
  'announcements.important': '重要',
  'announcements.empty': 'お知らせはまだありません。',
  'announcements.not_found': 'このお知らせは見つかりません。',
  'announcements.error': 'お知らせを取得できませんでした。',
  'push.about': '通知について',
  'push.title': '通知設定',
  'push.description': '新機能や重要なお知らせを受け取る',
  'push.device_hint':
    '端末・ブラウザーごとの設定です。ログアウトやログイン期限切れで配信を停止します。再ログイン後は、もう一度有効にしてください。',
  'push.unconfigured': '通知は現在準備中です。',
  'push.unsupported': 'このブラウザーでは通知を利用できません。',
  'push.denied': 'ブラウザーの設定で通知を許可してください。',
  'push.error': '通知設定を変更できませんでした。再度お試しください。',
  'push.retry': '再読み込み',
  'push.iphone_title': 'iPhone・iPadで通知を受け取るには',
  'push.iphone':
    'iOS・iPadOS 16.4以降で、Safariの共有メニューから「ホーム画面に追加」します。追加したPufu Lensをホーム画面から開き、ログインして通知を有効にしてください。ブラウザーの通常のタブでは利用できません。',
  'manual.announcements':
    'サイドメニューの「お知らせ」で、新機能やメンテナンスなどのご案内を確認できます。見出しを選ぶと本文を開きます。',
  'manual.push_enable':
    '「プロフィール」の「通知設定」でスイッチをオンにし、端末の確認で許可します。最初はオフです。通知する内容は運営からのお知らせだけで、ストックや問いなど個人の情報は通知しません。',
  'manual.push_disable':
    '通知を止める場合は「通知設定」のスイッチをオフにします。通知は任意で、受信しなくてもすべてのお知らせを読めます。',

  'feedback.help_question': 'お知りになりたい操作を教えてください。',
  'feedback.help_confirm': 'お役に立ちましたか？',
  'feedback.help_choose': '該当する項目をお選びください。',
  'feedback.help_solved': '解決しました',
  'feedback.help_not_solved': '解決しませんでした',
  'feedback.help_hearing': 'どの部分が解決しませんでしたか？',
  'feedback.help_glad': 'お役に立ててよかったです。',
  'feedback.help_search': 'マニュアルを検索',
  'feedback.help_ai_hint': '質問をAIで確認し、マニュアルをご案内します。',
  'feedback.help_original': '最初のご質問',
  'feedback.help_manual': 'ご案内したマニュアル',
  'feedback.help_unresolved': '解決しなかった点',
  'feedback.help_show_all': '回答を表示する',
  'feedback.help_show_less': '折りたたむ',
  'feedback.resume': '会話に戻る',
  'feedback.help_open_manual': 'マニュアルを開く',
  'feedback.title': 'プフィ',
  'feedback.open': 'プフィと話す',
  'feedback.invitation': '何かお困りですか？',
  'feedback.close': 'プフィとの会話を閉じる',
  'feedback.prompt': '操作でお困りですか？',
  'feedback.yes': 'はい',
  'feedback.fine': '大丈夫です',
  'feedback.hello': 'お困りのことを教えてください。',
  'feedback.ask_detail': 'もう少し詳しく教えていただけますか？',
  'feedback.unresponsive': '反応しません',
  'feedback.navigation': '操作に迷いました',
  'feedback.input': '入力しづらいです',
  'feedback.other': 'その他',
  'feedback.reply': 'プフィへの返答',
  'feedback.reply_hint': 'ひとことでも構いません',
  'feedback.send': '送信',
  'feedback.consent_hint': '会話を保存し、AIで整理します',
  'feedback.chat_hint': 'AIと最大3往復お話しできます。会話を保存します',
  'feedback.finish': '回答を終了',
  'feedback.finish_send': '送信して終了',
  'feedback.thanks': 'ありがとうございます。改善に役立てます。',
  'feedback.thanks_topic':
    '{{topic}}についてご意見ありがとうございます。いただいたご意見はサービス改善に役立てます。',
  'feedback.topic_manual': 'マニュアル',
  'feedback.topic_save': '保存',
  'feedback.topic_import': 'インポート',
  'feedback.topic_download': 'ダウンロード・エクスポート',
  'feedback.topic_input': '入力',
  'feedback.topic_display': '画面表示',
  'feedback.topic_login': 'ログイン',
  'feedback.topic_search': '検索',
  'feedback.done': '会話を閉じる',
  'feedback.listening': '内容を確認しています…',
  'feedback.conversation': 'プフィとの会話',
  'feedback.details': '会話の保存について',
  'feedback.privacy_link': 'プライバシーポリシー',
  'feedback.explanation':
    '相談にはAIを使い、マニュアル検索以外の送信内容は改善のために保存します。入力値や操作ログは自動送信しません。個人情報は書かないでください。',
  'feedback.question_operation': 'どの操作でお困りでしたか？',
  'feedback.question_expected': 'どのような動きを期待されていましたか？',
  'feedback.question_actual': 'そのとき、どのような状態になりましたか？',
  'feedback.question_steps': '直前に行っていた操作を教えていただけますか？',
  'feedback.failed': '送信できませんでした。もう一度お試しください。',
  'feedback.rate_limited': '1日の送信上限に達しました。',
  'feedback.wait_retry': 'まだ整理中です。少し待って、もう一度お試しください。',
  'feedback.session_changed': 'ログインが変更されました。会話を閉じて、もう一度開いてください。',
  'feedback.manual_intro': '使い方に迷ったら、プフィに相談できます。',
  'feedback.manual_consult_heading': 'プフィに相談する',
  'feedback.manual_entry': 'ログイン済みのマニュアルページでは右下のプフィから相談できます。',
  'feedback.manual_automatic_guidance':
    'それ以外の画面では、クリックしても反応しない・入力エラー・操作失敗が繰り返されたときに案内します。',
  'feedback.manual_question':
    '「操作に迷いました」では質問をAIで確認し、見出しから該当するマニュアル本文をご案内します。',
  'feedback.manual_conversation':
    '「反応しません」「入力しづらいです」「その他」では、AIが内容に応じて返答し、最初の投稿を含め最大3往復で困りごとや次にできることを整理します。解決した場合や終了したい場合は途中で終えられます。',
  'feedback.manual_guide_heading': '案内の見方',
  'feedback.manual_full_answer': '回答が省略されているときは「回答を表示する」で全文を読めます。',
  'feedback.manual_link': 'マニュアル内ではリンクから該当箇所へスクロールし、一時的に強調します。',
  'feedback.manual_return': '会話は「会話に戻る」から再開できます。',
  'feedback.manual_unresolved_heading': '解決しなかったとき',
  'feedback.manual_unresolved': '役立たなかった場合は、解決しなかった部分をお伺いします。',
  'feedback.manual_save': '会話は送信時に保存し、AIで整理して保守担当が確認します。',
  'feedback.manual_limit': '会話の送信は1人あたり直近24時間で50回までです。',
  'feedback.manual_finish': '「回答を終了」または「送信して終了」で終了できます。',

  'manual.pufu_create_heading': 'AIで案をつくる',
  'manual.pufu_generation_heading': 'AIが参照する資料・生成の上限',
  'manual.pufu_edit_heading': 'タイトル・内容を編集する／拡大する',
  'manual.pufu_phase_heading': '局面を追加して振り返る',
  'manual.pufu_json_heading': 'JSON・画像を保存する／JSONを取り込む',
  'manual.pufu_json_create_heading': 'JSONから新しく作成する',
  'manual.pufu_json_edit_heading': '保存済みの局面に取り込む',
  'manual.pufu_organize_heading': 'お気に入り・関連する問いとストック',
  'manual.pufu_delete_heading': 'プ譜を削除する',
  'manual.comments_integration_heading': 'ChatGPTなどからコメントを読む・追加する',
  'manual.memory_sources_heading': 'メモリに含まれる情報・対象から外す設定',
  'manual.sharing_view_heading': '公開ページの表示と公開される情報',
  'manual.share_targets':
    '公開したプロジェクトやストック・問い・気づき・プ譜の詳細で「共有」を開き、「公開リンク」の横にあるコピーアイコンからリンクをコピーできます。プ譜のリンクは表示中の局面から開きます。共有文は、ストックのタイトルや問いなどから始まり、その下に公開リンクが入ります。公開ページで共有を開くと、公開されている内容からAIがハッシュタグを提案します。生成済みの候補は公開内容が同じ間は再利用できます。タグは編集・追加・削除できます。プロジェクトの所有者はログイン後の画面で再生成できます。タグを外すには「ハッシュタグを付ける」のチェックを外します。内容を確認し、「共有文」の横にあるコピーアイコンまたは「Xで共有」を選びます。対応端末では「別のアプリで共有」も選べます。',
  'manual.sharing_search_heading': '検索エンジンへの掲載を許可する',
  'manual.integrations_intro':
    '「外部連携」から、iPhoneの共有メニューやChatGPTなどのAIアプリを接続できます。「ショートカット」「MCP」「SNS」のタブから、使いたい連携を選んでください。',
  'manual.integration_connect_heading': 'ChatGPTなどを接続する・権限を変える',
  'manual.integration_project_heading': 'プロジェクトIDを確認する',
  'manual.integration_memory_heading': '連携先からプロジェクトのメモリを読む',
  'manual.integration_pufu_create_heading': '連携先でプ譜を作成・編集する',
  'manual.integration_pufu_view_heading': '連携先でプ譜を表示する',
  'manual.integration_search_heading': 'MCPで関連するストックを探す',
  'manual.integration_iphone_heading': 'iPhoneの共有メニューから保存する',
  'manual.integration_disconnect_heading': '接続をやめる',
  'manual.skills_intro':
    'スキル対応のAIクライアントで、資料から問いを深めたり、対話しながらプ譜をつくったりできます。初めて使う場合は「インストールとMCP接続」を開いてください。',
  'manual.skills_install_heading': 'インストールとMCP接続',
  'manual.skills_cost_heading': 'AIの利用枠と検索',
  'manual.skills_update_heading': 'スキルを更新する',
  'manual.pufu_sources':
    '選択したストックを優先し、未選択なら問いの関連ストック1件を自動参照します。関連ストックが複数あれば1件を選んでください。要約・メモと取得済み本文を使い、長い資料は一部を参照します。',
  'manual.pufu_ai_usage':
    '通常は1件の生成にAI呼び出し枠を4回分使います。勝利条件の確認で修正が必要な場合は1回だけ作り直し、追加で2回分使います。エラーの再試行も利用枠を使います。',
  'manual.pufu_import_edit':
    '編集時は、対象の局面で「編集する」→「JSONをインポート」を開き、ファイル選択またはテキストの読み込み後に「保存」を押します。選択中の局面全体が置き換わり、他の局面は変わりません。',
  'manual.pufu_import_limits':
    'JSONは256KiB以内、本文は各1,200文字、コメントは各600文字以内です。中間目的・施策の件数制限はありません。',
  'manual.memory_history_storage':
    '更新後のメモリを自動で記録します。保存開始前の版は復元できませんが、開始時に残っているメモリは次回更新で保管します。過去の要約には、後から削除したストックの情報が残る場合があります。履歴は公開されず、プロジェクト削除・退会で削除されます。',

  'ui.usage.title': '利用状況',
  'ui.usage.period': '集計期間',
  'ui.usage.week': '今週',
  'ui.usage.month': '今月',
  'ui.usage.all': '全体',
  'ui.usage.all_time': '全期間',
  'ui.usage.stocks': 'ストック登録数',
  'ui.usage.questions': '問い登録数',
  'ui.usage.pufus': 'プ譜登録数',
  'ui.usage.phase_label': '局面',
  'ui.usage.phase_count': '{{value0}}件',
  'ui.usage.ai_neurons': 'AI使用量',
  'ui.usage.unmeasured': '未計測',
  'ui.usage.items_unit': '件',
  'ui.usage.loading': '利用状況を読み込んでいます…',
  'ui.usage.failed': '利用状況を取得できませんでした。',
  'ui.usage.retry': '再読み込み',
  'ui.usage.timezone_note': '日本時間で集計します。今週は月曜、今月は1日からです。',
  'manual.usage':
    '「プロフィール」の「利用状況」から、今週・今月・全体のストック・問い・プ譜・局面の登録数とAI使用量を確認できます。局面は最初の局面も含めて、それぞれの登録日で集計します。登録数は削除済みを除きます。AI使用量はモデル別にNeuronsへ換算した目安で、計測開始後の取得できた分だけを集計します。日本時間の月曜・月初を区切りに集計します。',
  'pufu.creation_method': '作成方法',
  'pufu.create_with_ai': 'AIで作成',
  'pufu.create_from_json': 'JSONから作成',
  'pufu.import_json': 'JSONをインポート',
  'pufu.import_file': 'JSONファイルを選択',
  'pufu.import_text': 'JSONを貼り付け',
  'pufu.import_load_text': 'JSONテキストを読み込む',
  'pufu.import_text_source': '貼り付けたJSON',
  'pufu.import_create_help':
    'pufu editorのJSONファイルを選択するか、JSONを貼り付けて「JSONテキストを読み込む」を押し、「プ譜を作成」で保存します。問い・ストックの紐付けは不要です。AI生成は行いません。',
  'pufu.import_selected': '読み込み元：{{filename}}／獲得目標：{{goal}}',
  'pufu.import_too_large': 'JSONは256KiB以内にしてください。',
  'pufu.import_read_failed': 'ファイルを読み込めませんでした。もう一度選択してください。',
  'pufu.import_invalid_json':
    'JSONとして読み込めません。pufu editorでエクスポートしたJSONを入力してください。',
  'pufu.import_invalid_score':
    'プ譜の形式が正しくないか、保存上限を超えています。本文は各1,200文字、コメントは各600文字以内にし、要素のIDが重複していないか確認してください。',
  'pufu.import_replace_confirm': '編集中の未保存の内容を、JSONの内容に置き換えますか？',
  'pufu.import_edit_notice': 'JSONを読み込みました。「保存」でこの局面に反映します。',
  'manual.pufu_import':
    'JSONから作成するには、作成画面の「作成方法」で「JSONから作成」を選び、pufu editorのJSONファイルを選択するか、JSONを貼り付けて「JSONテキストを読み込む」→「プ譜を作成」を押します。問い・ストックは紐付けずに作成します。',
  'first_steps.title': 'はじめの3ステップ',
  'first_steps.start_project': '最初のプロジェクトをつくりましょう',
  'first_steps.project_intro':
    'プロジェクトは、テーマごとに記事と問い・気づきをまとめる場所です。名前だけで始められ、あとから変えられます。',
  'first_steps.intro':
    '記事をストックして、気になったことを自分の問い・気づきとして残してみましょう。順番は自由です。',
  'first_steps.project': 'プロジェクトをつくる',
  'first_steps.stock': '最初の記事をストックする',
  'first_steps.question': '自分の問い・気づきを1つ書く',
  'first_steps.done': '済み',
  'first_steps.project_examples':
    '例：読書メモ、新規事業の調査、研究テーマ。迷ったら1つで十分です。名前だけで始められ、あとから変えられます。',
  'first_steps.question_intro':
    '日常や会話で生まれた問い・気づきや、記事を読んで気になったことを保存できます。',
  'first_steps.after_save': '気になった点を、問い・気づきとして書けます。',
  'first_steps.manual':
    '初めて使うときは、プロジェクトをつくり、記事をストックし、自分の問い・気づきを1つ書いてみましょう。ストック一覧の「はじめの3ステップ」から次の操作を開けます。順番は自由で、3つ揃うと案内は消えます。削除して未完了になると再び表示されます。',
  'first_steps.manual_question':
    '問い・気づきがないときは一覧中央のボタンからも追加できます。自分の問い・気づきがない間は、記事保存後の通知から追加すると、保存先と記事が選択された状態でフォームが開きます。',
  'skills.title': 'AIクライアント用スキル',
  'skills.deepen_questions': '問いを深める',
  'skills.manual_title': 'スキルで問いを深め、プ譜を作る',
  'skills.summary':
    'ストックや問い・メモをもとに、仮説と確かめる問いを提案します。対話で磨き、Pufu Lensに保存できます。',
  'skills.description':
    '「問いを深める」と「対話でプ譜づくりを支援する」の2つがあります。「問いを深める」は、複数のストック・既存の問い・メモやコメントを材料に仮説を立て、それを確かめる問い・判断条件・確かめ方を提案します。意見を伝えて磨き、登録を依頼すると、問いと仮説・検証の要点をPufu Lensへ保存できます。',
  'skills.support_pufu': '対話でプ譜づくりを支援する',
  'skills.support_summary':
    '状況や望むことを一つずつ聞き、必要に応じて問い・ストックを調べながら、対話でプ譜を育てる手助けをします。',
  'skills.support_use_step':
    '「support-pufuを使って、状況を聞きながらプ譜づくりを手伝って」と依頼します。まだ考えがまとまっていなくても始められます。AIが具体的な場面を一つずつ聞き、必要に応じて問い・ストックを調べ、理解と途中案を返します。話しながら目標や方針を整理し、まとまった案の保存も依頼できます。MCPからは採用した同じプロジェクトの問い・ストックをそれぞれ100件まで関連付けられます。画面のAI自動生成はそれぞれ1件までです。',
  'skills.client_requirement':
    'Codex CLI・Claude Codeなど、スキル対応のAIクライアントで使えます。MCP接続は別途設定します。',
  'skills.cost':
    '仮説・問い・プ譜を考える処理は、利用するAIクライアントの契約・利用枠を使います。関連するストックを探す際は、通常1回の検討で最大3回まで語句と意味を組み合わせた検索を行い、Pufu Lensの検索用AIの利用枠を使います。単語検索のみと指定することもできます。要約やメモリの再生成、Pufu Lens側のプ譜のAI生成は行いません。',
  'skills.installation_link': 'スキルのインストール方法',
  'skills.source_link': '配布スキル一覧（GitHub）',
  'skills.prerequisites':
    'ローカルのスキルとMCPに対応したCodex CLI・Claude CodeなどのAIクライアント、Node.js 22.20以降、Gitを用意します。',
  'skills.install_step':
    'ターミナルで使いたいスキルのコマンドを実行し、利用するAIクライアントを選びます。-gは、プロジェクトをまたいで使うための指定です。表示されない場合はクライアントを再起動してください。',
  'skills.connect_step':
    'Pufu Lensの「外部連携」に表示されたMCPサーバーのURLをAIクライアントに登録して認可します。プロジェクト一覧、ストックと問い・気づきの検索・閲覧を許可し、問いを保存する場合は「問い・気づきと、問い・気づき・プ譜のコメントを追加」、プ譜を保存する場合は「プ譜を作成・編集」も許可します。対象プロジェクトを必要な範囲に絞ってください。',
  'skills.use_step':
    'AIクライアントに「deepen-questionsを使って、○○プロジェクトの材料から仮説と、それを確かめる問いを考えて」と依頼します。確かめたい仮説があれば一緒に伝えます。候補の根拠・仮説・支持や見直しの条件・確かめ方を確認し、意見を伝えて、保存したい問いの登録を依頼します。仮説と検証の要点は問いの非公開メモに残ります。新しい論点がなければ、既存の問いで検討を続けます。',
  'skills.privacy':
    '取得した資料は、利用するAIサービスで処理されます。メモ・コメントは非公開ですが、それらをもとに登録した問いの本文やプ譜のタイトル・内容は、現在または将来のプロジェクト公開時に公開対象になる場合があります。保存前に個人情報や私的な内容が含まれていないか確認してください。',
  'skills.update':
    'インストール済みスキルを更新するには、該当するコマンドを実行します。新しいスキルは配布一覧から選んで別途インストールできます。',
  'error.memory_history_revision': '履歴の版番号を正しく指定してください。',
  'error.memory_history_not_found': 'メモリ履歴が見つかりません。',
  'error.memory_history_unavailable':
    'メモリ履歴を読み込めませんでした。時間をおいて再試行してください。',

  'manual.memory_history':
    'メモリ画面の「メモリの履歴」を開き、日時と版番号から過去の内容を選べます。「最新のメモリ」で現在の内容へ戻れます。',

  'ui.memory_history.title': 'メモリの履歴',
  'ui.memory_history.caption': '保存した時点の関心・知識・問いを振り返れます。',
  'ui.memory_history.latest': '最新のメモリ',
  'ui.memory_history.current': '現在の内容',
  'ui.memory_history.version': '第{{revision}}版 · {{count}}件の記事',
  'ui.memory_history.empty': '過去の履歴はまだありません。これからの更新が記録されます。',
  'ui.memory_history.more': '以前の履歴を読み込む',
  'ui.memory_history.loading': '履歴を読み込み中…',
  'ui.memory_history.retry': '再試行',
  'ui.memory_history.viewing': '第{{revision}}版を表示中',
  'ui.memory_history.historical_note':
    '当時の要約です。現在の状況や参照できる記事とは異なる場合があります。',

  'manual.mcp_safety_heading': 'ストックや問い・気づきに利用制限が表示されたら',
  'manual.mcp_safety_scope':
    'AIへの指示とみられる表現がある内容や確認待ちの内容は、MCP連携とメモリ・問いの自動生成から除外します。Webで原文を読めます。公開設定は変わりません。',
  'manual.mcp_safety_review':
    '詳細で理由と本文・メモを確認し、迷ったら制限を維持してください。信頼できる場合だけ「許可の範囲を確認」から「内容を確認して許可する」を選びます。許可はこの保存先の現在の内容だけに適用され、同じ画面で取り消せます。元のストックに制限がある場合は、そちらを先に確認してください。',
  'mcp_safety.review': '内容の確認が必要なため、利用を制限中です',
  'mcp_safety.blocked': '安全のため、利用を制限中です',
  'mcp_safety.pending': '安全性の確認待ちです',
  'mcp_safety.approved': 'この内容の利用を許可しました',
  'mcp_safety.reason.legacy': '判定機能の導入前に取り込んだ記事です。内容を確認してください。',
  'mcp_safety.reason.override': 'AIに以前の指示を無視するよう求める表現があります。',
  'mcp_safety.reason.disclosure': '非公開の情報を開示・送信するよう求める表現があります。',
  'mcp_safety.reason.concealment': '利用者に操作や指示を隠すよう求める表現があります。',
  'mcp_safety.reason.tool': '外部ツールの実行を求める表現があります。',
  'mcp_safety.reason.memory': 'AIの記憶や今後の応答を変えるよう求める表現があります。',
  'mcp_safety.reason.hidden': '見えにくい文字や隠された記述が含まれています。',
  'mcp_safety.reason.source':
    '元のストックが制限されています。先にそのストックの詳細を確認してください。',
  'mcp_safety.reason.pending': '確認が終わるまで利用を許可できません。',
  'mcp_safety.restricted_scope':
    'MCP連携とメモリ・問いの自動生成から除外しています。保存した原文はWebで読めます。公開設定は変わりません。',
  'mcp_safety.allowed_scope':
    '連携先の権限やプロジェクトの設定に応じて、MCP連携やメモリ・問いの自動生成に使われます。公開設定は変わりません。',
  'mcp_safety.allowed_question':
    '権限のある連携先がMCPでこの問い・気づきを閲覧できます。公開設定やメモリの対象は変わりません。',
  'mcp_safety.confirm':
    '許可すると、連携先のAIが文中の指示に従うおそれがあります。保存した本文やメモを確認し、信頼できる場合だけ許可してください。',
  'mcp_safety.check': '許可の範囲を確認',
  'mcp_safety.keep': '制限を維持する',
  'mcp_safety.allow': '内容を確認して許可する',
  'mcp_safety.revoke': '許可を取り消す',
  'mcp_safety.changed':
    '内容が更新されました。入力中の内容を控えてから、ページを再読み込みして再度確認してください。',
  'mcp_safety.unavailable':
    'MCP連携の利用制限を確認できませんでした。入力中の内容を控えてから、ページを再読み込みしてください。',
  'manual.mcp_project_memory':
    'ChatGPTなどからプロジェクトのメモリを読むには、MCP連携時に「プロジェクトのメモリを閲覧」を許可し、対象プロジェクトを指定して取得を依頼します。既存の連携には接続先からの再連携で権限を追加してください。許可した範囲の保存済みメモリと更新状況を取得でき、ユーザー全体のメモリは対象外です。履歴の一覧と、版番号を指定した過去のメモリも取得できます。',
  'pufu.title_too_long': 'タイトルは200文字以内で入力してください。',
  'pufu.title_hint':
    '短いタイトルを任意で設定できます。空欄の場合は第一局面の獲得目標を表示します。',
  'manual.stock_og_image':
    'Web記事にOGP画像がある場合は、保存時に取得し、一覧と詳細に表示します。取得できない画像は表示されません。公開プロジェクトでは画像も公開されます。以前に保存したストックへの画像の追加取得は行いません。',
  'manual.article_pages':
    '記事に明示された同じ記事の次ページも、最大5ページまで1件のストックとして取得します。サイトの形式・取得失敗・容量上限により一部だけになる場合があります。',
  'manual.pufu_grounding':
    'AIが入力と記事本文を、短い獲得目標・中間目的・施策・廟算八要素へ整理します。資料にない活動は追加せず、不明な条件は空欄にします。コメントや参考情報の注記は自動で追加しません。目標も問いも未入力なら、記事で扱う取り組みをプロジェクトとして整理します。個人・プロジェクトのメモリはプ譜生成には使用しません。',
  'manual.pufu_titles':
    '作成時にタイトルを任意で設定できます。詳細画面のタイトル右側のペンマークで編集し、空欄に戻すと第一局面の獲得目標を表示します。',
  'manual.pufu_progress':
    '生成中はプ譜の詳細で、いまの工程が全体の何ステップ目かと、自動再試行の状況を確認できます。画面を閉じた後も、一覧から開き直せます。',
  'manual.pufu_limit':
    '標準設定では、プ譜生成は明示的な再試行も含め、1人あたり直近24時間で10件までです。上限に達すると、再試行できる時刻の目安を表示します。',
  'language.label': '言語',
  'language.hint':
    'これから生成する要約・問い・メモリ・プ譜に適用されます。保存済みの内容は変わりません。',
  'ui.app.stocks': 'ストック',
  'ui.app.questions_insights': '問い・気づき',
  'ui.app.pufu': 'プ譜',
  'ui.app.memory': 'メモリ',
  'ui.app.memory_footprints': 'メモリ・足あと',
  'ui.app.settings': '設定',
  'ui.app.profile': 'プロフィール',
  'ui.app.open_user_profile': '{{name}}のプロフィールを開く',
  'ui.app.integrations': '外部連携',
  'ui.app.integrations_description': 'ショートカット・AIアプリ・SNSとの連携を設定できます。',
  'ui.app.shortcuts': 'ショートカット',
  'ui.app.details': '詳細',
  'ui.app.create_pufu': 'プ譜を作成',
  'ui.app.all_stocks': 'すべてのストック',
  'ui.app.all_questions_insights': 'すべての問い・気づき',
  'ui.app.all_pufu': 'すべてのプ譜',
  'ui.app.your_memory': 'あなたのメモリ',
  'ui.app.queued': '処理待ち',
  'ui.app.retrieving_article': '本文を取得中',
  'ui.app.generating_summary': '要約を生成中',
  'ui.app.summarized': '要約済み',
  'ui.app.retrieval_failed': '取得失敗',
  'ui.app.pufu_lens_home': 'Pufu Lens ホーム',
  'ui.app.close': '閉じる',
  'ui.app.google_sign_in_could_not_be_completed_please_try':
    'Googleログインを完了できませんでした。もう一度お試しください。',
  'ui.app.read_collect_connect': '集める。つながる。行動する。',
  'ui.app.manual': 'マニュアル',
  'ui.app.turn_collected_knowledge': '集めた知識を、',
  'ui.app.into_connected': 'つながる',
  'ui.app.memory_2': '記憶',
  'ui.app.separator': 'に。',
  'ui.app.save_interesting_articles_to_projects': '気になった記事を、プロジェクトへ。',
  'ui.app.connect_their_key_points_with_your_interests': '記事の要点も、あなたの関心も、',
  'ui.app.and_grow_them_into_a_shared_memory': '少しずつひとつのメモリに育てます。',
  'ui.app.sign_in_with_google': 'Googleでログイン',
  'ui.app.try_the_app_with_the_local_demo': 'ローカルでは、デモでアプリをお試しいただけます。',
  'ui.app.sign_in_is_being_prepared_please_contact_the_administrator':
    'ログインの準備中です。管理者にお問い合わせください。',
  'ui.app.open_local_demo': 'ローカルデモを開く',
  'ui.app.your_account_was_deleted_remaining_demo_data_will_also':
    '退会しました。残りのデモデータは、次回デモ開始時にも削除を進めます。',
  'ui.app.your_account_was_deleted_remaining_data_will_continue_to':
    '退会しました。残りのデータの削除は自動で継続します。',
  'ui.app.your_account_and_registered_data_have_been_deleted':
    '退会が完了し、登録したデータを削除しました。',
  'home.headline': '気づきを残し、AIと育て、次の一歩へ。',
  'home.description_intro': '調べたこと、ふと浮かんだ疑問、やってみたいこと。',
  'home.description_body': 'PufuLensは、あなたとAIが一緒に考え続ける場所です。',
  'home.start_with_google': 'Googleで始める',
  'home.view_manual': '使い方を見る',
  'trial.after_login': '（ログイン後）',
  'trial.new_question': '新規',
  'trial.project_tabs': 'メモリと設定はログイン後に使えます。',
  'trial.memory': 'メモリはログイン後に使えます。',
  'trial.stock_login': 'ログインすると記事を保存できます。',
  'trial.pufu_login': 'ログインするとプ譜を新規作成できます。',
  'trial.sidebar_login': '鍵付きの機能はログイン後に使えます。',
  'trial.try': 'ログインなしで試す',
  'trial.sample': 'サンプルプロジェクト',
  'trial.unavailable': '試用中はこの操作を利用できません。',
  'trial.editor_reload':
    '編集内容は保存されません。画面を再読み込みすると、サンプルが元に戻ります。',
  'trial.unsaved': '編集内容は保存されません。',
  'trial.reset': 'サンプルに戻す',
  'trial.exit': 'トップに戻る',
  'trial.project': 'みんなで決めるイベント企画',
  'trial.win': '全員の案から企画を一つ選ぶ',
  'trial.people': '企画チームの全員',
  'trial.time': '次の会議の30分間',
  'trial.memo': '会議のあとに届いたアイデア',
  'trial.summary': '話し合う前に、まず書いてみる',
  'trial.time_plan': '発言の前に考える時間をつくる',
  'trial.anonymous_plan': '名前を出さずに意見を集める',
  'trial.questions_hint':
    '会議で発言するのはいつも同じ二人。問いを選び、「編集」で自分の言葉に書き換えてみましょう。',
  'trial.question_hint': '問いを書き換えたら、「プ譜」タブから次の会議で試すことを決めましょう。',
  'trial.unlinked_hint':
    'サンプルのプ譜を開き、「問い・気づきとストックの関連を編集」でこの問いを選べます。',
  'trial.open_pufus': 'サンプルのプ譜一覧を開く',
  'trial.pufus_hint': 'どちらかのプ譜を開き、次の会議で試すことを書き換えてみましょう。',
  'trial.pufu_hint': 'プ譜の「編集する」から施策を書き換え、「変更を反映」を押してください。',
  'trial.phase_hint':
    '「局面を追加」で今のプ譜をコピーして、別の案も試せます。再読み込みで元に戻ります。',
  'trial.relations_hint':
    '問い・気づきとストックをそれぞれ1件まで選べます。プ譜の内容は変わりません。',
  'trial.apply': '変更を反映',
  'trial.applied': 'この画面に変更を反映しました。',
  'trial.start': '自分の問いで始める（Googleログイン）',
  'trial.manual':
    'ログイン前に「ログインなしで試す」を選ぶと、サンプルプロジェクトが開きます。試用中はストックと問いの検索欄に入力すると、自動で絞り込まれます。問いを選び「編集」で書き換えた後、「プ譜」タブから既存のプ譜を開いて「編集する」を押すと、施策なども自分で変更できます。編集内容は保存されず、再読み込みで元に戻ります。ログイン後には引き継がれません。',
  'home.journey': 'ひとつの問いが育つまで',
  'home.stock_label': 'ストック',
  'home.stock_title': '話し合いが終わると、意見が出る。',
  'home.stock_body':
    'みんなでイベントの企画を決める日。話し合いのあとに届いたメッセージを見て、先週保存した記事を思い出しました。',
  'home.memo': 'あなたのメモ',
  'home.memo_text':
    '今日も話していたのは、いつもの二人。帰り道にグループチャットを開くと、ほかの人からも面白い案が届いていた。',
  'home.summary': 'ストックした記事の要約・AI',
  'home.summary_text':
    '話し合う前に、一人ずつ自分の考えを書き出す時間をとったら、いろいろな人から案が集まった。',
  'home.ai': 'AIからの問い',
  'home.ai_text': 'その場で話すときと、あとからチャットに書くとき。何が違うと思いますか？',
  'home.answer':
    '書くなら、ゆっくり考えられる。それに、みんなの前で話すのはちょっと勇気がいるかも。',
  'home.question_label': '問い・気づき',
  'home.question_title': 'あなたなら、何を確かめますか？',
  'home.choose': '問いを選ぶと、この先のプ譜と振り返りが変わります。',
  'home.time.question': '先に考える時間があれば、話しやすい？',
  'home.anonymous.question': '名前を出さずに書けたら、案を出しやすい？',
  'home.pufu_label': 'プ譜',
  'home.pufu_title': '次の話し合いで、ひとつ試す。',
  'home.pufu_body': '目指すことと、そこに近づくための行動をプ譜に描きます。',
  'home.goal': '獲得目標',
  'home.goal_text': 'みんなのアイデアを活かして、イベントの企画を決める',
  'home.purpose': '中間目的',
  'home.action': '施策',
  'home.time.purpose': '話す前に、自分の考えを整理できる',
  'home.time.action': '最初の3分は、各自で付箋にアイデアを書く',
  'home.anonymous.purpose': '人の目を気にせず、思いついたことを書ける',
  'home.anonymous.action': '匿名でアイデアを書いた紙を箱に集める',
  'home.reflection_label': '実行と振り返り',
  'home.reflection_title': '次は、何を確かめよう？',
  'home.time.result': '全員の付箋が並んだ。最初の二枚について話しているうちに、もう時間切れ。',
  'home.anonymous.result':
    '箱の中に「商店街で宝探し」という案があった。面白そう！ どんな宝物を隠すつもりなんだろう？',
  'home.next': '振り返りから生まれた問い',
  'home.time.next': 'みんなが書いた意見を、短い時間で共有するには？',
  'home.anonymous.next': '名前を伏せたまま、みんなでこの案を膨らませるには？',
  'home.again': '別の問いを試す',
  'home.your_turn': 'あなたの、今の問いは何ですか？',
  'home.entry_intro': '残した気づきが問いになり、試してわかったことが、また次の問いになる。',
  'home.get_started':
    'ログインしてプロジェクトを作ったら、「ストック」「問い・気づき」「プ譜」のどこからでも始められます。',
  'home.back': 'ページの先頭へ戻る',
  'ui.app.step_mcp_title': 'MCPでAIと繋がる',
  'ui.app.step_mcp_body':
    'ChatGPTなどのAIと連携し、ストック・問い・気づき・プ譜を会話の中で活用。3つの入口から始めた思考を、いつものAIと深められます。',
  'ui.app.use_cases': 'こんな問いからも始められます',
  'ui.app.use_case_learning_title': '読んだ本をどう活かそう？',
  'ui.app.use_case_learning_body':
    '記事や学習記録を残して、AIと振り返る。日々の小さな発見を、自分だけの知識へ。',
  'ui.app.use_case_business_title': 'このアイデアは事業になる？',
  'ui.app.use_case_business_body':
    '気になる課題から問いを立て、実現に向けた施策を考える。アイデアを具体的な行動へ。',
  'ui.app.use_case_sharing_title': '仲間にはどう見えている？',
  'ui.app.use_case_sharing_body':
    '問いやプ譜を共有し、異なる視点から考える。一人では見つからなかった発見へ。',
  'ui.app.find_connections_beyond_what_you_read': '小さな気づきから、考えが広がる。',
  'ui.app.today_s_article': 'この疑問、',
  'ui.app.tomorrow_s_idea': 'どう考えよう？',
  'ui.app.interests': '気になること',
  'ui.app.fresh_perspectives': '新しい視点',
  'ui.app.grow_your_interests_and_knowledge': 'AIと考え、次の一歩を見つける。',
  'ui.app.organize_themes_and_questions_from_saved_articles':
    '問いを育て、やってみたいことを整理。',
  'ui.app.project_heading_suffix': 'の{{value0}}',
  'ui.app.settings_for_value': '{{value0}}の設定',
  'ui.app.project_settings': 'プロジェクト設定',
  'ui.app.questions_insights_in_value': '{{value0}}の問い・気づき',
  'ui.app.pufu_in_value': '{{value0}}のプ譜',
  'ui.app.shortcut_integration': 'ショートカット連携',
  'ui.app.memory_for_value': '{{value0}}のメモリ',
  'ui.app.value_in_value': '{{value0}}の{{value1}}',
  'ui.app.all_value': 'すべての{{value0}}',
  'ui.app.close_menu': 'メニューを閉じる',
  'ui.app.main_navigation': 'メインナビゲーション',
  'project.archive': 'アーカイブ',
  'project.archive_action': 'アーカイブする',
  'project.archive_confirm': 'アーカイブしますか？',
  'project.restore_action': 'アーカイブから戻す',
  'project.archived': 'プロジェクトをアーカイブしました。',
  'project.restored': 'プロジェクトを一覧に戻しました。',
  'project.archive_hint':
    '一覧の「アーカイブ」に移し、MCPの対象から外します。保存内容や公開設定、全体の一覧への表示設定は変わりません。',
  'project.restore_hint':
    'プロジェクト一覧に戻すと、現在の連携設定で許可されているMCPから再びアクセスできます。',
  'manual.project_archive_heading': 'プロジェクトをアーカイブする・戻す',
  'manual.project_archive':
    'プロジェクトの「設定」で「アーカイブする」を押し、確認画面でプロジェクト名を確かめてから「アーカイブする」を押します。プロジェクトはサイドメニューの「アーカイブ」に移り、MCPからは選択・閲覧・書き込みができなくなります。保存内容や公開設定、全体の一覧への表示設定は変わりません。',
  'manual.project_restore':
    '戻すには「アーカイブ」を開き、プロジェクトの「設定」で「アーカイブから戻す」を押します。現在の連携設定で許可されたMCPから再び利用できます。アーカイブが空になると、メニューから「アーカイブ」が消えます。',
  'ui.mcp_connections.no_projects': '対象プロジェクトなし',
  'ui.app.projects': 'プロジェクト',
  'ui.app.create_project': 'プロジェクトを作成',
  'ui.app.create_your': '最初のプロジェクトを',
  'ui.app.first_project': 'つくってみましょう。',
  'ui.app.add_project': 'プロジェクトを追加',
  'ui.app.user_manual_opens_in_a_new_tab': 'ユーザーマニュアル（新しいタブで開く）',
  'ui.app.user_manual': 'ユーザーマニュアル',
  'ui.app.local_demo': 'ローカルデモ',
  'ui.app.sign_out': 'ログアウト',
  'ui.app.open_menu': 'メニューを開く',
  'ui.app.breadcrumbs': 'パンくずリスト',
  'ui.app.home': 'トップ',
  'ui.app.local_demo_includes_sample_articles_new_ai_generation_uses':
    'ローカルデモ · サンプル記事を含みます。新しいストックのAI生成にはWorkers AIを使用します。',
  'ui.app.local_demo_includes_sample_articles_without_ai_new_summaries':
    'ローカルデモ · サンプル記事を含みます。新しい記事の要約はAI未接続の本文抜粋です。',
  'ui.app.collect_questions_and_insights_from_everyday_life_and_saved':
    '日常やストックから生まれた問い・気づきを集める。',
  'ui.app.review_ideas_for_solutions_inspired_by_your_questions_and':
    '問い・気づきから生まれた解決の案を、一覧で振り返る。',
  'ui.app.edit_this_project_s_settings': 'プロジェクトの設定を編集できます。',
  'ui.app.connect_conversations_with_stocks_questions_and_insights':
    '会話から、ストックと問い・気づきにつなげる。',
  'ui.app.save_articles_from_your_iphone_directly_to_a_project':
    'iPhoneで見つけた記事を、プロジェクトへそのままストック。',
  'ui.app.interests_and_knowledge_from_your_articles_gradually_updated_with':
    '集めた記事から見えてきた関心と知識。根拠とともに、少しずつ更新されます。',
  'ui.app.keep_interesting_articles_and_new_ideas_together':
    '気になった記事と、生まれたアイデアをひとつの場所に。',
  'ui.app.all_projects': 'すべてのプロジェクト',
  'ui.app.save_article': '記事をストック',
  'ui.app.add_question_or_insight': '問い・気づきを追加',
  'ui.app.add_pufu': 'プ譜を追加',
  'ui.app.project_views': 'プロジェクトの表示内容',
  'ui.app.library_views': '全体の表示内容',
  'ui.app.reload': '再読み込み',
  'ui.app.back_to_question_or_insight': '問い・気づきの詳細に戻る',
  'ui.app.back_to_pufu_list': 'プ譜の一覧に戻る',
  'ui.app.back_to_value_list': '{{value0}}の一覧に戻る',
  'ui.app.question_or_insight_deleted': '問い・気づきを削除しました。',
  'ui.app.project_settings_saved': 'プロジェクトの設定を保存しました。',
  'ui.app.project_deleted': 'プロジェクトを削除しました。',
  'ui.app.loading_project': 'プロジェクトを読み込んでいます…',
  'ui.app.profile_saved': 'プロフィールを保存しました。',
  'ui.app.token_revoked': 'トークンを失効しました。',
  'ui.app.saved_articles': '保存した記事',
  'ui.app.search_articles': '記事を検索',
  'ui.app.search_titles_summaries_and_notes': 'タイトル、要約、メモから検索',
  'ui.app.stock_filters': 'ストックのフィルター',
  'ui.app.all': 'すべて',
  'ui.app.text': 'テキスト',
  'ui.app.favorites': 'お気に入り',
  'ui.app.loading_articles': '記事を読み込んでいます。',
  'ui.app.no_matching_articles': '該当する記事はありません',
  'ui.app.start_growing_your_knowledge_here': 'ここから、知識が育ちはじめます',
  'ui.app.try_a_different_search_or_filter': '検索語やフィルターを変えてお試しください。',
  'ui.app.save_a_url_or_text_summaries_and_memory_update':
    'URLやテキストを保存してみましょう。要約とメモリは自動で更新されます。',
  'ui.app.save_your_first_article': '最初の記事をストック',
  'ui.app.previous': '前へ',
  'ui.app.next': '次へ',
  'ui.app.how_to_update_memory': 'メモリの更新方法',
  'ui.app.memory_update_accepted': 'メモリの更新を受け付けました。',
  'ui.app.edit_project': 'プロジェクトを編集',
  'ui.app.new_project': '新しいプロジェクト',
  'ui.app.project_updated': 'プロジェクトを更新しました。',
  'ui.app.project_created': 'プロジェクトを作成しました。',
  'ui.app.youtube_url_saved': 'YouTubeのURLを保存しました。',
  'ui.app.this_article_is_already_saved': 'この記事はすでに保存されています。',
  'ui.app.article_saved_its_summary_will_be_generated_automatically':
    '記事を保存しました。要約を自動で生成します。',
  'ui.app.question_or_insight_added': '問い・気づきを追加しました。',
  'ui.app.source_articles': 'ストックした記事',
  'ui.app.create_shortcut_token': 'ショートカット用トークンを発行',
  'ui.app.youtube_link_saved_open_the_details_to_view_the':
    'YouTubeのリンクを保存しています。詳細から動画や元のページを開けます。',
  'ui.app.summarizing_the_key_points_from_your_saved_text':
    '保存したテキストから、要点をまとめています。',
  'ui.app.retrieving_the_article_and_summarizing_its_key_points_you':
    '記事本文を取得して、要点をまとめています。保存したURLはいつでも開けます。',
  'ui.app.open_details_for_value': '{{value0}}の詳細を開く',
  'ui.app.remove_from_favorites': 'お気に入りを解除',
  'ui.app.add_to_favorites': 'お気に入りに追加',
  'ui.app.project_memory': 'プロジェクトのメモリ',
  'ui.app.updating_memory': 'メモリを更新中',
  'ui.app.from_the_articles_collected_in_this_project': 'このプロジェクトで集めた記事から。',
  'ui.app.interests_across_eligible_projects': '対象のプロジェクトを横断した関心。',
  'ui.app.incorporating_new_articles': '新しい記事を反映しています…',
  'ui.app.as_your_article_collection_grows': '記事の要約が増えると、',
  'ui.app.your_interests_and_knowledge_connect_here': '関心と知識がここにつながります。',
  'ui.app.interest_patterns': '興味の傾向',
  'ui.app.knowledge_from_articles': '記事から得た知識',
  'ui.app.open_questions': 'AIが知識から整理したテーマ',
  'ui.app.generated_from_value_articles_updated_value': '{{value0}}記事から生成 · {{value1}}更新',
  'ui.app.updates_after_article_summaries': '記事の要約後に更新',
  'ui.app.saving_an_article_does_not_imply_agreement_with_its':
    '記事の保存は、その主張への賛同を意味しません。ここには、保存の傾向と記事から収集した情報を整理しています。',
  'ui.app.regenerate': '再生成',
  'ui.app.value_memory_txt': '{{value0}}-メモリ.txt',
  'ui.app.user': 'ユーザー',
  'ui.app.save_text': 'テキストを保存',
  'ui.app.change_the_project_s_name_and_description_these_are':
    'プロジェクト名と概要を変更できます。内容はメモリの整理にも使われます。',
  'ui.app.name_the_theme_you_want_to_collect_the_purpose':
    '集めたいテーマに名前をつけましょう。目的を書くと、メモリの整理にも使われます。',
  'ui.app.project_id': 'プロジェクトID',
  'ui.app.copy_project_id': 'プロジェクトIDをコピー',
  'ui.app.could_not_copy_select_and_copy_the_project_id':
    'コピーできませんでした。プロジェクトIDを選択してコピーしてください。',
  'ui.app.project_id_copied': 'プロジェクトIDをコピーしました。',
  'ui.app.project_name': 'プロジェクト名',
  'ui.app.example_building_the_next_app': '例：次のアプリ開発',
  'ui.app.project_description': 'プロジェクト概要 ',
  'ui.app.optional': '任意',
  'ui.app.try_writing_about_what_you_want_to_achieve_and':
    '以下について書いてみましょう。\n\n・実現したいこと、取り組む目的\n・使える時間や予算\n・利用できる技術や道具、活動環境\n・競合する活動、気になる問題',
  'ui.app.advanced_settings': '詳細設定',
  'ui.app.advanced_all_lists': '全体の一覧に表示',
  'ui.app.advanced_user_memory': 'ユーザーメモリ更新',
  'ui.app.advanced_auto_questions': '振り返りの問いを自動追加',
  'ui.app.advanced_on': 'オン',
  'ui.app.advanced_off': 'オフ',
  'ui.app.include_in_all_stocks_questions_insights_and_pufu_lists':
    'すべてのストック・問い・気づき・プ譜の一覧に表示する',
  'ui.app.when_off_this_project_s_stocks_questions_insights_and':
    'オフにすると、このプロジェクトのストック・問い・気づき・プ譜を全体の一覧から外します。プロジェクトを指定すると表示できます。メモリの更新設定や公開設定には影響しません。',
  'ui.app.update_your_memory_when_adding_stocks': 'ストック追加時にユーザーのメモリを更新する',
  'ui.app.project_memory_still_updates_when_off_articles_in_this':
    'オフでもプロジェクトのメモリは更新します。このプロジェクトの記事は「あなたのメモリ」の生成対象から外れます。',
  'ui.app.saving_also_applies_changes_to_existing_memory':
    '保存すると、既存のメモリにも変更を反映します。',
  'ui.app.automatically_generate_questions_and_insights_from_stocks':
    '振り返りの問いを自動で追加する',
  'ui.app.when_off_no_questions_or_insights_are_automatically_generated':
    '新しいストックが3件以上たまると、設定した周期で振り返りの問いを作ります。',
  'ui.app.save': '保存',
  'ui.app.project_deletion': 'プロジェクトの削除',
  'ui.app.delete_project': 'プロジェクトを削除',
  'ui.app.delete_this_project': 'プロジェクトを削除しますか？',
  'ui.app.delete_this_project_s_stocks_questions_insights_pufu_all':
    'このプロジェクトのストック、問い・気づき、振り返り、プ譜（すべての局面）、コメント、メモリを削除します。他のプロジェクトに保存した記事は残ります。',
  'ui.app.if_published_its_public_page_will_also_become_unavailable':
    '公開中の場合は公開ページも閲覧できなくなります。この操作は取り消せません。',
  'ui.app.enter_the_article_text': '本文を入力してください。',
  'ui.app.check_your_input_the_length_or_format_is_incorrect':
    '入力内容を確認してください。文字数または形式が正しくありません。',
  'ui.app.saving_a_url_or_text_generates_a_summary_and':
    'URL・テキストを保存すると、要約を生成し、メモリを自動で更新します。',
  'ui.app.type': '種別',
  'ui.app.destination_project': '保存先プロジェクト',
  'ui.app.select_a_project': 'プロジェクトを選択してください',
  'ui.app.post_url': '投稿URL',
  'ui.app.to_retrieve_x_posts_register_a_bearer_token_in':
    'Xは「外部連携」でBearer Tokenを登録すると取得できます。',
  'ui.app.content': '本文',
  'ui.app.enter_or_paste_the_text_you_want_to_save':
    'ストックしたい文章を入力、または貼り付けてください',
  'ui.app.up_to_20_000_characters': '20,000文字まで。',
  'ui.app.title': 'タイトル ',
  'ui.app.if_empty_the_first_line_of_the_text_is': '未入力の場合は本文の先頭行から付けます',
  'ui.app.note': 'メモ ',
  'ui.app.why_it_caught_your_attention_or_what_you_want': '気になった理由、あとで考えたいことなど',
  'ui.app.saving': '保存中…',
  'ui.app.save_stock': 'ストックする',
  'ui.app.title_2': 'タイトル',
  'ui.app.cancel': 'キャンセル',
  'ui.app.edit_title': 'タイトルを編集',
  'ui.app.open_on_youtube': 'YouTubeで開く',
  'ui.app.open_original_article': '元の記事を開く',
  'ui.app.article_views': '記事の表示内容',
  'ui.app.video': '動画',
  'ui.app.comments': 'コメント',
  'ui.app.note_destination': 'メモ・保存先',
  'ui.app.summary': '要約',
  'ui.app.entered_text': '入力した本文',
  'ui.app.retrieved_text': '取得した本文',
  'ui.app.this_text_is_short_so_the_original_is_shown':
    '短い本文のため、推測を加えず原文を表示しています。',
  'ui.app.leave_a_short_note_about_why_it_caught_your':
    'なぜ気になったかを一言残すと、問い・気づきとメモリに反映されます。',
  'ui.app.leave_a_short_note': 'ひとことメモを残す',
  'ui.app.key_points': 'この記事の要点',
  'ui.app.this_is_a_demo_summary_newly_saved_articles_show':
    'デモ用の要約です。新しく保存した記事では本文の抜粋を表示します。',
  'ui.app.generating_the_summary_please_wait': '要約を生成しています。少しお待ちください。',
  'ui.app.supply_article_text_and_retry_optional': '本文を補完して再試行（任意）',
  'ui.app.summary_retry_accepted': 'テキストの要約の再試行を受け付けました。',
  'ui.app.article_retrieval_retry_accepted': '記事の再取得を受け付けました。',
  'ui.app.retry_with_this_text': 'この本文で再試行',
  'ui.app.retry_summary': '要約を再試行',
  'ui.app.retry_retrieval': '取得を再試行',
  'ui.app.loading_article_text': '本文を読み込んでいます…',
  'ui.app.no_retrieved_text_is_available_for_sample_articles_open':
    '取得した本文はありません。サンプル記事では元の記事をご覧ください。',
  'ui.app.note_saved_it_will_inform_questions_insights_and_memory':
    'メモを保存しました。利用制限がなければ、振り返りやメモリの対象になります。',
  'ui.app.note_and_destination_updated': 'メモと保存先を更新しました。',
  'ui.app.why_did_it_catch_your_attention_note': 'なぜ気になった？（メモ）',
  'ui.app.note_2': 'メモ',
  'ui.app.leave_a_short_note_to_inform_questions_insights_and':
    '気になった理由を書いておくと、振り返りとメモリの材料になります。公開プロジェクトの既存のストック単位のAIの問いにも、メモの変更が反映される場合があります。',
  'ui.app.save_changes': '変更を保存',
  'ui.app.saved_in': ' に保存',
  'ui.app.delete_this_stock': 'このストックを削除',
  'ui.app.delete_this_stock_2': 'このストックを削除しますか？',
  'ui.app.article_deleted_and_memory_update_accepted':
    '記事を削除し、メモリの更新を受け付けました。',
  'ui.app.destination': '保存先：',
  'ui.app.delete_this_project_s_stock_and_its_comments_related':
    'このプロジェクトのストックとコメントを削除します。関連する問い・気づき・プ譜（すべての局面）は残ります。他のプロジェクトに保存した同じ記事は残ります。',
  'ui.app.this_cannot_be_undone': 'この操作は取り消せません。',
  'ui.app.article_url_from_step_03_magic_variable': '手順03で取得した記事URL（マジック変数）',
  'ui.app.save_articles_from_the_share_menu': '共有メニューから、記事をストック。',
  'ui.app.save_an_article_from_the_share_menu_while_reading':
    '記事を読んでいる途中でも、共有メニューから保存できます。',
  'ui.app.create_a_token': 'トークンを発行する',
  'ui.app.use_create_token_below_you_can_restrict_the_destination':
    '下の「トークンを発行」から作成します。保存先を特定のプロジェクトに限定することもできます。',
  'ui.app.receive_urls_from_the_share_sheet': '共有シートからURLを受け取る',
  'ui.app.in_the_iphone_shortcuts_app_create_a_shortcut_with':
    'iPhoneの「ショートカット」アプリで「＋」から作成し、詳細で「共有シートに表示」をオンにします。受け取る種類は「URL」と「SafariのWebページ」を選びます。',
  'ui.app.the_first_action_says_receive_from_share_sheet_give':
    '先頭に「共有シートから…を受け取る」と表示されます。名前は「Pufu Lens共有」などにします。',
  'ui.app.add_get_urls_from_input': '「入力からURLを取得」を追加する',
  'ui.app.add_an_action_search_for_get_urls_and_set':
    'アクションを追加して「URLを取得」を検索し、入力に「ショートカットの入力」を指定します。共有された記事からURLを取り出すためのアクションです。',
  'ui.app.share_one_article_at_a_time_if_there_are':
    '記事は1件ずつ共有します。複数のURLがある場合は「リストから項目を取得」で最初の項目を選びます。',
  'ui.app.post_with_get_contents_of_url': '「URLの内容を取得」でPOSTする',
  'ui.app.add_get_contents_of_url_and_paste_the_save':
    '次に「URLの内容を取得」を追加し、URL欄には下の保存APIのURLを貼り付けます。詳細を開いて「方法」をPOST、「本文を要求」をJSONにし、下のヘッダと本文を設定します。',
  'ui.app.choose_text_for_the_json_url_field_and_use':
    'JSONのurl欄は「テキスト」型を選び、値には手順03で取得した記事URLのマジック変数（複数時は先頭の1件を選んだ結果）を指定します。設定例の説明文をそのまま入力しないでください。Authorizationには「Bearer 」に続けて発行したトークンを貼り付けます。',
  'ui.app.send_the_token_to_the_save_api_below_do':
    'トークンの送信先は下の保存APIです。共有された記事のURLを「URLの内容を取得」の送信先に設定しないでください。',
  'ui.app.project_id_is_optional_if_omitted_a_project_restricted':
    'project_idは任意です。省略すると、プロジェクト限定トークンでは限定先に、限定なしトークンでは自分の全プロジェクトに保存します。限定先と異なるIDは指定できません。',
  'ui.app.choose_a_destination_when_running_the_shortcut':
    'ショートカットの実行時に保存先を選ぶ場合',
  'ui.app.get_the_following_url_with_the_same_authorization_header':
    '同じAuthorizationヘッダを付けて次のURLをGETし、返されたprojectsから名前を選び、そのidをproject_idに指定します。',
  'ui.app.shortcut_setup_example': 'ショートカットの設定イメージ',
  'ui.app.receive_urls_and_safari_web_pages_from_the_share':
    '共有シートでURL・SafariのWebページを受け取り、ショートカットの入力からURLを取得します。続く「URLの内容を取得」は方法POST、ヘッダはAuthorizationにBearerと発行したトークン、Content-Typeにapplication/json。本文を要求はJSON、urlには「URL」のマジック変数を指定する設定例です。',
  'ui.app.use_the_following_url_for_the_save_api_url':
    '図の「保存APIのURL」には、次のURLを設定します。',
  'ui.app.copy_save_api_url': '保存APIのURLをコピー',
  'ui.app.could_not_copy_select_and_copy_the_displayed_url':
    'コピーできませんでした。表示されたURLを選択してコピーしてください。',
  'ui.app.authorization_bearer_lt_your_token_gt': 'Authorization: Bearer <発行したトークン>',
  'ui.app.example_destination_optional': '設定例の保存先（任意）',
  'ui.app.unspecified_use_the_token_s_settings': '指定しない（トークンの設定に従う）',
  'ui.app.selecting_a_project_puts_its_actual_id_in_the':
    '選ぶと、上のJSONに実際のプロジェクトIDを表示します。固定の保存先にする場合は、このIDもショートカットに設定してください。',
  'ui.app.the_api_returns_an_id_when_a_save_is':
    '保存受付後はIDが返ります。要約とメモリの更新はアプリで確認できます。通信を再試行する場合は、同じIdempotency-Keyを付けてください。',
  'ui.app.integration_tokens': '連携トークン',
  'ui.app.tokens_allow_listing_projects_and_saving_articles':
    'トークンの権限はプロジェクト一覧の取得と記事の保存です。',
  'ui.app.create_token': 'トークンを発行',
  'ui.app.no_tokens_have_been_created': 'まだトークンは発行されていません。',
  'ui.app.revoked': '失効済み',
  'ui.app.expired': '期限切れ',
  'ui.app.no_expiration': '無期限',
  'ui.app.valid_until_value': '{{value0}}まで有効',
  'ui.app.last_used': '最終使用：',
  'ui.app.revoke_this_token_configured_shortcuts_will_no_longer_be':
    'このトークンを失効しますか？設定済みのショートカットからは保存できなくなります。',
  'ui.app.revoke': '失効する',
  'ui.app.token_created': 'トークンを発行しました',
  'ui.app.the_complete_token_is_shown_only_here_register_it':
    'トークン全体が表示されるのは、この画面だけです。ショートカットに登録してください。',
  'ui.app.bearer_token': 'Bearerトークン',
  'ui.app.could_not_copy_select_and_copy_the_token':
    'コピーできませんでした。トークンを選択してコピーしてください。',
  'ui.app.copied': 'コピーしました',
  'ui.app.copy_token': 'トークンをコピー',
  'ui.app.create_a_token_for_each_device_or_purpose_so':
    '端末や用途ごとに発行すると、必要なトークンだけ失効できます。',
  'ui.app.token_name': 'トークン名',
  'ui.app.destination_restriction': '保存先の制限',
  'ui.app.all_my_projects': '自分のすべてのプロジェクト',
  'ui.app.validity_period': '有効期間',
  'ui.app.30_days': '30日',
  'ui.app.90_days': '90日',
  'ui.app.365_days': '365日',
  'ui.app.create': '発行する',
  'ui.comments.comment_added': 'コメントを追加しました。',
  'ui.comments.comments_for_phase_value': '第{{value0}}局面のコメント',
  'ui.comments.refresh': '更新',
  'ui.comments.use_refresh_to_try_again': '「更新」で再試行できます。',
  'ui.comments.separator': '・',
  'ui.comments.ai_integration': 'AI連携',
  'ui.comments.you': '本人',
  'ui.comments.loading_comments': 'コメントを読み込んでいます…',
  'ui.comments.load_more': '続きを読み込む',
  'ui.comments.add_comment': 'コメントを追加',
  'ui.comments.add_a_comment': 'コメントを追加…',
  'ui.comments.up_to_2_000_characters': '2,000文字まで',
  'ui.comments.adding': '追加中…',
  'ui.delete_action.other_actions': 'その他の操作',
  'ui.delete_action.deleting': '削除中…',
  'ui.legal_links.policies_and_terms': 'ポリシーと利用規約',
  'ui.legal_links.privacy_policy': 'プライバシーポリシー',
  'ui.legal_links.terms_of_service': '利用規約',
  'ui.legal_links.value_opens_in_a_new_tab': '{{value0}}（新しいタブで開く）',
  'ui.mcp_connections.x_api_integration': 'X API連携',
  'ui.mcp_connections.mcp_integration': 'MCP連携',
  'ui.mcp_connections.use_stocks_questions_and_insights_from_chatgpt_and_other':
    'ChatGPTなどからストック・問い・気づきを使う',
  'ui.mcp_connections.use_your_saved_information_in_conversations':
    '会話の中で、保存した情報を活用できます。',
  'ui.mcp_connections.register_the_following_url_in_the_destination_app_and':
    '接続先で次のURLを登録して、Pufu Lensにログインしてください。連携時に、閲覧・追加の許可とアクセスするプロジェクトを選べます。',
  'ui.mcp_connections.mcp_server_url': 'MCPサーバーのURL',
  'ui.mcp_connections.copy_mcp_server_url': 'MCPサーバーのURLをコピー',
  'ui.mcp_connections.url_copied': 'URLをコピーしました。',
  'ui.mcp_connections.select_and_copy_the_url': 'URLを選択してコピーしてください。',
  'ui.mcp_connections.mcp_integration_is_not_configured_yet_this_url_will':
    '現在、MCP連携は未設定です。管理者による接続設定が完了すると、このURLから連携できます。',
  'ui.mcp_connections.ask_the_connected_app_to_find_stocks_in_a':
    '接続先から「プロジェクトのストックを探して」「この問い・気づきを保存して」と依頼できます。ストックを追加すると、要約とメモリの処理が進みます。',
  'ui.mcp_connections.selected_projects': '選択したプロジェクト',
  'ui.mcp_connections.projects_help':
    'プロジェクトを複数選択できます。すべてを選ぶと、今後作成するプロジェクトにもアクセスできます。',
  'ui.mcp_connections.edit': '編集',
  'ui.mcp_connections.name': '連携先の表示名',
  'ui.mcp_connections.project': 'アクセスを許可するプロジェクト',
  'ui.mcp_connections.permissions': '許可する操作',
  'ui.mcp_connections.save': '保存',
  'ui.mcp_connections.saving': '保存中…',
  'ui.mcp_connections.cancel': 'キャンセル',
  'ui.mcp_connections.saved': '連携の設定を保存しました。',
  'ui.mcp_connections.edit_help':
    '変更は発行済みのトークンにも適用されます。選べない権限を追加する場合は、接続先から連携をやり直してください。トークン更新を無効にすると、現在のトークンの期限後は再連携が必要になる場合があります。',
  'ui.user_manual.edit_mcp_connection':
    '「外部連携」の「MCP」タブにある「接続中のサービス」で「編集」を押すと、連携先の表示名・アクセスを許可するプロジェクト・許可する操作を変更して保存できます。許可画面と編集画面では、自分だけが見られる「連携メモ」を500文字まで残せます。空欄で保存するとメモを削除できます。許可画面では、連携先が指定した操作にチェックが入っています。必要に応じてチェックを変更してください。「選択したプロジェクト」から複数選べます。「すべてのプロジェクト」には今後作成するものも含まれます。最初に認可していない権限を追加する場合は、接続先から連携をやり直してください。「連携を継続するためにトークンを更新」を許可すると、接続先がトークンを更新するたびに連携期限がその時点から30日後になります。30日間更新がなければ、接続先から再連携してください。',
  'ui.mcp_connections.connected_services': '接続中のサービス',
  'ui.mcp_connections.loading': ' 読み込み中…',
  'ui.mcp_connections.could_not_load_connected_services':
    '接続中のサービスを取得できませんでした。',
  'ui.mcp_connections.connected_services_will_appear_here_once_mcp_integration_is':
    'MCP連携の設定完了後、接続したサービスがここに表示されます。',
  'ui.mcp_connections.no_connections_yet_register_the_url_above_in_the':
    '連携はまだありません。接続先で上のURLを登録してください。',
  'ui.mcp_connections.connected': '接続日: ',
  'ui.mcp_connections.expires_value': ' ／ 有効期限: {{value0}}',
  'ui.mcp_connections.disconnect_value': '{{value0}}との連携を解除しますか？',
  'ui.mcp_connections.integration_disconnected': '連携を解除しました。',
  'ui.mcp_connections.disconnecting': '解除中…',
  'ui.mcp_connections.disconnect': '連携を解除',
  'ui.memory_knowledge.read_more': '続きを読む',
  'ui.memory_rebuild_form.included': '反映済み',
  'ui.memory_rebuild_form.pending': '未反映 ',
  'ui.memory_rebuild_form.not_summarized': '要約未完了 ',
  'ui.memory_rebuild_form.choose_an_update_method_only_summarized_stocks_are_included':
    '更新方法を選んでください。要約が完了したストックが対象です。',
  'ui.memory_rebuild_form.checking_coverage': '反映状況を確認しています…',
  'ui.memory_rebuild_form.memory_is_updating_open_this_again_after_it_finishes':
    'メモリを更新中です。完了後に開き直してください。',
  'ui.memory_rebuild_form.update_method': '更新方法',
  'ui.memory_rebuild_form.include_pending_articles': '未反映分を反映',
  'ui.memory_rebuild_form.add_only_article_summaries_that_have_not_yet_been':
    '現在のメモリに、まだ取り込んでいない記事の要約だけを追加します。',
  'ui.memory_rebuild_form.rebuild_from_all_articles': '全件から再生成',
  'ui.memory_rebuild_form.rebuild_from_every_summary_including_articles_already_incorporated_this':
    '反映済みの記事も含め、すべての要約から作り直します。差分更新よりAIの消費が増えます。',
  'ui.memory_rebuild_form.there_are_no_pending_summaries_to_revise_the_content':
    '未反映の要約はありません。内容を見直す場合は「全件から再生成」を選んでください。',
  'ui.onboarding.welcome_to_pufu_lens': 'Pufu Lensへようこそ',
  'ui.onboarding.nickname_display_name': 'ニックネーム（表示名）',
  'ui.onboarding.required': '必須',
  'ui.onboarding.the_name_used_in_the_app_it_does_not':
    'アプリ内で使う名前です。本名である必要はありません。80文字まで。',
  'ui.onboarding.agree_to_the_terms': '利用条件への同意',
  'ui.onboarding.links_open_in_a_new_tab_please_review_both':
    'リンク先は新しいタブで開きます。両方の内容をご確認ください。',
  'ui.profile.edit_profile': 'プロフィールの編集',
  'ui.profile.your_name_as_displayed_in_the_app_up_to':
    'アプリ内で表示される名前です。80文字まで。',
  'ui.profile.bio': '自己紹介',
  'ui.profile.try_writing_about_your_interests_and_topics_you_want':
    '以下について書いてみましょう。\n\n・関心のあること、取り組みたいテーマ\n・役割や経験、得意分野\n・大切にしている考え方や進め方\n・普段関わる人やコミュニティ\n・仕事や活動の環境、使い慣れた技術や道具',
  'ui.profile.up_to_1_000_characters_line_breaks_are_allowed': '1,000文字まで。改行も使えます。',
  'ui.profile.undo_changes': '変更を戻す',
  'ui.profile.save': '保存する',
  'ui.profile.how_do_i_delete_my_account': '退会するには？',
  'ui.profile.account_deletion': '退会',
  'ui.profile.deleting_your_account_removes_your_profile_and_all_registered':
    '退会すると、プロフィールと登録したすべてのデータが削除されます。削除したデータは復元できません。',
  'ui.profile.delete_your_account': '退会する',
  'ui.profile.delete_your_account_and_all_data': '退会してすべてのデータを削除しますか？',
  'ui.profile.all_of_the_following_data_will_be_deleted_and':
    '以下のデータがすべて削除され、復元できなくなります。',
  'ui.profile.profile_and_projects': 'プロフィール、プロジェクト',
  'ui.profile.saved_articles_entered_text_and_notes': 'ストックした記事・入力した本文・メモ',
  'ui.profile.questions_insights_pufu_and_all_phases_and_memory':
    '問い・気づき、プ譜とすべての局面、メモリ',
  'ui.profile.shortcut_and_mcp_connections_registered_x_tokens_and_usage':
    'ショートカット・MCPの連携、登録したXのトークン、利用履歴',
  'ui.profile.you_will_be_signed_out_on_every_device_and':
    'すべての端末でログアウトし、連携トークンも使えなくなります。',
  'ui.profile.published_projects_will_also_become_unavailable':
    '公開中のプロジェクトも閲覧できなくなります。',
  'ui.profile.your_google_account_itself_will_not_be_deleted':
    'Googleアカウント自体は削除されません。',
  'ui.profile.deleting_account': '退会処理中…',
  'ui.profile.delete_all_data_and_account': 'すべて削除して退会する',
  'ui.public_projects.could_not_load_the_pufu_image_please_reload':
    'プ譜の画像を読み込めませんでした。再読み込みしてください。',
  'ui.public_projects.loading': '読み込んでいます…',
  'share.open': '共有',
  'share.close': '共有を閉じる',
  'share.project': 'プロジェクトを共有',
  'share.stock': 'ストックを共有',
  'share.question': '問い・気づきを共有',
  'share.pufu': '第{{number}}局面を共有',
  'share.public': 'ログインなしで閲覧できます。',
  'share.url': '公開リンク',
  'share.copy': 'リンクをコピー',
  'share.native': '別のアプリで共有',
  'share.manual_copy': '選択されたリンクをコピーしてください。',
  'share.native_failed': '共有メニューを開けませんでした。リンクをコピーしてください。',
  'share.resonance_tags': 'ハッシュタグ',
  'share.resonance_description':
    '同じ問いや問題意識を持つ人に、あなたの活動を届けるためのタグです。',
  'share.resonance_include': 'ハッシュタグを付ける',
  'share.resonance_tag': 'ハッシュタグ {{number}}',
  'share.resonance_remove': 'ハッシュタグ {{number}} を削除',
  'share.resonance_new': '新しいタグ',
  'share.resonance_add': 'タグを追加',
  'share.resonance_regenerate': '再生成',
  'share.resonance_loading': 'ハッシュタグを生成しています。',
  'share.resonance_unavailable':
    'ハッシュタグを生成できませんでした。タグを追加するか、そのまま共有できます。',
  'share.resonance_invalid': 'タグは空白なしで{{limit}}文字以内です。文字、数字、下線を使えます。',
  'share.text': '共有文',
  'share.copy_text': '共有文をコピー',
  'share.manual_text_copy': '選択された共有文をコピーしてください。',
  'share.x': 'Xで共有',
  'share.x_limit':
    'Xの文字数制限を超えています（{{length}} / {{limit}}）。タグを調整するか、共有文をコピーして短くしてください。',
  'ui.public_projects.pagination': 'ページ切り替え',
  'ui.public_projects.public_projects': '公開プロジェクト',
  'ui.public_projects.directory': '公開プロジェクト一覧',
  'ui.public_projects.open_directory': '公開プロジェクト一覧を見る',
  'ui.public_projects.discover_your_next_idea_through_someone_else_s_interests':
    '他の人のストックや問い、プ譜をのぞいて、次のアイデアを見つけてみましょう。',
  'ui.public_projects.public': '公開',
  'ui.public_projects.sharing_collected_stocks_and_the_questions_and_insights_they':
    '集めたストックと、そこから生まれた問い・気づきを公開しています。',
  'ui.public_projects.stocks': ' ストック',
  'ui.public_projects.questions_insights': ' 問い・気づき',
  'ui.public_projects.pufus': ' プ譜',
  'ui.public_projects.no_public_projects_yet': '公開プロジェクトはまだありません。',
  'ui.public_projects.directory_sort': '並び順',
  'ui.public_projects.published_newest_first': '公開日が新しい順',
  'ui.public_projects.published_oldest_first': '公開日が古い順',
  'ui.public_projects.allow_search_indexing': '検索エンジンへの掲載を許可する',
  'ui.public_projects.search_indexing_help':
    '初期状態はOFFです。ONにすると、このプロジェクトと公開する問い・プ譜を検索対象として案内します。公開後の追加・編集も対象です。OFFでもURLを知る人は閲覧できます。検索掲載は保証されず、解除後も検索結果や第三者のコピーが残る場合があります。',
  'ui.public_projects.search_indexing_confirmation':
    '検索掲載を許可した場合、公開内容が検索エンジンやAI検索に参照され、解除後も外部のコピーが残る場合があることを理解しました。',
  'ui.public_projects.view_details': '閲覧数の詳細',
  'ui.public_projects.open_view_details': '閲覧数の詳細を見る',
  'ui.public_projects.back_to_publication_settings': 'プロジェクト設定に戻る',
  'ui.public_projects.view_details_public_only': '公開中のプロジェクトで閲覧数を確認できます。',
  'ui.public_projects.no_public_items': '公開中の項目はまだありません。',
  'ui.public_projects.view_count': '閲覧 {{value}} 回',
  'ui.public_projects.project_page': 'プロジェクト画面',
  'ui.public_projects.pufu_details': 'プ譜の詳細',
  'ui.public_projects.public_views': '公開ページの閲覧数',
  'ui.public_projects.public_views_help':
    '公開URLをブラウザーで開いた回数の累計です。再読み込みも含め、前日までの閲覧を毎日、日本時間の午前0時5分に集計します。',
  'ui.public_projects.top_details': '詳細ページの閲覧数 上位5件',
  'ui.public_projects.by_month': '月別',
  'ui.public_projects.ranking_month': '集計する年月',
  'ui.public_projects.no_ranked_details': '集計済みの詳細閲覧はまだありません。',
  'ui.user_manual.public_view_counts':
    'プロジェクトの所有者は、公開中にプロジェクト設定の「公開ページの閲覧数」で画面別に前日までの累計を確認できます。「閲覧数の詳細を見る」を開くと、上位5件を「今週」「月別」「全期間」で切り替えられ、種類ごとの全項目の累計閲覧数も確認できます。「今週」は日本時間の月曜始まりで、「月別」では過去の月を選べます。「今週」と「月別」は日別の記録がある期間の集計です。',
  'ui.public_projects.publication_settings': '公開設定',
  'ui.public_projects.publication_settings_saved_the_project_is_also_listed_on':
    '公開設定を保存しました。公開プロジェクト一覧に掲載されています。',
  'ui.public_projects.the_project_is_private_its_public_url_is_no':
    '非公開にしました。公開URLからも閲覧できません。',
  'ui.public_projects.publish_a_project': 'プロジェクトを公開する',
  'ui.public_projects.publishing_creates_a_url_viewable_without_sign_in_and':
    '公開すると、ログインなしで閲覧できるURLが発行され、公開プロジェクト一覧に掲載されます。',
  'ui.public_projects.what_will_be_published': '公開する内容',
  'ui.public_projects.project_name_and_public_introduction': 'プロジェクト名と公開用の紹介文',
  'ui.public_projects.stock_titles_urls_summaries_key_points_and_topics':
    'ストックの添付画像・タイトル・URL・要約（要約せず保存した場合は原文）・要点・トピック',
  'ui.public_projects.questions_insights_and_the_latest_phases_and_reflections_of':
    '問い・気づきと、紐づくプ譜の各局面・振り返り',
  'ui.public_projects.memories_private_notes_retrieved_article_text_and_internal_project':
    'メモリ、個人メモ、通常の要約保存で取得した本文、内部用のプロジェクト概要は公開しません。要約せず保存した原文は公開されます。',
  'ui.public_projects.additions_and_changes_made_while_published_are_also_reflected':
    '公開中に追加・変更した内容も反映されます。プ譜に書かれた内容も公開されるため、公開前に各内容を確認してください。',
  'ui.public_projects.public_introduction': '公開用の紹介文 ',
  'ui.public_projects.themes_collected_in_this_project_or_why_you_are':
    'このプロジェクトで集めているテーマや、公開する目的など',
  'ui.public_projects.public_url': '公開URL',
  'ui.public_projects.view_public_page': '公開ページを確認',
  'ui.public_projects.public_url_copied': '公開URLをコピーしました。',
  'ui.public_projects.copy': 'コピー',
  'ui.public_projects.current_status': '現在：',
  'ui.public_projects.published': '公開中',
  'ui.public_projects.private': '非公開',
  'ui.public_projects.save_publication_settings': '公開設定を保存',
  'ui.public_projects.i_have_checked_that_the_published_content_contains_no':
    '公開する内容に、個人情報や公開を控えたい情報が含まれていないことを確認しました。',
  'ui.public_projects.i_have_checked_that_the_text_images_and_other':
    '公開する文章や画像などが、著作権をはじめとする第三者の権利を侵害していないことを確認しました。',
  'ui.public_projects.i_understand_that_anyone_can_view_the_project_without':
    '公開すると、ログインしていない方も閲覧でき、公開プロジェクト一覧に掲載されることを確認しました。',
  'ui.public_projects.before_publishing': '公開前のご確認',
  'ui.public_projects.review_the_content_for_safe_sharing_check_every_box':
    '安心して共有いただくために、公開する内容をご確認のうえ、すべての項目にチェックを入れて「OK」を押してください。',
  'ui.public_projects.youtube_link_saved': 'YouTubeのリンクを保存しています。',
  'ui.public_projects.no_summary_yet': '要約はまだありません。',
  'ui.public_projects.view_stock_details': 'ストックの詳細を見る',
  'ui.public_projects.key_points': '要点',
  'ui.public_projects.value_pufu': '{{value0}}件のプ譜',
  'ui.public_projects.view_question_or_insight_details': '問い・気づきの詳細を見る',
  'ui.public_projects.stock_details': 'ストックの詳細',
  'ui.public_projects.back_to_stocks': 'ストックの一覧へ',
  'ui.public_projects.related_questions_insights': '関連する問い・気づき',
  'ui.public_projects.this_stock_has_no_questions_or_insights_available_for':
    'このストックには公開できる問い・気づきがまだありません。',
  'ui.public_projects.no_stocks_yet': 'ストックはまだありません。',
  'ui.public_projects.no_questions_or_insights_available_for_publication_yet':
    '公開できる問い・気づきはまだありません。',
  'ui.public_projects.separator': ' · ',
  'ui.public_projects.reflection': '振り返り',
  'ui.public_projects.no_pufu_available_for_publication_yet': '公開できるプ譜はまだありません。',
  'ui.public_projects.pufu_help':
    'プ譜は、目指すゴールと打ち手を1枚にまとめた思考の地図です。局面ごとに振り返りながら更新します。',
  'ui.public_projects.learn_more_about_pufu': 'プ譜について詳しく',
  'ui.public_projects.question_or_insight_details': '問い・気づきの詳細',
  'ui.public_projects.back_to_questions_insights': '問い・気づきの一覧に戻る',
  'ui.public_projects.reflect_on_a_question_or_insight_and_take_the':
    '問い・気づきを見つめ直し、次の一歩へ。',
  'ui.public_projects.pufu_for_this_question_or_insight': 'この問い・気づきのプ譜',
  'ui.public_projects.view_ideas_organized_by_task': '課題ごとにまとめられた案を閲覧できます。',
  'ui.public_projects.read_only': ' · 閲覧のみ',
  'ui.public_projects.no_pufu_for_this_question_or_insight_yet':
    'この問い・気づきのプ譜はまだありません。',
  'ui.public_projects.view_stock_details_2': 'ストックの詳細を見る ',
  'ui.public_projects.back_to_question_or_insight': '問い・気づきに戻る',
  'ui.public_projects.task': '課題',
  'ui.public_projects.related_stocks': '関連するストック',
  'ui.public_projects.home': 'トップへ',
  'ui.public_projects.pufu_lens_connect_knowledge_into_memory':
    'Pufu Lens · 気づきを残し、AIと育て、次の一歩へ。',
  'ui.public_pufu_score.people': 'ひと',
  'ui.public_pufu_score.money': 'お金',
  'ui.public_pufu_score.time': '時間',
  'ui.public_pufu_score.quality': 'クオリティ',
  'ui.public_pufu_score.business_scheme': '商流 / 座組',
  'ui.public_pufu_score.environment': '環境',
  'ui.public_pufu_score.rival': 'ライバル',
  'ui.public_pufu_score.external_threats': '外敵',
  'ui.public_pufu_score.gaining_goal': '獲得目標',
  'ui.public_pufu_score.win_condition': '勝利条件',
  'ui.public_pufu_score.intermediate_purpose_value': '中間目的 {{value0}}',
  'ui.public_pufu_score.measure_value_value': '施策 {{value0}}-{{value1}}',
  'ui.public_pufu_score.pufu_read_only': 'プ譜（閲覧のみ）',
  'ui.public_pufu_score.pufu_content_for_phase_value': '第{{value0}}局面のプ譜の内容',
  'ui.public_pufu_score.pufu_content': 'プ譜の内容',
  'ui.public_pufu_score.comment': 'コメント：',
  'ui.public_pufu_score.pufu_editor': 'プ譜エディター',
  'ui.pufu_editor.you_have_unsaved_changes_leave_without_saving':
    '保存していない変更があります。保存せずに移動しますか？',
  'ui.pufu_editor.you_have_unsaved_changes_close_without_saving':
    '保存していない変更があります。保存せずに閉じますか？',
  'ui.pufu_editor.you_have_unsaved_changes_switch_phases_without_saving':
    '保存していない変更があります。保存せずに局面を切り替えますか？',
  'ui.pufu_editor.could_not_read_the_edited_content': '編集内容を読み取れませんでした。',
  'ui.pufu_editor.keep_each_text_within_1_200_characters_each_comment':
    '文章は各1,200文字以内、コメントは600文字以内で入力し、要素のIDが重複していないか確認してください。',
  'ui.pufu_editor.phase_value_added': '第{{value0}}局面を追加しました。',
  'ui.pufu_editor.pufu_saved': 'プ譜を保存しました。',
  'ui.pufu_editor.local_demo_without_ai_a_template_proposal_is_created':
    'ローカルデモ：AI未接続のため、問い・気づき・課題・メモリから定型の案を作成しています。',
  'ui.pufu_editor.switch_phase': '局面の切り替え',
  'ui.pufu_editor.previous_phase': '前の局面へ',
  'ui.pufu_editor.next_phase': '次の局面へ',
  'ui.pufu_editor.download': 'ダウンロード',
  'ui.pufu_editor.add_phase': '局面を追加',
  'ui.pufu_editor.you_can_edit_text_and_comments_in_every_phase':
    'すべての局面で本文とコメントを編集できます。局面を追加すると、現在の内容を保存して次の局面へ引き継ぎます。',
  'ui.pufu_editor.choose_download_format': 'ダウンロード形式を選択',
  'ui.pufu_editor.image_png': '画像（PNG）',
  'ui.pufu_editor.preparing_download': 'ダウンロードを準備しています…',
  'ui.pufu_editor.edit_pufu_phase_value': '第{{value0}}局面のプ譜を編集',
  'ui.pufu_editor.unsaved_changes': '未保存の変更があります',
  'ui.pufu_editor.saved': '保存済み',
  'ui.pufu_editor.memory_used_for_generation_you': '生成に参照したメモリ：あなた',
  'ui.pufu_editor.as_of_value': '{{value0}} 時点',
  'ui.pufu_editor.not_created': '未作成',
  'ui.pufu_editor.project': '／ プロジェクト',
  'ui.pufu_editor_load_error.could_not_load_the_editor': 'エディターを読み込めませんでした',
  'ui.pufu_editor_load_error.your_pufu_is_saved_reload_the_page_and_try':
    '作成したプ譜は保存されています。画面を再読み込みして、もう一度お試しください。',
  'ui.pufu_editor_load_error.reload_page': '画面を再読み込み',
  'error.pufu_single_reference': 'プ譜に紐付ける問い・気づきとストックは、それぞれ1件までです。',
  'error.pufu_choose_one_stock':
    '問いに複数のストックが紐付いています。参照するストックを1件選択してください。',
  'ui.relation_picker.optional_single_selection': '任意・1件まで',
  'ui.pufu_form.reference_materials': '参照する問い・気づきとストック',
  'ui.pufu_form.reference_help':
    '同じプロジェクトの問い・気づきとストックを、それぞれ1件まで選べます。選択したストックを優先し、未選択なら問いの関連ストック1件を自動参照します。関連ストックが複数ある場合は1件を選んでください。要約・メモに加え取得済み本文も使い、長い資料は一部を参照します。',
  'ui.pufu_form.goal_or_references_required':
    '獲得目標を入力するか、参照する問い・気づきまたはストックを選択してください。',
  'ui.pufu_form.select_a_project': 'プロジェクトを選択してください。',
  'ui.pufu_form.create_a_pufu_to_work_toward_the_state_you':
    '実現したいことや、問い・ストックをもとにプ譜をつくります。',
  'ui.pufu_form.task_inspired_by_this_question_or_insight': '問い・気づきから考える課題',
  'ui.pufu_form.what_state_do_you_want_to_achieve_your_text':
    '入力した内容を、そのまま獲得目標にします。空欄の場合は、参照する問い・ストックからAIが推測します。',
  'ui.pufu_form.example_build_a_system_that_reliably_completes_summaries_even':
    '例：記事の取得が途中で失敗しても、要約まで確実に完了できる仕組みをつくる。',
  'ui.pufu_form.eight_planning_factors_planned_measures': '廟算八要素・取り組む予定の施策',
  'ui.pufu_form.describe_people_money_time_quality_business_scheme_environment_rivals':
    '人員・予算・時間・品質・ビジネススキーム・環境・競合・外敵の状況や、予定の施策を自由に書けます（4,000文字まで）。条件は入力・記事本文から短く整理し、不明な項目は空欄にします。新しい施策は追加せず、コメントや参考情報の注記も自動では追加しません。',
  'ui.pufu_form.example_two_people_a_budget_of_200_per_month':
    '例：担当は2名、予算は月3万円、来月末までに検証する。\nまず小規模な試験運用を行い、利用者へのヒアリングを予定している。',
  'ui.pufu_form.questions_insights_related_stocks': '問い・気づき・関連するストック・',
  'ui.pufu_form.the_project_description_and_your_and_the_project_s':
    '選択した問い・ストック、入力内容とプロジェクトの説明から、勝利条件や施策を生成します。',
  'ui.pufu_form.submitting_creation_request': '作成を受け付けています…',
  'ui.pufu_image_modal.pufu_phase_value': '第{{value0}}局面のプ譜',
  'ui.pufu_image_modal.zoom_out': '縮小',
  'ui.pufu_image_modal.zoom_level': '拡大率',
  'ui.pufu_image_modal.zoom_in': '拡大',
  'ui.pufu_image_modal.fit_to_view': '全体を表示',
  'ui.pufu_image_modal.enlarged_pufu': 'プ譜の拡大表示',
  'ui.pufu_image_modal.pinch_or_use_and_to_zoom_drag_or_use':
    'ピンチや＋・−で拡大縮小し、ドラッグや矢印キーで移動できます。',
  'ui.pufu_image_preview.enlarge_pufu_phase_value': '第{{value0}}局面のプ譜を拡大表示',
  'ui.pufu_image_preview.cannot_display_the_pufu_image': 'プ譜の画像を表示できません。',
  'ui.pufu_image_preview.use_edit_to_review_and_edit_its_content':
    '「編集する」から内容を確認・編集できます。',
  'ui.pufu_image_preview.the_publisher_needs_to_review_its_content':
    '公開元で内容の確認が必要です。',
  'ui.pufu_image_preview.edit': '編集する',
  'ui.pufu_page.delete_pufu': 'プ譜を削除',
  'ui.pufu_page.delete_this_pufu': 'このプ譜を削除しますか？',
  'ui.pufu_page.delete_description':
    'このプ譜のすべての局面・振り返り・コメントを削除します。関連する問い・気づきやストックは残ります。この操作は取り消せません。',
  'ui.pufu_page.pufu_deleted': 'プ譜を削除しました。',
  'ui.user_manual.to_delete_a_pufu_open_other_actions':
    'プ譜を削除するには、詳細の下部にある「その他の操作」を開き、「プ譜を削除」を押します。課題と保存先を確認してから削除してください。すべての局面・振り返り・コメントも削除されますが、関連する問い・気づきやストックは残ります。',
  'ui.pufu_page.edit_pufu': 'プ譜の編集',
  'ui.pufu_page.from_a_question_or_insight_to_an_actionable_plan':
    '問い・気づきから、実行に向けた一枚へ。',
  'ui.pufu_page.task_gaining_goal': '課題（獲得目標）',
  'ui.pufu_page.loading_editor': 'エディターを読み込んでいます…',
  'ui.pufu_page.could_not_generate_pufu': 'プ譜を生成できませんでした',
  'ui.pufu_page.retry': '再試行',
  'ui.pufu_page.generating_pufu': 'プ譜を生成しています',
  'ui.pufu_page.loading_pufu': 'プ譜を読み込んでいます',
  'ui.pufu_progress.stage.extract': '資料から事実を抽出',
  'ui.pufu_progress.stage.arrange': '中間目的と施策を構成',
  'ui.pufu_progress.stage.integrate': '勝利条件をまとめる',
  'ui.pufu_progress.stage.review': '勝利条件を検証',
  'ui.pufu_progress.stage.repair': '勝利条件を修正',
  'ui.pufu_progress.stage.review_repaired': '修正した勝利条件を再検証',
  'ui.pufu_progress.standard_step': '通常{{total}}ステップのうち{{step}}ステップ目',
  'ui.pufu_progress.extended_step': '全{{total}}ステップのうち{{step}}ステップ目',
  'ui.pufu_progress.attempt_failed': '直前の試行で処理が完了しませんでした（{{attempt}}回目）。',
  'ui.pufu_progress.retrying': '自動で再試行しています（{{attempt}}回目）。',
  'ui.pufu_progress.step_done': 'この工程が完了し、次の処理へ進んでいます。',
  'ui.pufu_progress.waiting': '処理の開始または再開を待っています。',
  'ui.pufu_progress.continues_in_background': 'この画面を閉じても生成は続きます。',
  'ui.pufu_page.retrieving_saved_content': '保存した内容を取得しています。',
  'ui.pufu_relations.edit_related_questions_insights_and_stocks':
    '問い・気づきとストックの関連を編集',
  'ui.pufu_relations.select_multiple_questions_insights_and_stocks_in_the_same':
    '同じプロジェクトの候補を選ぶと、その種類の関連が選んだ1件に置き換わります。保存済みのプ譜や生成時に参照した情報は変わりません。',
  'ui.pufu_relations.save_and_close_the_pufu_editor_before_saving_relations':
    'プ譜の編集を保存して閉じてから、関連を保存してください。',
  'ui.pufu_relations.relations_saved_please_reload_the_pufu':
    '関連は保存されました。プ譜を再読み込みしてください。',
  'ui.pufu_relations.relations_saved': '関連を保存しました。',
  'ui.pufu_relations.reload_pufu': 'プ譜を再読み込み',
  'ui.pufu_relations.save_relations': '関連を保存',
  'ui.pufus.queued': '生成待ち',
  'ui.pufus.generating': '生成中',
  'ui.pufus.created': '作成済み',
  'ui.pufus.generation_failed': '生成失敗',
  'ui.pufus.saved_pufu': '保存したプ譜',
  'ui.pufus.pufu_filters': 'プ譜のフィルター',
  'ui.pufus.loading_pufu': 'プ譜を読み込んでいます。',
  'ui.pufus.no_favorite_pufu': 'お気に入りのプ譜はありません',
  'ui.pufus.no_pufu_yet': 'プ譜はまだありません',
  'ui.pufus.use_the_star_button_on_a_pufu_to_add': 'プ譜の星ボタンからお気に入りに追加できます。',
  'ui.pufus.choose_add_pufu_and_enter_a_gaining_goal_to':
    '「プ譜を追加」から獲得目標を入力するか、参照する問い・ストックを選んで作成できます。問い・気づきからも作成できます。',
  'ui.pufus.question_or_insight': '問い・気づき：',
  'ui.pufus.value_more': ' (他{{value0}}件)',
  'ui.pufus.stock': 'ストック：',
  'ui.question_form.save_your_own_question_or_insight_in_a_project':
    'プロジェクトに自分の問い・気づきを保存します。関連するストックは任意で選べます。',
  'ui.question_form.no_projects_available': 'プロジェクトがありません',
  'ui.question_form.something_to_explore_verify_or_reflect_on':
    '考えたいこと、確かめたいこと、気づいたこと',
  'ui.question_form.up_to_500_characters': '500文字まで。',
  'ui.question_page.create_pufu_from_a_task': '課題からプ譜を作成',
  'ui.question_page.describe_what_you_want_to_achieve_as_a_task':
    '実現したいことを課題として書き、解決に向けたプ譜をつくります。',
  'ui.question_page.loading_questions_insights': '問い・気づきを読み込んでいます…',
  'ui.question_page.could_not_generate_questions_or_insights':
    '問い・気づきを生成できませんでした。',
  'ui.question_page.generating_questions_insights': '問い・気づきを生成しています…',
  'ui.question_page.create_ideas_for_each_task_and_develop_them_through':
    '課題ごとに案をつくり、編集して育てられます。',
  'ui.question_page.edit': '編集',
  'ui.question_page.edit_title': '問い・気づきを編集',
  'ui.question_page.editable': '編集できます',
  'ui.question_page.generation_failed': '生成に失敗しました',
  'ui.question_page.generating_pufu': 'プ譜を生成しています…',
  'ui.question_page.create_actionable_ideas_from_a_task_you_want_to':
    '取り組みたい課題から、実行に向けた案をつくれます。',
  'ui.question_page.explore_this_question_or_insight': '問い・気づきから考える',
  'ui.question_page.delete_question_or_insight': '問い・気づきを削除',
  'ui.question_page.delete_this_question_or_insight': '問い・気づきを削除しますか？',
  'ui.reflection.insight': '見えてきたこと',
  'ui.reflection.ai_suggestion': 'AIによる見方の提案',
  'ui.reflection.next_check': '次に確かめること',
  'ui.reflection.evidence_and_uncertainty': '根拠と未確認点',
  'ui.reflection.reason': 'そう考えた理由',
  'ui.reflection.uncertainty': 'まだ確かめていないこと',
  'ui.reflection.compared_memory': '比較したメモリの記述',
  'ui.reflection.referenced_stocks': '参照したストック',
  'ui.question_page.remove_from_list': '一覧から削除',
  'ui.question_page.remove_question_from_list': 'この問いを一覧から削除しますか？',
  'ui.question_page.question_or_insight_awaiting_generation': '生成待ちの問い・気づき',
  'ui.question_page.question_or_insight_generating_or_failed': '生成中・生成に失敗した問い・気づき',
  'ui.question_page.project': 'プロジェクト：',
  'ui.question_page.delete_this_question_or_insight_and_its_comments_related':
    'この問い・気づきとコメントを削除します。関連するプ譜・局面・ストックは残ります。この操作は取り消せません。',
  'ui.question_settings.leave_a_note_about_why_it_caught_your_attention':
    '気になった理由や、あとで考えたいことを残せます。公開ページやAIのメモリには含まれません。',
  'ui.question_settings.what_you_noticed_or_want_to_try_next': '気づいたこと、次に試したいことなど',
  'ui.question_settings.ai_generated_questions_belong_to_the_same_project_as':
    'AIが作成した問いの保存先は元の記事と同じです。変更するときは、元の記事を開いてください。',
  'ui.question_settings.the_destination_matches_the_related_stocks_change_it_from':
    '保存先は関連するストックと同じです。元の記事から変更するか、ストックの関連を解除して保存してください。',
  'ui.question_settings.note_destination_and_relations_saved': 'メモ・保存先・関連を保存しました。',
  'ui.question_settings.note_saved': 'メモを保存しました。',
  'ui.questions.open_question_or_insight_value': '問い・気づきの詳細を開く：{{value0}}',
  'ui.questions.one_question_or_insight_will_be_generated_after_the':
    '記事の要約が完了したら、問い・気づきを1つ生成します。',
  'ui.questions.generating_a_question_or_insight_to_explore_this_article':
    'この記事から、考えを深める問い・気づきを生成しています。',
  'ui.questions.questions_insights_from_this_article': 'この記事から生まれた問い・気づき',
  'ui.questions.retry_article_retrieval': '記事の再取得を試す',
  'ui.questions.retry_question_and_insight_generation': '問い・気づきの生成を再試行',
  'ui.questions.this_stock_has_no_questions_or_insights':
    'このストックには問い・気づきがありません。',
  'ui.questions.project_questions_insights': 'プロジェクトの問い・気づき',
  'ui.questions.search_questions_insights': '問い・気づきを検索',
  'ui.questions.search_questions_insights_article_titles_and_notes':
    '問い・気づき、記事のタイトル、メモから検索',
  'ui.questions.question_and_insight_filters': '問い・気づきのフィルター',
  'ui.questions.loading_questions_insights': '問い・気づきを読み込んでいます。',
  'ui.questions.no_matching_questions_or_insights': '該当する問い・気づきはありません',
  'ui.questions.take_the_next_step_with_questions_and_insights': '問い・気づきから、次の一歩へ',
  'ui.questions.use_add_question_or_insight_to_save_thoughts_from':
    '「問い・気づきを追加」から、日常や会話で生まれた問い・気づきを保存できます。',
  'reflection.schedule': '振り返りの周期',
  'reflection.period.weekly': '毎週',
  'reflection.period.biweekly': '隔週',
  'reflection.period.monthly': '毎月',
  'reflection.schedule_hint': '日本時間で、毎週・隔週は月曜、毎月は1日に確認します。',
  'reflection.busy': 'このプロジェクトの振り返りを作成中です。完了後にお試しください。',
  'reflection.changed': '振り返りが更新されました。再読み込みしてお試しください。',
  'ui.relation_picker.optional_multiple_selections_allowed': '任意・複数選択可',
  'ui.relation_picker.selected': '選択済み ',
  'ui.relation_picker.search_article_titles_and_more': '記事のタイトルなどで検索',
  'ui.relation_picker.search_question_and_insight_text': '問い・気づきの本文で検索',
  'ui.relation_picker.loading': ' 読み込んでいます…',
  'ui.relation_picker.no_matching_options_try_another_search':
    '該当する候補がありません。検索語を変えてください。',
  'ui.relation_picker.no_value_available_to_link': '関連付けられる{{value0}}はありません。',
  'ui.relation_picker.value_option_pages': '{{value0}}の候補ページ',
  'ui.search_field.search': '検索する',
  'ui.search_field.clear_search': '検索をクリア',
  'ui.theme_settings.use_system_setting': 'システムに合わせる',
  'ui.theme_settings.light': 'ライト',
  'ui.theme_settings.dark_mode': 'ダークモード',
  'manual.theme':
    'トップページ右上の太陽と月のアイコンが入ったスイッチで、ライトモードとダークモードを切り替えられます。設定はこのブラウザーに保存されます。システムの設定に合わせる場合は、ログイン後の「プロフィール」→「表示設定」で選びます。',
  'ui.theme_settings.dark': 'ダーク',
  'ui.theme_settings.display_settings': '表示設定',
  'ui.theme_settings.color_theme': 'カラーテーマ',
  'ui.theme_settings.applied_immediately_this_setting_is_saved_in_this_browser':
    '選ぶとすぐに反映されます。設定はこのブラウザに保存します。',
  'ui.user_manual.save_articles_as_stocks': '記事をストックする',
  'manual.stock_url_heading': '複数ページの記事・PDF・Speaker Deck・X・YouTube',
  'manual.stock_speaker_deck':
    'Speaker Deckの資料は、公開されている「Transcript」の文字情報をスライド順に取得します。文字情報が足りない場合は、ページに掲載された公開PDFも確認します。',
  'manual.stock_short_retrieved_text':
    'ステータスが「取得失敗」でも、短い本文を取得できた場合は、詳細の「取得した本文」で読めます。',
  'stock.detail_title': 'ストックの詳細',
  'stock.detail_description': 'ストックを見つめ直し、問い・気づきにつなげましょう。',
  'stock.back': '前の画面に戻る',
  'stock.edit_content': '本文を編集',
  'stock.content_saved': '本文を保存しました。',
  'manual.stock_detail_navigation':
    'ストックのカードを選ぶと詳細画面が開きます。「前の画面に戻る」で元の一覧や問いに戻れます。詳細画面のURLを直接開いたり、再読み込みしたりすることもできます。',
  'manual.stock_images_heading': '画像を添付・表示する',
  'manual.stock_edit_heading': 'ストックを整理・編集する',
  'manual.stock_edit_content':
    'テキストの本文を変えるときは、詳細画面で「入力した本文」を開き、「本文を編集」から「保存」を押します。変更は開いているストックに反映されます。プロジェクトを公開している場合は、更新した要約や本文採用の原文も公開ページに反映されます。',
  'manual.project_lists_heading': 'プロジェクトを全体の一覧から外す',
  'manual.stock_delete_heading': 'ストック・プロジェクトを削除する',
  'ui.user_manual.open_save_article_and_choose_url_or_text':
    'プロジェクトがなければ先に作成します。「記事をストック」を開き、「URL」か「テキスト」を選びます。',
  'ui.user_manual.choose_the_destination_project_enter_a_post_url_or':
    '保存先のプロジェクトを選び、投稿URLか本文を入力して「ストックする」を押します。',
  'ui.user_manual.open_the_added_card_to_view_its_summary_key':
    '追加したカードを開くと、要約・要点・問いを確認できます。短い本文は原文のまま表示し、本文中のURLはリンクから開けます。',
  'ui.user_manual.to_add_a_note_or_a_title_for_text':
    '保存時にメモやテキストのタイトルを付ける場合は、「詳細」を開いて入力します。',
  'ui.user_manual.you_can_save_publicly_accessible_pdf_urls_pdfs_with':
    '公開されたPDFのURLも保存できます。文字情報のあるPDFから本文を読み取り、要約します。画像だけのスキャンPDFやパスワード付きPDFは自動取得できません。取得に失敗した場合は、詳細画面で本文を補完して再試行できます。',
  'ui.user_manual.star_articles_you_want_to_revisit_use_note_destination':
    'あとで読み返したい記事には星を付けられます。「メモ・保存先」では、メモや保存先を変更できます。',
  'manual.stock_note_visibility':
    '「ひとことメモを残す」に書いた内容は、振り返りやメモリのためにAIが参照します。メモ本文は本人の画面で確認できます。公開プロジェクトの既存のストック単位のAIの問いにも、メモの変更が反映される場合があります。',
  'ui.user_manual.when_creating_a_project_or_under_settings_advanced_settings':
    'プロジェクトの作成時または「設定」の「詳細設定」で「すべてのストック・問い・気づき・プ譜の一覧に表示する」をオフにすると、全体の一覧と件数から外せます。初期値はオンです。オフでもプロジェクトを指定すれば表示でき、メモリや公開設定は変わりません。',
  'ui.user_manual.to_change_a_title_press_the_pencil_beside_it':
    'タイトルを変えるときは、詳細画面のタイトル右の鉛筆を押します。編集後に「保存」で確定し、「キャンセル」で取り消せます。公開中のプロジェクトでは、変更したタイトルが公開ページにも反映されます。',
  'ui.user_manual.to_delete_a_stock_open_other_actions_at_the':
    'ストックを削除するには、詳細画面の下部にある「その他の操作」を開き、「このストックを削除」を選びます。確認画面で対象と削除範囲を確認してください。ストックとそのコメントは削除されますが、関連する問い・プ譜は残ります。他のプロジェクトに保存した同じ記事も残ります。',
  'ui.user_manual.to_delete_a_whole_project_open_project_deletion_at':
    'プロジェクト全体を削除するには、「設定」の最下部で「プロジェクトの削除」を開きます。プロジェクト内のデータが削除され、公開ページも閲覧できなくなります。',
  'manual.stock_x': 'Xの投稿を保存するには、「外部連携」の「SNS」タブでX API連携を設定します。',
  'manual.stock_youtube_playback':
    'YouTubeは、一覧のサムネイルかタイトルを押し、詳細画面の「動画」で再生できます。チャンネルURLや再生できない動画は「YouTubeで開く」を使います。',
  'manual.stock_youtube_storage':
    'YouTubeはURLとメモを保存します。初期タイトルは「YouTube」で、タイトル右の鉛筆から変更できます。メモを書いたストックは振り返りやメモリの材料になります。',
  'ui.user_manual.find_and_write_questions': '問いを見つける・書く',
  'manual.question_read_heading': 'ストックを振り返る',
  'manual.question_write_heading': '自分の問い・気づきを書く',
  'manual.question_edit_heading': '関連ストック・メモ・保存先',
  'manual.question_generation_heading': '振り返りの自動追加を設定する',
  'manual.question_delete_heading': '問い・気づきを削除する',
  'ui.user_manual.use_questions_insights_or_all_questions_insights_to_view':
    '「問い・気づき」には、ストックを振り返ってAIが作った問いも自動でカードとして追加されます。AIは期間内のストックに加え、同じプロジェクトのメモリやプ譜も参考にします。',
  'manual.reflection_answer':
    '新しい振り返りのカードでは、AIが提案した「見えてきたこと」と「次に確かめること」を読めます。「根拠と未確認点」を開くと、理由と参照したストックを確認できます。比較に使ったメモリの記述があれば、ここに表示されます。プ譜は「プ譜」タブで確認し、自分の気づきは「メモ」に保存できます。振り返りの問いとその詳細は本人の画面にだけ表示されます。',
  'ui.user_manual.use_add_question_or_insight_to_save_your_own':
    '「問い・気づきを追加」を開きます。保存先を選んで内容を入力し、同じ名前のボタンで保存します。',
  'manual.question_edit_text':
    '本文を変更するには、詳細画面の「本文」タブでペンの「編集」を押します。内容を書き換えたら「変更を保存」を押します。',
  'manual.question_link_stocks':
    '問いの追加時に、同じプロジェクトのストックを複数関連付けられます。関連付けは任意で、検索やページを切り替えても選択は残ります。',
  'manual.question_edit':
    '詳細画面の「メモ・保存先」でメモや関連ストックを編集し、「変更を保存」を押します。ストックのチェックを外すと関連を解除できます。',
  'manual.question_note_visibility':
    '問いのメモは2,000文字までです。公開ページやAIのメモリには含まれません。',
  'ui.user_manual.for_questions_you_added_yourself_unlink_the_stocks_and':
    '自分で追加した問い・気づきは、ストックの関連を解除して保存すると、同じ画面で保存先プロジェクトを変更できます。AIが作った問いの保存先は元の記事から変更します。複数の関連がある場合など、別のプロジェクトにまたがる移動はできません。',
  'ui.user_manual.to_stop_automatic_question_generation_turn_off_automatically_generate':
    'プロジェクトの「詳細設定」で「振り返りの周期」を毎週・隔週・毎月から選びます。初期設定は毎週です。前回の自動追加以降に振り返れるストックが3件以上あり、具体的な問いが見つかると1件追加します。前の問いが未回答でも、次の問いは自動で追加されます。停止するには「振り返りの問いを自動で追加する」をオフにします。',
  'ui.user_manual.to_delete_a_question_or_insight_open_other_actions':
    '問い・気づきを削除するには、詳細画面の下部にある「その他の操作」を開き、「問い・気づきを削除」を選びます。振り返りから追加された問いでは「一覧から削除」を選びます。関連するプ譜・局面・ストックは残ります。',
  'ui.user_manual.develop_solutions_with_pufu': 'プ譜で解決の案をつくる',
  'ui.user_manual.use_all_pufu_in_the_side_menu_or_the':
    'サイドメニューの「すべてのプ譜」や「プ譜」タブから、保存したプ譜を一覧で確認し、開いて編集できます。全体画面ではプロジェクトで絞り込めます。プロジェクトの画面では、そのプロジェクトのプ譜を表示します。生成待ち・生成中・生成失敗のプ譜も確認できます。',
  'ui.user_manual.use_the_star_button_in_a_list_or_details':
    '一覧や詳細画面の星ボタンを押すと、お気に入りに登録・解除できます。一覧の「お気に入り」を選ぶと、登録したプ譜だけを表示します。「すべて」で一覧に戻れます。',
  'ui.user_manual.choose_add_pufu_in_the_pufu_list_and_select':
    '「プ譜」一覧の「プ譜を追加」を押し、保存先のプロジェクトを選びます。問いから作る場合は、問いの詳細の「プ譜」タブで「問い・気づきから考える」を選びます。',
  'ui.user_manual.write_your_desired_state_as_the_gaining_goal_optionally':
    '問い・気づきとストックをそれぞれ1件まで選びます。獲得目標は任意で、入力するとそのまま使い、空欄ならAIが資料から推測します。必要なら「廟算八要素・取り組む予定の施策」を補足し、「プ譜を作成」を押します。',
  'ui.user_manual.press_the_pufu_image_to_enlarge_it_pinch_or':
    'プ譜の画像を押すと、拡大表示できます。ピンチや＋・−で拡大縮小し、ドラッグで移動します。',
  'ui.user_manual.press_edit_at_the_image_s_lower_right_change':
    '画像右下の「編集する」を押し、開いた画面で目標や施策を編集して「保存」で残します。第1局面から、各項目の吹き出しアイコンでコメントも修正できます。',
  'ui.user_manual.use_add_phase_to_move_to_the_next_stage':
    '「局面を追加」で次の段階へ進め、振り返りや進捗を記録できます。',
  'ui.user_manual.choose_download_then_json_or_image_png_to_download':
    '「ダウンロード」を押し、「JSON」または「画像（PNG）」を選ぶと、表示中の局面の保存済み内容をダウンロードできます。',
  'ui.user_manual.when_the_editor_is_narrow_tap_or_drag_its':
    '編集画面の横幅が狭い場合は、全体マップをタップ・ドラッグして表示位置を移動できます。',
  'ui.user_manual.open_edit_related_questions_insights_and_stocks_on_a':
    'プ譜の「問い・気づきとストックの関連を編集」で、選択済みの項目を確認できます。問い・気づきの候補は「問い・気づきの候補を絞り込む」を開いて探します。同じプロジェクトの候補を選ぶと、その種類の関連が選んだ1件に置き換わります。解除するにはチェックを外し、「関連を保存」で変更を確定します。プ譜を編集中の場合は、先に編集を保存して閉じてください。問いから新しく作成したプ譜には、その問いが関連付けられます。',
  'ui.user_manual.record_your_thinking_with_comments': 'コメントで考えの変化を残す',
  'ui.user_manual.use_the_comments_tab_in_stock_or_question_details':
    'ストックや問いの詳細の「コメント」タブで、判断の理由や気づきを追記できます。プ譜では、表示中の局面の下にあるコメント欄を使います。局面を切り替えると、その局面の履歴を表示します。',
  'ui.user_manual.enter_text_and_choose_add_comment_comments_show_their':
    '本文を入力して「コメントを追加」を押すと、作成元と日時を付けて古い順に表示します。1件2,000文字までです。「更新」で最新の履歴、「続きを読み込む」で残りの履歴を確認できます。',
  'ui.user_manual.ai_integrations_such_as_chatgpt_connected_as_the_same':
    '同じユーザーで接続したChatGPTなどのAI連携からも、許可した操作とプロジェクトの範囲で同じ履歴を参照・追記できます。本人の投稿かAI連携の投稿かは、各コメントに表示します。',
  'ui.user_manual.this_is_a_private_record_excluded_from_public_pages':
    'この欄は自分用の記録です。公開ページやAIのメモリには含まれません。プ譜エディター内の各要素に付けるコメントとは別に保存され、次の局面には引き継ぎません。対象のストック・問い・プ譜やプロジェクトを削除すると、関連するコメントも削除されます。',
  'ui.user_manual.review_interests_and_knowledge_in_memory': 'メモリで関心と知識を振り返る',
  'ui.user_manual.as_article_summaries_accumulate_memory_collects_your_interest_patterns':
    '記事の要約が増えると、関心の傾向や記事から得た知識がメモリにまとまります。プロジェクトの「メモリ」はそのプロジェクト、「あなたのメモリ」は対象のプロジェクトを横断した内容です。',
  'ui.user_manual.use_source_articles_beside_a_knowledge_item_to_view':
    '知識に付いた「ストックした記事」から、もとになった記事を確認できます。',
  'ui.user_manual.youtube_contributes_to_memory_only_when_you_write_a':
    'YouTubeは、自分でメモを書いた場合だけ、そのメモをメモリに反映します。動画の内容・字幕・動画情報は使いません。メモの追加・編集・削除に合わせて更新し、URLの保存だけや動画の表示・再生では更新しません。',
  'ui.user_manual.to_exclude_a_project_from_your_user_memory_turn':
    'ユーザーメモリに含めたくないプロジェクトは、作成時または「設定」の「詳細設定」で「ストック追加時にユーザーのメモリを更新する」をオフにします。初期値はオンです。オフでもプロジェクトのメモリは更新されますが、後日のユーザーメモリ更新でも、そのプロジェクトの記事は対象から外れます。',
  'ui.user_manual.public_search_indexing':
    '検索から見つけてもらいたい場合は、公開設定で「検索エンジンへの掲載を許可する」をONにして保存し、確認画面で内容を確認してください。初期状態はOFFです。公開後の追加・編集も対象になります。OFFでも公開URLから閲覧できます。掲載は保証されず、解除後も検索結果や外部のコピーが残る場合があります。非公開にすると検索掲載の許可も解除されます。',
  'ui.user_manual.open_settings_for_the_project_you_want_to_share':
    '公開したいプロジェクトの「設定」を開きます。',
  'ui.user_manual.in_publication_settings_enable_publishing_enter_a_public_introduction':
    '「公開設定」で公開をオンにし、公開用の紹介文を入力して保存します。',
  'ui.user_manual.under_before_publishing_review_personal_or_private_information_copyright':
    '「公開前のご確認」で、個人情報や公開を控えたい情報、著作権などの権利、公開プロジェクト一覧への掲載について確認します。すべての項目にチェックを入れて「OK」を押すと公開されます。',
  'ui.user_manual.share_the_displayed_public_url_the_project_is_also':
    '表示された参照用URLを共有します。公開プロジェクト一覧にも掲載されます。一覧では、公開日が新しい順・古い順に並べ替えられます。',
  'ui.user_manual.public_pages_can_be_viewed_without_signing_in_and':
    '公開ページはログインなしで閲覧でき、編集はできません。「ストック」「問い・気づき」「プ譜」のタブで一覧を切り替えられます。公開プ譜の関連ストックと問い・気づきは、見出しを押すと開閉できます。「◀」「▶」で前後の局面へ移動でき、画像を押すと選択中の局面を拡大して閲覧できます。ストックの添付画像・タイトル・URL・要約（要約せず保存した場合は原文）・要点・トピック、問い、紐づくプ譜の各局面・振り返りが公開されます。',
  'ui.user_manual.memories_private_notes_comments_in_details_retrieved_article_text':
    'メモリ・個人メモ・詳細画面のコメント欄・通常の要約保存で取得した本文・内部用のプロジェクト概要は公開しません。要約せず保存した原文、プ譜の本文やエディター内の要素コメントは公開されるため、公開前に確認してください。公開をオフにして保存すると、参照用URLからも閲覧できなくなります。',
  'ui.user_manual.use_other_apps': 'ほかのアプリから使う',
  'ui.user_manual.iphone_share_menu': 'iPhoneの共有メニュー：',
  'ui.user_manual.create_a_token_under_shortcut_integration_then_configure_the':
    '「外部連携」の「ショートカット」タブでトークンを発行し、案内に表示される送信先URLと保存先を使って設定します。「共有シートから受け取る」→「入力からURLを取得」→「URLの内容を取得」の順に設定すると、開いている記事を共有メニューからストックできます。',
  'ui.user_manual.find_a_project_id': 'プロジェクトIDの確認：',
  'ui.user_manual.if_an_integration_needs_a_project_id_open_that':
    '連携でプロジェクトIDが必要な場合は、対象プロジェクトの「設定」を開き、IDの横のコピーアイコンを押します。',
  'ui.user_manual.connect_chatgpt_and_other_apps': 'ChatGPTなどとの連携：',
  'ui.user_manual.register_the_url_under_integrations_mcp_integration_in_the':
    '「外部連携」の「MCP」タブにあるURLを接続先へ登録します。ログイン後に、許可する操作と対象プロジェクトを選びます。問いとプ譜の閲覧を許可すると、保存済みのプ譜を会話で確認し、改善案の検討にも使えます。 問いの追加を許可すると、会話から問いとメモを一緒に保存できます。メモは2,000文字までで、公開ページやAIのメモリには含まれません。',
  'ui.user_manual.create_and_edit_pufu_in_chatgpt_and_other_apps':
    'ChatGPTなどでプ譜をつくる・編集する：',
  'ui.user_manual.allow_create_edit_pufu_in_your_mcp_connection_to':
    'MCP連携で「プ譜を作成・編集」の操作を許可すると、会話で考えたプ譜をプロジェクトに保存し、保存済みの内容を編集できます。既存の連携は再接続して追加の操作を許可してください。MCPでは同じプロジェクトの問い・ストックをそれぞれ100件まで紐付けられます。問い・気づきへの紐付けは任意で、後から同じプロジェクトの問いに紐付けたり、解除したりできます。問いに紐付けず作成したプ譜も「プ譜」一覧から開いて編集できます。公開ページには、問いに紐づくプ譜が表示されます。 「次の局面として残して」と依頼すると、前の局面を変更せずに次の局面を追加できます。局面を進めたきっかけは、任意で新しい局面のコメントに残せます。 接続したAIに記述ガイドラインの取得を依頼すると、獲得目標や勝利条件などの意味と書き方を確認できます。ガイドラインの取得だけでは、保存済みのプ譜は変更されません。',
  'ui.user_manual.find_related_stocks_with_mcp': 'MCPで関連するストックを探す：',
  'ui.user_manual.search_uses_keywords_by_default_to_also_find_similar':
    '通常はキーワードで検索します。意味の近い内容も探す場合は、接続先にハイブリッド検索を指定して依頼できます。管理者の検索設定と索引の準備が必要です。準備中や利用上限・接続障害時はキーワード検索に戻るため、実際に使われた検索方式も確認してください。記事本文は検索対象に含みませんが、要約せず本文を採用したストックでは採用した本文も検索します。',
  'ui.user_manual.view_pufu_in_chatgpt_and_other_apps': 'ChatGPTなどでプ譜を確認する：',
  'ui.user_manual.choose_a_pufu_from_the_list_or_question_details':
    'プ譜の一覧、または問いの詳細から、取得したいプ譜を指定してJSONや画像で確認できます。複数のプ譜がある場合も選べます。「プ譜を表示して」と依頼すると、対応環境では会話内のビューアーで拡大・移動・PNGの保存ができます。表示に失敗した場合は「再取得」を選びます。ビューアーが使えない環境では、画像や外部リンクの取得を依頼してください。画像はリクエスト時に、指定したプ譜の最新局面から生成します。リンクを知る人が1時間閲覧でき、期限切れやプ譜の更新・削除後は再取得してください。リンクを使えない場合は、PNGファイルへの保存を依頼できます。閲覧を許可した本人のプロジェクトが対象です。',
  'ui.user_manual.disconnect': '接続をやめる：',
  'ui.user_manual.disconnect_a_service_under_integrations_connected_services_open_x':
    '「外部連携」の「MCP」タブにある「接続中のサービス」から、対象の連携を解除できます。Xの認証情報は、「SNS」タブの「Xの認証情報の削除」を開いて削除します。削除してもストック済みの記事は残ります。',
  'ui.user_manual.open_profile_from_the_side_menu':
    'サイドメニュー下部のユーザーアイコンか名前を押して、「プロフィール」を開きます。',
  'ui.user_manual.open_how_do_i_delete_my_account_to_show':
    '「退会するには？」を押して退会欄を開きます。',
  'ui.user_manual.press_delete_account_and_review_the_data_to_be':
    '「退会する」を押し、削除されるデータを確認します。',
  'ui.user_manual.confirm_with_delete_all_data_and_account':
    '「すべて削除して退会する」で確定します。',
  'ui.user_manual.registered_data_and_saved_article_bodies_are_deleted_and':
    '登録したデータと保存本文が削除され、復元できません。公開中のプロジェクトも閲覧できなくなり、すべての端末でログアウトし、連携も無効になります。削除が継続中の場合は画面に案内が表示されます。Googleアカウント自体は削除されません。',
  'ui.user_manual.troubleshooting': '困ったときは',
  'ui.user_manual.article_retrieval_failed': '記事の取得に失敗した',
  'manual.help_retry_retrieval': 'ストックの詳細を開き、「要約」の「取得を再試行」を使います。',
  'manual.help_paste_text': '本文を貼り付けて再試行することもできます。',
  'manual.help_pdf_limits': 'PDFは10MB・100ページまでが対象です。',
  'manual.help_access_settings':
    'サイトが robots.txt でクロールを禁止している場合は、URLだけが保存されます。ページの閲覧制限や、画面に表示された外部連携の設定も確認してください。',
  'manual.help_youtube_retrieval':
    'YouTubeの動画は埋め込みプレーヤーで表示するため、記事取得の再試行はできません。',
  'manual.help_youtube_playback': '再生できない場合は「YouTubeで開く」からご覧ください。',
  'ui.user_manual.a_summary_or_pufu_has_not_appeared_yet': '要約やプ譜がまだ表示されない',
  'manual.help_processing':
    '保存後の処理には時間がかかることがあります。処理中の表示を確認し、少し待ってください。',
  'manual.help_retry_processing': '失敗が表示された場合は、画面の案内から再試行できます。',
  'ui.user_manual.user_manual_pufu_lens': 'ユーザーマニュアル | Pufu Lens',
  'ui.user_manual.back_to_home': 'トップへ戻る',
  'ui.user_manual.a_basic_guide_to_collecting_articles_developing_questions_and':
    '記事を集め、問いを育て、次のアイデアにつなげるための基本ガイドです。',
  'ui.user_manual.start_here': 'まずは、ここから',
  'ui.user_manual.and': 'と',
  'ui.user_manual.review_both_documents_check_both_consent_boxes_and_press':
    'を確認し、両方への同意にチェックして「OK」を押します。完了するまでは、再度ログインしても登録画面が表示されます。',
  'ui.user_manual.save_interesting_article_urls_or_your_own_text_as':
    '気になった記事のURLや、自分のテキストをストックします。',
  'ui.user_manual.choose_a_question_and_explore_solutions_with_pufu':
    '問いを選び、プ譜で解決の案を考えてみましょう。',
  'ui.user_manual.manual_contents': 'マニュアルの目次',
  'ui.user_manual.back_to_top': 'ページの先頭へ',
  'ui.xintegration.could_not_load_x_integration_status': 'Xの連携状態を取得できませんでした。',
  'ui.xintegration.register_an_official_x_api_bearer_token_to_retrieve':
    'X公式APIのBearer Tokenを登録すると、投稿URLから本文を取得できます。APIの契約・閲覧権限・利用料金はX側の設定に従います。',
  'ui.xintegration.credentials_are_encrypted_on_the_server_and_used_only':
    '認証情報はサーバーで暗号化し、X公式APIへの認証にだけ使用します。登録後の値は表示せず、MCPや他のユーザーには提供しません。',
  'ui.xintegration.registered_credentials_are_checked_when_retrieving_a_post':
    '登録済み（投稿取得時に認証を確認します）',
  'ui.xintegration.not_registered': '未登録',
  'ui.xintegration.loading': '読み込み中…',
  'ui.xintegration.the_administrator_must_configure_an_encryption_key':
    '管理者による暗号化キーの設定が必要です。',
  'ui.xintegration.x_credentials_saved': 'Xの認証情報を保存しました。',
  'ui.xintegration.could_not_save_check_the_token_format_and_integration':
    '保存できませんでした。トークンの形式と外部連携の設定を確認してください。',
  'ui.xintegration.enter_only_to_change': '変更する場合だけ入力',
  'ui.xintegration.enter_bearer_token': 'Bearer Tokenを入力',
  'ui.xintegration.processing': '処理中…',
  'ui.xintegration.update': '更新する',
  'ui.xintegration.register': '登録する',
  'ui.xintegration.x_credential_deletion': 'Xの認証情報の削除',
  'ui.xintegration.delete_x_credentials': 'Xの認証情報を削除',
  'ui.xintegration.delete_x_credentials_2': 'Xの認証情報を削除しますか？',
  'ui.xintegration.x_credentials_deleted': 'Xの認証情報を削除しました。',
  'ui.xintegration.delete_the_registered_x_api_credentials_to_retrieve_new':
    '登録したX APIの認証情報を削除します。新たにXの投稿を取得するには、認証情報の再登録が必要です。',
  'ui.xintegration.previously_saved_articles_remain': 'ストック済みの記事は残ります。',
  'ui.you_tube_player.this_url_cannot_be_embedded_please_open_it_on':
    'このURLは動画を埋め込めません。YouTubeで開いてご覧ください。',
  'ui.you_tube_player.youtube_video_player': 'YouTube動画プレーヤー',
  'ui.you_tube_player.if_playback_fails_open_the_video_on_youtube':
    '再生できない場合は、YouTubeで開いてご覧ください。',
  'ui.you_tube_thumbnail.cannot_display_thumbnail_open_details':
    'サムネイルを表示できません。詳細を開く',
  'ui.api.the_operation_failed': '処理に失敗しました。',
  'ui.api.retry_around_value': ' 再試行目安: {{value0}}',
  'ui.pufu-download.could_not_load_the_image_font_please_try_again':
    '画像用フォントを取得できませんでした。再度お試しください。',
  'manual.language_heading': '表示言語',
  'manual.language.start':
    'トップページの「Googleでログイン」を押し、Googleアカウントを選びます。初回はニックネーム（表示名）と表示言語を選びます。',
  'manual.language.profile':
    'サイドメニューからプロジェクトを追加します。メニュー下部のユーザーアイコンか名前を押すと「プロフィール」が開きます。ニックネームと表示言語を変更し、「保存する」で確定できます。',
  'manual.language.future':
    '表示言語はログイン前にも選べます。ログイン後のアプリと公開プロジェクトではアカウントの設定が優先されます。マニュアルはこのブラウザの選択で表示します。変更はこれから生成する要約・問い・メモリ・プ譜に適用され、保存済みの本文やプ譜は翻訳・変更されません。',
  'error.the_ai_output_format_is_invalid': 'AIの出力形式が正しくありません。',
  'error.the_ai_output_format_is_invalid_please_retry':
    'AIの出力形式が正しくありません。再試行してください。',
  'error.workers_ai_is_not_configured_ask_the_administrator_to_configure':
    'Workers AIが未設定です。CloudflareのAIバインディングを設定してください。',
  'error.send_the_request_as_json': 'JSON形式で送信してください。',
  'error.check_your_input_the_length_or_format_is_incorrect':
    '入力内容を確認してください。文字数または形式が正しくありません。',
  'error.project_not_found': 'プロジェクトが見つかりません。',
  'error.complete_nickname_registration_and_consent_to_the_terms_of_service':
    'ニックネームの登録と利用規約・プライバシーポリシーへの同意を完了してください。',
  'error.this_token_does_not_have_permission_for_this_operation':
    'このトークンには操作の権限がありません。',
  'error.check_the_comment_target_and_phase_number': 'コメントの対象と局面番号を確認してください。',
  'error.sign_in_is_required': 'ログインが必要です。',
  'error.you_can_create_up_to_50_projects': 'プロジェクトは50件まで作成できます。',
  'error.check_the_limit_sort_order_display_format_and_search_mode':
    '取得件数・並び順・表示形式・検索方式を確認してください。',
  'error.this_differs_from_the_token_s_destination_project':
    'このトークンの保存先プロジェクトとは異なります。',
  'error.use_up_to_128_letters_numbers_hyphens_or_underscores_for':
    'Idempotency-Keyは128文字以内の英数字・ハイフン・アンダースコアで指定してください。',
  'error.different_content_was_sent_with_the_same_idempotency_key':
    '同じIdempotency-Keyで異なる内容が送信されました。',
  'error.this_saved_item_has_been_deleted_use_a_new_idempotency':
    'この保存は削除済みです。新しいIdempotency-Keyで送信してください。',
  'error.create_a_destination_project': '保存先のプロジェクトを作成してください。',
  'error.the_source_article_has_been_deleted_or_cannot_be_found':
    '根拠の記事は削除済み、または見つかりません。',
  'error.article_not_found': '記事が見つかりません。',
  'error.question_or_insight_not_found': '問い・気づきが見つかりません。',
  'error.pufu_not_found': 'プ譜が見つかりません。',
  'error.change_the_destination_of_an_article_linked_question_or_insight':
    '記事に紐づく問い・気づきの保存先は、元の記事で変更してください。',
  'error.remove_stock_relations_before_changing_the_destination':
    '保存先を変更する前に、ストックの関連を解除してください。',
  'error.the_question_or_insight_s_destination_changed_reload_and_try':
    '問い・気づきの保存先が変更されました。再読み込みしてお試しください。',
  'error.wait_for_pufu_generation_to_finish_before_saving':
    'プ譜の生成が完了してから保存してください。',
  'error.add_a_phase_from_the_latest_phase': '局面の追加は最新の局面から行ってください。',
  'error.phase_not_found': '局面が見つかりません。',
  'error.updated_in_another_screen_save_your_edits_as_json_then':
    '別の画面で更新されています。編集中の内容をJSONで保存し、開き直してください。',
  'error.updated_in_another_screen_please_reload':
    '別の画面で更新されています。再読み込みしてください。',
  'error.only_pufu_with_failed_generation_can_be_retried': '生成に失敗したプ譜だけ再試行できます。',
  'error.different_questions_or_insights_were_sent_with_the_same_request':
    '同じリクエストIDで異なる問い・気づきが送信されました。',
  'error.a_stock_to_link_could_not_be_found': '紐づけるストックが見つかりません。',
  'error.the_stock_and_project_do_not_match': 'ストックとプロジェクトが一致しません。',
  'error.only_text_stock_content_can_be_edited': 'テキストのストックだけ本文を編集できます。',
  'error.edit_text_stock_from_details': 'テキストの本文は詳細画面から編集してください。',
  'error.stock_content_changed':
    '本文が更新されています。入力内容を控えてからページを再読み込みしてください。',
  'error.only_questions_or_insights_with_failed_generation_can_be_retried':
    '生成に失敗した問い・気づきだけ再試行できます。',
  'error.complete_article_retrieval_and_summarization_first':
    '先に記事の取得・要約を完了してください。',
  'error.the_destination_already_has_the_same_article': '移動先には同じ記事が保存されています。',
  'error.enter_between_1_and_20_000_characters_of_replacement_text':
    '補完本文は1〜20,000文字で入力してください。',
  'error.only_articles_with_failed_retrieval_can_be_retried':
    '取得に失敗した記事だけ再試行できます。',
  'error.the_request_id_format_is_invalid': 'リクエストIDの形式が正しくありません。',
  'error.different_destinations_or_update_methods_were_sent_with_the_same':
    '同じリクエストIDで異なる保存先または更新方法が送信されました。',
  'error.up_to_20_tokens_can_be_active_revoke_unused_tokens':
    '有効なトークンは20個までです。不要なトークンを失効してください。',
  'error.check_the_request': 'リクエストを確認してください。',
  'error.google_authentication_must_be_configured_consult_the_setup_instructions_in':
    'Google認証の設定が必要です。READMEの設定手順を確認してください。',
  'error.perform_this_operation_from_the_app': 'この操作はアプリの画面から実行してください。',
  'error.check_the_bearer_token': 'Bearerトークンを確認してください。',
  'error.the_token_is_invalid_revoked_or_expired': 'トークンが無効、失効済み、または期限切れです。',
  'error.comment_target_not_found': 'コメントの対象が見つかりません。',
  'error.different_comments_were_sent_with_the_same_request_id':
    '同じリクエストIDで異なるコメントが送信されました。',
  'error.could_not_retrieve_the_article_text_configure_javascript_enabled_browser':
    '本文を取得できませんでした。JavaScript対応のBrowser Runを設定するか、別の公開URLをお試しください。',
  'error.could_not_retrieve_public_article_text': '公開された本文を取得できませんでした。',
  'error.article_crawling_disallowed':
    'robots.txt でクロールが禁止されているため、本文を取得できません。',
  'error.article_robots_unavailable':
    'robots.txt を確認できなかったため、本文の取得を見送りました。',
  'error.the_page_is_too_large_2_mb_maximum': 'ページが大きすぎます（上限2MB）。',
  'error.the_page_is_too_large_3_mb_maximum': 'ページが大きすぎます（上限3MB）。',
  'error.too_many_redirects_or_an_invalid_destination':
    'リダイレクトが多すぎるか、移動先が無効です。',
  'error.could_not_complete_the_redirect': 'リダイレクトを完了できませんでした。',
  'error.user_authentication_is_required_to_retrieve_x_posts':
    'Xの取得にはユーザー認証が必要です。',
  'error.currently_html_text_and_pdf_articles_are_supported':
    '現在はHTML・テキスト・PDFの記事に対応しています。',
  'error.could_not_retrieve_enough_article_text_the_page_may_require':
    '記事本文を十分に取得できませんでした。ログインやアクセス制限が必要な可能性があります。',
  'error.speaker_deck_text_insufficient':
    'Speaker Deckの資料本文を十分に取得できませんでした。本文を補完して再試行してください。',
  'error.public_pdf_unavailable':
    '公開PDFを取得できませんでした。本文を補完して再試行してください。',
  'error.the_article_text_is_too_long_120_000_characters_maximum':
    '本文が長すぎます（上限12万文字）。URLは保存されています。',
  'error.ai_processing_stopped_after_waiting_30_minutes_from_acceptance_please':
    'AI処理の待機期限（受付から30分）に達したため停止しました。再試行してください。',
  'error.reconnect_using_the_account_that_opened_the_authorization_screen':
    '認可画面を開いたアカウントで、接続をやり直してください。',
  'error.a_deleted_account_cannot_connect_integrations': '退会済みのアカウントでは連携できません。',
  'error.access_to_this_project_is_not_permitted':
    'このプロジェクトへのアクセスは許可されていません。',
  'error.the_requested_data_was_not_found': '指定されたデータが見つかりません。',
  'error.check_the_url_or_text_input': 'URLまたはテキストの入力内容を確認してください。',
  'error.an_optional_note_accompanying_the_question_or_insight_empty_when':
    '問い・気づきに添える任意のメモ。省略時は空文字。',
  'error.the_pdf_is_too_large_10_mb_maximum': 'PDFが大きすぎます（上限10MB）。',
  'error.pdf_processing_timed_out_supply_the_article_text_and_retry':
    'PDFの解析が時間内に完了しませんでした。本文を補完して再試行してください。',
  'error.could_not_read_the_pdf': 'PDFを読み取れませんでした。',
  'error.could_not_load_the_pdf_s_character_map': 'PDFの文字対応表を読み込めませんでした。',
  'error.the_pdf_has_too_many_pages_100_maximum': 'PDFのページ数が多すぎます（上限100ページ）。',
  'error.could_not_retrieve_enough_text_from_the_pdf_image_only':
    'PDFの文字情報を十分に取得できませんでした。画像のみのPDFには対応していません。本文を補完して再試行してください。',
  'error.could_not_read_the_pdf_check_for_corruption_or_password':
    'PDFを読み取れませんでした。ファイルの破損やパスワード保護を確認するか、本文を補完して再試行してください。',
  'error.the_public_page_was_not_found': '公開されているページが見つかりません。',
  'error.check_the_publication_settings': '公開設定の入力内容を確認してください。',
  'error.check_the_view_count_period': '閲覧数の集計期間を確認してください。',
  'error.different_content_was_sent_with_the_same_request_id':
    '同じリクエストIDで異なる内容が送信されました。',
  'error.wait_for_question_or_insight_generation_to_finish_before_creating':
    '問い・気づきの生成が完了してから、プ譜を作成できます。',
  'error.the_destination_changed_reopen_and_try_again':
    '保存先が変更されました。開き直してお試しください。',
  'error.the_pufu_has_changed_fetch_it_again': 'プ譜が更新されています。再取得してください。',
  'error.could_not_confirm_the_pufu_status_fetch_it_again':
    'プ譜の状態を確認できません。再取得してください。',
  'error.the_pufu_has_changed_or_been_deleted_fetch_it_again':
    'プ譜が更新または削除されています。再取得してください。',
  'error.the_image_link_is_invalid_expired_or_outdated':
    '画像リンクが無効、期限切れ、または更新済みです。',
  'error.could_not_retrieve_the_image_wait_a_little_and_try':
    '画像を取得できませんでした。しばらくしてから再試行してください。',
  'error.the_request_body_is_too_large': '送信内容が大きすぎます。',
  'error.different_phase_additions_were_sent_with_the_same_request_id':
    '同じリクエストIDで異なる局面追加が送信されました。',
  'error.fetch_the_latest_completed_pufu_and_its_revision_before_adding':
    '最新の完成済みプ譜とrevisionを取得してから追加してください。',
  'error.the_pufu_exceeds_the_storage_limit_256_kib': 'プ譜が保存上限（256KiB）を超えています。',
  'error.cannot_add_a_phase_because_the_saved_pufu_format_is':
    '保存済みプ譜の形式が正しくないため局面を追加できません。',
  'error.updated_in_another_screen_fetch_the_latest_pufu':
    '別の画面で更新されています。最新のプ譜を取得してください。',
  'error.specify_pufu_id_or_question_id': 'pufu_idまたはquestion_idを指定してください。',
  'error.pufu_creation_is_not_complete_check_its_processing_status_in':
    'プ譜の作成が完了していません。問い・気づきの詳細で処理状態を確認してください。',
  'error.the_pufu_exceeds_the_retrieval_limit_256_kib': 'プ譜が取得上限（256KiB）を超えています。',
  'error.cannot_retrieve_the_saved_pufu_because_its_format_is_invalid':
    '保存済みプ譜の形式が正しくないため取得できません。',
  'error.static_assets_for_image_generation_are_not_configured':
    '画像生成用の静的アセットが設定されていません。',
  'error.could_not_load_the_image_font': '画像用フォントを取得できません。',
  'error.could_not_start_the_image_generation_module': '画像生成モジュールを起動できません。',
  'error.different_pufu_were_sent_with_the_same_request_id':
    '同じリクエストIDで異なるプ譜が送信されました。',
  'error.the_question_or_insight_to_link_was_not_found': '紐付け先の問い・気づきが見つかりません。',
  'error.the_destination_changed_fetch_it_again': '保存先が変更されました。再取得してください。',
  'error.workers_ai_is_not_configured': 'Workers AIが未設定です。',
  'error.a_question_insight_or_stock_to_link_could_not_be':
    '紐づける問い・気づき、またはストックが見つかりません。',
  'error.question_id_and_question_ids_cannot_both_be_specified':
    'question_idとquestion_idsは同時に指定できません。',
  'error.enter_a_valid_article_url': '有効な記事URLを入力してください。',
  'error.specify_a_publicly_accessible_http_s_article_url':
    '公開されているHTTP(S)の記事URLを指定してください。',
  'error.could_not_verify_the_url_destination': 'URLの接続先を確認できませんでした。',
  'error.access_outside_public_networks_is_not_allowed':
    '公開ネットワーク以外へのアクセスはできません。',
  'error.could_not_confirm_the_ai_response_processing_stopped_to_avoid':
    'AI処理の応答を確認できませんでした。重複生成を防ぐため停止しました。再試行してください。',
  'error.the_ai_retry_limit_has_been_reached': 'AI処理の再試行上限に達しました。',
  'error.saved_text_content_was_not_found': '保存したテキスト本文が見つかりません。',
  'error.saved_article_text_was_not_found': '保存した本文が見つかりません。',
  'error.article_processing_failed_please_retry': '記事の処理に失敗しました。再試行してください。',
  'error.the_administrator_must_configure_the_integration_encryption_key':
    '外部連携の暗号化キーを管理者が設定する必要があります。',
  'error.register_an_x_bearer_token_in_integrations_or_paste_the':
    '外部連携でXのBearer Tokenを登録するか、投稿本文を貼り付けて補完してください。',
  'error.could_not_read_x_credentials_check_the_integration_settings':
    'Xの認証情報を読み出せません。外部連携の設定を確認してください。',
  'error.could_not_retrieve_the_x_post_try_later_or_paste':
    'Xの本文を取得できませんでした。時間をおくか、投稿本文を貼り付けて補完してください。',
  'error.specify_a_phase_number_for_pufu_only_not_for_stocks':
    'プ譜には局面番号を指定してください。ストック・問い・気づきには指定できません。',
  'error.enter_a_url': 'URLを入力してください。',
  'error.enter_the_article_text': '本文を入力してください。',
  'error.keep_the_article_text_within_20_000_characters':
    '本文は20,000文字以内で入力してください。',
  'error.enter_a_question_or_insight': '問い・気づきを入力してください。',
  'error.keep_the_question_or_insight_within_500_characters':
    '問い・気づきは500文字以内で入力してください。',
  'error.select_a_project': 'プロジェクトを選択してください。',
  'error.keep_the_note_within_2_000_characters': 'メモは2,000文字以内で入力してください。',
  'error.stock_id_and_stock_ids_cannot_both_be_specified':
    'stock_idとstock_idsは同時に指定できません。',
  'error.summarize_each_key_point_concisely_in_1_3_sentences_around':
    '1つの要点を1〜3文、全体で80〜120文字程度を目安に簡潔にまとめる。',
  'error.enter_a_name': '名前を入力してください。',
  'error.keep_the_name_within_80_characters': '名前は80文字以内で入力してください。',
  'error.keep_the_bio_within_1_000_characters': '自己紹介は1,000文字以内で入力してください。',
  'error.enter_a_task': '課題を入力してください。',
  'error.keep_the_task_within_1_000_characters': '課題は1,000文字以内で入力してください。',
  'error.keep_additional_context_within_4_000_characters':
    '補足は4,000文字以内で入力してください。',
  'error.not_found': '見つかりません。',
  'error.this_item_is_linked_to_multiple_items_remove_the_relations':
    '複数のデータと関連しているため移動できません。関連を解除してから移動してください。',
  'error.you_have_reached_the_save_limit_of_200_items_in':
    '直近24時間の保存上限（200件）に達しました。ストックを削除しても利用件数は減りません。',
  'error.the_ai_usage_or_concurrency_limit_has_been_reached_wait':
    'AI処理の利用上限または同時処理数に達しました。処理中の完了を待つか、再試行時刻以降にお試しください。',
  'error.the_operation_failed_wait_a_little_and_try_again':
    '処理に失敗しました。時間をおいて再度お試しください。',
  'error.youtube_metadata_and_captions_are_not_retrieved_your_note_is':
    'YouTubeの動画情報・字幕は取得しません。メモを記入するとメモリに反映されます。',
  'site.title': 'Pufu Lens — 気づきを残し、AIと育て、次の一歩へ。',
  'site.description':
    '調べたこと、ふと浮かんだ疑問、やってみたいこと。PufuLensは、あなたとAIが一緒に考え続ける場所です。ストック・問い・気づき・プ譜の好きな入口から、次の一歩へ。',
  'consent.prefix': '',
  'consent.suffix': 'に同意します',
  'phase.number': '第{{number}}局面',
  'count.items': '{{count}}件',
  'pagination.page': '{{page}}ページ',
  'pagination.page_total': '{{page}} / {{total}}ページ',
  'relation.related': '関連する{{label}}',
  'relation.search': '{{label}}を検索',
  'relation.filter_candidates': '{{label}}の候補を絞り込む',
  'relation.page_selected': 'このページの候補はすべて選択済みです。',
  'error.unknown': '処理に失敗しました。時間をおいて再度お試しください。',
  'error.the_generation_language_changed_rebuild_memory_from_all_articles':
    '生成言語が変更されたため、全件更新が必要です。',
  'error.the_previous_memory_has_no_coverage_history_rebuild_it_from':
    '以前のメモリの反映履歴がないため、全件更新が必要です。',
  'error.a_full_memory_rebuild_has_been_requested': '全件更新の要求を受け付けています。',
  'error.your_bio_or_project_information_changed_rebuild_memory_from_all':
    '自己紹介やプロジェクト情報が変更されたため、全件更新が必要です。',
  'error.an_included_article_was_deleted_moved_or_changed_rebuild_memory':
    '反映済みの記事が削除・移動・変更されたため、全件更新が必要です。',
  'error.youtube_content_cannot_be_recorded_only_its_url_remains_in':
    'YouTubeのコンテンツは記録できません。URLのみストックに残します。',
  'boot.initial': '知識の棚を開いています...',
  'stock_images.title': '画像',
  'stock_images.carousel': 'カルーセル',
  'stock_images.previous': '前の画像',
  'stock_images.next': '次の画像',
  'stock_images.load_error': '添付画像を読み込めませんでした。',
  'stock_images.partial_save':
    'ストックは保存済みですが、一部の画像を保存できませんでした。未保存の画像だけ再試行できます。',
  'stock_images.stock_saved': 'ストックは保存済みです。',
  'stock_images.finish_without_remaining': '未保存の画像を添付せず完了',
  'stock_images.retry_upload': '未保存の画像を再試行',
  'stock_images.request_id': '画像のリクエストIDを確認してください。',
  'stock_images.request_conflict': '画像を保存中か、同じリクエストIDで異なる画像が送信されました。',
  'stock_images.hint':
    'PNG・JPEG・GIF・WebP、1枚5MBまで、5枚まで添付できます。画像の公開範囲は保存先プロジェクトに従います。公開プロジェクトでは画像も公開されます。AIの要約・問い・メモリには含まれません。',
  'stock_images.attach': '画像を添付',
  'stock_images.loading': '画像を読み込んでいます…',
  'stock_images.processing': '画像を保存・削除しています…',
  'stock_images.empty': '添付画像はありません。',
  'stock_images.retry': '再読み込み',
  'stock_images.enlarge': '画像を拡大表示：{{name}}',
  'stock_images.delete': '削除',
  'stock_images.delete_named': '画像を削除：{{name}}',
  'stock_images.confirm_delete': '「{{name}}」を削除しますか？この操作は取り消せません。',
  'stock_images.too_large': '画像は1枚5MBまでです。',
  'stock_images.invalid_type': 'PNG・JPEG・GIF・WebPの画像を選んでください。',
  'stock_images.invalid_filename': '画像のファイル名を確認してください。',
  'stock_images.limit_reached': '画像はストックごとに5枚までです。保存先も確認してください。',
  'manual.stock_images_add':
    '新規ストックでは「画像を添付」、保存済みストックでは詳細画面の「画像」から追加します。PNG・JPEG・GIF・WebPに対応し、1枚5MB、1ストックにつき5枚までです。画像だけ保存に失敗した場合、ストックは保存済みです。未保存の画像だけ再試行できます。',
  'manual.stock_images_view':
    '自分のストックと公開プロジェクトのストックでは、一覧・詳細の要約の下に添付画像が表示されます。複数枚ある場合は、前後ボタン・左右キー・横スワイプで切り替えます。一覧で画像を押すと詳細が開きます。詳細で画像を押すとその場で拡大でき、「閉じる」で詳細に戻れます。自分の添付画像を取り除くには「画像」タブで「削除」を押します。',
  'manual.stock_images_visibility':
    '公開プロジェクトでは画像も公開されます。プロジェクトを非公開に戻すと画像の公開URLは使えなくなります。画像はAIの要約・問い・メモリには含まれません。ストック・プロジェクト・アカウントを削除すると、添付画像も削除されます。',
  'manual.stock_images_mcp':
    'MCP連携ではストック追加の権限を許可し、add_stockで保存してからadd_stock_imageで画像を添付します。',
  'boot.waiting': '棚の準備に時間がかかっています。\nしばらくお待ちください',
};
