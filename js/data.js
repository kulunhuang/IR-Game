/**
 * 大學之道：IR 校務治理桌遊
 * 核心資料模組：獲勝目標、玩家圖示、16 格「學年度行事曆 × 重大校務議題」、每回合全體隨機事件、IR 知識圖鑑
 */

export const INITIAL_STATS = {
  students: 5000,   // 學生數（人）
  finance: 10000,   // 財務盈餘（萬元）
  ranking: 500      // 學校排名積分（分）
};

export const GOALS = [
  {
    id: 'students',
    name: '學生數第一',
    icon: '👨‍🎓',
    unit: '人',
    desc: '比拚各校在少子化浪潮下的招生吸引力與學生留存規模，最終「學生數」最高者獲勝！'
  },
  {
    id: 'finance',
    name: '財務盈餘第一',
    icon: '💰',
    unit: '萬元',
    desc: '比拚各校的財務健全、募款、產學與預算配置效率，最終「財務盈餘」最高者獲勝！'
  },
  {
    id: 'ranking',
    name: '學校排名第一',
    icon: '🏆',
    unit: '分',
    desc: '比拚各校的教學品質、師資研發與評鑑聲譽，最終「學校排名積分」最高者獲勝！'
  },
  {
    id: 'overall',
    name: '綜合治理總分',
    icon: '⚖️',
    unit: '分',
    desc: '三項指標綜合評比（相對於初始值的總成長率），考驗全方位均衡治理能力！'
  }
];

/**
 * 高辨識度玩家圖示與專屬顏色（取消複雜職業角色，純粹讓玩家一眼看清自己在地圖的位置）
 */
export const AVATARS = [
  { id: 'av1', icon: '🎓', color: '#2563eb', bg: '#dbeafe', label: '學院藍' },
  { id: 'av2', icon: '🦉', color: '#059669', bg: '#d1fae5', label: '智慧綠' },
  { id: 'av3', icon: '🦊', color: '#ea580c', bg: '#ffedd5', label: '活力橘' },
  { id: 'av4', icon: '🧭', color: '#7c3aed', bg: '#ede9fe', label: '領航紫' },
  { id: 'av5', icon: '🦁', color: '#dc2626', bg: '#fee2e2', label: '榮耀紅' },
  { id: 'av6', icon: '🐬', color: '#0891b2', bg: '#cffafe', label: '海洋青' },
  { id: 'av7', icon: '🦄', color: '#db2777', bg: '#fce7f3', label: '獨角獸粉' },
  { id: 'av8', icon: '🐉', color: '#b45309', bg: '#fef3c7', label: '金龍榮耀' },
  { id: 'av9', icon: '👑', color: '#6d28d9', bg: '#ede9fe', label: '皇家紫金' }
];

/**
 * 每回合全體隨機事件（對所有玩家的大學產生相同的 % 影響）
 */
