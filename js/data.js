// 켄텍에서 살아남기 - 게임 데이터
// 성향, 활동, 방학 선택지, 트랙, 이벤트, 엔딩 정보를 모아둔 파일

const STAT_INFO = {
  hp:       { label: "체력",   color: "#2F80ED" },
  mental:   { label: "멘탈",   color: "#56CCF2" },
  social:   { label: "인맥",   color: "#6C8EF5" },
  research: { label: "연구력", color: "#0B3D91" },
  career:   { label: "커리어", color: "#3A6FD8" },
  money:    { label: "돈",     color: "#7FB3FF" },
};

const TYPES = [
  {
    id: "aplus",
    emoji: "📚",
    name: "A+ 헌터",
    quote: "시험기간이 제일 설레요",
    desc: "수업 효율이 높아 학점이 잘 나와요.",
    stats: { mental: 60, career: 15 },
    bonus: { gpa: 0.3 },
  },
  {
    id: "insider",
    emoji: "🎉",
    name: "기숙사 마당발",
    quote: "모르는 사람이 없어요",
    desc: "인맥과 멘탈이 높게 시작해요.",
    stats: { social: 40, mental: 85 },
    bonus: { club: 1.3 },
  },
  {
    id: "labrat",
    emoji: "🔬",
    name: "랩실 붙박이",
    quote: "1학년인데 랩 출입증 있어요",
    desc: "연구력이 높고 학부연구생 효과가 1.3배예요.",
    stats: { research: 30 },
    bonus: { research: 1.3 },
  },
  {
    id: "free",
    emoji: "🌾",
    name: "나주 자유인",
    quote: "인생은 한 번뿐",
    desc: "체력과 돈이 많고, 이벤트에서 운이 좋아요.",
    stats: { hp: 95, money: 45 },
    bonus: { luck: true },
  },
];

const BASE_STATS = { hp: 80, mental: 70, social: 20, research: 10, career: 10, money: 30 };

// 학기 중 시간 포인트를 쓸 수 있는 활동 (한 학기 10포인트)
const ACTIVITIES = [
  { id: "class",    emoji: "📖", name: "수업",       hint: "학점↑ 졸업학점↑ 체력·멘탈↓" },
  { id: "research", emoji: "🧪", name: "학부연구생", hint: "연구력↑ 커리어↑ 체력↓" },
  { id: "club",     emoji: "🎸", name: "동아리",     hint: "인맥↑ 멘탈↑" },
  { id: "startup",  emoji: "💡", name: "창업 활동",  hint: "창업동아리·창업대회 준비" },
  { id: "love",     emoji: "💙", name: "연애",       hint: "멘탈↑ 그리고 설렘" },
  { id: "job",      emoji: "💼", name: "알바",       hint: "돈↑ 체력↓" },
  { id: "rest",     emoji: "😴", name: "휴식",       hint: "체력↑ 멘탈↑" },
];

// 방학 선택지 (한 개만 고름)
const VACATIONS = [
  {
    id: "ssap", emoji: "✈️", name: "SSAP 다녀오기",
    desc: "해외에서 한 계절. 시야가 넓어져요. (한 번만 가능)",
    available: (s) => !s.counters.ssap,
  },
  {
    id: "snu", emoji: "🏛️", name: "서울대 계절학기",
    desc: "학점을 채우고 커리어도 챙겨요.",
    available: () => true,
  },
  {
    id: "intern", emoji: "🔬", name: "방학 랩 인턴",
    desc: "연구실에서 방학 내내 실험.",
    available: () => true,
  },
  {
    id: "contest", emoji: "🏆", name: "창업대회 나가기",
    desc: "아이디어를 들고 대회에 도전해요.",
    available: () => true,
  },
  {
    id: "parttime", emoji: "💰", name: "방학 알바",
    desc: "통장을 채워요.",
    available: () => true,
  },
  {
    id: "home", emoji: "🏠", name: "집에서 푹 쉬기",
    desc: "엄마 밥 먹고 회복해요.",
    available: () => true,
  },
];

// 남학생 병역 계획
const MILITARY_PLANS = [
  { id: "army", emoji: "🪖", name: "현역 입대", desc: "학부 중에 2년 다녀와요. 다녀오면 체력·멘탈이 단단해져요." },
  { id: "research", emoji: "🔬", name: "전문연구요원", desc: "대학원에 진학해 연구하며 복무해요. 대학원 엔딩에 유리해요." },
];

const ARMY_TIMINGS = [
  { after: 2, name: "1학년 마치고", desc: "빨리 다녀오는 게 마음 편해" },
  { after: 4, name: "2학년 마치고", desc: "기초는 다지고 갈래" },
  { after: 6, name: "3학년 마치고", desc: "갈 수 있을 때까지 미룬다" },
];

