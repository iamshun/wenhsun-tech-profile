export const hero = {
  status: 'Available for Remote / Part-time / Consulting',
  name: 'Chuck Hsu',
  role: 'Remote Mobile & Integration Engineer',
  paragraph:
    '自 2010 年起專注於 iOS、Android、Flutter 與系統整合。擅長舊專案維護、API 串接、SIP/VoIP、BLE 軟硬整合與 AI 輔助開發流程。',
  primaryTags: ['iOS-first', 'Legacy App Rescue', 'Integration Engineering', 'Remote 6+ years'],
  profile: [
    ['Since', '2010'],
    ['Focus', 'iOS / Mobile / Flutter'],
    ['Remote', '6+ years'],
    ['Strength', 'Legacy + Integration'],
    ['Workflow', 'AI-assisted'],
  ],
};

export const experienceSnapshot = [
  { metric: '2010+', label: '開始投入手機端開發', detail: 'Objective-C、Swift 到跨平台整合' },
  { metric: '6+ years', label: '全遠端工作經驗', detail: '非同步協作、進度回報與自主交付' },
  { metric: 'iOS-first', label: 'Objective-C / Swift 長期實務', detail: '維護、重構、發布與產品迭代' },
  { metric: 'AI-assisted', label: 'AI CLI 工具融入日常開發', detail: '理解、重構、除錯、測試與文件整理' },
];

export const solveCards = {
  featured: [
    {
      title: 'Legacy App Rescue',
      body:
        '接手 Objective-C、Swift、Java、Kotlin 舊專案，協助修 Bug、補文件、整理架構、降低技術債，讓既有產品可以繼續穩定演進。',
      tags: ['Objective-C', 'Swift', 'Java', 'Kotlin', 'Refactoring'],
    },
    {
      title: 'Cross-platform Delivery',
      body:
        '使用 Flutter / Dart 支援 iOS、Android、Web、Windows，適合 MVP、內部工具、多平台產品與既有系統延伸。',
      tags: ['Flutter', 'Dart', 'iOS', 'Android', 'Web', 'Windows'],
    },
    {
      title: 'Integration Engineering',
      body:
        '串接 API、Bot、BLE 裝置、SIP/VoIP 通訊與後端服務，協助產品從單一 App 延伸成完整流程。',
      tags: ['API', 'Bot', 'BLE', 'SIP/VoIP', 'Backend'],
    },
  ],
  compact: [
    { title: 'API / Bot / Automation', body: 'Line Bot、Discord Bot、Webhook、通知與流程自動化。' },
    { title: 'SIP / VoIP Communication', body: 'SIP 訊令、RTP / SRTP、Jitter Buffer 與通話品質優化。' },
    { title: 'BLE Hardware Integration', body: '裝置搜尋、連線管理、資料收發與狀態同步。' },
  ],
};

export const skillsByDomain = [
  {
    id: 'mobile',
    label: 'Mobile',
    items: ['iOS', 'Objective-C', 'Swift', 'Xcode', 'CocoaPods', 'Android', 'Java', 'Kotlin', 'App maintenance', 'release flow', 'UI/UX'],
  },
  {
    id: 'cross-platform',
    label: 'Cross-platform',
    items: ['Flutter', 'Dart', 'iOS / Android / Web / Windows', 'multi-platform UI', 'state management'],
  },
  {
    id: 'backend-api',
    label: 'Backend/API',
    items: ['Python', 'Node.js', 'PHP', 'C#', 'REST API', 'Web API', 'Webhook', 'Line Bot', 'Discord Bot'],
  },
  {
    id: 'system-integration',
    label: 'System Integration',
    items: ['SIP / VoIP', 'IETF RFC 3261', 'RTP / SRTP', 'Jitter Buffer', 'BLE', 'Device connection', 'Data sync'],
  },
  {
    id: 'workflow',
    label: 'Workflow',
    items: ['Git', 'GitHub', 'Remote collaboration', 'Legacy maintenance', 'Refactoring', 'Documentation', 'Copilot CLI', 'Claude', 'Codex CLI', 'OpenClaw'],
  },
];

export const projectMap = {
  featured: {
    title: 'SIP / VoIP 網路電話',
    body:
      '從 SIP 訊令流程、RTP / SRTP、Jitter Buffer 調校，到網路電話 App UI/UX 與通話品質優化。',
    tags: ['RFC 3261', 'RTP', 'SRTP', 'Jitter Buffer', 'Call UX'],
  },
  items: [
    { title: 'BLE 藍牙裝置管理', body: '裝置搜尋、連線管理、資料收發與狀態同步。', tags: ['BLE', 'Device', 'Sync'] },
    { title: '健康管理與 HRV 分析', body: '健康資料、分析結果呈現與跨服務資料整合。', tags: ['Health', 'HRV', 'Mobile'] },
    { title: '語音助理與視訊面試', body: '語音互動、視訊流程、前後端 API 與體驗整合。', tags: ['Voice', 'Video', 'API'] },
    { title: '商城 / 電子錢包 / 無人商店', body: '支付、交易、會員、庫存與設備端流程整合。', tags: ['Commerce', 'Wallet', 'IoT'] },
    { title: 'Line Bot / Discord Bot / API', body: '預約、通知、自動化流程與第三方服務串接。', tags: ['Line Bot', 'Discord', 'Webhook'] },
    { title: 'Flutter 多平台應用', body: '同一套核心邏輯支援多平台產品、工具或展示服務。', tags: ['Flutter', 'Dart', 'Multi-platform'] },
  ],
};

export const aiWorkflow = {
  title: 'AI-assisted, human-reviewed.',
  description:
    '我已將 AI 輔助開發工具融入日常工作流程，但技術判斷、程式審查、測試驗證與品質把關仍由自己負責。',
  steps: [
    { title: 'Understand', body: '用 AI 協助閱讀舊專案、整理資料流與找出可疑區塊。' },
    { title: 'Draft', body: '產生初版實作、測試案例、文件或重構方向。' },
    { title: 'Review', body: '人工檢查架構、邏輯、安全性與維護性。' },
    { title: 'Deliver', body: '完成測試、文件整理與交付。' },
  ],
  tools: ['Copilot CLI', 'Claude', 'Codex CLI', 'OpenClaw'],
};

export const remoteCards = [
  { title: 'Async-friendly', body: '主動回報進度、同步阻礙、留下決策紀錄。' },
  { title: 'Self-managed', body: '能拆解任務、安排優先順序、穩定交付。' },
  { title: 'Flexible support', body: '適合全遠端、兼職、顧問式或階段性合作。' },
];

export const contactHighlights = ['全遠端合作', '兼職支援', '顧問式診斷', '階段性開發'];