export const GLOBAL_EVENTS = [
  {
    id: 'ge_low_birth',
    title: '📉 少子化生源海嘯來襲',
    desc: '年度大一新生總人數創歷史新低，各大學全面面臨招生與學雜費收入壓力。',
    pct: { students: -8, finance: -5, ranking: 0 },
    irNote: '【大環境洞察】少子化是不可逆的外部衝擊，唯有透過 IR 提早進行生源結構分析與財務壓力測試，才能降低衝擊。'
  },
  {
    id: 'ge_sprout_boost',
    title: '🏛️ 教育部高教深耕補助加碼',
    desc: '政府宣布加碼補助教學創新與弱勢學生協助方案，各校資源與教學能量同步受惠。',
    pct: { students: 0, finance: 10, ranking: 5 },
    irNote: '【大環境洞察】政府競爭型計畫補助能緩解短期財務壓力，但長期仍須建立自身特色與數據佐證能力。'
  },
  {
    id: 'ge_inflation',
    title: '💸 通膨升溫與學雜費凍漲',
    desc: '水電、人事與設備維護成本全面上漲，但學雜費受政策限制無法調漲，各校營運支出吃緊。',
    pct: { students: 0, finance: -10, ranking: 0 },
    irNote: '【大環境洞察】在學雜費凍漲環境下，校務治理更需依賴成本效益分析與多元財源（產學、募款）來維持永續。'
  },
  {
    id: 'ge_ai_boom',
    title: '🤖 AI 產業搶才與產學熱潮',
    desc: '科技業擴大與大學合作培育 AI 人才，帶動高等教育就學意願與學術影響力。',
    pct: { students: 5, finance: 4, ranking: 8 },
    irNote: '【大環境洞察】掌握產業趨勢並快速回應課程需求，能同時拉升學校聲譽與招生表現。'
  },
  {
    id: 'ge_intl_students',
    title: '🌏 國際生與新南向招生政策鬆綁',
    desc: '政府放寬外籍生來台就學與實習規範，各校迎來新一波境外生源機會。',
    pct: { students: 8, finance: 5, ranking: 0 },
    irNote: '【大環境洞察】開拓境外生源能有效補充本國生源缺口，但也需同步規劃跨文化學習輔導機制。'
  },
  {
    id: 'ge_media_scrutiny',
    title: '📰 媒體揭露大學退場與註冊率榜單',
    desc: '媒體大篇幅報導高教經營危機，家長與考生對選校更加謹慎保守。',
    pct: { students: -6, finance: 0, ranking: -4 },
    irNote: '【大環境洞察】在資訊高度透明時代，主動透過校務資訊公開平台展現辦學實績，比被動公關更有效。'
  },
  {
    id: 'ge_esg_fund',
    title: '🌱 企業 ESG 捐資興學風潮',
    desc: '上市櫃企業積極投入教育永續與 USR 合作，大學募款與社會形象雙雙提升。',
    pct: { students: 3, finance: 8, ranking: 4 },
    irNote: '【大環境洞察】將大學治理與 ESG／SDGs 連結，已成為現代大學拓展校務基金與品牌聲譽的新路徑。'
  },
  {
    id: 'ge_cyber_alert',
    title: '🔒 教育部加強資安與個資稽核',
    desc: '高教界傳出多起個資外洩事件，主管機關要求全面升級資安防護與系統稽核。',
    pct: { students: 0, finance: -6, ranking: 3 },
    irNote: '【大環境洞察】資料治理與資安合規雖增加短期成本，卻是推動校務研究 (IR) 不可或缺的信任基石。'
  },
  {
    id: 'ge_bilingual_grant',
    title: '🗣️ 雙語大學與 EMI 全英語授課補助',
    desc: '政府推動雙語國家計畫，補助各大學建置 EMI 課程與國際交流能量。',
    pct: { students: 4, finance: 7, ranking: 6 },
    irNote: '【大環境洞察】雙語與國際化能提升學校排名與境外吸引力，但須搭配 IR 追蹤學生實際學習吸收度。'
  },
  {
    id: 'ge_campus_retrofit',
    title: '🏗️ 校舍老舊耐震補強與淨零碳排規範',
    desc: '法規要求各大專校院限期完成老舊建築耐震補強與溫室氣體盤查，資本支出大增。',
    pct: { students: 0, finance: -9, ranking: 2 },
    irNote: '【大環境洞察】校園安全與淨零轉型屬不可迴避的長期治理責任，預留校務基金能平滑資本支出衝擊。'
  },
  {
    id: 'ge_alumni_jubilee',
    title: '🎉 校友校慶感恩回饋募款熱潮',
    desc: '高教界掀起傑出校友回饋母校風氣，各校均獲得額外捐資與獎學金挹注。',
    pct: { students: 4, finance: 9, ranking: 3 },
    irNote: '【大環境洞察】長期經營校友關係與畢業生流向追蹤，不僅有助職涯輔導，更能轉化為珍貴校務資源。'
  },
  {
    id: 'ge_genai_disruption',
    title: '⚡ 生成式 AI 衝擊傳統評量與學術倫理',
    desc: '學生普遍使用 AI 撰寫報告，社會高度檢視各大學的教學創新與學術誠信規範。',
    pct: { students: 2, finance: -4, ranking: -5 },
    irNote: '【大環境洞察】面對科技典範轉移，校務治理須透過教師增能與評量制度革新化危機為轉機。'
  }
];

/**
 * 16 格「學年度行事曆 × 重大校務／IR 議題」環狀地圖
 * 每格皆有 3 個無標準答案、各有利弊（明確標示 % 影響）的治理選項！
 */