// KENTECH 에너지공학부 6대 분야 (출처: 전자신문 2025-02-06 기사)
const TRACKS = [
  { id: "grid",     emoji: "⚡", name: "차세대 전력망",   effect: { career: 8 },             desc: "커리어 +8" },
  { id: "material", emoji: "🧬", name: "에너지 신소재",   effect: { research: 8 },           desc: "연구력 +8" },
  { id: "hydrogen", emoji: "💧", name: "수소에너지",      effect: { research: 4, career: 4 }, desc: "연구력 +4, 커리어 +4" },
  { id: "climate",  emoji: "🌍", name: "환경기후기술",    effect: { social: 4, career: 4 },   desc: "인맥 +4, 커리어 +4" },
  { id: "fusion",   emoji: "☀️", name: "핵융합",          effect: { research: 10, mental: -3 }, desc: "연구력 +10, 멘탈 -3" },
  { id: "ai",       emoji: "🤖", name: "에너지 AI",       effect: { career: 6, startup: 2 },  desc: "커리어 +6, 창업 +2" },
];

// 학기 중 랜덤 이벤트
// cond: 등장 조건, once: 한 번만 등장, choices: 선택지와 효과
const EVENTS = [
  {
    id: "prof_offer", once: true,
    cond: (s) => s.semester <= 4,
    title: "교수님의 제안",
    text: "수업이 끝나고 교수님이 부르셨다. \"방학 때 우리 랩에서 인턴 해볼래?\"",
    choices: [
      { text: "네! 해보겠습니다", effect: { research: 10, hp: -5, c_research: 2 }, msg: "랩 생활이 시작됐다. 피펫이 손에 익는다." },
      { text: "아직은 수업에 집중할게요", effect: { mental: 5 }, msg: "교수님은 웃으며 언제든 오라고 하셨다." },
    ],
  },
  {
    id: "startup_friend", once: true,
    cond: () => true,
    title: "동기의 창업 제안",
    text: "기숙사 동기가 새벽 2시에 찾아왔다. \"나 아이템 있어. 같이 창업하자.\"",
    choices: [
      { text: "콜! 지금 바로 회의하자", effect: { c_startup: 4, social: 5, hp: -5 }, msg: "공동창업자가 생겼다. 잠은 줄었다." },
      { text: "나는 응원만 할게", effect: { mental: 3 }, msg: "동기는 아쉬워했지만 이해해줬다." },
    ],
  },
  {
    id: "roommate", once: true,
    cond: () => true,
    title: "룸메이트와의 갈등",
    text: "룸메가 매일 새벽 3시에 키보드를 두드린다.",
    choices: [
      { text: "솔직하게 이야기한다", effect: { social: 5, mental: 3 }, msg: "대화로 풀었다. 오히려 친해졌다." },
      { text: "참는다", effect: { mental: -8 }, msg: "다크서클이 짙어졌다." },
    ],
  },
  {
    id: "gwangju", once: true,
    cond: () => true,
    title: "주말의 유혹",
    text: "친구들이 광주에 놀러 가자고 한다. 내일은 퀴즈가 있다.",
    choices: [
      { text: "간다! 인생은 한 번뿐", effect: { social: 6, mental: 6, gpa: -0.15, money: -5 }, msg: "충장로에서 신나게 놀았다. 퀴즈는... 묻지 말자." },
      { text: "도서관에 남는다", effect: { gpa: 0.1, mental: -3 }, msg: "퀴즈는 만점. 단톡방 사진이 부럽다." },
    ],
  },
  {
    id: "crush", once: true,
    cond: (s) => s.counters.love >= 2 && !s.flags.couple,
    title: "설레는 순간",
    text: "같이 과제하던 그 사람이 \"끝나고 빛가람 호수공원 산책할래?\" 라고 묻는다.",
    choices: [
      { text: "좋아!", effect: { mental: 10, couple: true }, msg: "켄텍 CC가 탄생했다." },
      { text: "과제가 너무 많아서...", effect: { mental: -5 }, msg: "기회는 지나갔다. 아마도." },
    ],
  },
  {
    id: "breakup", once: true,
    cond: (s) => s.flags.couple && s.counters.love <= 3 && s.semester >= 4,
    title: "연인의 서운함",
    text: "\"요즘 너 랩이랑 일밖에 모르는 것 같아.\"",
    choices: [
      { text: "다음 주는 온전히 너랑 보낼게", effect: { mental: 5, research: -3, c_love: 2 }, msg: "관계가 다시 단단해졌다." },
      { text: "미안, 지금은 바빠", effect: { mental: -12, couple: false }, msg: "CC는 이별하면 캠퍼스가 좁아진다." },
    ],
  },
  {
    id: "paper", once: true,
    cond: (s) => s.counters.research >= 6,
    title: "논문에 이름이 들어간다",
    text: "랩 선배가 말했다. \"네가 돌린 실험 결과, 논문에 넣자. 공저자로.\"",
    choices: [
      { text: "마지막 실험까지 밤새서 돕는다", effect: { research: 15, career: 5, hp: -10, c_research: 2 }, msg: "학부생 공저자! 대학원 지원서가 든든해졌다." },
      { text: "지금은 체력이 한계예요", effect: { hp: 5 }, msg: "다음 기회를 노리기로 했다." },
    ],
  },
  {
    id: "investor", once: true,
    cond: (s) => s.counters.startup >= 8,
    title: "투자 미팅",
    text: "창업대회에서 본 심사위원이 연락을 해왔다. \"한번 만나서 이야기해봅시다.\"",
    choices: [
      { text: "휴학 각오하고 올인한다", effect: { c_startup: 6, money: 20, gpa: -0.3 }, msg: "시드 투자 유치! 학점은 잠시 잊자." },
      { text: "학업과 병행할 수 있는 만큼만", effect: { c_startup: 2, career: 5 }, msg: "천천히, 하지만 꾸준히." },
    ],
  },
  {
    id: "midterm", once: true,
    cond: () => true,
    title: "중간고사 주간",
    text: "시험이 세 개 겹쳤다. 오늘 밤 어떻게 할까?",
    choices: [
      { text: "밤샘 공부", effect: { gpa: 0.2, hp: -10 }, msg: "커피 네 잔. 시험은 잘 봤다." },
      { text: "적당히 하고 잔다", effect: { gpa: 0.05, hp: 3 }, msg: "컨디션 관리도 실력이다." },
    ],
  },
  {
    id: "festival", once: true,
    cond: () => true,
    title: "학교 축제",
    text: "축제 주점에서 같이 일하자는 동아리 연락이 왔다.",
    choices: [
      { text: "앞치마를 맨다", effect: { social: 8, hp: -5, money: 3 }, msg: "모르는 선후배와 다 친해졌다." },
      { text: "방에서 쉰다", effect: { hp: 5, mental: -2 }, msg: "창밖으로 노랫소리가 들린다." },
    ],
  },
  {
    id: "career_fair", once: true,
    cond: (s) => s.semester >= 4,
    title: "에너지 기업 채용설명회",
    text: "캠퍼스에 대기업 에너지 부문 채용설명회가 열렸다.",
    choices: [
      { text: "정장 입고 간다", effect: { career: 10, c_intern: 1 }, msg: "인사담당자에게 명함을 받았다." },
      { text: "아직 먼 이야기야", effect: { mental: 2 }, msg: "다음에 가도 되겠지." },
    ],
  },
  {
    id: "burnout", once: true,
    cond: (s) => s.stats.mental <= 30,
    title: "번아웃 경고",
    text: "아침에 눈을 떴는데 아무것도 하기 싫다.",
    choices: [
      { text: "상담센터에 찾아간다", effect: { mental: 15 }, msg: "이야기를 나누니 한결 가벼워졌다." },
      { text: "그냥 버틴다", effect: { mental: -5, gpa: -0.1 }, msg: "버티는 것도 한계가 있다." },
    ],
  },
  {
    id: "scholarship", once: true,
    cond: (s) => s.gpa >= 3.8,
    title: "성적 우수 장학금",
    text: "학사팀에서 메일이 왔다. 성적 우수 장학생으로 선정됐다!",
    choices: [
      { text: "부모님께 자랑한다", effect: { money: 15, mental: 8 }, msg: "가족 단톡방이 축제다." },
    ],
  },
  {
    id: "track_talk", once: true,
    cond: (s) => s.track,
    title: "트랙 선배와의 만남",
    text: "같은 트랙 고학번 선배가 밥을 사주겠다고 한다.",
    choices: [
      { text: "진로 고민을 털어놓는다", effect: { social: 5, career: 5 }, msg: "선배의 조언에 길이 조금 보인다." },
      { text: "맛있게 먹기만 한다", effect: { hp: 5, mental: 3 }, msg: "배부르고 행복하다." },
    ],
  },
  {
    id: "exchange_info", once: true,
    cond: (s) => !s.counters.ssap && s.semester >= 2,
    title: "SSAP 설명회",
    text: "SSAP 다녀온 선배들의 후기 발표가 열렸다. 사진 속 캠퍼스가 너무 멋지다.",
    choices: [
      { text: "영어 공부를 시작한다", effect: { career: 4, mental: -2, c_english: 1 }, msg: "다음 방학엔 나도 저기에?" },
      { text: "나랑은 먼 이야기", effect: {}, msg: "그래도 사진은 저장해뒀다." },
    ],
  },
  {
    id: "lab_night", once: true,
    cond: (s) => s.counters.research >= 3,
    title: "실험이 또 실패했다",
    text: "새벽 1시, 세 번째 실험이 실패했다.",
    choices: [
      { text: "원인을 찾을 때까지 한다", effect: { research: 6, hp: -8 }, msg: "새벽 4시, 드디어 원인을 찾았다." },
      { text: "내일의 나에게 맡긴다", effect: { hp: 4, research: 1 }, msg: "자고 나니 아이디어가 떠올랐다." },
    ],
  },
  {
    id: "birthday", once: true,
    cond: () => true,
    title: "동기 생일파티",
    text: "기숙사 휴게실에서 깜짝 생일파티가 열린다. 그런데 내일 아침 9시 수업이다.",
    choices: [
      { text: "끝까지 논다", effect: { social: 7, mental: 5, hp: -6 }, msg: "케이크 촛불만큼 추억이 쌓였다." },
      { text: "축하만 하고 일찍 들어간다", effect: { social: 2, hp: 3 }, msg: "아침 수업엔 맑은 정신으로 출석했다." },
    ],
  },
  {
    id: "hackathon", once: true,
    cond: (s) => s.semester >= 1,
    title: "교내 해커톤",
    text: "48시간 교내 해커톤 포스터가 붙었다. 상금도 있다.",
    choices: [
      { text: "팀을 꾸려 나간다", effect: { c_startup: 2, career: 5, hp: -8 }, msg: "밤샘 끝에 장려상! 창업 아이디어가 하나 생겼다." },
      { text: "구경만 간다", effect: { social: 3 }, msg: "간식만 잔뜩 얻어왔다." },
    ],
  },
  {
    id: "freerider", once: true,
    cond: () => true,
    title: "조별과제 무임승차",
    text: "조원 한 명이 단톡방에서 사라졌다. 발표는 다음 주다.",
    choices: [
      { text: "내가 다 한다", effect: { gpa: 0.1, hp: -6, mental: -4 }, msg: "점수는 지켰다. 마음은 지치지 않았다고 하면 거짓말이다." },
      { text: "교수님께 솔직히 말씀드린다", effect: { mental: 3, social: -2 }, msg: "공정하게 정리됐다." },
    ],
  },
  {
    id: "cafeteria", once: true,
    cond: () => true,
    title: "학식 vs 배달",
    text: "오늘 학식 메뉴가 별로다. 배달비는 4천 원.",
    choices: [
      { text: "배달 시킨다", effect: { money: -4, mental: 4 }, msg: "치킨은 언제나 옳다." },
      { text: "그래도 학식", effect: { money: 2, hp: 2 }, msg: "의외로 먹을 만했다." },
    ],
  },
];

