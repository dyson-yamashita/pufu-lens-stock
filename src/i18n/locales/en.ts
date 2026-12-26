export const en: Record<string, string> = {
  'manual.accountSwitch':
    'In your profile, open “How do I switch to another account?” and select a name or “Add a Google account”. You can stay signed in to up to five accounts in this browser. Switching keeps you signed in. Use “Sign out” in the sidebar to sign out of the current account or all accounts. Choose any remaining account on the sign-in screen.',
  'manual.accountMcp':
    'When you connect or reconnect via MCP, only the account selected on the consent screen is included. Permissions for previously added accounts do not carry over when you reconnect. Check the name and projects shown. To connect a different account, open “How do I switch to another account?” and choose a name before approving.',
  'manual.accountUnlink':
    'Switching accounts or signing out on the web leaves the connection unchanged. For an existing multi-account connection, an additional account can remove its own access under Integrations → MCP. Disconnecting from the main account removes the whole connection.',
  'accounts.multi':
    'Multi-account connection. Project edits apply only to this account. Permission changes and disconnection apply to all accounts.',
  'accounts.mcpHint':
    'When you connect or reconnect, only the account selected on the consent screen is included. To connect another account, open “How do I switch to another account?” and choose a name.',
  'accounts.linked': 'Access granted to another account’s connection',
  'accounts.linkedHint':
    'These are the operations originally approved and currently active projects. Access may have been reduced or expired.',
  'accounts.unlink': 'Remove access to this account',
  'accounts.confirmUnlink': 'Remove access to this account from “{{name}}”?',
  'accounts.switchHelp': 'How do I switch to another account?',
  'accounts.title': 'Switch accounts',
  'accounts.add': 'Add a Google account',
  'accounts.pending': 'Registration pending',
  'accounts.limit': 'You can sign in to five accounts in this browser.',
  'accounts.hint':
    'Anyone using this browser can switch accounts. Avoid adding accounts on shared devices. Switching turns off push notifications for the account you leave.',
  'accounts.choose': 'Choose an account',
  'accounts.signOutCurrent': 'Sign out of this account',
  'accounts.logoutHint':
    'If you sign out of just this account, you can choose a remaining account on the sign-in screen.',
  'accounts.signOutAll': 'Sign out of all accounts',
  'accounts.unsaved': 'Save or undo your profile changes before switching.',
  'accounts.stale': 'The account has changed. Reload this page.',
  'footprints.title': 'Project footprints',
  'footprints.load_failed': 'Could not load the footprint details.',
  'footprints.reanalyze': 'Reanalyze this period',
  'footprints.reanalysis_pending': 'Reanalyzing this footprint period.',
  'footprints.reanalysis_failed': 'Could not reanalyze the footprint. Please try again.',
  'footprints.reanalysis_saved': 'The new analysis was saved.',
  'footprints.reanalysis_original': 'View original analysis',
  'footprints.reanalysis_result': 'View new analysis',
  'footprints.reanalysis_personal': 'View private reanalysis',
  'footprints.reanalysis_shared': 'View public analysis',
  'footprints.reanalysis_continuing': 'The new analysis found no meaningful change in this period.',
  'footprints.reanalysis_to_share':
    'Reanalyze this period to show an analysis based on public records on the public page.',
  'footprints.before': 'Before',
  'footprints.changes': 'Changes and supporting records',
  'footprints.triggers': 'Triggers from your records',
  'footprints.current': 'This time',
  'footprints.starting_point': 'At the start of the record',
  'footprints.main_activities': 'Main activities',
  'footprints.perspectives': 'Changes by perspective',
  'footprints.evidence': 'Related records',
  'footprints.link.stock': 'Stock',
  'footprints.link.question': 'Question or insight',
  'footprints.link.pufu': 'Pufu',
  'footprints.auto_add': 'Add footprints automatically',
  'footprints.interval': 'Footprint interval',
  'footprints.interval_option': '{{count}} updates',
  'footprints.backfill': 'Generate past footprints',
  'footprints.backfill_hint':
    'Analyze stored memory versions in chronological order using the saved interval. This can take some time.',
  'footprints.generating': 'Generating',
  'footprints.generation_pending': 'Generating project footprints.',
  'footprints.backfill_failed': 'Could not start generating past footprints.',
  'footprints.manual':
    'Project footprints trace changes in interests, understanding, and questions. For projects with “Update your memory when adding stocks” enabled, select a footprint in the Memory & Footprints tab to open its details. Open supporting records from the links below the initial summary or individual changes. A continuing footprint appears as a point on the timeline. Under project Settings → Advanced settings, manage automatic additions and the interval, or generate past footprints. The tab shows “Generating” until you can generate past footprints again.',
  'footprints.manual_reanalysis':
    'To redo a footprint, open its details and select “Reanalyze this period.” Select “View original analysis” to read the original.',
  'footprints.manual_publication':
    'For public projects, footprints based on public records appear both when signed in and on the public page. Open a footprint created before publication to reanalyze it. Turning off memory updates pauses the display of footprints on the public page.',
  'footprints.public_tab': 'Footprints',
  'footprints.public_empty': 'There are no published footprints yet.',
  'footprints.publication_scope': 'Footprint analyses based on public records',
  'footprints.kind.beginning': 'Beginning',
  'footprints.kind.discovery': 'Discovery',
  'footprints.kind.deepening': 'Deepening',
  'footprints.kind.expansion': 'Expansion',
  'footprints.kind.integration': 'Connection',
  'footprints.kind.shift': 'Shift',
  'footprints.kind.convergence': 'Coming into focus',
  'footprints.kind.resurgence': 'Resurfacing',
  'footprints.kind.pause': 'Pause',
  'footprints.kind.continuing': 'Continuing',
  'footprints.perspective.interests': 'Interests',
  'footprints.perspective.knowledge': 'Knowledge and understanding',
  'footprints.perspective.questions': 'Questions',
  'footprints.perspective.assumptions': 'Perceptions and assumptions',
  'footprints.perspective.purpose': 'Purpose',
  'footprints.perspective.strategy': 'Strategy',
  'footprints.perspective.action': 'Actions',
  'footprints.perspective.environment': 'External environment',
  'ui.page_load_error.message': 'Could not load the page. Please reload and try again.',
  'faq.link': 'FAQ',
  'faq.title': 'Frequently asked questions (FAQ)',
  'faq.description':
    'Find answers about PufuLens features, pricing, getting started, and how your information is handled.',
  'faq.search_label': 'Search FAQ',
  'faq.search_placeholder': 'e.g. free, Google, privacy',
  'faq.search_hint':
    'Filter categories, questions, and answers by keyword. Separate multiple words with spaces.',
  'faq.results': 'Questions: {{value0}}',
  'faq.categories': 'FAQ categories',
  'faq.empty': 'No matching questions. Try different keywords or clear the search.',
  'faq.no_script': 'Enable JavaScript to search. You can still read all questions and answers.',

  'announcements.description':
    'New features, maintenance updates, and important news from Pufu Lens.',
  'push.loading': 'Loading…',
  'announcements.title': 'Announcements',
  'announcements.back': 'Back to announcements',
  'announcements.feature': 'New feature',
  'announcements.maintenance': 'Maintenance',
  'announcements.important': 'Important',
  'announcements.empty': 'No announcements yet.',
  'announcements.not_found': 'This announcement could not be found.',
  'announcements.error': 'Could not load announcements.',
  'push.about': 'About notifications',
  'push.title': 'Notification settings',
  'push.description': 'Receive new features and important updates',
  'push.device_hint':
    'This setting applies to this device and browser. Delivery stops when you sign out or your session expires. Enable notifications again after signing back in.',
  'push.unconfigured': 'Notifications are being prepared.',
  'push.unsupported': 'Notifications are unavailable in this browser.',
  'push.denied': 'Allow notifications in your browser settings.',
  'push.error': 'Could not update notifications. Please try again.',
  'push.retry': 'Reload',
  'push.iphone_title': 'Receiving notifications on iPhone and iPad',
  'push.iphone':
    'On iOS or iPadOS 16.4 or later, use Add to Home Screen from Safari’s share menu. Open Pufu Lens from the Home Screen, sign in, and enable notifications. Regular browser tabs do not support this.',
  'manual.announcements':
    'Open Announcements in the side menu to read about new features and maintenance. Select a heading to open the full announcement.',
  'manual.push_enable':
    'In Profile, turn on the switch under Notification settings, then allow notifications on your device. Notifications start off and contain only operator announcements, never your personal stocks or questions.',
  'manual.push_disable':
    'Turn off the switch under Notification settings to stop delivery. Notifications are optional; all announcements remain available without them.',

  'feedback.help_question': 'Which action would you like help with?',
  'feedback.help_confirm': 'Did this help?',
  'feedback.help_choose': 'Please choose the relevant topic.',
  'feedback.help_solved': 'That solved it',
  'feedback.help_not_solved': 'That did not solve it',
  'feedback.help_hearing': 'Which part is still unresolved?',
  'feedback.help_glad': 'I’m glad that helped.',
  'feedback.help_search': 'Search the manual',
  'feedback.help_ai_hint': 'AI checks your question to find the manual section.',
  'feedback.help_original': 'Original question',
  'feedback.help_manual': 'Manual guidance',
  'feedback.help_unresolved': 'Unresolved part',
  'feedback.help_show_all': 'Show full answer',
  'feedback.help_show_less': 'Show less',
  'feedback.resume': 'Back to conversation',
  'feedback.help_open_manual': 'Open this manual section',
  'feedback.title': 'Pufi',
  'feedback.open': 'Talk to Pufi',
  'feedback.invitation': 'May I help?',
  'feedback.close': 'Close Pufi chat',
  'feedback.prompt': 'Are you having any trouble?',
  'feedback.yes': 'Yes',
  'feedback.fine': 'No, thank you',
  'feedback.hello': 'How can I help?',
  'feedback.ask_detail': 'Could you tell me a little more?',
  'feedback.unresponsive': 'No response',
  'feedback.navigation': 'I could not find what to do',
  'feedback.input': 'Input is difficult',
  'feedback.other': 'Something else',
  'feedback.reply': 'Reply to Pufi',
  'feedback.reply_hint': 'A brief reply is fine',
  'feedback.send': 'Send',
  'feedback.consent_hint': 'Messages are saved and organized by AI',
  'feedback.chat_hint': 'Chat with AI for up to 3 exchanges. Messages are saved',
  'feedback.finish': 'Finish answering',
  'feedback.finish_send': 'Send and finish',
  'feedback.thanks': 'Thank you. Your feedback will help us improve.',
  'feedback.thanks_topic':
    'Thank you for your feedback on {{topic}}. Your feedback will help us improve the service.',
  'feedback.topic_manual': 'the manual',
  'feedback.topic_save': 'saving',
  'feedback.topic_import': 'importing',
  'feedback.topic_download': 'downloading and exporting',
  'feedback.topic_input': 'text input',
  'feedback.topic_display': 'the display',
  'feedback.topic_login': 'signing in',
  'feedback.topic_search': 'search',
  'feedback.done': 'Close conversation',
  'feedback.listening': 'Reviewing your message…',
  'feedback.conversation': 'Conversation with Pufi',
  'feedback.details': 'About saving our conversation',
  'feedback.privacy_link': 'Privacy policy',
  'feedback.explanation':
    'AI helps with your questions. Messages you send, except manual searches, are saved to improve the service. Input values and interaction logs are not sent automatically. Please avoid personal information.',
  'feedback.question_operation': 'Which action were you having trouble with?',
  'feedback.question_expected': 'What did you expect to happen?',
  'feedback.question_actual': 'What happened at that point?',
  'feedback.question_steps': 'Could you describe what you did just before that?',
  'feedback.failed': 'Your message could not be sent. Please try again.',
  'feedback.rate_limited': 'The daily sending limit has been reached.',
  'feedback.wait_retry':
    'Your message is still being processed. Please wait a moment and try again.',
  'feedback.session_changed':
    'Your login has changed. Please close the conversation and open it again.',
  'feedback.manual_intro': 'If you are unsure how to use Pufu Lens, you can talk to Pufi.',
  'feedback.manual_consult_heading': 'Talk to Pufi',
  'feedback.manual_entry':
    'When signed in, you can talk to Pufi at the bottom right of the manual.',
  'feedback.manual_automatic_guidance':
    'On other pages, prompts appear only after repeated unresponsive clicks, input errors or operation failures.',
  'feedback.manual_question':
    'Choose “I could not find what to do” to have AI follow manual headings to the relevant text.',
  'feedback.manual_conversation':
    'For “No response”, “Input is difficult” and “Something else”, AI replies to your messages and helps clarify the issue and next steps in up to 3 exchanges, including your first message. You can finish earlier if the issue is resolved or you want to stop.',
  'feedback.manual_guide_heading': 'How to read the guidance',
  'feedback.manual_full_answer':
    'If an answer is shortened, choose “Show full answer” to read it in the conversation.',
  'feedback.manual_link':
    'On the manual page, the link scrolls to and briefly highlights the relevant section.',
  'feedback.manual_return': 'Choose “Back to conversation” to resume.',
  'feedback.manual_unresolved_heading': 'If the issue remains unresolved',
  'feedback.manual_unresolved': 'If that does not help, Pufi asks which part remains unresolved.',
  'feedback.manual_save':
    'Submitted conversations are saved and organized by AI for maintenance review.',
  'feedback.manual_limit': 'Each person can submit up to 50 conversations in a rolling 24 hours.',
  'feedback.manual_finish': 'Choose “Finish answering” or “Send and finish” to end.',

  'manual.pufu_create_heading': 'Create a draft with AI',
  'manual.pufu_generation_heading': 'AI sources and generation limits',
  'manual.pufu_edit_heading': 'Edit the title and content or zoom in',
  'manual.pufu_phase_heading': 'Add a phase and reflect',
  'manual.pufu_json_heading': 'Download JSON or images and import JSON',
  'manual.pufu_json_create_heading': 'Create a new pufu from JSON',
  'manual.pufu_json_edit_heading': 'Import into a saved phase',
  'manual.pufu_organize_heading': 'Favorites and linked questions and stocks',
  'manual.pufu_delete_heading': 'Delete a pufu',
  'manual.comments_integration_heading': 'Read and add comments from ChatGPT or other apps',
  'manual.memory_sources_heading': 'Memory sources and excluding a project',
  'manual.sharing_view_heading': 'Public page navigation and visible information',
  'manual.share_targets':
    'Open Share on a published project, stock, question or insight, or Pufu. Use the copy icon next to Public link to copy its URL. A Pufu link opens the phase you are viewing. The share text starts with the stock title, question, or other item you are sharing, followed by the public link. When you open Share, AI suggests hashtags based on public content. The suggestions are reused while the public content stays the same. You can edit, add, or remove tags. Project owners can regenerate them from the app after signing in. Clear Include hashtags to share without them. Review the text, then use the copy icon next to Share text or choose Share on X. On supported devices, you can also choose Share with another app.',
  'manual.sharing_search_heading': 'Allow search engine indexing',
  'manual.integrations_intro':
    'Use Integrations to connect the iPhone share menu or AI apps such as ChatGPT. Choose the Shortcuts, MCP, or SNS tab for the connection you need.',
  'manual.integration_connect_heading': 'Connect ChatGPT or other apps and change permissions',
  'manual.integration_project_heading': 'Find a project ID',
  'manual.integration_memory_heading': 'Read project memory from a connected app',
  'manual.integration_pufu_create_heading': 'Create and edit pufus in a connected app',
  'manual.integration_pufu_view_heading': 'View pufus in a connected app',
  'manual.integration_search_heading': 'Find related stocks with MCP',
  'manual.integration_iphone_heading': 'Save from the iPhone share menu',
  'manual.integration_disconnect_heading': 'Disconnect an app',
  'manual.skills_intro':
    'Use a skill-compatible AI client to explore questions from your material or develop a pufu through conversation. Start with “Install and connect through MCP” if this is your first time.',
  'manual.skills_install_heading': 'Install and connect through MCP',
  'manual.skills_cost_heading': 'AI usage allowances and search',
  'manual.skills_update_heading': 'Update installed skills',
  'manual.pufu_sources':
    'The selected stock takes priority. Otherwise, a single stock linked to the question is included automatically; choose one if several are linked. Summaries, notes and available article bodies are used, with excerpts for long sources.',
  'manual.pufu_ai_usage':
    'A typical generation uses four AI calls from your allowance. If the win condition needs correction, it is regenerated once using two additional calls. Error retries also use your allowance.',
  'manual.pufu_import_edit':
    'To edit, open the phase and choose “Edit” → “Import JSON”, select a file or load JSON text, then choose “Save”. This replaces the entire selected phase and leaves other phases unchanged.',
  'manual.pufu_import_limits':
    'JSON must be within 256 KiB, each text within 1,200 characters, and each comment within 600 characters. There is no limit on the number of purposes or measures.',
  'manual.memory_history_storage':
    'Completed updates are recorded automatically. Versions from before recording began cannot be recovered; the existing memory is preserved on its next update. Historical summaries may retain information from stocks you later delete. History is private and is deleted when you delete its project or your account.',

  'ui.usage.title': 'Usage',
  'ui.usage.period': 'Reporting period',
  'ui.usage.week': 'This week',
  'ui.usage.month': 'This month',
  'ui.usage.all': 'All time',
  'ui.usage.all_time': 'All time',
  'ui.usage.stocks': 'Stocks registered',
  'ui.usage.questions': 'Questions registered',
  'ui.usage.pufus': 'Pufus registered',
  'ui.usage.phase_label': 'Phases',
  'ui.usage.phase_count': '{{value0}}',
  'ui.usage.ai_neurons': 'AI usage',
  'ui.usage.unmeasured': 'Unmeasured',
  'ui.usage.items_unit': 'items',
  'ui.usage.loading': 'Loading usage…',
  'ui.usage.failed': 'Could not load usage.',
  'ui.usage.retry': 'Reload',
  'ui.usage.timezone_note':
    'Periods use Japan time. Weeks start on Monday; months start on the 1st.',
  'manual.usage':
    'Open the Usage card in Profile to see stocks, questions, pufus and phases registered, plus AI usage, for this week, this month or all time. Phases are counted by their own registration date, including the first phase. Deleted items are excluded from registrations. AI usage is an estimate in Neurons using model-specific rates and includes only available usage since measurement began. Periods start on Monday or the 1st of the month in Japan time.',
  'pufu.creation_method': 'Creation method',
  'pufu.create_with_ai': 'Create with AI',
  'pufu.create_from_json': 'Create from JSON',
  'pufu.import_json': 'Import JSON',
  'pufu.import_file': 'Choose a JSON file',
  'pufu.import_text': 'Paste JSON',
  'pufu.import_load_text': 'Load JSON text',
  'pufu.import_text_source': 'Pasted JSON',
  'pufu.import_create_help':
    'Choose a pufu editor JSON file or paste JSON and select “Load JSON text”, then choose “Create Pufu” to save it. No question or stock links are needed. No AI generation is used.',
  'pufu.import_selected': 'Loaded from: {{filename}} / Gaining goal: {{goal}}',
  'pufu.import_too_large': 'Keep JSON within 256 KiB.',
  'pufu.import_read_failed': 'Could not read the file. Please select it again.',
  'pufu.import_invalid_json': 'Could not read this as JSON. Enter JSON exported from pufu editor.',
  'pufu.import_invalid_score':
    'The Pufu format is invalid or exceeds the storage limits. Keep each text within 1,200 characters and each comment within 600 characters. Check that element IDs are unique.',
  'pufu.import_replace_confirm': 'Replace your unsaved edits with the JSON content?',
  'pufu.import_edit_notice': 'JSON loaded. Choose “Save” to apply it to this phase.',
  'manual.pufu_import':
    'To create from JSON, select “Create from JSON” under “Creation method”, choose a pufu editor JSON file or paste JSON and select “Load JSON text”, then choose “Create Pufu”. No questions or stocks are linked when creating from JSON.',
  'first_steps.title': 'Your first 3 steps',
  'first_steps.start_project': 'Create your first project',
  'first_steps.project_intro':
    'A project keeps articles and questions or insights together around a theme. Start with just a name and change it later.',
  'first_steps.intro':
    'Save an article, then write down something you noticed as your own question or insight. You can do these steps in any order.',
  'first_steps.project': 'Create a project',
  'first_steps.stock': 'Save your first article',
  'first_steps.question': 'Write your own question or insight',
  'first_steps.done': 'Done',
  'first_steps.project_examples':
    'Examples: reading notes, business research, or a research topic. One project is enough to start. All you need is a name, which you can change later.',
  'first_steps.question_intro':
    'Save a question or insight from daily life, a conversation, or something you noticed while reading.',
  'first_steps.after_save': 'You can write a question or insight about something you noticed.',
  'first_steps.manual':
    'To get started, create a project, save an article, and write your own question or insight. Use Your first 3 steps in the stock list to open the next action. You can follow any order. The guide disappears when all three steps are complete and returns if deleting content makes a step incomplete.',
  'first_steps.manual_question':
    'When there are no questions or insights, you can also add one using the button in the list. During your first steps, the notification after saving an article opens the form with that article and its project selected.',
  'skills.title': 'Skills for AI clients',
  'skills.deepen_questions': 'Deepen questions',
  'skills.manual_title': 'Deepen questions and develop pufus with skills',
  'skills.summary':
    'Explore hypotheses and questions using your stocks, questions and notes. Refine them in conversation and save them to Pufu Lens.',
  'skills.description':
    'Two skills are available: Deepen questions and Get help developing a pufu. Deepen questions uses stocks, existing questions, notes and comments to form hypotheses, then suggests questions, judgment criteria and ways to check them. Refine the candidates with your feedback and ask to save the questions with their hypotheses and verification notes in Pufu Lens.',
  'skills.support_pufu': 'Get help developing a pufu',
  'skills.support_summary':
    'Talk through your situation and what you want. Explore questions and stocks when helpful, and gradually develop a pufu together.',
  'skills.support_use_step':
    'Ask: “Use support-pufu to help me develop a pufu by talking through my situation.” You can start before your ideas are clear. The AI asks about concrete situations one question at a time, explores questions and stocks when helpful, and reflects its understanding with partial drafts. Refine your goals and approach together, then ask to save the result. MCP can link up to 100 relevant questions and 100 stocks from the same project. AI generation in the app still uses at most one question and one stock.',
  'skills.client_requirement':
    'Use a skill-compatible AI client such as Codex CLI or Claude Code. Set up the MCP connection separately.',
  'skills.cost':
    'Reasoning about hypotheses, questions and pufus uses your AI client’s subscription or usage allowance. To find related stocks, the skill normally makes up to three searches combining keywords and meaning per investigation, using Pufu Lens’s search AI allowance. You can request keyword-only search. The skills do not regenerate summaries or memories, or use Pufu Lens’s AI to generate pufus.',
  'skills.installation_link': 'How to install skills',
  'skills.source_link': 'Available skills (GitHub)',
  'skills.prerequisites':
    'Prepare an AI client with local skill and MCP support, such as Codex CLI or Claude Code, Node.js 22.20 or later, and Git.',
  'skills.install_step':
    'Run the command for the skill you want in your terminal and select your AI client. The -g option makes the skill available across projects. Restart your client if the skill does not appear.',
  'skills.connect_step':
    'Register the MCP server URL shown under Pufu Lens Integrations in your AI client and authorize it. Allow listing projects and searching and reading stocks and questions/insights. To save questions, also allow “Add questions and insights, and comments on questions, insights and pufus”; to save pufus, allow “Create and edit pufus”. Limit access to the projects you need.',
  'skills.use_step':
    'Ask your AI client: “Use deepen-questions to form hypotheses and questions to check them from the material in project X.” Include any hypothesis you already want to examine. Review the evidence, hypothesis, conditions for support or revision, and next check; give feedback and ask to register the questions you want to keep. Hypotheses and verification notes are saved in each question’s private note. Continue an existing question when there is no new angle.',
  'skills.privacy':
    'Retrieved material is processed by your AI service. Notes and comments are private, but question text and pufu titles and content based on them may become public when the project is published now or in the future. Check for personal or private information before saving.',
  'skills.update':
    'Run the matching command to update an installed skill. You can install additional skills separately from the available skills list.',
  'error.memory_history_revision': 'Enter a valid memory history revision.',
  'error.memory_history_not_found': 'Memory history was not found.',
  'error.memory_history_unavailable': 'Could not load memory history. Please try again later.',

  'manual.memory_history':
    'Open “Memory history” on the memory page and select a date and revision to read an earlier version. Select “Latest memory” to return.',

  'ui.memory_history.title': 'Memory history',
  'ui.memory_history.caption':
    'Revisit your interests, knowledge and questions at each point in time.',
  'ui.memory_history.latest': 'Latest memory',
  'ui.memory_history.current': 'Current version',
  'ui.memory_history.version': 'Revision {{revision}} · {{count}} articles',
  'ui.memory_history.empty': 'No earlier versions yet. Future updates will be recorded.',
  'ui.memory_history.more': 'Load earlier versions',
  'ui.memory_history.loading': 'Loading history…',
  'ui.memory_history.retry': 'Retry',
  'ui.memory_history.viewing': 'Viewing revision {{revision}}',
  'ui.memory_history.historical_note':
    'This is a historical summary. The current situation and available sources may differ.',

  'manual.mcp_safety_heading': 'Review a restricted stock, question, or insight',
  'manual.mcp_safety_scope':
    'Items that may contain instructions for AI or are awaiting a check are excluded from MCP and automatic memory and question generation. You can still read the original on the web. Publishing settings stay the same.',
  'manual.mcp_safety_review':
    'In the details, check the reason, text, and notes. If in doubt, keep the restriction. Only for content you trust, choose “Review permissions” and then “Allow this content after review”. Permission applies only to this version in this project. Revoke it on the same screen. If the source stock is restricted, review it first.',
  'mcp_safety.review': 'Use restricted pending your review',
  'mcp_safety.blocked': 'Use restricted for safety',
  'mcp_safety.pending': 'Awaiting a safety check',
  'mcp_safety.approved': 'You allowed this content',
  'mcp_safety.reason.legacy':
    'This article predates content checks. Review it before allowing access.',
  'mcp_safety.reason.override': 'The text appears to ask AI to ignore earlier instructions.',
  'mcp_safety.reason.disclosure':
    'The text appears to ask for private information to be revealed or sent elsewhere.',
  'mcp_safety.reason.concealment':
    'The text appears to ask AI to hide actions or instructions from you.',
  'mcp_safety.reason.tool': 'The text appears to request the use of an external tool.',
  'mcp_safety.reason.memory':
    'The text appears to ask AI to change its memory or future responses.',
  'mcp_safety.reason.hidden': 'The text contains hidden or hard-to-see characters or passages.',
  'mcp_safety.reason.source': 'The source stock is restricted. Review its details first.',
  'mcp_safety.reason.pending': 'You can only allow content once the check is complete.',
  'mcp_safety.restricted_scope':
    'This item is excluded from MCP and automatic memory and question generation. You can still read the original on the web. Publishing settings stay the same.',
  'mcp_safety.allowed_scope':
    'MCP and automatic memory and question generation can use this item within your connection permissions and project settings. Publishing settings stay the same.',
  'mcp_safety.allowed_question':
    'Authorized apps can read this question or insight through MCP. Publishing settings and what goes into memory stay the same.',
  'mcp_safety.confirm':
    'A connected AI app could follow instructions in this content. Review the saved text and notes. Only allow content you trust.',
  'mcp_safety.check': 'Review permissions',
  'mcp_safety.keep': 'Keep restriction',
  'mcp_safety.allow': 'Allow this content after review',
  'mcp_safety.revoke': 'Revoke permission',
  'mcp_safety.changed':
    'This content has changed. Copy any unsaved edits, then reload the page and review the latest content.',
  'mcp_safety.unavailable':
    'Could not verify MCP restrictions. Copy any unsaved edits, then reload the page.',
  'manual.mcp_project_memory':
    'To read project memory from ChatGPT or another app, allow “Read project memories” when connecting through MCP, then ask for the memory of a specific project. Reconnect from the client to add this permission to an existing connection. The client can retrieve saved project memories and update status within the authorized scope; account-wide user memory is excluded. You can also list saved memory versions and retrieve their content by revision.',
  'pufu.title_too_long': 'Keep the title within 200 characters.',
  'pufu.title_hint':
    'Optionally enter a short title. Leave blank to show the gaining goal from phase 1.',
  'manual.stock_og_image':
    'When a web article provides a preview image, it is retrieved when saving and shown in the list and details. Unavailable images are omitted. Images in public projects are also public. Previously saved stocks are not backfilled.',
  'manual.article_pages':
    'Explicit next pages of the same article are collected as one stock, up to five pages. Site structure, retrieval failures or size limits may leave only part of the article available.',
  'manual.pufu_grounding':
    'AI organizes the input and article body into concise goals, intermediate states, actions and eight planning factors. It does not add activities absent from the sources. Missing conditions stay blank. It adds no comments or reference notes. When both the goal and question are blank, it organizes the project described in the article. Personal and project memories are not used for Pufu generation.',
  'manual.pufu_titles':
    'You can set an optional title when creating a Pufu. Use the pencil to the right of the title in the details to edit it. Clear it to show the gaining goal from phase 1.',
  'manual.pufu_progress':
    'While generation is running, open the Pufu details to see the current step, the total number of steps, and any automatic retries. You can return to the details from the Pufu list.',
  'manual.pufu_limit':
    'By default, each user can request up to 10 Pufu generations in a rolling 24-hour period, including explicit retries. When you reach the limit, an estimated retry time is shown.',
  'language.label': 'Language',
  'language.hint':
    'Applies to future summaries, questions, memories and Pufu. Saved content stays as it is.',
  'ui.app.stocks': 'Stocks',
  'ui.app.questions_insights': 'Questions & insights',
  'ui.app.pufu': 'Pufu',
  'ui.app.memory': 'Memory',
  'ui.app.memory_footprints': 'Memory & Footprints',
  'ui.app.settings': 'Settings',
  'ui.app.profile': 'Profile',
  'ui.app.open_user_profile': 'Open profile for {{name}}',
  'ui.app.integrations': 'Integrations',
  'ui.app.integrations_description':
    'Manage connections with Shortcuts, AI apps, and social networks.',
  'ui.app.shortcuts': 'Shortcuts',
  'ui.app.details': 'Details',
  'ui.app.create_pufu': 'Create Pufu',
  'ui.app.all_stocks': 'All stocks',
  'ui.app.all_questions_insights': 'All questions & insights',
  'ui.app.all_pufu': 'All Pufu',
  'ui.app.your_memory': 'Your memory',
  'ui.app.queued': 'Queued',
  'ui.app.retrieving_article': 'Retrieving article',
  'ui.app.generating_summary': 'Generating summary',
  'ui.app.summarized': 'Summarized',
  'ui.app.retrieval_failed': 'Retrieval failed',
  'ui.app.pufu_lens_home': 'Pufu Lens home',
  'ui.app.close': 'Close',
  'ui.app.google_sign_in_could_not_be_completed_please_try':
    'Google sign-in could not be completed. Please try again.',
  'ui.app.read_collect_connect': 'Collect. Connect. Act.',
  'ui.app.manual': 'Manual',
  'ui.app.turn_collected_knowledge': 'Turn collected knowledge',
  'ui.app.into_connected': 'into connected ',
  'ui.app.memory_2': 'memory',
  'ui.app.separator': '.',
  'ui.app.save_interesting_articles_to_projects': 'Save interesting articles to projects.',
  'ui.app.connect_their_key_points_with_your_interests':
    'Connect their key points with your interests,',
  'ui.app.and_grow_them_into_a_shared_memory': 'and gradually grow them into one memory.',
  'ui.app.sign_in_with_google': 'Sign in with Google',
  'ui.app.try_the_app_with_the_local_demo': 'Try the app with the local demo.',
  'ui.app.sign_in_is_being_prepared_please_contact_the_administrator':
    'Sign-in is being prepared. Please contact the administrator.',
  'ui.app.open_local_demo': 'Open local demo',
  'ui.app.your_account_was_deleted_remaining_demo_data_will_also':
    'Your account was deleted. Remaining demo data will also be cleaned up when the next demo starts.',
  'ui.app.your_account_was_deleted_remaining_data_will_continue_to':
    'Your account was deleted. Remaining data will continue to be deleted automatically.',
  'ui.app.your_account_and_registered_data_have_been_deleted':
    'Your account and registered data have been deleted.',
  'home.headline': 'Save insights. Grow them with AI. Take your next step.',
  'home.description_intro': 'Things you research, questions that pop up, things you want to try.',
  'home.description_body': 'PufuLens is a place where you and AI keep thinking together.',
  'home.start_with_google': 'Get started with Google',
  'home.view_manual': 'See how it works',
  'trial.after_login': '(sign in)',
  'trial.new_question': 'New',
  'trial.project_tabs': 'Sign in to use Memory and Settings.',
  'trial.memory': 'Sign in to use Memory.',
  'trial.stock_login': 'Sign in to save articles.',
  'trial.pufu_login': 'Sign in to create a Pufu.',
  'trial.sidebar_login': 'Sign in to use locked features.',
  'trial.try': 'Try without signing in',
  'trial.sample': 'Sample project',
  'trial.unavailable': 'This action is unavailable in the trial.',
  'trial.editor_reload': 'Changes are not saved. Reloading the page resets the sample.',
  'trial.unsaved': 'Your edits are not saved.',
  'trial.reset': 'Reset sample',
  'trial.exit': 'Back to home',
  'trial.project': 'Planning an event together',
  'trial.win': 'Choose one event idea after hearing from everyone',
  'trial.people': 'The planning team',
  'trial.time': '30 minutes at the next meeting',
  'trial.memo': 'Ideas that came in after the meeting',
  'trial.summary': 'Write first, then discuss',
  'trial.time_plan': 'Make time to think before speaking',
  'trial.anonymous_plan': 'Collect ideas anonymously',
  'trial.questions_hint':
    'The same two people always speak up. Open a question and select “Edit” to put it in your own words.',
  'trial.question_hint':
    'After editing the question, open the Pufu tab to decide what to try at your next meeting.',
  'trial.unlinked_hint': 'Open a sample Pufu to link this question to it.',
  'trial.open_pufus': 'Open the list of sample Pufus',
  'trial.pufus_hint': 'Open either Pufu to change what you’ll try at your next meeting.',
  'trial.pufu_hint': 'Select Edit below the Pufu, change a measure and select Apply changes.',
  'trial.phase_hint':
    'Select Add phase to copy this Pufu and try another idea. Reloading resets the sample.',
  'trial.relations_hint':
    'Select up to one question or insight and one stock. This leaves the Pufu content unchanged.',
  'trial.apply': 'Apply changes',
  'trial.applied': 'Changes applied to this page.',
  'trial.start': 'Start with your own question (Google sign-in)',
  'trial.manual':
    'Select “Try without signing in” to open a sample project. In the trial, stock and question lists filter as you type in the search field. Open a question and select “Edit”. On the Pufu tab, open its existing Pufu and select Edit to change the measures yourself. Edits are not saved. Reloading restores the sample, and edits do not carry over when you sign in.',
  'home.journey': 'See how a question grows',
  'home.stock_label': 'Stocks',
  'home.stock_title': 'The ideas come after the discussion.',
  'home.stock_body':
    'Your group is planning an event. A message arrives after the discussion and reminds you of an article you saved last week.',
  'home.memo': 'Your note',
  'home.memo_text':
    'The same two people did most of the talking. On the way home, I found great ideas from others in the group chat.',
  'home.summary': 'Saved article · AI summary',
  'home.summary_text':
    'One group heard from more people when everyone had a chance to write down ideas before the discussion.',
  'home.ai': 'A question from AI',
  'home.ai_text':
    'What feels different about speaking up in the group and writing in the chat later?',
  'home.answer':
    'Writing gives me time to think. And speaking in front of everyone can be a little daunting.',
  'home.question_label': 'Questions & insights',
  'home.question_title': 'What would you like to find out?',
  'home.choose': 'Choose a question to see how it changes what follows.',
  'home.time.question': 'Would time to think first make it easier to speak up?',
  'home.anonymous.question': 'Would people share more ideas if they could leave their names off?',
  'home.pufu_label': 'Pufu',
  'home.pufu_title': 'Try one change in the next discussion.',
  'home.pufu_body': 'A Pufu maps out what you want to achieve and how you could get there.',
  'home.goal': 'Goal',
  'home.goal_text': 'Draw on ideas from across the group to decide what to do for the event',
  'home.purpose': 'Intermediate goal',
  'home.action': 'Action',
  'home.time.purpose': 'Everyone has time to gather their thoughts before speaking',
  'home.time.action': 'Spend the first three minutes writing ideas on sticky notes',
  'home.anonymous.purpose': 'Everyone feels comfortable sharing a rough idea',
  'home.anonymous.action': 'Collect anonymous ideas on slips of paper in a box',
  'home.reflection_label': 'Action & reflection',
  'home.reflection_title': 'What could we explore next?',
  'home.time.result':
    'Everyone put up a sticky note. But we only had time to discuss the first two.',
  'home.anonymous.result':
    'One slip said “Treasure hunt around the local shops.” That sounds fun! I wonder what treasures they had in mind.',
  'home.next': 'A new question from your reflection',
  'home.time.next': 'How could we share everyone’s written ideas in the time we have?',
  'home.anonymous.next': 'How could we build on this idea together while keeping it anonymous?',
  'home.again': 'Try another question',
  'home.your_turn': 'What are you wondering about?',
  'home.entry_intro':
    'A note becomes a question. What you learn by trying something sparks another.',
  'home.get_started':
    'Sign in and create a project. Start anywhere with Stocks, Questions & insights, or Pufu.',
  'home.back': 'Back to the top',
  'ui.app.step_mcp_title': 'Connect with AI via MCP',
  'ui.app.step_mcp_body':
    'Connect with ChatGPT and other AI apps to use stocks, questions, insights, and Pufu in conversation. Keep exploring any of the three starting points with the AI you already use.',
  'ui.app.use_cases': 'Other questions to explore',
  'ui.app.use_case_learning_title': 'How can I use what I’ve read?',
  'ui.app.use_case_learning_body':
    'Save articles and learning notes, then reflect with AI. Turn small daily discoveries into knowledge of your own.',
  'ui.app.use_case_business_title': 'Could this idea become a business?',
  'ui.app.use_case_business_body':
    'Turn a challenge into a question and explore ways to make it happen. Move from an idea to concrete action.',
  'ui.app.use_case_sharing_title': 'What do my teammates see?',
  'ui.app.use_case_sharing_body':
    'Share questions and Pufu to explore different perspectives. Find discoveries you would not have reached alone.',
  'ui.app.find_connections_beyond_what_you_read': 'Small insights open up new thoughts.',
  'ui.app.today_s_article': 'A question on your mind,',
  'ui.app.tomorrow_s_idea': 'a new perspective to explore.',
  'ui.app.interests': 'Interests',
  'ui.app.fresh_perspectives': 'Fresh perspectives',
  'ui.app.grow_your_interests_and_knowledge': 'Think with AI. Find your next step.',
  'ui.app.organize_themes_and_questions_from_saved_articles':
    'Grow a question and map out what you want to try.',
  'ui.app.project_heading_suffix': ' — {{value0}}',
  'ui.app.settings_for_value': 'Settings for {{value0}}',
  'ui.app.project_settings': 'Project settings',
  'ui.app.questions_insights_in_value': 'Questions & insights in {{value0}}',
  'ui.app.pufu_in_value': 'Pufu in {{value0}}',
  'ui.app.shortcut_integration': 'Shortcut integration',
  'ui.app.memory_for_value': 'Memory for {{value0}}',
  'ui.app.value_in_value': '{{value1}} in {{value0}}',
  'ui.app.all_value': 'All {{value0}}',
  'ui.app.close_menu': 'Close menu',
  'ui.app.main_navigation': 'Main navigation',
  'project.archive': 'Archive',
  'project.archive_action': 'Archive project',
  'project.archive_confirm': 'Archive this project?',
  'project.restore_action': 'Restore project',
  'project.archived': 'Project archived.',
  'project.restored': 'Project restored.',
  'project.archive_hint':
    'Move this project to Archive and exclude it from MCP. Saved content, publication settings, and visibility in combined lists stay the same.',
  'project.restore_hint':
    'Restoring this project returns it to the project list and resumes access for authorized MCP connections.',
  'manual.project_archive_heading': 'Archive or restore a project',
  'manual.project_archive':
    'In project Settings, choose “Archive project”. Check the project name in the dialog and choose “Archive project” again to move it to Archive in the sidebar. MCP clients can no longer select, read, or write to this project. Saved content, publication settings, and visibility in combined lists stay the same.',
  'manual.project_restore':
    'Open Archive, select the project, and choose “Restore project” in Settings. Authorized MCP connections regain access. Archive disappears from the sidebar when empty.',
  'ui.mcp_connections.no_projects': 'No available projects',
  'ui.app.projects': 'Projects',
  'ui.app.create_project': 'Create project',
  'ui.app.create_your': 'Create your',
  'ui.app.first_project': 'first project.',
  'ui.app.add_project': 'Add project',
  'ui.app.user_manual_opens_in_a_new_tab': 'User manual (opens in a new tab)',
  'ui.app.user_manual': 'User manual',
  'ui.app.local_demo': 'Local demo',
  'ui.app.sign_out': 'Sign out',
  'ui.app.open_menu': 'Open menu',
  'ui.app.breadcrumbs': 'Breadcrumbs',
  'ui.app.home': 'Home',
  'ui.app.local_demo_includes_sample_articles_new_ai_generation_uses':
    'Local demo · Includes sample articles. New AI generation uses Workers AI.',
  'ui.app.local_demo_includes_sample_articles_without_ai_new_summaries':
    'Local demo · Includes sample articles. Without AI, new summaries are excerpts from the article.',
  'ui.app.collect_questions_and_insights_from_everyday_life_and_saved':
    'Collect questions and insights from everyday life and saved articles.',
  'ui.app.review_ideas_for_solutions_inspired_by_your_questions_and':
    'Review ideas for solutions inspired by your questions and insights.',
  'ui.app.edit_this_project_s_settings': "Edit this project's settings.",
  'ui.app.connect_conversations_with_stocks_questions_and_insights':
    'Connect conversations with stocks, questions and insights.',
  'ui.app.save_articles_from_your_iphone_directly_to_a_project':
    'Save articles from your iPhone directly to a project.',
  'ui.app.interests_and_knowledge_from_your_articles_gradually_updated_with':
    'Interests and knowledge from your articles, gradually updated with their sources.',
  'ui.app.keep_interesting_articles_and_new_ideas_together':
    'Keep interesting articles and new ideas together.',
  'ui.app.all_projects': 'All projects',
  'ui.app.save_article': 'Save article',
  'ui.app.add_question_or_insight': 'Add question or insight',
  'ui.app.add_pufu': 'Add Pufu',
  'ui.app.project_views': 'Project views',
  'ui.app.library_views': 'Library views',
  'ui.app.reload': 'Reload',
  'ui.app.back_to_question_or_insight': 'Back to question or insight',
  'ui.app.back_to_pufu_list': 'Back to Pufu list',
  'ui.app.back_to_value_list': 'Back to {{value0}} list',
  'ui.app.question_or_insight_deleted': 'Question or insight deleted.',
  'ui.app.project_settings_saved': 'Project settings saved.',
  'ui.app.project_deleted': 'Project deleted.',
  'ui.app.loading_project': 'Loading project…',
  'ui.app.profile_saved': 'Profile saved.',
  'ui.app.token_revoked': 'Token revoked.',
  'ui.app.saved_articles': 'Saved articles',
  'ui.app.search_articles': 'Search articles',
  'ui.app.search_titles_summaries_and_notes': 'Search titles, summaries and notes',
  'ui.app.stock_filters': 'Stock filters',
  'ui.app.all': 'All',
  'ui.app.text': 'Text',
  'ui.app.favorites': 'Favorites',
  'ui.app.loading_articles': 'Loading articles.',
  'ui.app.no_matching_articles': 'No matching articles',
  'ui.app.start_growing_your_knowledge_here': 'Start growing your knowledge here',
  'ui.app.try_a_different_search_or_filter': 'Try a different search or filter.',
  'ui.app.save_a_url_or_text_summaries_and_memory_update':
    'Save a URL or text. Summaries and memory update automatically.',
  'ui.app.save_your_first_article': 'Save your first article',
  'ui.app.previous': 'Previous',
  'ui.app.next': 'Next',
  'ui.app.how_to_update_memory': 'How to update memory',
  'ui.app.memory_update_accepted': 'Memory update accepted.',
  'ui.app.edit_project': 'Edit project',
  'ui.app.new_project': 'New project',
  'ui.app.project_updated': 'Project updated.',
  'ui.app.project_created': 'Project created.',
  'ui.app.youtube_url_saved': 'YouTube URL saved.',
  'ui.app.this_article_is_already_saved': 'This article is already saved.',
  'ui.app.article_saved_its_summary_will_be_generated_automatically':
    'Article saved. Its summary will be generated automatically.',
  'ui.app.question_or_insight_added': 'Question or insight added.',
  'ui.app.source_articles': 'Source articles',
  'ui.app.create_shortcut_token': 'Create shortcut token',
  'ui.app.youtube_link_saved_open_the_details_to_view_the':
    'YouTube link saved. Open the details to view the video or original page.',
  'ui.app.summarizing_the_key_points_from_your_saved_text':
    'Summarizing the key points from your saved text.',
  'ui.app.retrieving_the_article_and_summarizing_its_key_points_you':
    'Retrieving the article and summarizing its key points. You can open the saved URL at any time.',
  'ui.app.open_details_for_value': 'Open details for {{value0}}',
  'ui.app.remove_from_favorites': 'Remove from favorites',
  'ui.app.add_to_favorites': 'Add to favorites',
  'ui.app.project_memory': 'Project memory',
  'ui.app.updating_memory': 'Updating memory',
  'ui.app.from_the_articles_collected_in_this_project':
    'From the articles collected in this project.',
  'ui.app.interests_across_eligible_projects': 'Interests across eligible projects.',
  'ui.app.incorporating_new_articles': 'Incorporating new articles…',
  'ui.app.as_your_article_collection_grows': 'As your article collection grows,',
  'ui.app.your_interests_and_knowledge_connect_here': 'your interests and knowledge connect here.',
  'ui.app.interest_patterns': 'Interest patterns',
  'ui.app.knowledge_from_articles': 'Knowledge from articles',
  'ui.app.open_questions': 'Themes organized by AI from knowledge',
  'ui.app.generated_from_value_articles_updated_value':
    'Generated from {{value0}} articles · Updated {{value1}}',
  'ui.app.updates_after_article_summaries': 'Updates after article summaries',
  'ui.app.saving_an_article_does_not_imply_agreement_with_its':
    'Saving an article does not imply agreement with its claims. This view organizes your saving patterns and information collected from articles.',
  'ui.app.regenerate': 'Regenerate',
  'ui.app.value_memory_txt': '{{value0}}-memory.txt',
  'ui.app.user': 'User',
  'ui.app.save_text': 'Save text',
  'ui.app.change_the_project_s_name_and_description_these_are':
    "Change the project's name and description. These are also used to organize memory.",
  'ui.app.name_the_theme_you_want_to_collect_the_purpose':
    'Name the theme you want to collect. The purpose also helps organize memory.',
  'ui.app.project_id': 'Project ID',
  'ui.app.copy_project_id': 'Copy project ID',
  'ui.app.could_not_copy_select_and_copy_the_project_id':
    'Could not copy. Select and copy the project ID.',
  'ui.app.project_id_copied': 'Project ID copied.',
  'ui.app.project_name': 'Project name',
  'ui.app.example_building_the_next_app': 'Example: Building the next app',
  'ui.app.project_description': 'Project description ',
  'ui.app.optional': 'Optional',
  'ui.app.try_writing_about_what_you_want_to_achieve_and':
    'Try writing about:\n\n• What you want to achieve and why\n• Available time and budget\n• Available technology, tools and working environment\n• Competing activities and concerns',
  'ui.app.advanced_settings': 'Advanced settings',
  'ui.app.advanced_all_lists': 'Show in all lists',
  'ui.app.advanced_user_memory': 'Update your memory',
  'ui.app.advanced_auto_questions': 'Auto-add reflection questions',
  'ui.app.advanced_on': 'On',
  'ui.app.advanced_off': 'Off',
  'ui.app.include_in_all_stocks_questions_insights_and_pufu_lists':
    'Include in all stocks, questions & insights, and Pufu lists',
  'ui.app.when_off_this_project_s_stocks_questions_insights_and':
    "When off, this project's stocks, questions, insights and Pufu are excluded from the library lists. Select the project to view them. Memory and publication settings are unaffected.",
  'ui.app.update_your_memory_when_adding_stocks': 'Update your memory when adding stocks',
  'ui.app.project_memory_still_updates_when_off_articles_in_this':
    'Project memory still updates when off. Articles in this project are excluded from Your memory.',
  'ui.app.saving_also_applies_changes_to_existing_memory':
    'Saving also applies changes to existing memory.',
  'ui.app.automatically_generate_questions_and_insights_from_stocks':
    'Automatically add reflection questions',
  'ui.app.when_off_no_questions_or_insights_are_automatically_generated':
    'Once at least three new stocks are available, Pufu Lens checks for a reflection question on the selected schedule.',
  'ui.app.save': 'Save',
  'ui.app.project_deletion': 'Project deletion',
  'ui.app.delete_project': 'Delete project',
  'ui.app.delete_this_project': 'Delete this project?',
  'ui.app.delete_this_project_s_stocks_questions_insights_pufu_all':
    "Delete this project's stocks, questions, insights, reflections, Pufu (all phases), comments and memory. Articles saved in other projects remain.",
  'ui.app.if_published_its_public_page_will_also_become_unavailable':
    'If published, its public page will also become unavailable. This cannot be undone.',
  'ui.app.enter_the_article_text': 'Enter the article text.',
  'ui.app.check_your_input_the_length_or_format_is_incorrect':
    'Check your input. The length or format is incorrect.',
  'ui.app.saving_a_url_or_text_generates_a_summary_and':
    'Saving a URL or text generates a summary and updates memory automatically.',
  'ui.app.type': 'Type',
  'ui.app.destination_project': 'Destination project',
  'ui.app.select_a_project': 'Select a project',
  'ui.app.post_url': 'Post URL',
  'ui.app.to_retrieve_x_posts_register_a_bearer_token_in':
    'To retrieve X posts, register a Bearer Token in Integrations.',
  'ui.app.content': 'Content',
  'ui.app.enter_or_paste_the_text_you_want_to_save': 'Enter or paste the text you want to save',
  'ui.app.up_to_20_000_characters': 'Up to 20,000 characters.',
  'ui.app.title': 'Title ',
  'ui.app.if_empty_the_first_line_of_the_text_is': 'If empty, the first line of the text is used',
  'ui.app.note': 'Note ',
  'ui.app.why_it_caught_your_attention_or_what_you_want':
    'Why it caught your attention or what you want to explore later',
  'ui.app.saving': 'Saving…',
  'ui.app.save_stock': 'Save stock',
  'ui.app.title_2': 'Title',
  'ui.app.cancel': 'Cancel',
  'ui.app.edit_title': 'Edit title',
  'ui.app.open_on_youtube': 'Open on YouTube',
  'ui.app.open_original_article': 'Open original article',
  'ui.app.article_views': 'Article views',
  'ui.app.video': 'Video',
  'ui.app.comments': 'Comments',
  'ui.app.note_destination': 'Note & destination',
  'ui.app.summary': 'Summary',
  'ui.app.entered_text': 'Entered text',
  'ui.app.retrieved_text': 'Retrieved text',
  'ui.app.this_text_is_short_so_the_original_is_shown':
    'This text is short, so the original is shown without adding assumptions.',
  'ui.app.leave_a_short_note_about_why_it_caught_your':
    'Leave a short note about why it caught your attention to inform questions, insights and memory.',
  'ui.app.leave_a_short_note': 'Leave a short note',
  'ui.app.key_points': 'Key points',
  'ui.app.this_is_a_demo_summary_newly_saved_articles_show':
    'This is a demo summary. Newly saved articles show excerpts from the text.',
  'ui.app.generating_the_summary_please_wait': 'Generating the summary. Please wait.',
  'ui.app.supply_article_text_and_retry_optional': 'Supply article text and retry (optional)',
  'ui.app.summary_retry_accepted': 'Summary retry accepted.',
  'ui.app.article_retrieval_retry_accepted': 'Article retrieval retry accepted.',
  'ui.app.retry_with_this_text': 'Retry with this text',
  'ui.app.retry_summary': 'Retry summary',
  'ui.app.retry_retrieval': 'Retry retrieval',
  'ui.app.loading_article_text': 'Loading article text…',
  'ui.app.no_retrieved_text_is_available_for_sample_articles_open':
    'No retrieved text is available. For sample articles, open the original article.',
  'ui.app.note_saved_it_will_inform_questions_insights_and_memory':
    'Note saved. Unless restricted, it can inform reflections and memory.',
  'ui.app.note_and_destination_updated': 'Note and destination updated.',
  'ui.app.why_did_it_catch_your_attention_note': 'Why did it catch your attention? (note)',
  'ui.app.note_2': 'Note',
  'ui.app.leave_a_short_note_to_inform_questions_insights_and':
    'Write down what caught your attention for future reflections and memory. In published projects, note changes may also update existing AI questions attached to the stock.',
  'ui.app.save_changes': 'Save changes',
  'ui.app.saved_in': ' saved in',
  'ui.app.delete_this_stock': 'Delete this stock',
  'ui.app.delete_this_stock_2': 'Delete this stock?',
  'ui.app.article_deleted_and_memory_update_accepted':
    'Article deleted and memory update accepted.',
  'ui.app.destination': 'Destination: ',
  'ui.app.delete_this_project_s_stock_and_its_comments_related':
    "Delete this project's stock and its comments. Related questions, insights and Pufu (all phases) remain. The same article saved in other projects remains.",
  'ui.app.this_cannot_be_undone': 'This cannot be undone.',
  'ui.app.article_url_from_step_03_magic_variable': 'Article URL from step 03 (Magic Variable)',
  'ui.app.save_articles_from_the_share_menu': 'Save articles from the share menu.',
  'ui.app.save_an_article_from_the_share_menu_while_reading':
    'Save an article from the share menu while reading it.',
  'ui.app.create_a_token': 'Create a token',
  'ui.app.use_create_token_below_you_can_restrict_the_destination':
    'Use Create token below. You can restrict the destination to a specific project.',
  'ui.app.receive_urls_from_the_share_sheet': 'Receive URLs from the Share Sheet',
  'ui.app.in_the_iphone_shortcuts_app_create_a_shortcut_with':
    'In the iPhone Shortcuts app, create a shortcut with + and enable Show in Share Sheet in its details. Choose URLs and Safari web pages as the accepted types.',
  'ui.app.the_first_action_says_receive_from_share_sheet_give':
    'The first action says Receive … from Share Sheet. Give the shortcut a name such as Pufu Lens Share.',
  'ui.app.add_get_urls_from_input': 'Add Get URLs from Input',
  'ui.app.add_an_action_search_for_get_urls_and_set':
    'Add an action, search for Get URLs, and set the input to Shortcut Input. This extracts a URL from the shared article.',
  'ui.app.share_one_article_at_a_time_if_there_are':
    'Share one article at a time. If there are multiple URLs, use Get Item from List to select the first item.',
  'ui.app.post_with_get_contents_of_url': 'POST with Get Contents of URL',
  'ui.app.add_get_contents_of_url_and_paste_the_save':
    'Add Get Contents of URL and paste the save API URL below into the URL field. Expand its options, set Method to POST and Request Body to JSON, then configure the headers and body below.',
  'ui.app.choose_text_for_the_json_url_field_and_use':
    "Choose Text for the JSON url field and use the article URL Magic Variable from step 03 (the first item if multiple URLs). Do not enter the example's descriptive text. For Authorization, paste Bearer followed by a space and your token.",
  'ui.app.send_the_token_to_the_save_api_below_do':
    'Send the token to the save API below. Do not use the shared article URL as the destination of Get Contents of URL.',
  'ui.app.project_id_is_optional_if_omitted_a_project_restricted':
    "project_id is optional. If omitted, a project-restricted token saves to that project; an unrestricted token saves to all your projects. You cannot specify an ID outside the token's allowed project.",
  'ui.app.choose_a_destination_when_running_the_shortcut':
    'Choose a destination when running the shortcut',
  'ui.app.get_the_following_url_with_the_same_authorization_header':
    'GET the following URL with the same Authorization header. Choose a name from the returned projects and use its id as project_id.',
  'ui.app.shortcut_setup_example': 'Shortcut setup example',
  'ui.app.receive_urls_and_safari_web_pages_from_the_share':
    'Receive URLs and Safari web pages from the Share Sheet, then get URLs from Shortcut Input. In Get Contents of URL, use POST with Authorization: Bearer and the issued token, and Content-Type: application/json. Request Body is JSON, with the URL Magic Variable in url. The illustration shows the Japanese Shortcuts interface.',
  'ui.app.use_the_following_url_for_the_save_api_url':
    'Use the following URL for the save API URL shown in the illustration.',
  'ui.app.copy_save_api_url': 'Copy save API URL',
  'ui.app.could_not_copy_select_and_copy_the_displayed_url':
    'Could not copy. Select and copy the displayed URL.',
  'ui.app.authorization_bearer_lt_your_token_gt': 'Authorization: Bearer <your token>',
  'ui.app.example_destination_optional': 'Example destination (optional)',
  'ui.app.unspecified_use_the_token_s_settings': "Unspecified (use the token's settings)",
  'ui.app.selecting_a_project_puts_its_actual_id_in_the':
    'Selecting a project puts its actual ID in the JSON above. Add this ID to your shortcut for a fixed destination.',
  'ui.app.the_api_returns_an_id_when_a_save_is':
    'The API returns an ID when a save is accepted. Check summaries and memory updates in the app. Use the same Idempotency-Key when retrying a request.',
  'ui.app.integration_tokens': 'Integration tokens',
  'ui.app.tokens_allow_listing_projects_and_saving_articles':
    'Tokens allow listing projects and saving articles.',
  'ui.app.create_token': 'Create token',
  'ui.app.no_tokens_have_been_created': 'No tokens have been created.',
  'ui.app.revoked': 'Revoked',
  'ui.app.expired': 'Expired',
  'ui.app.no_expiration': 'No expiration',
  'ui.app.valid_until_value': 'Valid until {{value0}}',
  'ui.app.last_used': 'Last used: ',
  'ui.app.revoke_this_token_configured_shortcuts_will_no_longer_be':
    'Revoke this token? Configured shortcuts will no longer be able to save.',
  'ui.app.revoke': 'Revoke',
  'ui.app.token_created': 'Token created',
  'ui.app.the_complete_token_is_shown_only_here_register_it':
    'The complete token is shown only here. Register it in your shortcut.',
  'ui.app.bearer_token': 'Bearer token',
  'ui.app.could_not_copy_select_and_copy_the_token': 'Could not copy. Select and copy the token.',
  'ui.app.copied': 'Copied',
  'ui.app.copy_token': 'Copy token',
  'ui.app.create_a_token_for_each_device_or_purpose_so':
    'Create a token for each device or purpose so you can revoke them individually.',
  'ui.app.token_name': 'Token name',
  'ui.app.destination_restriction': 'Destination restriction',
  'ui.app.all_my_projects': 'All my projects',
  'ui.app.validity_period': 'Validity period',
  'ui.app.30_days': '30 days',
  'ui.app.90_days': '90 days',
  'ui.app.365_days': '365 days',
  'ui.app.create': 'Create',
  'ui.comments.comment_added': 'Comment added.',
  'ui.comments.comments_for_phase_value': 'Comments for phase {{value0}}',
  'ui.comments.refresh': 'Refresh',
  'ui.comments.use_refresh_to_try_again': 'Use Refresh to try again.',
  'ui.comments.separator': ' · ',
  'ui.comments.ai_integration': 'AI integration',
  'ui.comments.you': 'You',
  'ui.comments.loading_comments': 'Loading comments…',
  'ui.comments.load_more': 'Load more',
  'ui.comments.add_comment': 'Add comment',
  'ui.comments.add_a_comment': 'Add a comment…',
  'ui.comments.up_to_2_000_characters': 'Up to 2,000 characters',
  'ui.comments.adding': 'Adding…',
  'ui.delete_action.other_actions': 'Other actions',
  'ui.delete_action.deleting': 'Deleting…',
  'ui.legal_links.policies_and_terms': 'Policies and terms',
  'ui.legal_links.privacy_policy': 'Privacy Policy',
  'ui.legal_links.terms_of_service': 'Terms of Service',
  'ui.legal_links.value_opens_in_a_new_tab': '{{value0}} (opens in a new tab)',
  'ui.mcp_connections.x_api_integration': 'X API integration',
  'ui.mcp_connections.mcp_integration': 'MCP integration',
  'ui.mcp_connections.use_stocks_questions_and_insights_from_chatgpt_and_other':
    'Use stocks, questions and insights from ChatGPT and other apps',
  'ui.mcp_connections.use_your_saved_information_in_conversations':
    'Use your saved information in conversations.',
  'ui.mcp_connections.register_the_following_url_in_the_destination_app_and':
    'Register the following URL in the destination app and sign in to Pufu Lens. When connecting, choose the allowed read/write operations and projects.',
  'ui.mcp_connections.mcp_server_url': 'MCP server URL',
  'ui.mcp_connections.copy_mcp_server_url': 'Copy MCP server URL',
  'ui.mcp_connections.url_copied': 'URL copied.',
  'ui.mcp_connections.select_and_copy_the_url': 'Select and copy the URL.',
  'ui.mcp_connections.mcp_integration_is_not_configured_yet_this_url_will':
    'MCP integration is not configured yet. This URL will work after the administrator completes connection setup.',
  'ui.mcp_connections.ask_the_connected_app_to_find_stocks_in_a':
    'Ask the connected app to find stocks in a project or save a question or insight. Adding a stock queues its summary and memory updates.',
  'ui.mcp_connections.selected_projects': 'Selected projects',
  'ui.mcp_connections.projects_help':
    'Select one or more projects. All projects also allows access to projects created in the future.',
  'ui.mcp_connections.edit': 'Edit',
  'ui.mcp_connections.name': 'Connection display name',
  'ui.mcp_connections.project': 'Allowed project',
  'ui.mcp_connections.permissions': 'Allowed operations',
  'ui.mcp_connections.save': 'Save',
  'ui.mcp_connections.saving': 'Saving…',
  'ui.mcp_connections.cancel': 'Cancel',
  'ui.mcp_connections.saved': 'Connection settings saved.',
  'ui.mcp_connections.edit_help':
    'Changes also apply to existing tokens. Reconnect from the destination app to add unavailable permissions. Disabling token refresh may require reconnecting after the current token expires.',
  'ui.user_manual.edit_mcp_connection':
    'Under Integrations → MCP → Connected services, select Edit to change and save a connection’s display name, allowed projects, and operations. You can add a private connection note of up to 500 characters when authorizing or editing a connection. Clear the field and save to delete it. The authorization screen preselects the permissions requested by the app. You can change them before approving. Choose Selected projects to select more than one. All projects includes future projects. To add permissions that were not originally authorized, reconnect from the destination app. If you allow “Refresh tokens to maintain the connection”, each token refresh by the connected app renews the connection for 30 days. After 30 days without a refresh, reconnect from that app.',
  'ui.mcp_connections.connected_services': 'Connected services',
  'ui.mcp_connections.loading': ' Loading…',
  'ui.mcp_connections.could_not_load_connected_services': 'Could not load connected services.',
  'ui.mcp_connections.connected_services_will_appear_here_once_mcp_integration_is':
    'Connected services will appear here once MCP integration is configured.',
  'ui.mcp_connections.no_connections_yet_register_the_url_above_in_the':
    'No connections yet. Register the URL above in the destination app.',
  'ui.mcp_connections.connected': 'Connected: ',
  'ui.mcp_connections.expires_value': ' / Expires: {{value0}}',
  'ui.mcp_connections.disconnect_value': 'Disconnect {{value0}}?',
  'ui.mcp_connections.integration_disconnected': 'Integration disconnected.',
  'ui.mcp_connections.disconnecting': 'Disconnecting…',
  'ui.mcp_connections.disconnect': 'Disconnect',
  'ui.memory_knowledge.read_more': 'Read more',
  'ui.memory_rebuild_form.included': 'Included',
  'ui.memory_rebuild_form.pending': 'Pending ',
  'ui.memory_rebuild_form.not_summarized': 'Not summarized ',
  'ui.memory_rebuild_form.choose_an_update_method_only_summarized_stocks_are_included':
    'Choose an update method. Only summarized stocks are included.',
  'ui.memory_rebuild_form.checking_coverage': 'Checking coverage…',
  'ui.memory_rebuild_form.memory_is_updating_open_this_again_after_it_finishes':
    'Memory is updating. Open this again after it finishes.',
  'ui.memory_rebuild_form.update_method': 'Update method',
  'ui.memory_rebuild_form.include_pending_articles': 'Include pending articles',
  'ui.memory_rebuild_form.add_only_article_summaries_that_have_not_yet_been':
    'Add only article summaries that have not yet been included in the current memory.',
  'ui.memory_rebuild_form.rebuild_from_all_articles': 'Rebuild from all articles',
  'ui.memory_rebuild_form.rebuild_from_every_summary_including_articles_already_incorporated_this':
    'Rebuild from every summary, including articles already incorporated. This uses more AI resources than an incremental update.',
  'ui.memory_rebuild_form.there_are_no_pending_summaries_to_revise_the_content':
    'There are no pending summaries. To revise the content, choose Rebuild from all articles.',
  'ui.onboarding.welcome_to_pufu_lens': 'Welcome to Pufu Lens',
  'ui.onboarding.nickname_display_name': 'Nickname (display name)',
  'ui.onboarding.required': 'Required',
  'ui.onboarding.the_name_used_in_the_app_it_does_not':
    'The name used in the app. It does not need to be your real name. Up to 80 characters.',
  'ui.onboarding.agree_to_the_terms': 'Agree to the terms',
  'ui.onboarding.links_open_in_a_new_tab_please_review_both':
    'Links open in a new tab. Please review both documents.',
  'ui.profile.edit_profile': 'Edit profile',
  'ui.profile.your_name_as_displayed_in_the_app_up_to':
    'Your name as displayed in the app. Up to 80 characters.',
  'ui.profile.bio': 'Bio',
  'ui.profile.try_writing_about_your_interests_and_topics_you_want':
    'Try writing about:\n\n• Your interests and topics you want to explore\n• Your roles, experience and strengths\n• Ideas and approaches you value\n• People and communities you work with\n• Your work environment and familiar tools or technologies',
  'ui.profile.up_to_1_000_characters_line_breaks_are_allowed':
    'Up to 1,000 characters. Line breaks are allowed.',
  'ui.profile.undo_changes': 'Undo changes',
  'ui.profile.save': 'Save',
  'ui.profile.how_do_i_delete_my_account': 'How do I delete my account?',
  'ui.profile.account_deletion': 'Account deletion',
  'ui.profile.deleting_your_account_removes_your_profile_and_all_registered':
    'Deleting your account removes your profile and all registered data. Deleted data cannot be recovered.',
  'ui.profile.delete_your_account': 'Delete your account',
  'ui.profile.delete_your_account_and_all_data': 'Delete your account and all data?',
  'ui.profile.all_of_the_following_data_will_be_deleted_and':
    'All of the following data will be deleted and cannot be recovered.',
  'ui.profile.profile_and_projects': 'Profile and projects',
  'ui.profile.saved_articles_entered_text_and_notes': 'Saved articles, entered text and notes',
  'ui.profile.questions_insights_pufu_and_all_phases_and_memory':
    'Questions, insights, Pufu and all phases, and memory',
  'ui.profile.shortcut_and_mcp_connections_registered_x_tokens_and_usage':
    'Shortcut and MCP connections, registered X tokens, and usage history',
  'ui.profile.you_will_be_signed_out_on_every_device_and':
    'You will be signed out on every device and integration tokens will stop working.',
  'ui.profile.published_projects_will_also_become_unavailable':
    'Published projects will also become unavailable.',
  'ui.profile.your_google_account_itself_will_not_be_deleted':
    'Your Google account itself will not be deleted.',
  'ui.profile.deleting_account': 'Deleting account…',
  'ui.profile.delete_all_data_and_account': 'Delete all data and account',
  'ui.public_projects.could_not_load_the_pufu_image_please_reload':
    'Could not load the Pufu image. Please reload.',
  'ui.public_projects.loading': 'Loading…',
  'share.open': 'Share',
  'share.close': 'Close sharing',
  'share.project': 'Share project',
  'share.stock': 'Share stock',
  'share.question': 'Share question or insight',
  'share.pufu': 'Share phase {{number}}',
  'share.public': 'Anyone can view this without signing in.',
  'share.url': 'Public link',
  'share.copy': 'Copy link',
  'share.native': 'Share with another app',
  'share.manual_copy': 'Copy the selected link.',
  'share.native_failed': 'The share menu could not open. Copy the link instead.',
  'share.resonance_tags': 'Hashtags',
  'share.resonance_description':
    'Help people exploring the same questions or concerns discover your work.',
  'share.resonance_include': 'Include hashtags',
  'share.resonance_tag': 'Hashtag {{number}}',
  'share.resonance_remove': 'Remove hashtag {{number}}',
  'share.resonance_new': 'New tag',
  'share.resonance_add': 'Add tag',
  'share.resonance_regenerate': 'Regenerate',
  'share.resonance_loading': 'Generating hashtags.',
  'share.resonance_unavailable': 'Hashtags could not be generated. Add your own or share as is.',
  'share.resonance_invalid': 'Use up to {{limit}} letters, numbers, or underscores with no spaces.',
  'share.text': 'Share text',
  'share.copy_text': 'Copy share text',
  'share.manual_text_copy': 'Copy the selected share text.',
  'share.x': 'Share on X',
  'share.x_limit':
    'This exceeds the X character limit ({{length}} / {{limit}}). Adjust the tags or copy the share text and shorten it.',
  'ui.public_projects.pagination': 'Pagination',
  'ui.public_projects.public_projects': 'Public projects',
  'ui.public_projects.directory': 'Public project directory',
  'ui.public_projects.open_directory': 'View all public projects',
  'ui.public_projects.discover_your_next_idea_through_someone_else_s_interests':
    'Explore other people’s stocks, questions, and Pufu to find your next idea.',
  'ui.public_projects.public': 'Public',
  'ui.public_projects.sharing_collected_stocks_and_the_questions_and_insights_they':
    'Sharing collected stocks and the questions and insights they inspired.',
  'ui.public_projects.stocks': ' stocks',
  'ui.public_projects.questions_insights': ' questions & insights',
  'ui.public_projects.pufus': ' Pufu',
  'ui.public_projects.no_public_projects_yet': 'No public projects yet.',
  'ui.public_projects.directory_sort': 'Sort by',
  'ui.public_projects.published_newest_first': 'Newest published first',
  'ui.public_projects.published_oldest_first': 'Oldest published first',
  'ui.public_projects.allow_search_indexing': 'Allow search engine indexing',
  'ui.public_projects.search_indexing_help':
    'Off by default. When on, this project and its public questions and Pufu are submitted for discovery, including later additions and edits. Anyone with the URL can still view public content when off. Search inclusion is not guaranteed; results and third-party copies may remain after turning this off.',
  'ui.public_projects.search_indexing_confirmation':
    'I understand that allowing indexing lets search engines and AI search reference public content, and external copies may remain after permission is withdrawn.',
  'ui.public_projects.view_details': 'View count details',
  'ui.public_projects.open_view_details': 'See view count details',
  'ui.public_projects.back_to_publication_settings': 'Back to project settings',
  'ui.public_projects.view_details_public_only': 'You can see views while this project is public.',
  'ui.public_projects.no_public_items': 'There are no published items yet.',
  'ui.public_projects.view_count': '{{value}} views',
  'ui.public_projects.project_page': 'Project page',
  'ui.public_projects.pufu_details': 'Pufu details',
  'ui.public_projects.public_views': 'Public page views',
  'ui.public_projects.public_views_help':
    'Counts include browser navigation to public URLs and reloads. Views through the previous day are added daily at 12:05 a.m. Japan time.',
  'ui.public_projects.top_details': 'Top 5 detail pages by views',
  'ui.public_projects.by_month': 'By month',
  'ui.public_projects.ranking_month': 'Reporting month',
  'ui.public_projects.no_ranked_details': 'There are no counted detail page views yet.',
  'ui.user_manual.public_view_counts':
    'While a project is public, its owner can see total views through the previous day by page type in the Public page views section of project settings. Select See view count details to switch the top five between This week, By month, and All time, and to see total views for every published item by type. Weeks start on Monday in Japan time, and By month lets you select past months. Weekly and monthly rankings use available daily records.',
  'ui.public_projects.publication_settings': 'Publication settings',
  'ui.public_projects.publication_settings_saved_the_project_is_also_listed_on':
    'Publication settings saved. The project is listed in the public project directory.',
  'ui.public_projects.the_project_is_private_its_public_url_is_no':
    'The project is private. Its public URL is no longer accessible.',
  'ui.public_projects.publish_a_project': 'Publish a project',
  'ui.public_projects.publishing_creates_a_url_viewable_without_sign_in_and':
    'Publishing creates a URL anyone can open without signing in and lists the project in the public project directory.',
  'ui.public_projects.what_will_be_published': 'What will be published',
  'ui.public_projects.project_name_and_public_introduction': 'Project name and public introduction',
  'ui.public_projects.stock_titles_urls_summaries_key_points_and_topics':
    'Stock attachments, titles, URLs, summaries (or original bodies saved without summarizing), key points and topics',
  'ui.public_projects.questions_insights_and_the_latest_phases_and_reflections_of':
    'Questions, insights, and all phases and reflections of linked Pufu',
  'ui.public_projects.memories_private_notes_retrieved_article_text_and_internal_project':
    'Memories, private notes, article text retrieved for summarized stocks and internal project descriptions are not published. Original bodies saved without summarizing are public.',
  'ui.public_projects.additions_and_changes_made_while_published_are_also_reflected':
    'Additions and changes made while published are also reflected. Pufu content is public too, so review it before publishing.',
  'ui.public_projects.public_introduction': 'Public introduction ',
  'ui.public_projects.themes_collected_in_this_project_or_why_you_are':
    'Themes collected in this project or why you are sharing it',
  'ui.public_projects.public_url': 'Public URL',
  'ui.public_projects.view_public_page': 'View public page',
  'ui.public_projects.public_url_copied': 'Public URL copied.',
  'ui.public_projects.copy': 'Copy',
  'ui.public_projects.current_status': 'Current status: ',
  'ui.public_projects.published': 'Published',
  'ui.public_projects.private': 'Private',
  'ui.public_projects.save_publication_settings': 'Save publication settings',
  'ui.public_projects.i_have_checked_that_the_published_content_contains_no':
    'I have checked that the published content contains no personal information or other information that should remain private.',
  'ui.public_projects.i_have_checked_that_the_text_images_and_other':
    'I have checked that the text, images and other published content do not infringe copyright or other third-party rights.',
  'ui.public_projects.i_understand_that_anyone_can_view_the_project_without':
    'I understand that anyone can view the project without signing in and that it will be listed in the public project directory.',
  'ui.public_projects.before_publishing': 'Before publishing',
  'ui.public_projects.review_the_content_for_safe_sharing_check_every_box':
    'Review the content for safe sharing, check every box, then press OK.',
  'ui.public_projects.youtube_link_saved': 'YouTube link saved.',
  'ui.public_projects.no_summary_yet': 'No summary yet.',
  'ui.public_projects.view_stock_details': 'View stock details',
  'ui.public_projects.key_points': 'Key points',
  'ui.public_projects.value_pufu': '{{value0}} Pufu',
  'ui.public_projects.view_question_or_insight_details': 'View question or insight details',
  'ui.public_projects.stock_details': 'Stock details',
  'ui.public_projects.back_to_stocks': 'Back to stocks',
  'ui.public_projects.related_questions_insights': 'Related questions & insights',
  'ui.public_projects.this_stock_has_no_questions_or_insights_available_for':
    'This stock has no questions or insights available for publication yet.',
  'ui.public_projects.no_stocks_yet': 'No stocks yet.',
  'ui.public_projects.no_questions_or_insights_available_for_publication_yet':
    'No questions or insights available for publication yet.',
  'ui.public_projects.separator': ' · ',
  'ui.public_projects.reflection': 'Reflection',
  'ui.public_projects.no_pufu_available_for_publication_yet':
    'No Pufu available for publication yet.',
  'ui.public_projects.pufu_help':
    'Pufu is a one-page thinking map of a goal and the moves toward it, updated phase by phase with reflections.',
  'ui.public_projects.learn_more_about_pufu': 'Learn more about Pufu',
  'ui.public_projects.question_or_insight_details': 'Question or insight details',
  'ui.public_projects.back_to_questions_insights': 'Back to questions & insights',
  'ui.public_projects.reflect_on_a_question_or_insight_and_take_the':
    'Reflect on a question or insight and take the next step.',
  'ui.public_projects.pufu_for_this_question_or_insight': 'Pufu for this question or insight',
  'ui.public_projects.view_ideas_organized_by_task': 'View ideas organized by task.',
  'ui.public_projects.read_only': ' · Read only',
  'ui.public_projects.no_pufu_for_this_question_or_insight_yet':
    'No Pufu for this question or insight yet.',
  'ui.public_projects.view_stock_details_2': 'View stock details ',
  'ui.public_projects.back_to_question_or_insight': 'Back to question or insight',
  'ui.public_projects.task': 'Task',
  'ui.public_projects.related_stocks': 'Related stocks',
  'ui.public_projects.home': 'Home',
  'ui.public_projects.pufu_lens_connect_knowledge_into_memory':
    'Pufu Lens · Save insights. Grow them with AI. Take your next step.',
  'ui.public_pufu_score.people': 'People',
  'ui.public_pufu_score.money': 'Money',
  'ui.public_pufu_score.time': 'Time',
  'ui.public_pufu_score.quality': 'Quality',
  'ui.public_pufu_score.business_scheme': 'Business scheme',
  'ui.public_pufu_score.environment': 'Environment',
  'ui.public_pufu_score.rival': 'Rival',
  'ui.public_pufu_score.external_threats': 'External enemies',
  'ui.public_pufu_score.gaining_goal': 'Gaining goal',
  'ui.public_pufu_score.win_condition': 'Win condition',
  'ui.public_pufu_score.intermediate_purpose_value': 'Intermediate purpose {{value0}}',
  'ui.public_pufu_score.measure_value_value': 'Measure {{value0}}-{{value1}}',
  'ui.public_pufu_score.pufu_read_only': 'Pufu (read only)',
  'ui.public_pufu_score.pufu_content_for_phase_value': 'Pufu content for phase {{value0}}',
  'ui.public_pufu_score.pufu_content': 'Pufu content',
  'ui.public_pufu_score.comment': 'Comment: ',
  'ui.public_pufu_score.pufu_editor': 'Pufu Editor',
  'ui.pufu_editor.you_have_unsaved_changes_leave_without_saving':
    'You have unsaved changes. Leave without saving?',
  'ui.pufu_editor.you_have_unsaved_changes_close_without_saving':
    'You have unsaved changes. Close without saving?',
  'ui.pufu_editor.you_have_unsaved_changes_switch_phases_without_saving':
    'You have unsaved changes. Switch phases without saving?',
  'ui.pufu_editor.could_not_read_the_edited_content': 'Could not read the edited content.',
  'ui.pufu_editor.keep_each_text_within_1_200_characters_each_comment':
    'Keep each text within 1,200 characters and each comment within 600 characters. Check that element IDs are unique.',
  'ui.pufu_editor.phase_value_added': 'Phase {{value0}} added.',
  'ui.pufu_editor.pufu_saved': 'Pufu saved.',
  'ui.pufu_editor.local_demo_without_ai_a_template_proposal_is_created':
    'Local demo: Without AI, a template proposal is created from the questions, insights, task and memory.',
  'ui.pufu_editor.switch_phase': 'Switch phase',
  'ui.pufu_editor.previous_phase': 'Previous phase',
  'ui.pufu_editor.next_phase': 'Next phase',
  'ui.pufu_editor.download': 'Download',
  'ui.pufu_editor.add_phase': 'Add phase',
  'ui.pufu_editor.you_can_edit_text_and_comments_in_every_phase':
    'You can edit text and comments in every phase. Adding a phase saves the current content and carries it into the next phase.',
  'ui.pufu_editor.choose_download_format': 'Choose download format',
  'ui.pufu_editor.image_png': 'Image (PNG)',
  'ui.pufu_editor.preparing_download': 'Preparing download…',
  'ui.pufu_editor.edit_pufu_phase_value': 'Edit Pufu phase {{value0}}',
  'ui.pufu_editor.unsaved_changes': 'Unsaved changes',
  'ui.pufu_editor.saved': 'Saved',
  'ui.pufu_editor.memory_used_for_generation_you': 'Memory used for generation: you',
  'ui.pufu_editor.as_of_value': 'as of {{value0}}',
  'ui.pufu_editor.not_created': 'Not created',
  'ui.pufu_editor.project': ' / Project',
  'ui.pufu_editor_load_error.could_not_load_the_editor': 'Could not load the editor',
  'ui.pufu_editor_load_error.your_pufu_is_saved_reload_the_page_and_try':
    'Your Pufu is saved. Reload the page and try again.',
  'ui.pufu_editor_load_error.reload_page': 'Reload page',
  'error.pufu_single_reference':
    'A Pufu can link to at most one question or insight and one stock.',
  'error.pufu_choose_one_stock':
    'Several stocks are linked to this question. Choose one stock to reference.',
  'ui.relation_picker.optional_single_selection': 'Optional, up to one',
  'ui.pufu_form.reference_materials': 'Questions, insights and stocks to reference',
  'ui.pufu_form.reference_help':
    'Choose up to one question or insight and one stock in the same project. The selected stock takes priority. Otherwise, a single stock linked to the question is included automatically. If several are linked, choose one. Available bodies, summaries and notes are used; long sources are excerpted.',
  'ui.pufu_form.goal_or_references_required':
    'Enter a gaining goal or select a question, insight or stock to reference.',
  'ui.pufu_form.select_a_project': 'Select a project.',
  'ui.pufu_form.create_a_pufu_to_work_toward_the_state_you':
    'Create a Pufu from your desired outcome, questions or stocks.',
  'ui.pufu_form.task_inspired_by_this_question_or_insight':
    'Task inspired by this question or insight',
  'ui.pufu_form.what_state_do_you_want_to_achieve_your_text':
    'Your text is used as the gaining goal. Leave it blank to have AI infer a goal from the referenced questions and stocks.',
  'ui.pufu_form.example_build_a_system_that_reliably_completes_summaries_even':
    'Example: Build a system that reliably completes summaries even when article retrieval fails partway through.',
  'ui.pufu_form.eight_planning_factors_planned_measures':
    'Eight planning factors & planned measures',
  'ui.pufu_form.describe_people_money_time_quality_business_scheme_environment_rivals':
    'Optionally describe people, money, time, quality, business scheme, environment, rivals, external threats and planned measures (up to 4,000 characters). Conditions are summarized from the input and article body; missing items stay blank. New activities, comments and reference notes are not added.',
  'ui.pufu_form.example_two_people_a_budget_of_200_per_month':
    'Example: Two people, a budget of $200 per month, validation by the end of next month.\nStart with a small pilot and interviews with users.',
  'ui.pufu_form.questions_insights_related_stocks': 'Questions, insights, related stocks, ',
  'ui.pufu_form.the_project_description_and_your_and_the_project_s':
    'The selected question and stock, your input and the project description inform the win condition and measures.',
  'ui.pufu_form.submitting_creation_request': 'Submitting creation request…',
  'ui.pufu_image_modal.pufu_phase_value': 'Pufu phase {{value0}}',
  'ui.pufu_image_modal.zoom_out': 'Zoom out',
  'ui.pufu_image_modal.zoom_level': 'Zoom level',
  'ui.pufu_image_modal.zoom_in': 'Zoom in',
  'ui.pufu_image_modal.fit_to_view': 'Fit to view',
  'ui.pufu_image_modal.enlarged_pufu': 'Enlarged Pufu',
  'ui.pufu_image_modal.pinch_or_use_and_to_zoom_drag_or_use':
    'Pinch or use + and − to zoom. Drag or use arrow keys to move.',
  'ui.pufu_image_preview.enlarge_pufu_phase_value': 'Enlarge Pufu phase {{value0}}',
  'ui.pufu_image_preview.cannot_display_the_pufu_image': 'Cannot display the Pufu image.',
  'ui.pufu_image_preview.use_edit_to_review_and_edit_its_content':
    'Use Edit to review and edit its content.',
  'ui.pufu_image_preview.the_publisher_needs_to_review_its_content':
    'The publisher needs to review its content.',
  'ui.pufu_image_preview.edit': 'Edit',
  'ui.pufu_page.delete_pufu': 'Delete Pufu',
  'ui.pufu_page.delete_this_pufu': 'Delete this Pufu?',
  'ui.pufu_page.delete_description':
    'Delete all phases, reflections, and comments for this Pufu. Related questions, insights, and stocks will remain. This action cannot be undone.',
  'ui.pufu_page.pufu_deleted': 'Pufu deleted.',
  'ui.user_manual.to_delete_a_pufu_open_other_actions':
    'To delete a Pufu, open “Other actions” at the bottom of its details and press “Delete Pufu”. Check the task and destination before confirming. All phases, reflections, and comments are also deleted, while related questions, insights, and stocks remain.',
  'ui.pufu_page.edit_pufu': 'Edit Pufu',
  'ui.pufu_page.from_a_question_or_insight_to_an_actionable_plan':
    'From a question or insight to an actionable plan.',
  'ui.pufu_page.task_gaining_goal': 'Task (gaining goal)',
  'ui.pufu_page.loading_editor': 'Loading editor…',
  'ui.pufu_page.could_not_generate_pufu': 'Could not generate Pufu',
  'ui.pufu_page.retry': 'Retry',
  'ui.pufu_page.generating_pufu': 'Generating Pufu',
  'ui.pufu_page.loading_pufu': 'Loading Pufu',
  'ui.pufu_progress.stage.extract': 'Extract facts from the source material',
  'ui.pufu_progress.stage.arrange': 'Organize intermediate goals and actions',
  'ui.pufu_progress.stage.integrate': 'Write the win condition',
  'ui.pufu_progress.stage.review': 'Verify the win condition',
  'ui.pufu_progress.stage.repair': 'Revise the win condition',
  'ui.pufu_progress.stage.review_repaired': 'Verify the revised win condition',
  'ui.pufu_progress.standard_step': 'Step {{step}} of {{total}} in the usual flow',
  'ui.pufu_progress.extended_step': 'Step {{step}} of {{total}}',
  'ui.pufu_progress.attempt_failed': 'The previous attempt did not complete (attempt {{attempt}}).',
  'ui.pufu_progress.retrying': 'Retrying automatically (attempt {{attempt}}).',
  'ui.pufu_progress.step_done': 'This step is complete. Moving to the next operation.',
  'ui.pufu_progress.waiting': 'Waiting for generation to start or resume.',
  'ui.pufu_progress.continues_in_background': 'Generation continues if you close this screen.',
  'ui.pufu_page.retrieving_saved_content': 'Retrieving saved content.',
  'ui.pufu_relations.edit_related_questions_insights_and_stocks':
    'Edit related questions, insights and stocks',
  'ui.pufu_relations.select_multiple_questions_insights_and_stocks_in_the_same':
    'Choosing a question, insight or stock from the same project replaces the current selection of that type with one item. This leaves the saved Pufu and its original sources unchanged.',
  'ui.pufu_relations.save_and_close_the_pufu_editor_before_saving_relations':
    'Save and close the Pufu editor before saving relations.',
  'ui.pufu_relations.relations_saved_please_reload_the_pufu':
    'Relations saved. Please reload the Pufu.',
  'ui.pufu_relations.relations_saved': 'Relations saved.',
  'ui.pufu_relations.reload_pufu': 'Reload Pufu',
  'ui.pufu_relations.save_relations': 'Save relations',
  'ui.pufus.queued': 'Queued',
  'ui.pufus.generating': 'Generating',
  'ui.pufus.created': 'Created',
  'ui.pufus.generation_failed': 'Generation failed',
  'ui.pufus.saved_pufu': 'Saved Pufu',
  'ui.pufus.pufu_filters': 'Pufu filters',
  'ui.pufus.loading_pufu': 'Loading Pufu.',
  'ui.pufus.no_favorite_pufu': 'No favorite Pufu',
  'ui.pufus.no_pufu_yet': 'No Pufu yet',
  'ui.pufus.use_the_star_button_on_a_pufu_to_add':
    'Use the star button on a Pufu to add it to favorites.',
  'ui.pufus.choose_add_pufu_and_enter_a_gaining_goal_to':
    'Choose Add Pufu and enter a gaining goal or select questions and stocks to reference. You can also start from a question or insight.',
  'ui.pufus.question_or_insight': 'Question or insight: ',
  'ui.pufus.value_more': ' ({{value0}} more)',
  'ui.pufus.stock': 'Stock: ',
  'ui.question_form.save_your_own_question_or_insight_in_a_project':
    'Save your own question or insight in a project. Related stocks are optional.',
  'ui.question_form.no_projects_available': 'No projects available',
  'ui.question_form.something_to_explore_verify_or_reflect_on':
    'Something to explore, verify or reflect on',
  'ui.question_form.up_to_500_characters': 'Up to 500 characters.',
  'ui.question_page.create_pufu_from_a_task': 'Create Pufu from a task',
  'ui.question_page.describe_what_you_want_to_achieve_as_a_task':
    'Describe what you want to achieve as a task and create a Pufu to work toward it.',
  'ui.question_page.loading_questions_insights': 'Loading questions & insights…',
  'ui.question_page.could_not_generate_questions_or_insights':
    'Could not generate questions or insights.',
  'ui.question_page.generating_questions_insights': 'Generating questions & insights…',
  'ui.question_page.create_ideas_for_each_task_and_develop_them_through':
    'Create ideas for each task and develop them through editing.',
  'ui.question_page.edit': 'Edit',
  'ui.question_page.edit_title': 'Edit question or insight',
  'ui.question_page.editable': 'Editable',
  'ui.question_page.generation_failed': 'Generation failed',
  'ui.question_page.generating_pufu': 'Generating Pufu…',
  'ui.question_page.create_actionable_ideas_from_a_task_you_want_to':
    'Create actionable ideas from a task you want to work on.',
  'ui.question_page.explore_this_question_or_insight': 'Explore this question or insight',
  'ui.question_page.delete_question_or_insight': 'Delete question or insight',
  'ui.question_page.delete_this_question_or_insight': 'Delete this question or insight?',
  'ui.reflection.insight': 'What emerged',
  'ui.reflection.ai_suggestion': 'AI-suggested perspective',
  'ui.reflection.next_check': 'What to check next',
  'ui.reflection.evidence_and_uncertainty': 'Evidence and open points',
  'ui.reflection.reason': 'Reasoning',
  'ui.reflection.uncertainty': 'What remains uncertain',
  'ui.reflection.compared_memory': 'Memory entry used for comparison',
  'ui.reflection.referenced_stocks': 'Referenced stocks',
  'ui.question_page.remove_from_list': 'Remove from list',
  'ui.question_page.remove_question_from_list': 'Remove this question from the list?',
  'ui.question_page.question_or_insight_awaiting_generation':
    'Question or insight awaiting generation',
  'ui.question_page.question_or_insight_generating_or_failed':
    'Question or insight generating or failed',
  'ui.question_page.project': 'Project: ',
  'ui.question_page.delete_this_question_or_insight_and_its_comments_related':
    'Delete this question or insight and its comments. Related Pufu, phases and stocks remain. This cannot be undone.',
  'ui.question_settings.leave_a_note_about_why_it_caught_your_attention':
    'Leave a note about why it caught your attention or what to explore later. It is not included in public pages or AI memory.',
  'ui.question_settings.what_you_noticed_or_want_to_try_next':
    'What you noticed or want to try next',
  'ui.question_settings.ai_generated_questions_belong_to_the_same_project_as':
    'AI-generated questions belong to the same project as their source article. Open the source article to change the destination.',
  'ui.question_settings.the_destination_matches_the_related_stocks_change_it_from':
    'The destination matches the related stocks. Change it from the source article, or remove the stock relations and save.',
  'ui.question_settings.note_destination_and_relations_saved':
    'Note, destination and relations saved.',
  'ui.question_settings.note_saved': 'Note saved.',
  'ui.questions.open_question_or_insight_value': 'Open question or insight: {{value0}}',
  'ui.questions.one_question_or_insight_will_be_generated_after_the':
    'One question or insight will be generated after the article summary finishes.',
  'ui.questions.generating_a_question_or_insight_to_explore_this_article':
    'Generating a question or insight to explore this article further.',
  'ui.questions.questions_insights_from_this_article': 'Questions & insights from this article',
  'ui.questions.retry_article_retrieval': 'Retry article retrieval',
  'ui.questions.retry_question_and_insight_generation': 'Retry question and insight generation',
  'ui.questions.this_stock_has_no_questions_or_insights':
    'This stock has no questions or insights.',
  'ui.questions.project_questions_insights': 'Project questions & insights',
  'ui.questions.search_questions_insights': 'Search questions & insights',
  'ui.questions.search_questions_insights_article_titles_and_notes':
    'Search questions, insights, article titles and notes',
  'ui.questions.question_and_insight_filters': 'Question and insight filters',
  'ui.questions.loading_questions_insights': 'Loading questions & insights.',
  'ui.questions.no_matching_questions_or_insights': 'No matching questions or insights',
  'ui.questions.take_the_next_step_with_questions_and_insights':
    'Take the next step with questions and insights',
  'ui.questions.use_add_question_or_insight_to_save_thoughts_from':
    'Use Add question or insight to save thoughts from everyday life or conversations.',
  'reflection.schedule': 'Reflection frequency',
  'reflection.period.weekly': 'Every week',
  'reflection.period.biweekly': 'Every two weeks',
  'reflection.period.monthly': 'Every month',
  'reflection.schedule_hint':
    'Weekly and two-week periods close on Mondays. Monthly periods close on the first of the month. Dates use Japan time.',
  'reflection.busy': 'A reflection is in progress for this project. Try again when it finishes.',
  'reflection.changed': 'This reflection was updated. Reload and try again.',
  'ui.relation_picker.optional_multiple_selections_allowed':
    'Optional · Multiple selections allowed',
  'ui.relation_picker.selected': 'Selected ',
  'ui.relation_picker.search_article_titles_and_more': 'Search article titles and more',
  'ui.relation_picker.search_question_and_insight_text': 'Search question and insight text',
  'ui.relation_picker.loading': ' Loading…',
  'ui.relation_picker.no_matching_options_try_another_search':
    'No matching options. Try another search.',
  'ui.relation_picker.no_value_available_to_link': 'No {{value0}} available to link.',
  'ui.relation_picker.value_option_pages': '{{value0}} option pages',
  'ui.search_field.search': 'Search',
  'ui.search_field.clear_search': 'Clear search',
  'ui.theme_settings.use_system_setting': 'Use system setting',
  'ui.theme_settings.light': 'Light',
  'ui.theme_settings.dark_mode': 'Dark mode',
  'manual.theme':
    'Use the switch with sun and moon icons at the top right of the home page to change between light and dark mode. Your choice is saved in this browser. To follow your system setting, sign in and choose it under Profile → Display settings.',
  'ui.theme_settings.dark': 'Dark',
  'ui.theme_settings.display_settings': 'Display settings',
  'ui.theme_settings.color_theme': 'Color theme',
  'ui.theme_settings.applied_immediately_this_setting_is_saved_in_this_browser':
    'Applied immediately. This setting is saved in this browser.',
  'ui.user_manual.save_articles_as_stocks': 'Save articles as stocks',
  'manual.stock_url_heading': 'Multi-page articles, PDFs, Speaker Deck, X, and YouTube',
  'manual.stock_speaker_deck':
    'For Speaker Deck, PufuLens reads the public Transcript in slide order. If it contains too little text, PufuLens checks for a public PDF linked on the page.',
  'manual.stock_short_retrieved_text':
    'If a fetch fails after finding some text, you can read it under Retrieved text in the stock details.',
  'stock.detail_title': 'Stock details',
  'stock.detail_description': 'Reflect on this stock and connect it to questions and insights.',
  'stock.back': 'Back to previous page',
  'stock.edit_content': 'Edit text',
  'stock.content_saved': 'Text saved.',
  'manual.stock_detail_navigation':
    'Select a stock card to open its detail page. Use Back to previous page to return to the list or question. You can also open the detail URL directly or reload it.',
  'manual.stock_images_heading': 'Attach and view images',
  'manual.stock_edit_heading': 'Organize and edit stocks',
  'manual.stock_edit_content':
    'To change a text stock, open Entered text in its details, choose Edit text, then Save. Your edits apply to the stock you opened. In a public project, the updated summary or verbatim text also appears on the public page.',
  'manual.project_lists_heading': 'Exclude a project from library lists',
  'manual.stock_delete_heading': 'Delete a stock or project',
  'ui.user_manual.open_save_article_and_choose_url_or_text':
    'Create a project first if you do not have one yet. Open Save article and choose URL or Text.',
  'ui.user_manual.choose_the_destination_project_enter_a_post_url_or':
    'Choose the destination project, enter a post URL or article text, and press Save stock.',
  'ui.user_manual.open_the_added_card_to_view_its_summary_key':
    'Open the saved card to see the summary, key points, and questions. Short texts appear as written, and URLs in the text are clickable.',
  'ui.user_manual.to_add_a_note_or_a_title_for_text':
    'To add a note or a title for text while saving, open Details.',
  'ui.user_manual.you_can_save_publicly_accessible_pdf_urls_pdfs_with':
    'You can save publicly accessible PDF URLs. PDFs with text are read and summarized. If retrieval fails, such as for image-only scans or password-protected PDFs, supply the text in the details screen and retry.',
  'ui.user_manual.star_articles_you_want_to_revisit_use_note_destination':
    'Star articles you want to revisit. Use Note & destination to change notes or where an article is saved.',
  'manual.stock_note_visibility':
    'AI can use what you write under Leave a short note for reflections and memory. You can read the note itself in your own account. In published projects, note changes may also update existing AI questions attached to the stock.',
  'ui.user_manual.when_creating_a_project_or_under_settings_advanced_settings':
    'When creating a project, or under Settings → Advanced settings, turn off Include in all stocks, questions & insights, and Pufu lists to exclude the project from library lists and counts. It is on by default. You can still view it by selecting the project; memory and publication settings stay the same.',
  'ui.user_manual.to_change_a_title_press_the_pencil_beside_it':
    'To change a title, press the pencil beside it in the details screen. Choose Save to confirm or Cancel to discard. In published projects, the changed title also appears on the public page.',
  'ui.user_manual.to_delete_a_stock_open_other_actions_at_the':
    'To delete a stock, open Other actions at the bottom of its details and select Delete this stock. Review the target and deletion scope in the confirmation dialog. The stock and its comments are deleted; related questions and Pufu remain. The same article saved in other projects also remains.',
  'ui.user_manual.to_delete_a_whole_project_open_project_deletion_at':
    'To delete a whole project, open Project deletion at the bottom of Settings. Data in the project is deleted and its public page becomes unavailable.',
  'manual.stock_x': 'To save X posts, configure the X API in the SNS tab under Integrations.',
  'manual.stock_youtube_playback':
    'Select a YouTube thumbnail or title, then play it under Video in the details. For channel links or videos that cannot play here, choose Open on YouTube.',
  'manual.stock_youtube_storage':
    'For YouTube, Pufu Lens saves the URL and your note. The initial title is YouTube, which you can edit using the pencil. Stocks with notes can contribute to reflections and memory.',
  'ui.user_manual.find_and_write_questions': 'Find and write questions',
  'manual.question_read_heading': 'Reflect on your stocks',
  'manual.question_write_heading': 'Write your own question or insight',
  'manual.question_edit_heading': 'Related stocks, notes, and destination',
  'manual.question_generation_heading': 'Manage automatic reflection questions',
  'manual.question_delete_heading': 'Delete a question or insight',
  'ui.user_manual.use_questions_insights_or_all_questions_insights_to_view':
    'AI-generated reflection questions appear automatically as cards in Questions & insights. AI uses stocks from the period and can draw on memory and Pufu from the same project.',
  'manual.reflection_answer':
    'New reflection cards show a perspective suggested by AI and what to check next. Open Evidence and open points to read the reasoning, find the referenced stocks, and see any memory entry used for comparison. Use the Pufu tab to find related Pufu and the Note tab to save your own observations. Reflection questions and their details are visible only in your account.',
  'ui.user_manual.use_add_question_or_insight_to_save_your_own':
    'Open Add question or insight. Choose a project, enter your text, and press the button of the same name to save.',
  'manual.question_edit_text':
    'To change the text, open the Content tab in the question details and select Edit next to the pencil icon. Revise the text and select Save changes.',
  'manual.question_link_stocks':
    'When adding a question, you can link multiple stocks from the same project. Linking is optional, and your selection stays in place when you change the search or page.',
  'manual.question_edit':
    'In the details, edit your note or related stocks under Note & destination, then choose Save changes. Uncheck a stock to unlink it.',
  'manual.question_note_visibility':
    'Notes on questions can be up to 2,000 characters. They stay out of public pages and AI memory.',
  'ui.user_manual.for_questions_you_added_yourself_unlink_the_stocks_and':
    'For questions you added yourself, unlink the stocks and save before changing the destination project on the same screen. Move AI-generated questions from their source article. Moves across projects are unavailable in cases such as multiple related stocks.',
  'ui.user_manual.to_stop_automatic_question_generation_turn_off_automatically_generate':
    'Under Advanced settings for the project, set Reflection frequency to Every week, Every two weeks, or Every month. The default is Every week. Pufu Lens adds a question if there are at least three eligible stocks since the last automatic question and the records support a specific question. New questions are added even while earlier questions are unanswered. To pause, turn off Automatically add reflection questions.',
  'ui.user_manual.to_delete_a_question_or_insight_open_other_actions':
    'To delete a question or insight, open Other actions at the bottom of its details and select Delete question or insight. For an automatically added reflection question, choose Remove from list. Related Pufu, phases and stocks remain.',
  'ui.user_manual.develop_solutions_with_pufu': 'Develop solutions with Pufu',
  'ui.user_manual.use_all_pufu_in_the_side_menu_or_the':
    "Use All Pufu in the side menu or the Pufu tab to list, open and edit saved Pufu. The library can be filtered by project; a project's own screen shows its Pufu. Queued, generating and failed items are also visible.",
  'ui.user_manual.use_the_star_button_in_a_list_or_details':
    'Use the star button in a list or details to add or remove a favorite. Select Favorites to show only starred Pufu; choose All to return to the full list.',
  'ui.user_manual.choose_add_pufu_in_the_pufu_list_and_select':
    'Choose Add Pufu in the Pufu list and select a destination project. To start from a question, open its Pufu tab and choose Explore this question or insight.',
  'ui.user_manual.write_your_desired_state_as_the_gaining_goal_optionally':
    'Choose up to one question or insight and one stock. Optionally enter a gaining goal to use unchanged, or leave it blank for AI to infer one. Add planning factors and planned measures if needed, then choose Create Pufu.',
  'ui.user_manual.press_the_pufu_image_to_enlarge_it_pinch_or':
    'Press the Pufu image to enlarge it. Pinch or use + and − to zoom, and drag to move.',
  'ui.user_manual.press_edit_at_the_image_s_lower_right_change':
    "Press Edit at the image's lower right. Change goals and measures in the editor and choose Save. From phase 1 onward, the speech-bubble icons also let you edit each item's comment.",
  'ui.user_manual.use_add_phase_to_move_to_the_next_stage':
    'Use Add phase to move to the next stage and record reflections or progress.',
  'ui.user_manual.choose_download_then_json_or_image_png_to_download':
    'Choose Download, then JSON or Image (PNG), to download the saved content of the displayed phase.',
  'ui.user_manual.when_the_editor_is_narrow_tap_or_drag_its':
    'When the editor is narrow, tap or drag its overview map to move around.',
  'ui.user_manual.open_edit_related_questions_insights_and_stocks_on_a':
    'Open Edit related questions, insights and stocks on a Pufu to see all selected items. Expand Filter Questions & insights to find a question or insight. Choosing a new item from the same project replaces the selection of that type with one item. Uncheck an item to unlink it. Choose Save relations to confirm. If you are editing the Pufu, save and close the editor first. A Pufu created from a question starts with that question linked.',
  'ui.user_manual.record_your_thinking_with_comments': 'Record your thinking with comments',
  'ui.user_manual.use_the_comments_tab_in_stock_or_question_details':
    "Use the Comments tab in stock or question details to record decisions and insights. For Pufu, use the comments below the displayed phase. Switching phases shows that phase's history.",
  'ui.user_manual.enter_text_and_choose_add_comment_comments_show_their':
    'Enter text and choose Add comment. Comments show their author and time in oldest-first order, with up to 2,000 characters each. Use Refresh for recent history and Load more for older entries.',
  'ui.user_manual.ai_integrations_such_as_chatgpt_connected_as_the_same':
    'AI integrations such as ChatGPT connected as the same user can read and append to the same history within their permitted operations and projects. Each comment identifies whether it came from you or an AI integration.',
  'ui.user_manual.this_is_a_private_record_excluded_from_public_pages':
    'This is a private record, excluded from public pages and AI memory. It is stored separately from comments on individual elements in the Pufu editor and does not carry over to the next phase. Deleting its stock, question, Pufu or project also deletes the related comments.',
  'ui.user_manual.review_interests_and_knowledge_in_memory':
    'Review interests and knowledge in memory',
  'ui.user_manual.as_article_summaries_accumulate_memory_collects_your_interest_patterns':
    "As article summaries accumulate, memory collects your interest patterns and knowledge from articles. A project's Memory covers that project; Your memory covers eligible projects together.",
  'ui.user_manual.use_source_articles_beside_a_knowledge_item_to_view':
    'Use Source articles beside a knowledge item to view the articles it came from.',
  'ui.user_manual.youtube_contributes_to_memory_only_when_you_write_a':
    'YouTube contributes to memory only when you write a note; only that note is used. Video content, captions and metadata are not used. Memory updates when notes are added, edited or removed, and does not update merely from saving a URL or viewing or playing a video.',
  'ui.user_manual.to_exclude_a_project_from_your_user_memory_turn':
    "To exclude a project from your user memory, turn off Update your memory when adding stocks during creation or under Settings → Advanced settings. It is on by default. Project memory still updates, but later user-memory updates also exclude that project's articles.",
  'ui.user_manual.public_search_indexing':
    'To help people discover a project through search, turn on Allow search engine indexing in Publication settings, save, and review the confirmation. It is off by default and also applies to later additions and edits. Public URLs remain accessible when indexing is off. Inclusion is not guaranteed, and search results or external copies may remain after permission is withdrawn. Making a project private also turns indexing permission off.',
  'ui.user_manual.open_settings_for_the_project_you_want_to_share':
    'Open Settings for the project you want to share.',
  'ui.user_manual.in_publication_settings_enable_publishing_enter_a_public_introduction':
    'In Publication settings, enable publishing, enter a public introduction and save.',
  'ui.user_manual.under_before_publishing_review_personal_or_private_information_copyright':
    'Under Before publishing, review personal or private information, copyright and other rights, and listing in the public project directory. Check every box and press OK to publish.',
  'ui.user_manual.share_the_displayed_public_url_the_project_is_also':
    'Share the displayed public URL. The project is also listed in the public project directory, where you can sort by publication date.',
  'ui.user_manual.public_pages_can_be_viewed_without_signing_in_and':
    'Public pages can be viewed without signing in and cannot be edited. Switch lists with the Stocks, Questions & insights, and Pufu tabs. Press the related stocks or questions & insights heading to expand or collapse it. Use ◀ and ▶ to switch phases, and press the image to enlarge the selected phase. Published information includes stock titles, URLs, summaries (or original bodies saved without summarizing), key points and topics, questions, and all phases and reflections of linked Pufu.',
  'ui.user_manual.memories_private_notes_comments_in_details_retrieved_article_text':
    'Memories, private notes, comments in details, article text retrieved for summarized stocks and internal project descriptions are not published. Original bodies saved without summarizing, Pufu text and its element comments are public, so review them first. Turn publishing off and save to disable access through the public URL too.',
  'ui.user_manual.use_other_apps': 'Use other apps',
  'ui.user_manual.iphone_share_menu': 'iPhone share menu: ',
  'ui.user_manual.create_a_token_under_shortcut_integration_then_configure_the':
    'Create a token in the Shortcuts tab under Integrations, then configure the destination URL and project shown in the instructions. Set up Receive from Share Sheet → Get URLs from Input → Get Contents of URL to save an open article from the share menu.',
  'ui.user_manual.find_a_project_id': 'Find a project ID: ',
  'ui.user_manual.if_an_integration_needs_a_project_id_open_that':
    "If an integration needs a project ID, open that project's Settings and press the copy icon beside its ID.",
  'ui.user_manual.connect_chatgpt_and_other_apps': 'Connect ChatGPT and other apps: ',
  'ui.user_manual.register_the_url_under_integrations_mcp_integration_in_the':
    'Register the URL from the MCP tab under Integrations in the destination app. After signing in, select allowed operations and projects. Allow reading questions and Pufu to review saved Pufu in conversations and explore improvements. Allow adding questions to save a question together with its note from a conversation. Notes allow up to 2,000 characters and are excluded from public pages and AI memory.',
  'ui.user_manual.create_and_edit_pufu_in_chatgpt_and_other_apps':
    'Create and edit Pufu in ChatGPT and other apps: ',
  'ui.user_manual.allow_create_edit_pufu_in_your_mcp_connection_to':
    "Allow Create/edit Pufu in your MCP connection to save ideas from conversations to a project and edit saved content. Reconnect existing integrations to grant the additional operations. MCP can link up to 100 questions and 100 stocks in the same project. Linking a question is optional; you can later link or unlink questions in the same project. Pufu created without a question can also be opened from the Pufu list. Public pages show Pufu linked to questions. Ask to save as the next phase to append a phase without changing the previous one. Optionally record what prompted the change in the new phase's comments. Ask the connected AI for the writing guidelines to learn the meanings of gaining goals, win conditions and other elements. Retrieving guidelines does not change saved Pufu.",
  'ui.user_manual.find_related_stocks_with_mcp': 'Find related stocks with MCP: ',
  'ui.user_manual.search_uses_keywords_by_default_to_also_find_similar':
    'Search uses keywords by default. To also find similar meanings, ask the destination app to use hybrid search. This requires administrator search configuration and a ready index. It falls back to keyword search while preparing, at usage limits or during connection failures; check which mode was actually used. Article bodies are not searched, except for bodies adopted without summarizing.',
  'ui.user_manual.view_pufu_in_chatgpt_and_other_apps': 'View Pufu in ChatGPT and other apps: ',
  'ui.user_manual.choose_a_pufu_from_the_list_or_question_details':
    "Choose a Pufu from the list or question details and request its JSON or image. You can choose among multiple Pufu. Ask to display the Pufu to use an inline viewer with zoom, pan and PNG saving in supported apps. Choose Fetch again if display fails. If the viewer is unavailable, request an image or external link. Images are generated on request from the selected Pufu's latest phase. Anyone with the link can view it for one hour; fetch again after expiration or after the Pufu is changed or deleted. If links are unavailable, request a saved PNG file. Access is limited to projects the signed-in user allowed for reading.",
  'ui.user_manual.disconnect': 'Disconnect: ',
  'ui.user_manual.disconnect_a_service_under_integrations_connected_services_open_x':
    'Disconnect a service under Integrations → MCP → Connected services. Open X credential deletion in the SNS tab to remove X credentials. Saved articles remain after removal.',
  'ui.user_manual.open_profile_from_the_side_menu':
    'Select your avatar or name at the bottom of the sidebar to open Profile.',
  'ui.user_manual.open_how_do_i_delete_my_account_to_show':
    'Open How do I delete my account? to show the deletion section.',
  'ui.user_manual.press_delete_account_and_review_the_data_to_be':
    'Press Delete account and review the data to be removed.',
  'ui.user_manual.confirm_with_delete_all_data_and_account':
    'Confirm with Delete all data and account.',
  'ui.user_manual.registered_data_and_saved_article_bodies_are_deleted_and':
    'Registered data and saved article bodies are deleted and cannot be recovered. Published projects become unavailable, all devices are signed out and integrations are disabled. A message is shown if background cleanup is still in progress. Your Google account itself is not deleted.',
  'ui.user_manual.troubleshooting': 'Troubleshooting',
  'ui.user_manual.article_retrieval_failed': 'Article retrieval failed',
  'manual.help_retry_retrieval': 'Open the stock details and use Retry retrieval under Summary.',
  'manual.help_paste_text': 'You can also paste the article text and retry.',
  'manual.help_pdf_limits': 'PDFs must be within 10 MB and 100 pages.',
  'manual.help_access_settings':
    'If the site disallows crawling in robots.txt, the URL is saved without the article text. Check any access restrictions and integration settings shown on screen.',
  'manual.help_youtube_retrieval':
    'YouTube uses an embedded player and does not support article-retrieval retries.',
  'manual.help_youtube_playback': 'If playback fails, use Open on YouTube.',
  'ui.user_manual.a_summary_or_pufu_has_not_appeared_yet': 'A summary or Pufu has not appeared yet',
  'manual.help_processing':
    'Processing after a save can take time. Check the processing status and wait a little.',
  'manual.help_retry_processing':
    'If a failure appears, follow the on-screen instructions to retry.',
  'ui.user_manual.user_manual_pufu_lens': 'User manual | Pufu Lens',
  'ui.user_manual.back_to_home': 'Back to home',
  'ui.user_manual.a_basic_guide_to_collecting_articles_developing_questions_and':
    'A basic guide to collecting articles, developing questions and connecting them to your next idea.',
  'ui.user_manual.start_here': 'Start here',
  'ui.user_manual.and': ' and ',
  'ui.user_manual.review_both_documents_check_both_consent_boxes_and_press':
    ', then check both consent boxes and press OK. Until registration is complete, the registration screen appears on later sign-ins too.',
  'ui.user_manual.save_interesting_article_urls_or_your_own_text_as':
    'Save interesting article URLs or your own text as stocks.',
  'ui.user_manual.choose_a_question_and_explore_solutions_with_pufu':
    'Choose a question and explore solutions with Pufu.',
  'ui.user_manual.manual_contents': 'Manual contents',
  'ui.user_manual.back_to_top': 'Back to top',
  'ui.xintegration.could_not_load_x_integration_status': 'Could not load X integration status.',
  'ui.xintegration.register_an_official_x_api_bearer_token_to_retrieve':
    'Register an official X API Bearer Token to retrieve text from post URLs. API subscriptions, viewing permissions and fees follow your X settings.',
  'ui.xintegration.credentials_are_encrypted_on_the_server_and_used_only':
    'Credentials are encrypted on the server and used only to authenticate with the official X API. The registered value is never displayed or provided to MCP or other users.',
  'ui.xintegration.registered_credentials_are_checked_when_retrieving_a_post':
    'Registered (credentials are checked when retrieving a post)',
  'ui.xintegration.not_registered': 'Not registered',
  'ui.xintegration.loading': 'Loading…',
  'ui.xintegration.the_administrator_must_configure_an_encryption_key':
    'The administrator must configure an encryption key.',
  'ui.xintegration.x_credentials_saved': 'X credentials saved.',
  'ui.xintegration.could_not_save_check_the_token_format_and_integration':
    'Could not save. Check the token format and integration settings.',
  'ui.xintegration.enter_only_to_change': 'Enter only to change',
  'ui.xintegration.enter_bearer_token': 'Enter Bearer Token',
  'ui.xintegration.processing': 'Processing…',
  'ui.xintegration.update': 'Update',
  'ui.xintegration.register': 'Register',
  'ui.xintegration.x_credential_deletion': 'X credential deletion',
  'ui.xintegration.delete_x_credentials': 'Delete X credentials',
  'ui.xintegration.delete_x_credentials_2': 'Delete X credentials?',
  'ui.xintegration.x_credentials_deleted': 'X credentials deleted.',
  'ui.xintegration.delete_the_registered_x_api_credentials_to_retrieve_new':
    'Delete the registered X API credentials. To retrieve new X posts, register credentials again.',
  'ui.xintegration.previously_saved_articles_remain': 'Previously saved articles remain.',
  'ui.you_tube_player.this_url_cannot_be_embedded_please_open_it_on':
    'This URL cannot be embedded. Please open it on YouTube.',
  'ui.you_tube_player.youtube_video_player': 'YouTube video player',
  'ui.you_tube_player.if_playback_fails_open_the_video_on_youtube':
    'If playback fails, open the video on YouTube.',
  'ui.you_tube_thumbnail.cannot_display_thumbnail_open_details':
    'Cannot display thumbnail. Open details',
  'ui.api.the_operation_failed': 'The operation failed.',
  'ui.api.retry_around_value': ' Retry around: {{value0}}',
  'ui.pufu-download.could_not_load_the_image_font_please_try_again':
    'Could not load the image font. Please try again.',
  'manual.language_heading': 'Display language',
  'manual.language.start':
    'Sign in with Google on the home page and select your Google account. On your first visit, choose a nickname and language. Review the ',
  'manual.language.profile':
    'Add a project from the side menu. Select your avatar or name at the bottom of the sidebar to open Profile. Change your nickname and language, then choose Save.',
  'manual.language.future':
    "You can choose a language before signing in. The app and public project pages use your account setting after sign-in. The manual follows this browser's language choice. Changes apply to future summaries, questions, memories and Pufu; saved text and Pufu are not translated or changed.",
  'error.the_ai_output_format_is_invalid': 'The AI output format is invalid.',
  'error.the_ai_output_format_is_invalid_please_retry':
    'The AI output format is invalid. Please retry.',
  'error.workers_ai_is_not_configured_ask_the_administrator_to_configure':
    'Workers AI is not configured. Ask the administrator to configure the Cloudflare AI binding.',
  'error.send_the_request_as_json': 'Send the request as JSON.',
  'error.check_your_input_the_length_or_format_is_incorrect':
    'Check your input. The length or format is incorrect.',
  'error.project_not_found': 'Project not found.',
  'error.complete_nickname_registration_and_consent_to_the_terms_of_service':
    'Complete nickname registration and consent to the Terms of Service and Privacy Policy.',
  'error.this_token_does_not_have_permission_for_this_operation':
    'This token does not have permission for this operation.',
  'error.check_the_comment_target_and_phase_number': 'Check the comment target and phase number.',
  'error.sign_in_is_required': 'Sign-in is required.',
  'error.you_can_create_up_to_50_projects': 'You can create up to 50 projects.',
  'error.check_the_limit_sort_order_display_format_and_search_mode':
    'Check the limit, sort order, display format and search mode.',
  'error.this_differs_from_the_token_s_destination_project':
    "This differs from the token's destination project.",
  'error.use_up_to_128_letters_numbers_hyphens_or_underscores_for':
    'Use up to 128 letters, numbers, hyphens or underscores for Idempotency-Key.',
  'error.different_content_was_sent_with_the_same_idempotency_key':
    'Different content was sent with the same Idempotency-Key.',
  'error.this_saved_item_has_been_deleted_use_a_new_idempotency':
    'This saved item has been deleted. Use a new Idempotency-Key.',
  'error.create_a_destination_project': 'Create a destination project.',
  'error.the_source_article_has_been_deleted_or_cannot_be_found':
    'The source article has been deleted or cannot be found.',
  'error.article_not_found': 'Article not found.',
  'error.question_or_insight_not_found': 'Question or insight not found.',
  'error.pufu_not_found': 'Pufu not found.',
  'error.change_the_destination_of_an_article_linked_question_or_insight':
    'Change the destination of an article-linked question or insight from its source article.',
  'error.remove_stock_relations_before_changing_the_destination':
    'Remove stock relations before changing the destination.',
  'error.the_question_or_insight_s_destination_changed_reload_and_try':
    "The question or insight's destination changed. Reload and try again.",
  'error.wait_for_pufu_generation_to_finish_before_saving':
    'Wait for Pufu generation to finish before saving.',
  'error.add_a_phase_from_the_latest_phase': 'Add a phase from the latest phase.',
  'error.phase_not_found': 'Phase not found.',
  'error.updated_in_another_screen_save_your_edits_as_json_then':
    'Updated in another screen. Save your edits as JSON, then reopen it.',
  'error.updated_in_another_screen_please_reload': 'Updated in another screen. Please reload.',
  'error.only_pufu_with_failed_generation_can_be_retried':
    'Only Pufu with failed generation can be retried.',
  'error.different_questions_or_insights_were_sent_with_the_same_request':
    'Different questions or insights were sent with the same request ID.',
  'error.a_stock_to_link_could_not_be_found': 'A stock to link could not be found.',
  'error.the_stock_and_project_do_not_match': 'The stock and project do not match.',
  'error.only_text_stock_content_can_be_edited': 'You can edit the body of text stocks only.',
  'error.edit_text_stock_from_details': 'Edit the text from the stock details page.',
  'error.stock_content_changed': 'The text has been updated. Copy your edits before reloading.',
  'error.only_questions_or_insights_with_failed_generation_can_be_retried':
    'Only questions or insights with failed generation can be retried.',
  'error.complete_article_retrieval_and_summarization_first':
    'Complete article retrieval and summarization first.',
  'error.the_destination_already_has_the_same_article':
    'The destination already has the same article.',
  'error.enter_between_1_and_20_000_characters_of_replacement_text':
    'Enter between 1 and 20,000 characters of replacement text.',
  'error.only_articles_with_failed_retrieval_can_be_retried':
    'Only articles with failed retrieval can be retried.',
  'error.the_request_id_format_is_invalid': 'The request ID format is invalid.',
  'error.different_destinations_or_update_methods_were_sent_with_the_same':
    'Different destinations or update methods were sent with the same request ID.',
  'error.up_to_20_tokens_can_be_active_revoke_unused_tokens':
    'Up to 20 tokens can be active. Revoke unused tokens.',
  'error.check_the_request': 'Check the request.',
  'error.google_authentication_must_be_configured_consult_the_setup_instructions_in':
    'Google authentication must be configured. Consult the setup instructions in the README.',
  'error.perform_this_operation_from_the_app': 'Perform this operation from the app.',
  'error.check_the_bearer_token': 'Check the Bearer token.',
  'error.the_token_is_invalid_revoked_or_expired': 'The token is invalid, revoked or expired.',
  'error.comment_target_not_found': 'Comment target not found.',
  'error.different_comments_were_sent_with_the_same_request_id':
    'Different comments were sent with the same request ID.',
  'error.could_not_retrieve_the_article_text_configure_javascript_enabled_browser':
    'Could not retrieve the article text. Configure JavaScript-enabled Browser Run or try another public URL.',
  'error.could_not_retrieve_public_article_text': 'Could not retrieve public article text.',
  'error.article_crawling_disallowed':
    'The site disallows crawling in robots.txt, so the article text could not be retrieved.',
  'error.article_robots_unavailable':
    'Article retrieval was skipped because robots.txt could not be checked.',
  'error.the_page_is_too_large_2_mb_maximum': 'The page is too large (2 MB maximum).',
  'error.the_page_is_too_large_3_mb_maximum': 'The page is too large (3 MB maximum).',
  'error.too_many_redirects_or_an_invalid_destination':
    'Too many redirects or an invalid destination.',
  'error.could_not_complete_the_redirect': 'Could not complete the redirect.',
  'error.user_authentication_is_required_to_retrieve_x_posts':
    'User authentication is required to retrieve X posts.',
  'error.currently_html_text_and_pdf_articles_are_supported':
    'Currently HTML, text and PDF articles are supported.',
  'error.could_not_retrieve_enough_article_text_the_page_may_require':
    'Could not retrieve enough article text. The page may require sign-in or restrict access.',
  'error.speaker_deck_text_insufficient':
    'Could not retrieve enough slide text from Speaker Deck. Supply the text and retry.',
  'error.public_pdf_unavailable': 'Could not retrieve the public PDF. Supply the text and retry.',
  'error.the_article_text_is_too_long_120_000_characters_maximum':
    'The article text is too long (120,000 characters maximum). The URL has been saved.',
  'error.ai_processing_stopped_after_waiting_30_minutes_from_acceptance_please':
    'AI processing stopped after waiting 30 minutes from acceptance. Please retry.',
  'error.reconnect_using_the_account_that_opened_the_authorization_screen':
    'Reconnect using the account that opened the authorization screen.',
  'error.a_deleted_account_cannot_connect_integrations':
    'A deleted account cannot connect integrations.',
  'error.access_to_this_project_is_not_permitted': 'Access to this project is not permitted.',
  'error.the_requested_data_was_not_found': 'The requested data was not found.',
  'error.check_the_url_or_text_input': 'Check the URL or text input.',
  'error.an_optional_note_accompanying_the_question_or_insight_empty_when':
    'An optional note accompanying the question or insight. Empty when omitted.',
  'error.the_pdf_is_too_large_10_mb_maximum': 'The PDF is too large (10 MB maximum).',
  'error.pdf_processing_timed_out_supply_the_article_text_and_retry':
    'PDF processing timed out. Supply the article text and retry.',
  'error.could_not_read_the_pdf': 'Could not read the PDF.',
  'error.could_not_load_the_pdf_s_character_map': "Could not load the PDF's character map.",
  'error.the_pdf_has_too_many_pages_100_maximum': 'The PDF has too many pages (100 maximum).',
  'error.could_not_retrieve_enough_text_from_the_pdf_image_only':
    'Could not retrieve enough text from the PDF. Image-only PDFs are not supported. Supply the text and retry.',
  'error.could_not_read_the_pdf_check_for_corruption_or_password':
    'Could not read the PDF. Check for corruption or password protection, or supply the text and retry.',
  'error.the_public_page_was_not_found': 'The public page was not found.',
  'error.check_the_publication_settings': 'Check the publication settings.',
  'error.check_the_view_count_period': 'Check the reporting period for view counts.',
  'error.different_content_was_sent_with_the_same_request_id':
    'Different content was sent with the same request ID.',
  'error.wait_for_question_or_insight_generation_to_finish_before_creating':
    'Wait for question or insight generation to finish before creating Pufu.',
  'error.the_destination_changed_reopen_and_try_again':
    'The destination changed. Reopen and try again.',
  'error.the_pufu_has_changed_fetch_it_again': 'The Pufu has changed. Fetch it again.',
  'error.could_not_confirm_the_pufu_status_fetch_it_again':
    'Could not confirm the Pufu status. Fetch it again.',
  'error.the_pufu_has_changed_or_been_deleted_fetch_it_again':
    'The Pufu has changed or been deleted. Fetch it again.',
  'error.the_image_link_is_invalid_expired_or_outdated':
    'The image link is invalid, expired or outdated.',
  'error.could_not_retrieve_the_image_wait_a_little_and_try':
    'Could not retrieve the image. Wait a little and try again.',
  'error.the_request_body_is_too_large': 'The request body is too large.',
  'error.different_phase_additions_were_sent_with_the_same_request_id':
    'Different phase additions were sent with the same request ID.',
  'error.fetch_the_latest_completed_pufu_and_its_revision_before_adding':
    'Fetch the latest completed Pufu and its revision before adding a phase.',
  'error.the_pufu_exceeds_the_storage_limit_256_kib':
    'The Pufu exceeds the storage limit (256 KiB).',
  'error.cannot_add_a_phase_because_the_saved_pufu_format_is':
    'Cannot add a phase because the saved Pufu format is invalid.',
  'error.updated_in_another_screen_fetch_the_latest_pufu':
    'Updated in another screen. Fetch the latest Pufu.',
  'error.specify_pufu_id_or_question_id': 'Specify pufu_id or question_id.',
  'error.pufu_creation_is_not_complete_check_its_processing_status_in':
    'Pufu creation is not complete. Check its processing status in the question or insight details.',
  'error.the_pufu_exceeds_the_retrieval_limit_256_kib':
    'The Pufu exceeds the retrieval limit (256 KiB).',
  'error.cannot_retrieve_the_saved_pufu_because_its_format_is_invalid':
    'Cannot retrieve the saved Pufu because its format is invalid.',
  'error.static_assets_for_image_generation_are_not_configured':
    'Static assets for image generation are not configured.',
  'error.could_not_load_the_image_font': 'Could not load the image font.',
  'error.could_not_start_the_image_generation_module':
    'Could not start the image generation module.',
  'error.different_pufu_were_sent_with_the_same_request_id':
    'Different Pufu were sent with the same request ID.',
  'error.the_question_or_insight_to_link_was_not_found':
    'The question or insight to link was not found.',
  'error.the_destination_changed_fetch_it_again': 'The destination changed. Fetch it again.',
  'error.workers_ai_is_not_configured': 'Workers AI is not configured.',
  'error.a_question_insight_or_stock_to_link_could_not_be':
    'A question, insight or stock to link could not be found.',
  'error.question_id_and_question_ids_cannot_both_be_specified':
    'question_id and question_ids cannot both be specified.',
  'error.enter_a_valid_article_url': 'Enter a valid article URL.',
  'error.specify_a_publicly_accessible_http_s_article_url':
    'Specify a publicly accessible HTTP(S) article URL.',
  'error.could_not_verify_the_url_destination': 'Could not verify the URL destination.',
  'error.access_outside_public_networks_is_not_allowed':
    'Access outside public networks is not allowed.',
  'error.could_not_confirm_the_ai_response_processing_stopped_to_avoid':
    'Could not confirm the AI response. Processing stopped to avoid duplicate generation. Please retry.',
  'error.the_ai_retry_limit_has_been_reached': 'The AI retry limit has been reached.',
  'error.saved_text_content_was_not_found': 'Saved text content was not found.',
  'error.saved_article_text_was_not_found': 'Saved article text was not found.',
  'error.article_processing_failed_please_retry': 'Article processing failed. Please retry.',
  'error.the_administrator_must_configure_the_integration_encryption_key':
    'The administrator must configure the integration encryption key.',
  'error.register_an_x_bearer_token_in_integrations_or_paste_the':
    'Register an X Bearer Token in Integrations, or paste the post text instead.',
  'error.could_not_read_x_credentials_check_the_integration_settings':
    'Could not read X credentials. Check the integration settings.',
  'error.could_not_retrieve_the_x_post_try_later_or_paste':
    'Could not retrieve the X post. Try later or paste the post text instead.',
  'error.specify_a_phase_number_for_pufu_only_not_for_stocks':
    'Specify a phase number for Pufu only, not for stocks, questions or insights.',
  'error.enter_a_url': 'Enter a URL.',
  'error.enter_the_article_text': 'Enter the article text.',
  'error.keep_the_article_text_within_20_000_characters':
    'Keep the article text within 20,000 characters.',
  'error.enter_a_question_or_insight': 'Enter a question or insight.',
  'error.keep_the_question_or_insight_within_500_characters':
    'Keep the question or insight within 500 characters.',
  'error.select_a_project': 'Select a project.',
  'error.keep_the_note_within_2_000_characters': 'Keep the note within 2,000 characters.',
  'error.stock_id_and_stock_ids_cannot_both_be_specified':
    'stock_id and stock_ids cannot both be specified.',
  'error.summarize_each_key_point_concisely_in_1_3_sentences_around':
    'Summarize each key point concisely in 1–3 sentences, around 80–120 Japanese characters overall.',
  'error.enter_a_name': 'Enter a name.',
  'error.keep_the_name_within_80_characters': 'Keep the name within 80 characters.',
  'error.keep_the_bio_within_1_000_characters': 'Keep the bio within 1,000 characters.',
  'error.enter_a_task': 'Enter a task.',
  'error.keep_the_task_within_1_000_characters': 'Keep the task within 1,000 characters.',
  'error.keep_additional_context_within_4_000_characters':
    'Keep additional context within 4,000 characters.',
  'error.not_found': 'Not found.',
  'error.this_item_is_linked_to_multiple_items_remove_the_relations':
    'This item is linked to multiple items. Remove the relations before moving it.',
  'error.you_have_reached_the_save_limit_of_200_items_in':
    'You have reached the save limit of 200 items in 24 hours. Deleting stocks does not reduce usage.',
  'error.the_ai_usage_or_concurrency_limit_has_been_reached_wait':
    'The AI usage or concurrency limit has been reached. Wait for current processing to finish or try again after the retry time.',
  'error.the_operation_failed_wait_a_little_and_try_again':
    'The operation failed. Wait a little and try again.',
  'error.youtube_metadata_and_captions_are_not_retrieved_your_note_is':
    'YouTube metadata and captions are not retrieved. Your note is used in memory updates.',
  'site.title': 'Pufu Lens — Save insights. Grow them with AI. Take your next step.',
  'site.description':
    'Things you research, questions that pop up, things you want to try. PufuLens is a place where you and AI keep thinking together. Start with stocks, questions, insights, or Pufu and find your next step.',
  'consent.prefix': 'I agree to the ',
  'consent.suffix': '',
  'phase.number': 'Phase {{number}}',
  'count.items': '{{count}} items',
  'pagination.page': 'Page {{page}}',
  'pagination.page_total': 'Page {{page}} of {{total}}',
  'relation.related': 'Related {{label}}',
  'relation.search': 'Search {{label}}',
  'relation.filter_candidates': 'Filter {{label}}',
  'relation.page_selected': 'All items on this page are selected.',
  'error.unknown':
    'The operation could not be completed. Please try again or check the integration settings.',
  'error.the_generation_language_changed_rebuild_memory_from_all_articles':
    'The generation language changed. Rebuild memory from all articles.',
  'error.the_previous_memory_has_no_coverage_history_rebuild_it_from':
    'The previous memory has no coverage history. Rebuild it from all articles.',
  'error.a_full_memory_rebuild_has_been_requested': 'A full memory rebuild has been requested.',
  'error.your_bio_or_project_information_changed_rebuild_memory_from_all':
    'Your bio or project information changed. Rebuild memory from all articles.',
  'error.an_included_article_was_deleted_moved_or_changed_rebuild_memory':
    'An included article was deleted, moved or changed. Rebuild memory from all articles.',
  'error.youtube_content_cannot_be_recorded_only_its_url_remains_in':
    'YouTube content cannot be recorded. Only its URL remains in stocks.',
  'boot.initial': 'Opening your knowledge shelf...',
  'stock_images.title': 'Images',
  'stock_images.carousel': 'carousel',
  'stock_images.previous': 'Previous image',
  'stock_images.next': 'Next image',
  'stock_images.load_error': 'Could not load the attached images.',
  'stock_images.partial_save':
    'The stock was saved, but some images could not be saved. Retry only the remaining images.',
  'stock_images.stock_saved': 'The stock has been saved.',
  'stock_images.finish_without_remaining': 'Finish without remaining images',
  'stock_images.retry_upload': 'Retry remaining images',
  'stock_images.request_id': 'Check the image request ID.',
  'stock_images.request_conflict':
    'The image is still uploading or a different image was sent with the same request ID.',
  'stock_images.hint':
    'Attach up to 5 PNG, JPEG, GIF or WebP images, each up to 5 MB. Images follow the destination project’s visibility and are public in public projects. They are excluded from AI summaries, questions and memory.',
  'stock_images.attach': 'Attach image',
  'stock_images.loading': 'Loading images…',
  'stock_images.processing': 'Saving or deleting image…',
  'stock_images.empty': 'No attached images.',
  'stock_images.retry': 'Reload',
  'stock_images.enlarge': 'Enlarge image: {{name}}',
  'stock_images.delete': 'Delete',
  'stock_images.delete_named': 'Delete image: {{name}}',
  'stock_images.confirm_delete': 'Delete “{{name}}”? This cannot be undone.',
  'stock_images.too_large': 'Each image must be within 5 MB.',
  'stock_images.invalid_type': 'Choose a PNG, JPEG, GIF or WebP image.',
  'stock_images.invalid_filename': 'Check the image filename.',
  'stock_images.limit_reached':
    'You can attach up to 5 images per stock. Also check that the stock still exists.',
  'manual.stock_images_add':
    'Choose Attach image on a new stock or open Images in a saved stock’s details. PNG, JPEG, GIF, and WebP are supported, up to 5 MB per image and 5 images per stock. If only an image fails to save, the stock is already saved. You can retry the remaining images.',
  'manual.stock_images_view':
    'Attached images appear below the summary in stock lists and details, including in public projects. Use the previous and next buttons, the arrow keys, or a horizontal swipe to switch between images. Select an image in the list to open the stock details. Select an image in the details to enlarge it, and use Close to return to the details. To remove one of your attachments, choose Delete in the Images tab.',
  'manual.stock_images_visibility':
    'Images in public projects are public. Turning publishing off disables their public URLs. Images stay out of AI summaries, questions, and memory. Deleting a stock, project, or account also deletes its attachments.',
  'manual.stock_images_mcp':
    'In MCP, allow the stocks:write permission, then use add_stock followed by add_stock_image.',
  'boot.waiting': 'Preparing your shelf is taking a little longer.\nPlease wait.',
};