export const BOARD_TILES = [
  {
    id: 0,
    month: '9月',
    quadrant: '開學與生源',
    name: '新學年註冊與生源盤點',
    icon: '🚩',
    theme: 'start',
    issueDesc: '新學年度開學！透過 IR 盤點新生註冊率與生源結構後，你決定如何運用本學年的開局策略？',
    choices: [
      {
        label: 'A. 加碼新生入學獎學金搶優秀生源',
        prosCons: '大幅吸引新生與高分群，但直接消耗校務預算',
        pct: { students: 10, finance: -9, ranking: 6 },
        irNote: '獎學金能快速拉升報到率與入學素質，但 IR 實務上須追蹤「受獎生後續留存率」以評估投資報酬率。'
      },
      {
        label: 'B. 嚴守收支平衡、保留年度學雜費現金',
        prosCons: '穩健累積校務基金，但生源與排名成長有限',
        pct: { students: -2, finance: 10, ranking: -2 },
        irNote: '保守財務策略能提高抗風險能力，但在少子化競爭下可能錯失搶佔生源的先機。'
      },
      {
        label: 'C. 依 IR 生源熱點分析，精準補助重點科系',
        prosCons: '需投入分析與精準補助經費，但生源與排名穩健成長',
        pct: { students: 6, finance: -3, ranking: 5 },
        irNote: '循證資源配置（Evidence-based Allocation）是 IR 的核心精神：把有限預算花在最具轉換率的地方。'
      }
    ]
  },
  {
    id: 1,
    month: '10月',
    quadrant: '開學與生源',
    name: '大一休退學早期預警 (EWS)',
    icon: '🧭',
    theme: 'retention',
    issueDesc: '開學一個月，部分大一新生出現缺課與志趣不合跡象，你如何處理休退學風險？',
    choices: [
      {
        label: 'A. 建置 IR 早期預警系統＋精準課業輔導',
        prosCons: '顯著守住學生數與教學口碑，但建置與輔導人事費高',
        pct: { students: 9, finance: -8, ranking: 5 },
        irNote: '休退學預警模型 (EWS) 能在期中前鎖定高風險學生並提早介入，是提升留存率最有效的 IR 應用。'
      },
      {
        label: 'B. 僅交由各班導師依經驗自由關懷',
        prosCons: '幾乎不花額外經費，但高風險學生容易漏接流失',
        pct: { students: -6, finance: 5, ranking: -3 },
        irNote: '缺乏數據追蹤的輔導高度依賴個別導師心力，往往在學生遞出休學單時才發現問題。'
      },
      {
        label: 'C. 放寬轉系門檻並舉辦生涯探索工作坊',
        prosCons: '中等花費，有效降低志趣不合休學、微幅提升滿意度',
        pct: { students: 5, finance: -3, ranking: 2 },
        irNote: '透過 IR 分析休學原因常發現「志趣不合」居冠，彈性轉系制度是留才的重要結構解方。'
      }
    ]
  },
  {
    id: 2,
    month: '10月',
    quadrant: '開學與生源',
    name: '入學管道與選才策略',
    icon: '🎓',
    theme: 'enrollment',
    issueDesc: '校務會議討論明年繁星、申請入學與分科測驗名額配比，你的選才方針是？',
    choices: [
      {
        label: 'A. 提高審查門檻，鎖定頂尖學術潛力生',
        prosCons: '學校排名與學習表現明顯提升，但招生名額不易招滿',
        pct: { students: -6, finance: -3, ranking: 12 },
        irNote: '「重質不重量」可拉升學術聲譽，但需留意缺額率是否影響教育部核定名額與學雜費收入。'
      },
      {
        label: 'B. 放寬入學門檻並增設多元進修管道',
        prosCons: '學生數與學雜費收入大增，但生師比與排名承壓',
        pct: { students: 12, finance: 8, ranking: -8 },
        irNote: '擴張招生能快速改善財務現金流，但若未同步強化學習支持，容易拉低整體學習成效。'
      },
      {
        label: 'C. 用 IR 追蹤各管道入學後表現，動態微調名額',
        prosCons: '需投入數據追蹤與審查成本，穩健提升適性生源與口碑',
        pct: { students: 6, finance: -3, ranking: 5 },
        irNote: '「選才育才連結」透過分析各入學管道學生的大學成績與留存率，找出最適合本校的招生策略。'
      }
    ]
  },
  {
    id: 3,
    month: '11月',
    quadrant: '開學與生源',
    name: '教學評量與課程革新',
    icon: '📚',
    theme: 'teaching',
    issueDesc: '期中教學意見調查顯示傳統課程滿意度下滑，業界呼籲增加 AI 與跨領域實作課程。',
    choices: [
      {
        label: 'A. 重金補助教師開設 AI 與跨領域微學程',
        prosCons: '大幅提升學校排名與招生賣點，但短期經費支出高',
        pct: { students: 6, finance: -9, ranking: 11 },
        irNote: '課程結構創新是高教轉型的核心，能將教學評量數據轉化為實質的教學品質升級。'
      },
      {
        label: 'B. 維持既有課程結構，僅微調教學評量問卷',
        prosCons: '省下改革與設備經費，但學生吸引力與競爭力逐漸流失',
        pct: { students: -4, finance: 6, ranking: -5 },
        irNote: '只收問卷卻不推動課程改善，是校務品質保證最常見的「有檢核 (Check) 無改善 (Act)」斷鏈。'
      },
      {
        label: 'C. 🤝 主導「跨校大學聯盟」共同出資開放跨校選課',
        prosCons: '各校共同分攤建置費（他校也出錢），本校身為聯盟主導校獲最大排名與生源紅利！',
        pct: { students: 8, finance: -3, ranking: 9 },
        coopPct: { students: 3, finance: -3, ranking: 4 },
        irNote: '【大學聯盟共治】跨校聯盟採「經費共同分攤、資源共享」，主導校不僅省下獨立開發成本，更能取得領袖品牌紅利！'
      }
    ]
  },
  {
    id: 4,
    month: '12月',
    quadrant: '資源與治理',
    name: '校務資料倉儲與個資治理',
    icon: '🗄️',
    theme: 'ir',
    issueDesc: '教務、學務、總務各處室資料庫各自為政（資料孤島），報表數字經常對不攏！',
    choices: [
      {
        label: 'A. 投資建立統一校務資料倉儲與去識別化規範',
        prosCons: '大幅提升決策品質與評鑑排名，但初期建置費昂貴',
        pct: { students: 3, finance: -10, ranking: 11 },
        irNote: '打破資料孤島、建立單一事實來源 (SSOT) 與個資去識別化流程，是成熟校務研究的根基。'
      },
      {
        label: 'B. 暫緩系統整合，維持各處室人工 Excel 報表',
        prosCons: '省下 IT 採購費用，但決策容易失準、行政內耗',
        pct: { students: -3, finance: 6, ranking: -6 },
        irNote: '長期依賴人工報表不僅耗損人力，還容易因口徑不一致導致校務會議決策爭執。'
      },
      {
        label: 'C. 先制定跨處室資料字典，分階段小額整合',
        prosCons: '成本可控，穩步改善數據透明度與治理評價',
        pct: { students: 2, finance: -3, ranking: 5 },
        irNote: '資料治理不只買軟體，先統一「欄位定義與權限規範」往往是最具成本效益的第一步。'
      }
    ]
  },
  {
    id: 5,
    month: '12月',
    quadrant: '資源與治理',
    name: '生師比與師資聘任策略',
    icon: '👩‍🏫',
    theme: 'teaching',
    issueDesc: '系所生師比逼近法規警戒線，同時需要規劃明年度新聘教師員額。',
    choices: [
      {
        label: 'A. 重金挖角國際頂尖研究學者與講座教授',
        prosCons: '論文與學校排名大幅飆升，但薪資與實驗室極度燒錢',
        pct: { students: 2, finance: -12, ranking: 14 },
        irNote: '頂尖學者能迅速拉高研究能量與國際排名，但須評估其對大學部教學與整體財務的邊際效益。'
      },
      {
        label: 'B. 增聘實務型專任教師，優化大學部生師比',
        prosCons: '教學品質與學生留存穩健上升，財務壓力中等',
        pct: { students: 7, finance: -6, ranking: 6 },
        irNote: '合理生師比直接影響學生學習互動品質，也是教育部校務評鑑與補助核定的重要紅線。'
      },
      {
        label: 'C. ⚔️ 銀彈挖角他校明星講座教授與研究團隊',
        prosCons: '本校排名大升並重創對手學術聲譽，但人事開銷極高',
        pct: { students: 2, finance: -11, ranking: 10 },
        attackPct: { ranking: -7 },
        irNote: '【師資搶才戰】跨校挖角頂尖學者會直接改寫各校研發能量消長，但需評估長期人事財務負擔。'
      }
    ]
  },
  {
    id: 6,
    month: '1月',
    quadrant: '資源與治理',
    name: '年度預算審議與分配',
    icon: '⚖️',
    theme: 'finance',
    issueDesc: '校務基金預算審議會登場，各學院爭相要求增加經費，但總預算有限！',
    choices: [
      {
        label: 'A. 依 IR 績效公式差異化分配（強者多得）',
        prosCons: '顯著提升財務效率與頂尖排名，但弱勢系所學生流失',
        pct: { students: -3, finance: 8, ranking: 9 },
        irNote: '績效導向預算 (Performance-based Budgeting) 能集中火力打造亮點，但需配套避免邊緣系所崩壞。'
      },
      {
        label: 'B. 各學院齊頭式平分預算，維持校內和諧',
        prosCons: '短期校內平穩保住基本盤，但缺乏亮點、財務成長慢',
        pct: { students: 4, finance: -4, ranking: -3 },
        irNote: '齊頭式分配最沒有政治阻力，卻往往讓學校在競爭激烈的環境中失去策略聚焦。'
      },
      {
        label: 'C. 提撥 20% 競爭型創新基金，其餘依基本生師數分配',
        prosCons: '提撥基金讓當期結餘略減，但有效帶動教學排名與生源',
        pct: { students: 4, finance: -3, ranking: 6 },
        irNote: '「基本維運＋競爭激勵」的雙軌預算治理，是現代大學平衡公平與效率的常見良方。'
      }
    ]
  },
  {
    id: 7,
    month: '2月',
    quadrant: '資源與治理',
    name: '產學合作與校友募款',
    icon: '🤝',
    theme: 'finance',
    issueDesc: '寒假期間是拓展外部財源的黃金時機，董事會期待學校降低對學雜費的單一依賴。',
    choices: [
      {
        label: 'A. 成立產學專班並積極向企業與校友募款',
        prosCons: '財務盈餘大幅躍升、實習名額增加，但學術研究略分心',
        pct: { students: 5, finance: 13, ranking: -3 },
        irNote: '拓展多元財源（產學、推廣教育、捐贈）是少子化時代大學維持財務自主的關鍵支柱。'
      },
      {
        label: 'B. 投入資源爭取國科會大型基礎研究計畫',
        prosCons: '大幅拉升學術排名，但自籌配合款讓財務略減',
        pct: { students: 0, finance: -4, ranking: 11 },
        irNote: '基礎研究能建立長遠學術聲望，但需考量學校自身定位是否為研究型大學。'
      },
      {
        label: 'C. 🤝 主導「區域產學創新聯盟」合資吸引旗艦企業進駐',
        prosCons: '本校分得最大筆產學收益與實習生源，但資源偏重產學使純學術排名略降',
        pct: { students: 4, finance: 11, ranking: -3 },
        coopPct: { finance: 5, ranking: -2 },
        irNote: '【區域產學聯盟】單校量能有限，主導跨校聯盟雖會帶動區域夥伴微幅受惠，但主導校可獨佔最大產學份額。'
      }
    ]
  },
  {
    id: 8,
    month: '3月',
    quadrant: '評鑑與聲譽',
    name: '高教深耕計畫提案',
    icon: '🏅',
    theme: 'review',
    issueDesc: '教育部高教深耕計畫審查將至，決定未來一年高達數千萬元的競爭型補助款！',
    choices: [
      {
        label: 'A. 以 IR 學生學習成效 (Outcome) 數據撰寫精準計畫',
        prosCons: '獲審查高度肯定、補助與排名大漲，但嚴格學習評量要求短期略降學生數',
        pct: { students: -2, finance: 10, ranking: 8 },
        irNote: '【IR 核心觀念】審查最看重「成效 (Outcome)」而非「辦了幾場活動 (Output)」，數據佐證力就是經費競爭力。'
      },
      {
        label: 'B. 擴大辦理上百場講座與活動衝高帳面人次',
        prosCons: '短期學生參與度熱鬧，但經費消耗快且評鑑評價普通',
        pct: { students: 6, finance: -6, ranking: -2 },
        irNote: '只堆疊活動場次（產出 Output）容易流於形式，長期反而在審查時被要求提出實質改善證據。'
      },
      {
        label: 'C. ⚔️ 全力搶奪全國競爭型頂尖計畫大餅',
        prosCons: '搶下大筆教育部補助與排名紅利並排擠他校，但排擠一般生輔導資源',
        pct: { students: -3, finance: 11, ranking: 6 },
        attackPct: { finance: -7 },
        irNote: '【競爭型經費排擠】國家高教補助總額有限，能以紮實 IR 成效說服審查委員的學校，往往能拿走最大份額。'
      }
    ]
  },
  {
    id: 9,
    month: '3月',
    quadrant: '評鑑與聲譽',
    name: '系所存廢與整併攻防',
    icon: '🧩',
    theme: 'governance',
    issueDesc: '有兩個傳統冷門系所連續三年註冊率低於 50%，每年虧損嚴重，校內引發激烈爭論。',
    choices: [
      {
        label: 'A. 果斷停招整併，將資源轉往熱門科技與商管系所',
        prosCons: '財務大幅止血、整體排名微升，但短期招生規模與校內反彈大',
        pct: { students: -5, finance: 13, ranking: 4 },
        irNote: '系所調整是校務治理最艱難的決策，需以多年註冊率、生師比與就業趨勢作為客觀溝通基礎。'
      },
      {
        label: 'B. 保留基礎學門並投入轉型跨領域學位學程',
        prosCons: '守住大學多元價值與學術聲譽，但短期仍需補貼經費',
        pct: { students: 4, finance: -7, ranking: 7 },
        irNote: '大學治理不能只看短期獲利，透過「基礎學科＋數位應用」的跨領域轉型常能重獲新生。'
      },
      {
        label: 'C. 縮減招生名額並設定兩年 IR 觀察期 KPI',
        prosCons: '衝突最小，財務小幅改善、保留調整彈性',
        pct: { students: -2, finance: 5, ranking: 2 },
        irNote: '建立公開透明的「系所發展預警與輔導機制」，比突襲式裁撤更能落實大學共治精神。'
      }
    ]
  },
  {
    id: 10,
    month: '4月',
    quadrant: '評鑑與聲譽',
    name: '大學排名與同儕標竿比較',
    icon: '📊',
    theme: 'ir',
    issueDesc: '國際與國內大學排名即將公布，董事會關切本校名次與同儕學校的差距。',
    choices: [
      {
        label: 'A. 重押經費衝刺國際排名關鍵論文與聲譽指標',
        prosCons: '學校排名強勢躍升，但大幅排擠財務與學生輔導資源',
        pct: { students: -2, finance: -11, ranking: 14 },
        irNote: '「指標至上主義」能快速換取排名紅利，但若過度偏離辦學定位，可能犧牲大學部教學體驗。'
      },
      {
        label: 'B. 運用公開平台做「同儕標竿比較」，聚焦差異化特色',
        prosCons: '需投入特色定位與改革經費，但能精準帶動招生與聲譽',
        pct: { students: 6, finance: -4, ranking: 6 },
        irNote: '有效標竿學習 (Benchmarking) 是找規模屬性相近的同儕學校做多年趨勢對照，而非盲目跟風名校。'
      },
      {
        label: 'C. 淡化商業排名，將經費全數回饋學生獎助與設施',
        prosCons: '學生滿意度與招生口碑大增，但外部排名停滯',
        pct: { students: 10, finance: -5, ranking: -4 },
        irNote: '回歸以學生為本的辦學初心能贏得口碑，但面對外部利害關係人仍需透過 IR 數據展現辦學價值。'
      }
    ]
  },
  {
    id: 11,
    month: '5月',
    quadrant: '評鑑與聲譽',
    name: '校務評鑑與資訊公開責信',
    icon: '🏛️',
    theme: 'review',
    issueDesc: '高教評鑑中心實地訪評在即，委員重點檢視本校的校務治理透明度與自我改善機制。',
    choices: [
      {
        label: 'A. 公開校務治理視覺化儀表板，落實公共責信',
        prosCons: '獲評鑑委員高度肯定，排名與家長信任雙升，需投入維運費',
        pct: { students: 5, finance: -5, ranking: 10 },
        irNote: '透明的校務儀表板能強化校內外「公共責信 (Accountability)」，是現代良善大學治理的標配。'
      },
      {
        label: 'B. 僅完成法規最低標準的書面報表填報',
        prosCons: '省時省錢，但評鑑成績平庸、錯失加分機會',
        pct: { students: -3, finance: 5, ranking: -5 },
        irNote: '把評鑑當成例行公事交差，無法真正發揮校務品質保證的價值。'
      },
      {
        label: 'C. 邀請師生代表與外部專家共組治理檢討委員會',
        prosCons: '強化利害關係人參與，學生數與排名穩健加分',
        pct: { students: 6, finance: -3, ranking: 6 },
        irNote: '大學共治 (Shared Governance) 強調讓學生、教師與外部社群參與決策回饋，減少治理盲點。'
      }
    ]
  },
  {
    id: 12,
    month: '6月',
    quadrant: '流向與永續',
    name: '畢業生流向與 UCAN 職能',
    icon: '🎯',
    theme: 'retention',
    issueDesc: '畢業季到來！IR 彙整了教育部 UCAN 職能診斷與畢業 1、3、5 年就業薪資流向資料。',
    choices: [
      {
        label: 'A. 依就業與薪資數據，全面推動就業導向實習學程',
        prosCons: '大幅吸引看重就業的考生與家長，財務略增、純學術略降',
        pct: { students: 11, finance: 3, ranking: -2 },
        irNote: '將畢業生流向與雇主滿意度回饋至課程設計，能顯著提升學生就業競爭力與招生吸引力。'
      },
      {
        label: 'B. 強化博雅通識與研究所升學輔導，培養跨域領袖',
        prosCons: '提升學校學術聲譽與排名，但短期招生爆發力較溫和',
        pct: { students: 2, finance: -3, ranking: 9 },
        irNote: '不同類型大學應依據自身教育目標解讀就業數據，而非僅以畢業第一年起薪論成敗。'
      },
      {
        label: 'C. 建立校友職涯導師網與 UCAN 個人化學習地圖',
        prosCons: '投入適度經費，三項指標均衡受惠',
        pct: { students: 6, finance: -2, ranking: 5 },
        irNote: '結合 UCAN 職能前後測與校友資源，可讓學生在校期間就看見自身核心能力的成長軌跡。'
      }
    ]
  },
  {
    id: 13,
    month: '7月',
    quadrant: '流向與永續',
    name: 'USR 大學社會責任與 ESG',
    icon: '🌱',
    theme: 'governance',
    issueDesc: '暑假期間決定明年度校務永續專案方向：要投入地方創生 USR，還是優先改造校園商業設施？',
    choices: [
      {
        label: 'A. 深耕地方 USR 計畫並發布大學永續報告書',
        prosCons: '大幅提升社會聲譽與品牌招生力，但須投入專案經費',
        pct: { students: 7, finance: -6, ranking: 9 },
        irNote: 'USR 讓大學與在地社會共好，不僅呼應 SDGs 永續趨勢，也成為新世代學生選校的重要考量。'
      },
      {
        label: 'B. 投資太陽能綠能校舍與智慧節能商場招商',
        prosCons: '長期大幅節省水電並創造財務收益，但校園商業化引發學術排名微降',
        pct: { students: 0, finance: 12, ranking: -3 },
        irNote: '財務永續與環境永續可以並行，但校園空間商業化須留意師生觀感與學術氛圍平衡。'
      },
      {
        label: 'C. 🤝 主導「全國大學 USR 永續聯盟」各校共同分攤經費',
        prosCons: '由各校分攤專案經費，本校身為盟主獲得最大招生與社會排名紅利！',
        pct: { students: 9, finance: -3, ranking: 10 },
        coopPct: { students: 4, finance: -3, ranking: 4 },
        irNote: '【高教永續盟主】領銜發起全國性 USR 聯盟可由夥伴校共同分擔成本，同時讓主導校收穫最高品牌聲量。'
      }
    ]
  },
  {
    id: 14,
    month: '7月',
    quadrant: '流向與永續',
    name: '招生行銷與高中策略聯盟',
    icon: '📣',
    theme: 'enrollment',
    issueDesc: '選填志願衝刺期！如何讓高中生與家長在最後關頭把本校填在第一志願？',
    choices: [
      {
        label: 'A. 砸重金投放捷運、社群網紅與大型媒體廣告',
        prosCons: '短期曝光與學生數衝高，但極度燒錢且適性度參差',
        pct: { students: 12, finance: -11, ranking: -2 },
        irNote: '高強度廣告能帶來短期流量，但若未搭配適性選才，可能埋下明年大一休退學升高的隱憂。'
      },
      {
        label: 'B. 鎖定 IR 生源名單，與重點高中辦先修營隊與聯盟',
        prosCons: '成本合理，精準提升適性生源與學校品牌評價',
        pct: { students: 8, finance: -4, ranking: 6 },
        irNote: '依據歷年高中生源轉換率數據深耕重點學校，比亂槍打鳥的廣宣更具長期效益。'
      },
      {
        label: 'C. ⚔️ 與重點明星高中簽訂排他性策略聯盟',
        prosCons: '強勢鎖定優質生源並切斷他校高中通路，需投入聯盟合作費',
        pct: { students: 9, finance: -7, ranking: 4 },
        attackPct: { students: -6 },
        irNote: '【通路搶佔】透過 IR 鎖定高轉換率高中並建立深度合作，是少子化招生戰中最具威力的競爭策略。'
      }
    ]
  },
  {
    id: 15,
    month: '8月',
    quadrant: '流向與永續',
    name: '學年度 PDCA 總檢討會議',
    icon: '🔄',
    theme: 'review',
    issueDesc: '學年度尾聲！全校齊聚檢視一整年的 IR 校務數據，決定下一學年的總體方針。',
    choices: [
      {
        label: 'A. 落實 PDCA 閉環：依數據大幅汰弱留強、啟動結構改革',
        prosCons: '排名與長期體質大躍進，但轉型投入成本高',
        pct: { students: 5, finance: -7, ranking: 11 },
        irNote: '真正的 PDCA 閉環關鍵在於 Act（回饋修正）——敢於依據證據調整資源與政策，學校才能持續進化。'
      },
      {
        label: 'B. 嚴控開支、盤點閒置資產以充實校務準備金',
        prosCons: '財務體質大幅增強，但改革步伐放慢',
        pct: { students: -2, finance: 12, ranking: -2 },
        irNote: '充裕的校務基金是面對未來少子化寒冬的安全氣囊，但須避免過度保守導致競爭力停滯。'
      },
      {
        label: 'C. 擴大招生與學生輔導雙軌並行，穩固基本盤',
        prosCons: '學生規模顯著擴大，財務與排名平穩小升',
        pct: { students: 9, finance: -2, ranking: 3 },
        irNote: '「開源（招生）」與「節流（降休退學）」雙管齊下，是穩固學生總數最扎實的治理模式。'
      }
    ]
  }
];