const ENDINGS = [
  {
    id: "grad", emoji: "🎓", name: "대학원생",
    tagline: "연구실이 제2의 집",
    story: "학부 시절부터 쌓은 연구 경험 덕분에 원하는 연구실로 바로 진학했다. 오늘도 실험 데이터를 들여다보며 에너지의 미래를 고민한다.",
  },
  {
    id: "startup", emoji: "🚀", name: "창업가",
    tagline: "기숙사 방에서 시작된 회사",
    story: "동기들과 밤새 붙잡았던 아이디어가 진짜 회사가 됐다. 명함에 적힌 'CEO' 두 글자가 아직 어색하다.",
  },
  {
    id: "abroad", emoji: "✈️", name: "해외 유학",
    tagline: "더 넓은 세상으로",
    story: "SSAP에서 본 세상을 잊지 못했다. 좋은 학점과 경험을 무기로 해외 대학원 합격 메일을 받았다.",
  },
  {
    id: "corp", emoji: "🏢", name: "대기업 취업",
    tagline: "에너지 업계의 신입 사원",
    story: "탄탄한 학점과 커리어를 인정받아 에너지 대기업에 입사했다. 첫 출근길, 켄텍에서 보낸 날들이 떠오른다.",
  },
  {
    id: "fossil", emoji: "🦴", name: "전설의 화석",
    tagline: "켄텍의 산증인",
    story: "후배들이 나를 보며 수군거린다. \"저 선배, 우리 입학할 때도 있었는데...\" 졸업은 언젠가 하겠지. 아마도.",
  },
];