/**
 * IR 與校務治理知識圖鑑
 */
export const CODEX = [
  {
    id: 'ir_definition',
    title: '校務研究 (Institutional Research, IR)',
    tag: 'IR 核心',
    summary: '透過整合與分析校內外資料，協助大學做出「循證決策」而非僅憑直覺經驗。',
    detail: 'IR 涵蓋描述（發生什麼）、診斷預測（為什麼發生、誰有休退學風險）與處方支援（怎麼配置資源最有效）。'
  },
  {
    id: 'tradeoff',
    title: '校務治理的權衡取捨 (Trade-off)',
    tag: '校務治理',
    summary: '大學資源永遠有限，招生規模、財務盈餘與學術排名之間常存在拉扯。',
    detail: '沒有放諸四海皆準的「唯一正確答案」，良善治理在於釐清學校自身定位與目標，並運用 IR 數據透明呈現各項決策的利弊。'
  },
  {
    id: 'ews',
    title: '休退學早期預警系統 (EWS)',
    tag: '學生留存',
    summary: '結合缺曠、期中預警與背景資料，在學生休學前主動介入輔導。',
    detail: '相較於事後補救，早期預警能將有限輔導人力精準投入高風險族群，大幅提升學生留存率。'
  },
  {
    id: 'output_outcome',
    title: '產出 (Output) vs. 成效 (Outcome)',
    tag: '評鑑與深耕',
    summary: '辦了 100 場活動是產出；學生能力提升、休學率下降才是成效。',
    detail: '在高教深耕計畫與校務評鑑中，IR 的任務就是協助學校證明資源投入後對學生產生的實質正向改變。'
  },
  {
    id: 'data_governance',
    title: '資料孤島與個資去識別化',
    tag: '資料治理',
    summary: '打通教務、學務、總務資料庫的同時，嚴守個資保護與權限分級。',
    detail: '建立統一資料倉儲與欄位定義 (SSOT) 能避免校內數字打架，去識別化則是合法合規推動 IR 的底線。'
  },
  {
    id: 'pdca',
    title: 'PDCA 品質保證閉環',
    tag: '持續改善',
    summary: 'Plan → Do → Check → Act，關鍵在於把檢核結果真正落實到下年度預算與政策修正。',
    detail: '許多學校寫完評鑑報告就束之高閣，只有完成 A (Act) 階段的回饋改善，才算真正落實校務自我課責。'
  }
];
