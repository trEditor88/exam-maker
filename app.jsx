/* 자동 생성 파일 — 고치지 마세요. 원본은 exam-maker/src/*.jsx, 만들기: python tools/build_app.py */
const { useState, useEffect, useRef, useMemo } = React;

/* 서버 주소 (Google Apps Script 웹 앱 URL). 비어 있으면 이 기기 안에서만 동작합니다. */
const SYNC_URL = window.EXAM_SYNC_URL || "";

/* ══════════════════════════════════════════════════════════════
   시험지 v2 — 문제를 만들어 코드로 나누고, 바로 채점 결과를 봅니다.

   v1 대비 개선점
   · Shell 을 컴포넌트 밖으로 이동 (매 렌더 리마운트 → 입력 포커스 상실 버그 수정)
   · 저장/공유 상태 추적: 저장 안 된 변경 경고, 공유본과 달라지면 배지 표시
   · 삭제 2단계 확인, 삭제 시 공유본·응시 기록도 함께 정리
   · 공유 코드 충돌 검사, 불러온 데이터 형식 검증
   · 문제별 해설, 문제 순서 이동, 시험지 복제, JSON 내보내기/가져오기
   · 응시: 이름 입력, 진행률 표시, 소요 시간, 미답 제출 확인
   · 결과: 해설 표시, 틀린 문제만 다시 풀기, 결과 텍스트 복사
   · 출제자용 응시 기록 보기, 홈에 최근 푼 시험지
   · 저장소 어댑터: claude.ai 저장소 → 브라우저 로컬 저장소 → 메모리 순으로 대체
   ══════════════════════════════════════════════════════════════ */

/* ── 색상 토큰 (CSS 변수 → 밝게/어둡게 전환) ───── */
const C = {
  bg: "var(--em-bg)", card: "var(--em-card)", field: "var(--em-field)",
  ink: "var(--em-ink)", inkMid: "var(--em-inkMid)", sub: "var(--em-sub)",
  line: "var(--em-line)", lineSoft: "var(--em-lineSoft)",
  accent: "var(--em-accent)", accentSoft: "var(--em-accentSoft)",
  good: "var(--em-good)", goodSoft: "var(--em-goodSoft)",
  warn: "var(--em-warn)", warnSoft: "var(--em-warnSoft)",
  bad: "var(--em-bad)", badSoft: "var(--em-badSoft)",
  cardLine: "var(--em-cardLine)", navOn: "var(--em-navOn)",   // 그림자 있는 카드의 테두리·고른 메뉴 바탕(밝은 테마만 따로, 나머지는 line·card 와 같음)
  shadow: "var(--em-shadow)", dim: "var(--em-dim)",
  onAccent: "var(--em-onAccent)",   // 액센트 배경 위 글자색(다크에서는 어두운 글자로 대비 확보)
  warnLine: "var(--em-warnLine)",   // 경고 상자 테두리
  // 꽉 찬 칩(휴지통 남은 일수·메뉴 배지): 칩 배경과 그 위 글자. 라이트·다크 모두 4.5:1 이상(라이트 빨강 5.4·주의 5.9, 다크 빨강 5.6·주의 9.6)
  badChip: "var(--em-badChip)", onBadChip: "var(--em-onBadChip)",
  warnChip: "var(--em-warnChip)", onWarnChip: "var(--em-onWarnChip)",
};
/* Light 하우스 팔레트(설명서·리포트·오답노트와 같은 얼굴) */
const THEME_LIGHT = { bg: "#FAFAFC", card: "#FFFFFF", field: "#FFFFFF", ink: "#1D1D1F", inkMid: "#3A3A3C", sub: "#636369", line: "#E0E0E0", lineSoft: "#ECECEF", accent: "#0066CC", accentSoft: "#E8F1FB", good: "#15803D", goodSoft: "#E6F4EA", warn: "#9A6700", warnSoft: "#FFF4DD", bad: "#C0392B", badSoft: "#FBE9E7", shadow: "2px 4px 12px rgba(0,0,0,.08)", cardLine: "transparent", navOn: "#E8E8ED", dim: "rgba(29,29,31,.45)", onAccent: "#FFFFFF", warnLine: "#F3DFB0", badChip: "#C0392B", onBadChip: "#FFFFFF", warnChip: "#8A5A00", onWarnChip: "#FFFFFF" };
const THEME_DARK = { bg: "#000000", card: "#1C1C1E", field: "#2C2C2E", ink: "#F5F5F7", inkMid: "#D1D1D6", sub: "#A1A1A6", line: "#3A3A3C", lineSoft: "#2C2C2E", accent: "#4A9EFF", accentSoft: "#17304B", good: "#4CC38A", goodSoft: "#143021", warn: "#E0A526", warnSoft: "#3A2E10", bad: "#FF6B5B", badSoft: "#3B1A17", shadow: "none", dim: "rgba(0,0,0,.6)", onAccent: "#000000", warnLine: "#5A4A1E", badChip: "#C62828", onBadChip: "#FFFFFF", warnChip: "#E0A526", onWarnChip: "#000000" };   // 다크 primary 버튼: 흰 글자(2.9:1) 대신 어두운 글자(7:1)
/* 이스터에그 ② 테마(2026-12-13 사용자): 풀기 코드 2MH41 → K 를 찾으면 '화면 색'에 생긴다. 검정에 가까운 초록 + 옅은 빨간 불빛 + 옅은 이모지 배열(배경만, 글자 대비는 다크와 같은 수준) */
const THEME_2MH = { bg: "#060A06", card: "#101810", field: "#172117", ink: "#ECF7EC", inkMid: "#CFE3CF", sub: "#9DB89D", line: "#2A3A2A", lineSoft: "#1A261A", accent: "#3BE36A", accentSoft: "#10301A", good: "#3BE36A", goodSoft: "#0F2A16", warn: "#E6C23A", warnSoft: "#2E2A0E", bad: "#FF4D40", badSoft: "#3A1210", shadow: "none", dim: "rgba(0,0,0,.6)", onAccent: "#031006", warnLine: "#5C5020", badChip: "#D3302A", onBadChip: "#FFFFFF", warnChip: "#E6C23A", onWarnChip: "#000000" };   // 모든 색을 초록·빨강과 그 섞임(노랑)으로(2026-12-13 사용자)
const EGG_EMOJI = "\u270C\u{1F3FC}\u{1F3D8}\uFE0F\u{1F449}\u{1F3FC}";   // ✌🏼🏘️👉🏼 (사용자가 보낸 표지의 이모지 배열)
/* 애플 기기(아이폰·아이패드·맥)는 기기의 이모지 글꼴로 그리고, 그 밖에서는 Noto Emoji 그림(Google, Apache License 2.0, github.com/googlefonts/noto-emoji 2D/png/512 → 200px WebP)을 쓴다.
   애플 이모지 그림은 파일로 넣지 않는다(애플 기기 밖 배포 허락 없음, 2026-12-13) */
/* 이스터에그 단어(2026-12-13 사용자, 2MH41K 도 같은 규칙으로 통일): 풀기 코드 칸에 단어를 통째로 치면 한 줄 + 짧은 화면 효과 → 그 테마 미리보기(이 화면에서만) + 숨은 테마 열림. 서버 요청 없음.
   진짜 공유 코드는 EGG_RESERVED 로 시작하지 않는다(worker lib/util.js RESERVED_CODE_PREFIXES 와 같이 고칠 것) */
const EGG_WORDS = {   // url: 효과가 끝나면 '공식 음원 듣기' 링크(음원은 사이트에 올리지 않는다)
  "2MH41K": { line: "2 MANY HOMES 4 1 KID · JUSTHIS · 2016", lang: "en", ms: 4300, theme: "2mh41k", at: 3150, url: "https://open.spotify.com/search/2%20MANY%20HOMES%204%201%20KID" },
  RUNAWAY: { line: "RUNAWAY · Kanye West · 2010", lang: "en", ms: 4600, theme: "runaway", at: 3300, url: "https://open.spotify.com/track/3DK6m7It6Pw857FcQftMds" },
  ANECDOTE: { line: "THE ANECDOTE · E SENS · 2015", lang: "en", ms: 4800, theme: "anecdote", at: 3500, url: "https://open.spotify.com/album/2C6c7NXZwrSOqCNzrfNI4Q" },
  RIPPLE: { line: "파급효과 · JUST MUSIC · 2014", lang: "ko", ms: 4600, theme: "ripple", at: 3400, url: "https://open.spotify.com/album/37LAK27iNymL3iUzum8N8G" },
  /* 2026-12-13 두 번째 묶음(사용자·로키 최종안): 곡·가수·연도는 스포티파이·나무위키로 확인. 한글 곡명은 두벌식 자리 영어로 친다(아침에 → DKCLADP, 귀로 → RNLFH) */
  FEIN: { line: "FE!N · TRAVIS SCOTT · 2023", lang: "en", ms: 4200, theme: "fein", at: 3000, url: "https://open.spotify.com/track/42VsgItocQwOQC3XWZ8JNA" },
  JUSTHIS: { line: "THISISJUSTHIS · JUSTHIS · 2018", lang: "en", ms: 4600, theme: "justhis", at: 3400, url: "https://open.spotify.com/track/22FjLaQai9qtKtBFk9hezQ" },
  IEFJSL: { line: "IE러니 · 염따 · 2025", lang: "ko", ms: 4600, theme: "irony", at: 3400, url: "https://open.spotify.com/track/6Df7MebpSWzJmgzbW1ZyYF" },
  DKCLADP: { line: "아침에 · 양홍원 · 2017", lang: "ko", ms: 4800, theme: "morning", at: 3600, url: "https://open.spotify.com/track/3LqM4Ly49qhBej4C6AoiYo" },
  BLACKNUT: { line: "BLACKNUT", lang: "en", ms: 7200, theme: "blacknut", at: 6300, url: "https://open.spotify.com/artist/0T8sqjCB5w57zxvW5lp3qJ" },
  KARMA: { line: "KARMA COLLECTOR · KC · 2025", lang: "en", ms: 5300, theme: "karma", at: 4300, url: "https://open.spotify.com/track/5p8i6Pp37EBIqceXmfnrxa" },
  RNLFH: { line: "귀로 · 나얼 · 2005", lang: "ko", ms: 4800, theme: "gwiro", at: 3600, url: "https://open.spotify.com/track/5B6ewNeXBcIDHqzsgAn6Dk" },
};
// 아침에 효과의 별: [가로 %, 세로 %, 지연 초]
// FE!N 효과의 지진계 선(로마 공연 팬 점프로 규모 1.3 지진 일화): 박자마다 크게 튐
const EGG_SEIS = Array.from({ length: 101 }, (_, i) => { const a = i % 9 < 2 ? 22 : 2 + ((i * 7) % 5); return i * 4 + "," + (30 + (i % 2 ? a : -a)); }).join(" ");
/* 효과음(2026-12-13): 기기에서 만든 짧은 소리만(음원 아님). 코드 칸에 사람이 친 뒤에만(eggSoundPrime 이 입력 때 소리 장치를 깨움), 탭이 보일 때만.
   앱에는 소리 설정이 없어서 기기 소리 설정을 따른다: 아이폰은 무음 스위치를 따르는 'ambient' 로 둔다 */
let EGG_AC = null, EGG_OSC = [];
const eggSoundPrime = () => {
  try {
    if (navigator.audioSession) navigator.audioSession.type = "ambient";
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    EGG_AC = EGG_AC || new AC();
    if (EGG_AC.state === "suspended") EGG_AC.resume();
  } catch (e) {}
};
const eggSound = (kind) => {
  try {
    if (!EGG_AC || document.hidden || EGG_AC.state !== "running") return;
    const ac = EGG_AC, t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = "sine";
    if (kind === "beep") {   // 삐: 사용자 "더 높고 시끄럽고 3초 긴 삐"(2026-12-13) → 1500Hz 3초, 크기 0.25 → "좀 내려" 1200Hz
      o.frequency.value = 1200;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.01); g.gain.setValueAtTime(0.25, t + 2.99); g.gain.linearRampToValueAtTime(0, t + 3);
      o.start(t); o.stop(t + 3.02);
    } else if (kind === "laugh") {   // 웃음: 합성 소리는 "전혀 웃음 같지 않다"(사용자 2026-12-13) → 녹음 파일(eggLaughLoad 가 받아 둔 것). 아직 못 받았으면 조용히 넘어감
      // 사용자 "아주 짧은 페이드인" + "웃다가 중간에 삐 나오고 점점 작아지게, 삐 중간에 사라지게": 0.06초에 커지고, 0.7초 뒤(삐 시작)부터 끝까지 줄어듦
      if (!EGG_LAUGH) return;
      const s = ac.createBufferSource(), gl = ac.createGain(), end = t + EGG_LAUGH.duration;
      gl.gain.setValueAtTime(0, t); gl.gain.linearRampToValueAtTime(1, t + 0.06); gl.gain.setValueAtTime(1, t + 0.7); gl.gain.linearRampToValueAtTime(0, end);
      s.buffer = EGG_LAUGH; s.connect(gl); gl.connect(ac.destination); s.start(t);
      EGG_OSC.push(s); s.onended = () => { EGG_OSC = EGG_OSC.filter((x) => x !== s); };
      return;
    } else {   // 쿵: 낮게 떨어지는 소리 0.3초
      o.frequency.value = 95; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.26);
      g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.start(t); o.stop(t + 0.32);
    }
    o.connect(g); g.connect(ac.destination);
    EGG_OSC.push(o); o.onended = () => { EGG_OSC = EGG_OSC.filter((x) => x !== o); };
  } catch (e) {}
};
/* BLACKNUT 웃음 녹음(2026-12-13): egg-laugh.mp3(CC0, 출처 freesound.org/s/478934 kintana24 "evil laugh", 2.2초·14KB). 평소엔 안 받고, 코드 칸에 BLAC 까지 쳤을 때 한 번만 받아 풀어 둔다.
   실패하면 다음 입력 때 다시. 파일을 바꾸면 ?v= 를 올릴 것 */
let EGG_LAUGH = null, EGG_LAUGH_P = null;
const eggLaughLoad = () => {
  if (EGG_LAUGH || EGG_LAUGH_P || !EGG_AC) return;
  const ac = EGG_AC;
  EGG_LAUGH_P = fetch("egg-laugh.mp3?v=2")
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("http " + r.status))))
    .then((b) => new Promise((ok, no) => { const p = ac.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(() => {}); }))   // 옛 사파리는 콜백 방식만, 새 브라우저가 따로 돌려주는 promise 의 실패는 삼킴(콘솔 오류 방지)
    .then((buf) => { EGG_LAUGH = buf; })
    .catch(() => {})
    .then(() => { EGG_LAUGH_P = null; });
};
const eggSoundStop = () => { EGG_OSC.forEach((o) => { try { o.stop(); } catch (e) {} }); EGG_OSC = []; };   // 칸을 지우거나 화면을 떠나면 소리도 끊음
const EGG_SOUND_WORDS = ["BLACKNUT", "KARMA"];
// 파급효과 효과의 빗줄기: [가로 %, 시작 지연 초, 빨강 여부] — 매번 같은 자리(무작위 아님)
const EGG_RAIN = Array.from({ length: 36 }, (_, i) => [(i * 37) % 100 + (i % 3) * 0.7, 1.3 + ((i * 7) % 10) * 0.07, i % 9 === 4]);
// 파급효과: 캔버스에 붓으로 튀긴 물감 방울 [x%, y%, 가로 반지름%, 세로 반지름%, 기울기, 0 빨강·1 검정, 나오는 순서 초]
const EGG_FLICK = [[37.13,43.03,3.85,4.04,0,0,0.041],[38.45,41.96,3.02,3.29,0,0,0.063],[39.88,43.05,2.18,2.47,0,0,0.055],[42.32,43.4,3.93,4.3,0,0,0.049],[39.03,42.4,3.06,2.92,0,0,0.015],[39.01,42.48,2.93,3.06,0,0,0.067],[36.78,42.04,3.0,3.29,0,0,0.037],[38.39,46.4,3.99,4.55,0,0,0.057],[38.68,43.22,2.58,2.47,0,0,0.061],[53.69,53.98,2.34,1.45,28,0,0.148],[67.18,64.67,0.76,0.47,28,0,0.229],[48.97,50.57,2.91,1.8,28,0,0.12],[69.9,60.27,0.76,0.47,28,0,0.232],[59.46,57.85,1.63,1.01,28,0,0.181],[46.73,46.62,3.78,2.34,28,0,0.103],[65.21,54.48,1.28,0.8,28,0,0.2],[47.44,46.06,3.56,2.2,28,0,0.105],[48.75,48.72,2.97,1.84,28,0,0.116],[48.8,49.55,2.57,1.59,28,0,0.118],[62.11,53.03,1.77,1.1,28,0,0.183],[50.14,48.2,3.48,2.15,28,0,0.121],[65.68,56.75,1.9,1.18,28,0,0.206],[49.87,48.64,3.35,2.07,28,0,0.121],[62.12,52.88,2.42,1.5,28,0,0.183],[50.17,48.16,3.25,2.01,28,0,0.121],[34.31,52.55,0.5,0.42,118,0,0.116],[50.46,50.92,0.69,0.58,32,0,0.141],[30.29,34.78,0.93,0.78,216,0,0.122],[50.89,38.68,1.06,0.89,345,0,0.132],[44.6,35.02,0.59,0.5,312,0,0.106],[52.95,31.71,0.7,0.59,327,0,0.161],[44.77,59.42,1.47,1.24,68,0,0.154],[45.04,62.74,1.41,1.18,71,0,0.172],[29.87,34.17,0.54,0.45,217,0,0.127],[56.97,47.6,0.69,0.58,14,0,0.173],[36.37,31.81,1.34,1.13,254,0,0.112],[30.93,35.78,0.62,0.52,215,0,0.115],[37.72,34.38,0.68,0.57,259,0,0.096],[23.09,35.03,1.11,0.93,201,0,0.164],[35.62,63.06,0.65,0.54,101,0,0.17],[48.45,43.51,0.92,0.77,6,0,0.113],[46.7,45.97,0.83,0.7,22,0,0.105],[32.07,38.38,0.83,0.69,206,0,0.101],[53.51,28.4,1.16,0.97,321,0,0.175],[34.09,27.43,0.58,0.49,249,0,0.141],[45.08,43.96,1.44,1.21,13,0,0.092],[33.39,21.59,0.44,0.37,252,0,0.173],[50.0,49.41,0.91,0.82,20,1,0.15],[61.5,54.12,0.72,0.65,20,1,0.15],[32.0,52.94,0.65,0.59,20,1,0.15],[41.0,30.59,0.59,0.53,20,1,0.15],[69.0,60.0,0.85,0.76,20,1,0.15]];
/* 장난 단어(2026-12-13): 원본은 reports/2026-12-13_장난단어_shots/words.py — 거기서 고치고 다시 쓴다. [종류 s 욕·k 한글 영타·j 장난, 한 줄] */
const EGG_PRANK = {
  "TLQKF": ["s", "한/영 키가 영어로 돼 있었네요. 다행이에요.", "한글로 쳐도 영어로 바뀌어요. 그 말은 코드가 아니고요."],
  "WHSSK": ["s", "한/영 키가 영어예요. 방금 건 못 본 걸로 할게요.", "방금 건 못 본 걸로 할게요."],
  "WHCRK": ["s", "한/영 키 덕분에 살았네요.", "그런 코드는 없어요. 한글로 쳐도요."],
  "QUDTL": ["s", "한/영 키가 영어예요. 끝까지 안 친 건 잘했어요.", "끝까지 안 친 건 잘했어요."],
  "ROTOR": ["s", "한/영 키가 영어예요. 로터 아닌 거 알아요.", "로터 아닌 거 알아요."],
  "ALCLS": ["s", "한/영 키가 영어예요. 진정하고 코드 다섯 자.", "진정하고 코드 다섯 자."],
  "EKRCU": ["s", "한/영 키가 영어예요. 네, 조용히 기다릴게요.", "네, 조용히 기다릴게요."],
  "HHHHH": ["s", "한/영 키가 영어예요. 그 손가락은 받은 걸로 할게요.", "그 손가락은 받은 걸로 할게요."],
  "FUCKU": ["s", "그런 코드는 없어요. 마음은 전해졌어요.", "그런 코드는 없어요. 마음은 전해졌어요."],
  "FUCKY": ["s", "그런 코드는 없어요. 마음은 전해졌어요.", "그런 코드는 없어요. 마음은 전해졌어요."],
  "FUCKS": ["s", "그런 코드는 없어요. 숨 한 번 쉬고 다시.", "그런 코드는 없어요. 숨 한 번 쉬고 다시."],
  "FUCKE": ["s", "그런 코드는 없어요. 숨 한 번 쉬고 다시.", "그런 코드는 없어요. 숨 한 번 쉬고 다시."],
  "SHITT": ["s", "그런 코드는 없어요. 다섯 자 채우느라 고생했어요.", "그런 코드는 없어요. 다섯 자 채우느라 고생했어요."],
  "BITCH": ["s", "그런 코드는 없어요. 다섯 자는 맞췄네요.", "그런 코드는 없어요. 다섯 자는 맞췄네요."],
  "ASSHO": ["s", "그런 코드는 없어요.", "그런 코드는 없어요."],
  "DICKS": ["s", "그런 코드는 없어요.", "그런 코드는 없어요."],
  "PENIS": ["s", "생물 단원 코드는 선생님이 따로 줘요.", "생물 단원 코드는 선생님이 따로 줘요."],
  "TLGJA": ["k", "한/영 키가 영어예요. 시험 코드는 영어 다섯 자예요.", "시험 코드는 영어 다섯 자예요."],
  "EKQWL": ["k", "답지는 코드로 안 나와요. 한/영 키도 확인해요.", "답지는 코드로 안 나와요."],
  "AHFFK": ["k", "한/영 키가 영어예요. 몰라도 돼요, 그래서 푸는 거예요.", "몰라도 돼요, 그래서 푸는 거예요."],
  "WHFFU": ["k", "한/영 키가 영어예요. 세수 한 번 하고 와요.", "세수 한 번 하고 와요."],
  "WLQDP": ["k", "한/영 키가 영어예요. 종 치면 가요.", "종 치면 가요."],
  "SHWOA": ["k", "한/영 키가 영어예요. 재미는 점수 나오면 생겨요.", "재미는 점수 나오면 생겨요."],
  "RHDQN": ["k", "한/영 키가 영어예요. 공부하러 온 거 맞네요.", "공부하러 온 거 맞네요."],
  "EOQKR": ["k", "한/영 키가 영어예요. 대박은 채점 뒤에.", "대박은 채점 뒤에."],
  "ANJDK": ["k", "한/영 키가 영어예요. 여기는 코드 다섯 자 넣는 곳이에요.", "여기는 코드 다섯 자 넣는 곳이에요."],
  "RORNF": ["k", "한/영 키가 영어예요. 꿀은 없어요.", "꿀은 없어요."],
  "DKSSU": ["k", "한/영 키가 영어예요. 안녕하세요.", "안녕하세요."],
  "GKRRY": ["k", "한/영 키가 영어예요. 네, 학교예요.", "네, 학교예요."],
  "ZZZZZ": ["k", "한/영 키가 영어예요. ㅋㅋㅋㅋㅋ 는 들었어요.", "ㅋㅋㅋㅋㅋ 는 들었어요."],
  "GGGGG": ["k", "한/영 키가 영어예요. ㅎㅎㅎㅎㅎ.", "ㅎㅎㅎㅎㅎ."],
  "BBBBB": ["k", "한/영 키가 영어예요. 울지 말고요.", "울지 말고요."],
  "DDDDD": ["k", "한/영 키가 영어예요. ㅇㅇ, 코드는요?", "ㅇㅇ, 코드는요?"],
  "HELLO": ["j", "안녕하세요. 코드는요?", "안녕하세요. 코드는요?"],
  "ADMIN": ["j", "관리자 문은 여기가 아니에요.", "관리자 문은 여기가 아니에요."],
  "LOGIN": ["j", "이미 들어와 있어요.", "이미 들어와 있어요."],
  "GUEST": ["j", "어서 오세요. 코드는 선생님께 받아요.", "어서 오세요. 코드는 선생님께 받아요."],
  "TESTS": ["j", "시험은 코드가 있어야 열려요.", "시험은 코드가 있어야 열려요."],
  "TEST1": ["j", "시험은 코드가 있어야 열려요.", "시험은 코드가 있어야 열려요."],
  "12345": ["j", "비밀번호도 이렇게 하면 안 돼요.", "비밀번호도 이렇게 하면 안 돼요."],
  "00000": ["j", "코드에는 0 이랑 1 을 아예 안 써요.", "코드에는 0 이랑 1 을 아예 안 써요."],
  "11111": ["j", "코드에는 0 이랑 1 을 아예 안 써요.", "코드에는 0 이랑 1 을 아예 안 써요."],
  "AAAAA": ["j", "비명은 시험 끝나고.", "비명은 시험 끝나고."],
  "ABCDE": ["j", "알파벳 순서는 맞아요.", "알파벳 순서는 맞아요."],
  "QWERT": ["j", "키보드 첫 줄 잘 치네요.", "키보드 첫 줄 잘 치네요."],
  "ASDFG": ["j", "둘째 줄도 잘 치네요.", "둘째 줄도 잘 치네요."],
  "CHEAT": ["j", "그 기능은 없어요. 앞으로도요.", "그 기능은 없어요. 앞으로도요."],
  "HACKS": ["j", "그런 문은 없어요.", "그런 문은 없어요."],
  "HACKE": ["j", "그런 문은 없어요.", "그런 문은 없어요."],
  "ANSWE": ["j", "답은 풀어야 나와요.", "답은 풀어야 나와요."],
  "PASSW": ["j", "비밀번호는 여기 넣는 게 아니에요.", "비밀번호는 여기 넣는 게 아니에요."],
  "MONEY": ["j", "돈으로 사는 점수는 없어요.", "돈으로 사는 점수는 없어요."],
  "PIZZA": ["j", "급식 메뉴는 급식 사이트에 있어요.", "급식 메뉴는 급식 사이트에 있어요."],
  "SLEEP": ["j", "자면 시험지가 안 열려요.", "자면 시험지가 안 열려요."],
  "LOLOL": ["j", "웃는 건 좋아요. 코드도 주세요.", "웃는 건 좋아요. 코드도 주세요."],
  "XXXXX": ["j", "다 틀렸다는 뜻은 아니죠?", "다 틀렸다는 뜻은 아니죠?"],
  "HELPP": ["j", "코드는 선생님이 알려 줘요.", "코드는 선생님이 알려 줘요."],
  "HELPM": ["j", "코드는 선생님이 알려 줘요.", "코드는 선생님이 알려 줘요."],
};
const EGG_RESERVED = ["2MH41", "RUNAW", "ANECD", "RIPPL", "JUSTH", "IEFJS", "DKCLA", "BLACK", "KARMA", "RNLFH"];   // FEIN 은 4자, IEFJS 는 I 가 있어 진짜 코드가 될 수 없지만 열기 버튼을 끄려고 넣음
// 코드 칸 정리: 보통은 5자, 이스터에그 단어의 앞부분을 치는 중일 때만 8자까지
const cleanCodeEgg = (v) => { const s = String(v == null ? "" : v).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); return s.length > 5 && Object.keys(EGG_WORDS).some((w) => w.startsWith(s)) ? s : s.slice(0, 5); };
const EGG_APPLE = (() => { try { return /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent); } catch (e) { return false; } })();
const EGG_IMG = ["data:image/webp;base64,UklGRjYcAABXRUJQVlA4WAoAAAAQAAAAxwAAxwAAQUxQSOsKAAABCUZu20aC7dkn8/8Pp05mu0f0fwLg03YiEmEqkWtfDv7B0LkS1RRIzEQACQCMkgZQhYRr8XV4xNWHwtQXciZvtzBNhlSZBqrghk6G2rZtGPv/v9PrFhETACFJGLNmaEOEht0LKmrbBip/0kPQc5+ICZgAb/x/m3qzbdtvjLlFte2m1m6Ux47jtG3btm37PA/btm0WR+027dFGdZNtjvEibTKSzrmdehMRE4DweVUdELMWL2XuqlgLJzj3bd84i97Pf/ALpCybGt/ys48mRt5+xx99TFXT5qL/AJoCToOhX/vb1Jppc8VzyWgbI90SP521FRPvej7DnYzSvLnVtQXT5i8zPIlRNxu/7tJ6SXPm93iD0bt8xZwsE0NUHHFrCdSextIYsGmPoBNBNXNn1RZA/HF3HUvTtyATQDILdzyw0Ho+82Gy1M9YydizPIBNAFb93jfNYmTfn2zFpHYwNQC26ER49BtnYQaozvq2r6EFsJClS9FxmzWbZhJGepPO5Uj1NEBsympkvI66qXBXScPcBK/cYADOtnEy+ehpZfQivIu6C9ditjK+Ovjv2BiwtP8tIjUDjRDWSpZxEP7pbPKx4PJbQ1ozoRcfm7J2mjOOevWnxBlzU5/3Wup+m0Bh9mpkHHjds6Q5Nmvs+8EsVevHx0aWDeg45I49omMTlk6l7teJdDYwjomtqzwAOmYiVetHA4StWJywRzORnqm5MxjU3eYSZjyJhFzvw6vWj4QsWRAnNvNhNMDpuUHdex0P8KnLCFMenuMScsrUqzYwRKSxJU54gkzICZSKOzcHQpyNhGd2IRHCMSp/oxcPENaSg9QXb0VjjnCYuQwPBq3rcIkRHp6aJULtTN1Q7w1auJiwZ+AEOpd6KidcJFK8Y3WQNHUXGnOhV7gRRGZdFMs2ITGHUaDunEciYAseomzvyEGHEG5wnlBhfZDzBE6kcJDqX0Jjlk0xibDGY2iEJ05g3JzLt8VDFi0gQn3NWpcIuH4MZ9d7lUix9tUxbG+3EOdEL5V3eq/gATgbQ5ydOJHGsWZyboidi1pPoOT27WgI7EdgxwVChbXkADZ2e4xwAK+dcg6P6e50GZPymGZC1Q9TfeEsocLc5YzN2Y2EmPSexGpnnEdDrGPl2CR3PhIE5y7htYPzSATGugA2rXINcfaRqL1zzmKETfhYlJ1ihBr7kBZgoBePgHVjM3biMYmDePXgyqUYYdkUk9GJdT2CxqgdaAFch4KUJfMZg7JticcYZ862AAjniPXGqrEIOzUT6hy9oS0AnMZDMuvGYuxGog6g1F84RfR6Ri829cEo4XO0hmeREGE9eXRsXuQaoxzEWwDjoiWP6W53GY3yBJlQl4GjWAsAF28QKsxbxqiMXUgQJy/iLYBzcRAPsa7loxKb8QAaY+wn0RLe7iHWWcdolW3zTGJgL9IKuHIeD9qAjELYgROr7MNbAeKEtdgojCeI1uGDLQKcIVZY2WFyF7HZD6AxxumeluEcErRsHndXHphFsHP0hrYGytko7+hG7yLsoBm2F6UlFHosBjLrkbsYu8lBwmdpEYXBK+Ih0M1d1Rbcj8d4soN4awBXBogR1mN3Eu6fYUT3H8OqJaLuSLqDyNV+YoXutlHsJso5OoBXSiUz0g0SIPTiQQsXonfI7ESCjP0kqixidG3bvmaRbJx6ad8A6kIPsWJTlyEj1Bc9gAbBPqRKYmz+4T3ctee//uJagj48BGc9dxQemWQSpHwer5Ew7Ue3g2cEXJV93/vpBpcJdjYid9qJEet663iVnKW722lqStzRc2PgW25Lf5SwFhuR0zOQKM6crxK6iGZqY7Q5XXnEb8R1t5mA+tINaNjR21oh7RkEYYw5vbxrKG7ZXADh4UkmYZ9Dqa1x+eNENpf/6c24rjXoiKcwwg9QX+FZSAT+E79EiiHTjUBTt6NB3uAQVh1913tSDpG2x5EgZwOO0r0WCYL+Y3htkm3b7SkETAkWNo2w7eRGkHG8j+o2+IqUmeDC6k4T4wnCnSOevAaiCO7ugPIEMvEWLUCHOx9EooT9COVXydw5uYlPWn0P2ORVqG1yNAr248UTzUzetGpBPnP8QBOVPHP2xMPZqg3bRbMR5JqPlU8y9/3oly8H8ENveOHnSVOnOPfAozbMlyBEy+Wz5aPrD3+yEzcgwe3n/dGZ9oRMuORf+1XNbx/yRpRztk+KN3/XIzRVAdytwRd/+twN8QkndL3+GOPoHEQpvM1gOCl399zgbwa5F13wcTmAFM318gAIo3e+ZwFyD+DOOCpH8ZK53PgEkSaU1pUjZYMXmXqAUuDB00XL+tH3JqOGzskBSi7+GwhVNE5n9YI1PvbP2qwDHEYpt8ivHG9YHYTDeMGSb1jpWotjlLzBQ2JU0XXoPF60jXgdoK9sykKkDk7PYNFgDpV0TqEUvb0eF5GyeS2g/78JztWiCTqpFiCUPU1FalF847+JkmohzMSL1jETqQNML5wrlRTmFm5KWy1gIVYwoatRC2F+B1IumFyRGfNKJkxqqwU+bT5Fn4xLHcRkGVKyLpxqriuZMLUezlql5J31EFaalWwq1VR76ClLBZtWD2HyS1ZkLVeuB+T0wSdcCuXMrQnNxu/8oRYK2qviPnS/aam8KuT0Wue/he48YqlQUhdy+lW8UMOVcb6i27REwuXK0Oz8NooEuTaZryWX6XJtnM3drgVyBpG6kDsfo0TQh1bGeYQSO5ea4nUR1uJFOn+NygqL27KUB65cxGszaxIFdmmeqg1M7yoRDY7Vp7OBFEg4xH8X96G1GcpFEo5eU6/M4C28QMi5M9TFGbxJkbX5uepcuKVeIuET1TmBUmLnk6SqwF7KbHy+V7wmyl68SK4Dn8Iq4tr7aaxIKB/CK5L5WK96mZwPoFV5iyhlNj5zUb0azs03uRXKdeDjWDUyHz2hpULl3Xg90itRSm3+bmvUwrn+aqxYLgcOYpXI6c0U3FPzzdVIPMtTuXDeiNbBdG+fScEyHzuiVgXX/yBR8sat11EFa1x6O1I042WWauD6LBJlk099jFw+T9deKFY2kj9bKH9uPIvULJw2Z34xWelENn0BofTC8/DCiXV0DagXT+3fb6qXDTbsRyi/HHuZWNm8c2hQvQIqf35bvGQmqz4tVFEPvlCtZHn62VtaB5c/uiZerpxmfl69DqYn/0atWG7NT7tSSfEp3+VSKKHj66mo2tOrTMoEX9OO1AP4ZpASad6yMSsVVZv7pJdIvP0JauuPLshSIHYhtRF2gZRG2DIzV0geLI74whWuVFdszgrK6jZ5JUKFxefPQEoCS6j2nC4K6syh4g0vCA2QagkueBmEJk7Vh6/hBXBliOr39YLfayZD56m+c/E4ye8pFy6cQLx2OJc/kcX83smJvUdpDcXfe5CG3SOGXnv3Gbw1sMQn3ziMeJp4mcTrfhNxWkXn+kvfBm5pQrmp8Ik/eS3JaB0t8dl//fmnoak6QdxI8IF/fJUpraW7wJf/zJco2VXHzY0E/a977vsg5RYDTM156Hu+fgl4FtEod/ckcOPDr3jTOUTNaUWTG9Oe/to9ywE3R0RGCD7C3UUUoOfjb37PEUhkWlaVDJMf3rV7w2JGaSIj7phPHPzQxz81CKrZaWlFycCMlZs3rVi2YEZHpwiY3B66ceHCqWP7T5y4Bai40QKLihkj26dMn66d028OpitXBm85I1XdnNZZRMQzY5SEuzstuICAgIOD8/99AQBWUDggJBEAALBJAJ0BKsgAyAA+VSaQRiOiIaEm0OtAcAqJTdxo/QQC/AH6AfoB/AEao1vU5bv9p/evTgtv+z8lvcz1v5lfQXPF8wjns/tp6j/2O/ab3QP81+zPuk/Zr2AP59/ovWg/3nsffur7BP8J/wX/u9mf/o/uf8Dv7cfuD8Bn89/vX/46wD1Cf4B2I387/HLwV/1n9m6kT5JKiMW/jTPN2Y8AL8j/qu6sgA+rngW6lPgjXAvtnqF/zb+y+idoEeo/YM/mP9w60/oR/rx/9jPYiXgZBj/m/XNko6PcgErTt9gTPZ8optSG49dPIs3+HeMhXY+EDdQrvOLg+++bZHrM16I6meY7LOKaFu5cR0g1vL75AsszhaEd9kkutKcIWjStgcDwo+u6HDuycg0nmCcZFJJg87DNMqnvWOvDDuJtWtFRZTTx1P2I6P4yh2INFnV2RCNiQQwGIDGK2Gg4AjS+wpi+WaIviVUvCFd3igIePhcOE+ZWRCXiSDW4S4WsxHq6MRMDXBOt4P3YR7dVTV3crXPTPPKvRV8y//eoD2kMKolV0Yr2Iq+WTycUqDMGNlBB5hWga92Jb+m1DI2cZZrkRvB16lpnid715g1GBn8ur+yvh/DCbikewRkOa5jzyGdLaj2tTucAlrOFn0QSi3rpraW1lW665IFb6ukl+m0LyAiXptQkCpg0k24VQR4K4DH//ey+5qX/gqkz92XYSZ5pfQvdhw4do8DxNYbAZL0loBFCofCHGvGGvzXHSl5+xEIaOzOUDV+XZDak2G6RZwnQwo8+OWlwnHuv8gAA/t/oUSZS+zzSAuaTvhmyGLVuTaxgyVN0FGbLsjDrhta4T1MaDG6uHobk4993DQrnFEu8fuXFu3/v31GeEqfNE9vz6qvJ1tMKh7moNR75W47uZzgsuw/Kec6wbbIHiIHv7YDmh+Ly4WW1MEaN5ymnXY/PfPpzfqyH5Lmyy/aqpN6G1ytgqwRli8WMZptlRjVYF+FsC+TiH913Tf6DPpAlzFOdG/B4DJ60bhjkesidJdfYnez42pzmLRF7aqGhjaQP27iW8H/h1lcJiCcgvPEPafUAf93YBtm8OOIZ36gNw7/HdIlSaVN2AHUDBmD0F+W0V2Yiu0Ae0waBjhaG47VQ2vCEIgeiMOxI+GC//BaaVegCH64LaFjvxjYGQhmDYhXze7FeHeachF+sDkShVY9ZIttly3Gb+Ak1L08VUPZ/72xf3+HI4v56gLtTaOgokKzJu6yiGlLX5IGVucBUW4HPCWAyLEBLjof7FaeGsovIUrup8Q107KpKsNHITKdPQfgIALJ6Xx2iDuj5uEhU16wq+EFRo0ghIrdgoiZ43JLZir6osDOy/WqGIJHx+U3ymCl+0da5U+RrKf9CgxFRBXkNnMZQRtdYcMver6ibOa7tPVfOJdg/OQNLUcf1Gx3a0C63APZn4ya66w2gXPn+Rw3js4etfvJj8XVHp/kWecbrBVwJPsSJBvYJdilxiqzyJbcv10QlfXOTOYux2bpSFin9WWQwT1XH0FIc0zRt8kjh9O7aAyWODh0UuKBlVn+pkXhroV26d28PqqR6PGnmgEq9vWU60G0+y/q2c9x53262CphZ9/Fg92W4MyqlRobQZhkGmi+0VvKzFm40xr7qlFKpjGDt/QWwj5VX2ApuMc0lAtNRGQMWrLV4cPEwTRyxTMCnZe+wOHbBj3T2/3+6ZO09vsgozEISeIs6/WWHuzAsH7ul2pQWs8uLFMNBOKoVISuJcUyPhwfdGB0l/s9eQbhtvIGx9J0xxxPHkcT0KI1NZLGrTn9NvsuRiEyxOyD6UY9zm7Q4xx+sgb1dyUkR1iKiWO27TfRAUjzoScP0uTtjIXa7UMQ4vcvRK0P7lig9ZCZj6Y5MKIe5DGuqwSdJ2Qgvf2skFy4rXgVIHdfK2sRDIf+rmnTx3mGnl8crlpf6I3XsUh2YYiwoIoMzhK0gkDtEsl3o/XAugsGFceZx+nOhvajNIpZVIHzcLlBcFzUMv98HFFjq3s8R574MHFv/61NbCz9n4vf1NfkaNpeaqHaZ6U832+Y9/G+Jp34PXQ2LJPHC8Enwfu1u9PanDqdAKkirNdjrS5ZcMCRsnC8RQrUNCqsJo1+Rb1+TcVkWLilrYBij7no35ZbCd5ZLaYRZ/xVsQH4LmVnMDQBD1lxwfq+/am4M9ifrBaiBmU+LJMBaSdw2XqZaQxDztcgjdR7w9+g6SJWOpDpvQSTa9Djvhv1FqMqqbiP8CXDJyYSZnB5XH4hXAIag1zAAFBOwbHyb7qwTPrCa9CAT67w6rY37Lvxm6a9dyL8emIoEkKpC8OBWlFcxBLTQF4CwUnXSgeBa4vnZVsl90pb5sfMzdUw4a3gjv+JfXVL1133dplkYT5yrPMQURBafxZqUyOmXbrgu0AW9v2Uy+lIw8jPdk/IUx3b+00Y5uh2mhaHxuiADPNbv0fFpieLcW1eapM75rSinYjKDO5QWXRu4ScVA1LyyLpf65BP3pIXnZiiCWSdrHLXiRdkIoK1OFyoN4i8Phbl3/VFKVLbbKkMsIjkCdNu6Mu7eyV6ci58j0F5WRckEHwt4ketcmWnB3dQ7op7rEZ7FFNB4Iu27aQRtios6n2E0ThIfddVCyNIPhAVm451dt0MTVrfJ2RU6RQ7pyE9le+UpNhqphwH+UGg3lUn2bAa0YPW84eES9McvwpheZbP+qQzAoYV+dgCn5QVDfNvQlbn+T6zCQY5mBRYlS1qKoC1NHpjqnzvbmbbuHs/QpJ7qAqnJPJOAMS67XRcwfR7jXAB+SwtaBQSVz0FvvuFWv6NX9j/mfEkgPJPHHkcl8Sty0SbGPPnUnqaVvM35envKUZQ58ubfG02ph6K/UDCye/luOrwANLqP7KqEvps2J+gQYe27Eh+8G4gQ1atCWqEBylQICnCifrytg+VzDCMz3eZbchHypxZUQNN4neatCtWViKa5pN9wNLHq+eMUsZHoyJVRBLw37JkKBhIIs1NfGRaN7bhHlwY4b7D61kj7fbj6cAHu88Vj8ZFRdQ1CjZEbh/PLu/vBphH7ftzIfqQQRix9r7etIp/yqxEJvkdutm7ssfsZJ0MzE/PVm7uwm+i6j/yuZ38qb4qeA4i0zRMfPcIM5j1oSThZ4zVX+slv3xawrkXXaNU7buzuh+ZZ5XbqUNAGhlSv1h8/vkXXxk0zcpxF34wqUnUaIsaE+67vmy99s3q5AodXskyHqF7abIUdGnxWDirXi/E7grpdXO+2aN6mYXQi7VQrc/bH6WtTWia2YpxwdX+pYl5bJjMQK7eyoikOq/6RNIVQC0IzxN125DQKyNfkMQSHxj3GDqgPgR8jgTjnLse2pX/kmB9Kpu0bvIkpVseUN+bThMp6f35k5VymicyrGbLQy63gATFEOv5kMGqHulDem7MqEfVoy7K7n+ctDaCdoywHGd5uYbAYVAN0uQq2uasnsHMT98CnXXEUK6k0gI81rYZ88RIfOcTtWO3E3h3M8mFuxtU4orKshzDmNdjGQo67NVKTon1rWe0rYtiGaXGtXxav0ljI9P3yfD6rJ/y9uqQZVK2zma6AFJAvTfd+1ikusKPnJpjmLnHor2rZ64ItxXkHzZiS2BSCQxuGZjU227OYPL3/GBbJYgBqBopLT8MN5j3lw4LlNoVjUTHqNzeTHzbDs16Txv1Rpl1RAwpcivW/2efCbiZX6Z2Dbki/I7Pzo5kw+utN9/5pUjoCkn7+SB8E1YIbOQUMVN19MojH23MZtF7XL9PN6k66jZW3xYuwyi0UwfFmoAs3gzK5tW6xb2bpvYdTaViCf2y6oQnRFO+ZzUyin20Jqf+8wYvKUVWuc1grDHjNFzQ2WYWprewNExbg8xy7m/LsbQ7gJrY5axzdONF8uL1eCUdFgNgJ+05f8tvrhbs6/f2yssblgm72UnTN6Y2sQbW3Np0m/uHEd9t5wvMc/67jItg0G/GhAIo+gm+7GqX/sLCaSqbfOOw607MuZp5vkppxwsKZ91mdL446syKjlCV0aS+QosUi9PAw2Notfrq012ryi7YYDk6Gg2dHi1n+fBUqRYE1DEXgizHnisC1ox0tg5xK8TN4dvssfS0w4CMjsviQodAdah8O3Uze3z5K+rLmUfiqW2AmpF91Pwgs03gICGCs4S9ige1QQq/VlxPIs5dBBLCY6wNQU/s9ZblFyNhjW0xdOmmUlYabAhHr7F838opEVuprAqxzvj+QboaqU1UW7Qqn11uAeRJVyDULCis5G2E7+9zF2PAujCjX5Wm352D75XgHyjVYKYP9RFdrs7F18INdqCaOjh46A6OeBRGm3xLx3tBAgRGmiryG/Fy30u1nNH6nQJFjp5D6kMlw29kx1ODfifZSvBI5eXOa5EW7/GTdEUabxV7P2mhHo5w3P59Q4wPNJJnM8jcoKqPihK/HWmZ3h1Oiu0tXzLqabZ8U6ATbozI/IRwtTRf4iMYs8YLmeoTP36ApstwJ9xnRTmqYPdGEx1mnzWDY9OzjZOxR2LCp0oe5TESRlGJ2gA7jmHjYrXTh0LDFpGxir+BZUHa5FUuK83suiJKmig5zjiK1Wu4neD0KQ0K2ljQjLhnKnR4Dz2uDwpkvh5ImbeSsUwv9UxLu7mlHZCVoU6gs0LyVd0Zivo53jm/z3BIeCeehbPtCzvX7QLcTSEj6NrZo21WleFJJBLaPTghu2rR5YDk6HIrwqMsZ0xNP/SL/S7VuOr6j+v8F+KFaOZ3krOMsto0NSHy8S5b/mYT9FuSGAxSVewCtV6tLYhVNXY1TZdO/7SkvEZ4roSWoP8KkgSzSyshnmE4Imy0jib43U5tEJfkbY73lAn880hhiLMgbeYTwjxo3JhoLADyBRYQGfwmgGwNoHXeiskKt1q9WcfSBrDRfmNt27EjkRAFIHXbZ0BA3ch7QwlL0a8HfwFXhXxQTvK1A8JL3uMFc2VcYOLbzCghu8g/lVBhAzIfxE8FOJxD15gIw7oKrMfP4cmDflMdifqwSP1c8piaDSqF/kYLJCmClXzK3PLsgHiJ14VcJz/tctRVJkzlzY729L3FER/7axLlO7buGpX/bcUbOl7wOcQeKY4OV/yZzj2dX5UC4uNUqwYKxq1ATQ8jSlWdT0IKQAg7AB/ZgTcwzw+Z838of5y4U3iGe0hQ0MDCJYmkuU6lijJDKOuEXjluFk6rMH12/zy0XfQXMNB7ZK4ihzQV2WlD4eFMPcVH8h6m0/SXjA4MqMG4JOZfrQ+AOIj9g1q8Jq27tUFDHDBfEiwsin4pvGWxOkVGhxItgxfCa7nKhEkDscJXk4hmC+gDuHem/Fjdx5GzQ03S72RcTXLXsdIn+7qhIcIxScyk0ueIk1NyU4kltSSEtJbAxXR0ZiS9qUokkCQxVV6Q/lRJEZc5u+Z8A+peJycdHaXakl3E0Xl3lFdOCUCE+YH1h/0bM7BD2SlCrTDZMa6D1lKyl9OFunhsE7h1bUwL6ihpZwz4V2gXKYz9xilvnAfUlC7MsOmSatM/kvNF3JeTKQu2tUUqgFbps0L2T5zMhUE2mJ29Yg8mTpl6mgnWnLlRM9LX86xJk3smgn8r7X107TP9aVEQxqZP9zztAPeR0LWCujtS3DN37SYoxiR60C7g8J0GLCscQAd9+Vx6a35/XEE3pOdj28HKeHeXWo2xzFJwxMG5K06fv6FDc/2ABHyCJvRX8BUrSH6SY17vQvkqnV7x8J13f2rdZwQ2Lhn/7F3fh0B4jEMV2FJEEBDyFGcgL8HG/cA3BQewUxLdFhjanl3ILcLT9lByr0QYxRUCibuo+V91/gex7yY7PXvbxsl24iJzwr5MYKHsueAAAAAAA",
  "data:image/webp;base64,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",
  "data:image/webp;base64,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"];
const EGG_THEME = "2mh41k";
/* 숨은 테마 묶음(2026-12-13 사용자 "다 테마로"): 단어 이스터에그마다 하나. 찾은 기기에서만 계정 → 화면 색 '숨은 테마'에 보인다 */
const THEME_RUNAWAY = { bg: "#0A0808", card: "#171112", field: "#211819", ink: "#F4F1EA", inkMid: "#DCD3CB", sub: "#B3A69F", line: "#3B2A2B", lineSoft: "#251B1C", accent: "#FF3B4A", accentSoft: "#3A1418", good: "#7FD79A", goodSoft: "#14301E", warn: "#F0B84A", warnSoft: "#3A2C10", bad: "#FF6B5B", badSoft: "#3B1A17", shadow: "none", dim: "rgba(0,0,0,.6)", onAccent: "#160204", warnLine: "#5A4A1E", badChip: "#C62828", onBadChip: "#FFFFFF", warnChip: "#F0B84A", onWarnChip: "#000000" };   // 검정·빨강·상아
const THEME_ANECDOTE = { bg: "#0E0E0E", card: "#181818", field: "#222222", ink: "#EDEDED", inkMid: "#D0D0D0", sub: "#A6A6A6", line: "#343434", lineSoft: "#232323", accent: "#F2F2F2", accentSoft: "#2C2C2C", good: "#B7D9BC", goodSoft: "#1E2A20", warn: "#E3CF9A", warnSoft: "#2E2918", bad: "#F0A39A", badSoft: "#33201E", shadow: "none", dim: "rgba(0,0,0,.6)", onAccent: "#000000", warnLine: "#4A4330", badChip: "#B23A30", onBadChip: "#FFFFFF", warnChip: "#E3CF9A", onWarnChip: "#000000" };   // 흑백 필름
const THEME_RIPPLE = { bg: "#ECECEA", card: "#FFFFFF", field: "#F5F5F4", ink: "#0B0B0B", inkMid: "#2A2A2A", sub: "#5C5C5C", line: "#CFCFCC", lineSoft: "#E2E2DF", accent: "#C8101C", accentSoft: "#FBE4E5", good: "#1E7A47", goodSoft: "#E3F2E8", warn: "#8A6100", warnSoft: "#FBF0D6", bad: "#C8101C", badSoft: "#FBE4E5", shadow: "0 1px 2px rgba(0,0,0,.08)", dim: "rgba(0,0,0,.45)", onAccent: "#FFFFFF", warnLine: "#E3C77A", badChip: "#C8101C", onBadChip: "#FFFFFF", warnChip: "#F2C14E", onWarnChip: "#000000" };   // 흰 캔버스·검정·빨간 물감(파급효과 표지 분위기, 그림은 안 씀)
/* 두 번째 묶음 테마(2026-12-13 사용자 "커버랑 나무위키 보고 다시"): 각 커버의 색과 분위기를 참고만 하고 그림은 안 씀 */
const THEME_FEIN = { ...THEME_RUNAWAY, bg: "#070202", card: "#140808", field: "#1E0B0B", ink: "#F6EEEE", inkMid: "#DCCFCF", sub: "#AE9C9C", line: "#3E1A1A", lineSoft: "#251010", accent: "#E0283C", accentSoft: "#3A0A12", onAccent: "#FFFFFF" };   // 사용자 "검붉은 느낌 번쩍이고 위압감"(2026-12-13)
const THEME_JUSTHIS = { ...THEME_RUNAWAY, bg: "#5E0C08", card: "#FBE4E0", field: "#FFF4F2", ink: "#F7E8E5", inkMid: "#EFD6D1", sub: "#D8AFA8", line: "#E7B9B1", lineSoft: "#F2CEC8", accent: "#D91F16", accentSoft: "#F7CBC4", onAccent: "#FFFFFF" };   // 사용자 "바탕 어둑, 카드 밝게, 글씨 잘 보이게"(2026-12-13): 짙은 빨강 바탕 위 글씨는 밝게, 밝은 카드 안 글씨는 남색(아래 CSS)
const THEME_IRONY = { ...THEME_RIPPLE, bg: "#DCEBFA", card: "#FFFFFF", field: "#F1F7FE", ink: "#0E2240", inkMid: "#22385A", sub: "#4D6280", line: "#BCD3EC", lineSoft: "#DCE8F6", accent: "#1F63D6", accentSoft: "#E1ECFC", onAccent: "#FFFFFF" };   // 살아숨셔 4: 구름 낀 하늘
const THEME_MORNING = { ...THEME_RIPPLE, bg: "#F6F1E6", card: "#FFFDF8", field: "#FBF7EE", ink: "#1A1714", inkMid: "#3A342D", sub: "#6B6157", line: "#D9CFBE", lineSoft: "#EAE2D3", accent: "#C25410", accentSoft: "#FBE7D3", onAccent: "#FFFFFF" };   // 아침에: 종이 위 펜 스케치 + 노란 수채 햇빛
const THEME_BLACKNUT = { ...THEME_ANECDOTE, bg: "#111111", card: "#1A1A1A", field: "#222222", ink: "#CFCCC8", inkMid: "#B6B3AF", sub: "#8C8985", line: "#2F2F2F", lineSoft: "#222222", accent: "#B3B0AC", accentSoft: "#2A2A2A", onAccent: "#141414" };   // + "흰색도 회색빛, 전체적으로 칙칙"   // 흑백 사진. 사용자 "노 레드 온리 블랙"(2026-12-13): 테마엔 빨강 없음(효과의 CENSORED 도장만 빨강)
const THEME_KARMA = { ...THEME_ANECDOTE, bg: "#050506", card: "#111114", field: "#19191D", ink: "#F2F4F7", inkMid: "#D3D7DD", sub: "#9EA4AD", line: "#2E3036", lineSoft: "#1C1D21", accent: "#D7DCE3", accentSoft: "#2A2C31", onAccent: "#0A0B0D" };   // KC3: 검정 위 크롬 은색
const THEME_GWIRO = { ...THEME_RIPPLE, bg: "#EEE5D3", card: "#FBF6EC", field: "#F6EFE1", ink: "#1E1A16", inkMid: "#3B342C", sub: "#6A5F52", line: "#D6C9B1", lineSoft: "#E7DDCA", accent: "#8A4F1E", accentSoft: "#F2E2CC", onAccent: "#FFFFFF" };   // Back To The Soul Flight: 골판지 CD·흑백 꽃무늬
const THEME_BANGHAK = { ...THEME_ANECDOTE, bg: "#0B1020", card: "#141B30", field: "#1B2339", ink: "#E9EDF7", inkMid: "#CCD3E3", sub: "#959FB8", line: "#2B3554", lineSoft: "#1C2440", accent: "#9DBBFF", accentSoft: "#1F2B4D", onAccent: "#0B1020" };   // 시험 끝난 날 이스터에그(2026-12-14): 새벽 남색, 아래 가장자리에 해 뜨기 전 보랏빛
const EGG_THEMES = [
  { id: "2mh41k", label: "2MH41K", key: "egg2mh", bg: "#060A06", vars: THEME_2MH },
  { id: "runaway", label: "RUNAWAY", key: "egg:runaway", bg: "#0A0808", vars: THEME_RUNAWAY },
  { id: "anecdote", label: "THE ANECDOTE", key: "egg:anecdote", bg: "#0E0E0E", vars: THEME_ANECDOTE },
  { id: "ripple", label: "파급효과", key: "egg:ripple", bg: "#ECECEA", vars: THEME_RIPPLE, light: true },
  { id: "fein", label: "FE!N", key: "egg:fein", bg: "#050505", vars: THEME_FEIN },
  { id: "justhis", label: "THISISJUSTHIS", key: "egg:justhis", bg: "#5E0C08", vars: THEME_JUSTHIS },
  { id: "irony", label: "IE러니", key: "egg:irony", bg: "#DCEBFA", vars: THEME_IRONY, light: true },
  { id: "morning", label: "아침에", key: "egg:morning", bg: "#F6F1E6", vars: THEME_MORNING, light: true },
  { id: "blacknut", label: "BLACKNUT", key: "egg:blacknut", bg: "#111111", vars: THEME_BLACKNUT },
  { id: "karma", label: "KARMA COLLECTOR", key: "egg:karma", bg: "#050506", vars: THEME_KARMA },
  { id: "gwiro", label: "귀로", key: "egg:gwiro", bg: "#EEE5D3", vars: THEME_GWIRO, light: true },
  { id: "banghak", label: "방학", key: "egg:banghak", bg: "#0B1020", vars: THEME_BANGHAK },
];
// 두 번째 묶음 테마의 큰 띠·과목 칩·로고 색: [id, 큰 띠, 과목 칩, 로고 채움, 그라데이션 밝은 쪽, 어두운 쪽]
const EGG_PAINT = [
  ["fein", "linear-gradient(180deg,#5A0008,#120000)", "linear-gradient(120deg,#B3121A,#2A0004)", "#8E0E1A", "#E0283C", "#2A0004"],
  ["justhis", "linear-gradient(120deg,#E8261C,#9E140D)", "linear-gradient(120deg,#FF5A4A,#B8150E)", "#D91F16", "#FF7A6E", "#9E140D"],
  ["irony", "linear-gradient(120deg,#6FB4F2,#1F63D6)", "linear-gradient(120deg,#5AA7F0,#2A55B8)", "#1F63D6", "#8CC6F6", "#1F4FA8"],
  ["morning", "linear-gradient(120deg,#FFC94A,#EE7426)", "linear-gradient(120deg,#F6A23A,#B4500F)", "#E0701F", "#FFD15A", "#C25410"],
  ["blacknut", "linear-gradient(120deg,#2E2E2E,#141414 70%)", "linear-gradient(120deg,#3A3A3A,#161616)", "#2A2A2A", "#B3B0AC", "#161616"],
  ["karma", "linear-gradient(160deg,#3A3E44,#0C0D0F 50%,#5A6068)", "linear-gradient(160deg,#6A7078,#16181B 55%,#8A9098)", "#5A6068", "#E3E7EB", "#202226"],
  ["gwiro", "linear-gradient(120deg,#B88A55,#5A3A1E)", "linear-gradient(120deg,#A0723F,#3A2614)", "#8A4F1E", "#C9A574", "#3A2614"],
  ["banghak", "linear-gradient(165deg,#1E2C5C,#0E1530 55%,#3B2F63)", "linear-gradient(120deg,#3A5BB0,#1A2550)", "#3A5BB0", "#9DBBFF", "#1A2550"],
];
const eggThemeById = (id) => EGG_THEMES.find((t) => t.id === id) || null;
const eggThemeOpenId = (id) => { const t = eggThemeById(id); try { return !!t && localStorage.getItem(LS_PREFIX + t.key) === "1"; } catch (e) { return false; } };
const eggThemeUnlockId = (id) => { const t = eggThemeById(id); try { if (t) localStorage.setItem(LS_PREFIX + t.key, "1"); } catch (e) {} };
const eggThemeOpen = () => eggThemeOpenId(EGG_THEME);
const eggThemeUnlock = () => eggThemeUnlockId(EGG_THEME);

const FONT =
  "'Pretendard','Apple SD Gothic Neo','Malgun Gothic',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";

/* ── 저장소 어댑터 ───────────────────────────────
   claude.ai 아티팩트의 window.storage(개인/공유)를 우선 사용하고,
   없으면 localStorage, 그것도 안 되면 메모리에 보관합니다.
   shared=true 인 키는 코드 공유용(다른 사람이 읽음), false 는 내 것. */
const mem = {};
const LS_PREFIX = "exam-maker:";

/* ── 테마(밝게/어둡게/기기 설정) + 전역 CSS ───────
   C 의 값이 CSS 변수라 화면 코드는 그대로 두고 :root 변수만 바꾸면 테마가 바뀐다. */
/* 학교·학년·학년도(이 브라우저에 저장). 기본 상현고 1학년 2026 — AI 문제 만들기의 교과서 자동 선택에 쓴다 */
const SCHOOL_DEFAULT = { school: "상현고", grade: 1, year: 2026 };
const schoolGet = () => { try { return Object.assign({}, SCHOOL_DEFAULT, JSON.parse(localStorage.getItem(LS_PREFIX + "school") || "{}")); } catch (e) { return { ...SCHOOL_DEFAULT }; } };
const schoolSet = (v) => { try { localStorage.setItem(LS_PREFIX + "school", JSON.stringify(v)); } catch (e) {} };
const tbLabel = (t) => t ? `${t.publisher ? t.publisher + " " : ""}${t.subject}${t.author ? " (" + t.author + ")" : ""}` : "";
/* 과목 글자(예: "통합과학", "한국사 1단원")로 교과서 목록에서 가장 맞는 것을 고른다 */
function pickTextbook(tbs, text, grade) {
  const norm = (v) => String(v || "").replace(/[\s·]/g, "");
  const t = norm(text); if (!t || !tbs.length) return -1;
  let best = -1, bestScore = 0;
  tbs.forEach((tb, i) => {
    if (grade && tb.grade && tb.grade !== grade) return;   // 다른 학년 과목은 고르지 않는다
    const base = norm(tb.subject).replace(/\d+$/, ""); if (!base) return;
    let sc = 0;
    if (t.startsWith(norm(tb.subject))) sc = 3; else if (t.includes(base) || base.includes(t)) sc = 2;
    if (sc && grade && tb.grade === grade) sc += 0.5;
    if (sc > bestScore) { bestScore = sc; best = i; }
  });
  return best;
}
const themeGet = () => { try { return localStorage.getItem(LS_PREFIX + "theme") || "auto"; } catch (e) { return "auto"; } };
function applyTheme() {
  const pref = themeGet();
  // 2MH41K 테마면 주소창·상태 표시줄 색도 맞춘다(원래 값은 data-c 에 두고 되돌림)
  try { document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { if (!m.dataset.c) m.dataset.c = m.content; m.content = eggThemeById(pref) ? eggThemeById(pref).bg : m.dataset.c; }); } catch (e) {}
  if (eggThemeById(pref)) { document.documentElement.setAttribute("data-theme", pref); return; }
  let dark = pref === "dark";
  if (pref === "auto") { try { dark = window.matchMedia("(prefers-color-scheme: dark)").matches; } catch (e) {} }
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}
const themeSet = (v) => { try { v === "auto" ? localStorage.removeItem(LS_PREFIX + "theme") : localStorage.setItem(LS_PREFIX + "theme", v); } catch (e) {} applyTheme(); };
const themeVars = (t0) => { const t = { cardLine: t0.line, navOn: t0.card, ...t0 }; return Object.keys(t).map((k) => `--em-${k}:${t[k]};`).join(""); };
const UI_CSS = `
:root{${themeVars(THEME_LIGHT)}color-scheme:light;}
:root[data-theme="dark"]{${themeVars(THEME_DARK)}color-scheme:dark;}
html,body{background:${C.bg};}
${EGG_THEMES.map((t) => `:root[data-theme="${t.id}"]{${themeVars(t.vars)}color-scheme:${t.light ? "light" : "dark"};background:${t.bg};}
:root[data-theme="${t.id}"] body,:root[data-theme="${t.id}"] .em-root{background:transparent !important;}`).join("\n")}
:root[data-theme="runaway"] body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(70% 45% at 50% -8%,rgba(226,40,58,.32),rgba(226,40,58,0) 70%);}
:root[data-theme="runaway"] body::after{content:"";position:fixed;right:8vmin;bottom:0;z-index:-1;pointer-events:none;width:7vmin;height:34vh;border-radius:0 0 6px 6px;background:#F4F1EA;opacity:.05;}
:root[data-theme="runaway"] .em-hero{background:linear-gradient(120deg,#2A0F12,#C21F30) !important;box-shadow:0 8px 24px rgba(226,40,58,.2) !important;}
:root[data-theme="runaway"] .em-subj{background:linear-gradient(120deg,#E2283A,#5A0E16) !important;}
:root[data-theme="runaway"] .em-subj[data-k="book"]{background:linear-gradient(120deg,#5A4F4B,#2A2324) !important;}
:root[data-theme="runaway"] [fill="#0066CC"]{fill:#C21F30;} :root[data-theme="runaway"] [stroke="#0066CC"]{stroke:#C21F30;}
:root[data-theme="runaway"] stop[stop-color="#4A9EFF"]{stop-color:#FF3B4A;} :root[data-theme="runaway"] stop[stop-color="#0066CC"]{stop-color:#5A0E16;}
:root[data-theme="anecdote"] body::before{content:"";position:fixed;inset:-50%;z-index:-1;pointer-events:none;opacity:.05;background-image:repeating-radial-gradient(circle at 17% 32%,#fff 0 1px,transparent 1px 3px),repeating-radial-gradient(circle at 73% 61%,#fff 0 1px,transparent 1px 4px);animation:emWGrain .6s steps(4) infinite;}
:root[data-theme="anecdote"] body::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,.55));}
:root[data-theme="anecdote"] .em-hero{background:linear-gradient(120deg,#3A3A3A,#141414) !important;box-shadow:none !important;}
:root[data-theme="anecdote"] .em-subj{background:linear-gradient(120deg,#6A6A6A,#2A2A2A) !important;}
:root[data-theme="anecdote"] [fill="#0066CC"]{fill:#3A3A3A;} :root[data-theme="anecdote"] [stroke="#0066CC"]{stroke:#3A3A3A;}
:root[data-theme="anecdote"] stop[stop-color="#4A9EFF"]{stop-color:#8A8A8A;} :root[data-theme="anecdote"] stop[stop-color="#0066CC"]{stop-color:#2A2A2A;}
:root[data-theme="ripple"] body::before{content:"";position:fixed;right:-6vmin;bottom:9vh;z-index:-1;pointer-events:none;width:40vmin;height:34vmin;transform:rotate(-4deg);opacity:.55;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 170'%3E%3Cellipse cx='74.3' cy='73.2' rx='7.7' ry='6.9' transform='rotate(0 74.3 73.2)' fill='%23C8101C'/%3E%3Cellipse cx='76.9' cy='71.3' rx='6.0' ry='5.6' transform='rotate(0 76.9 71.3)' fill='%23C8101C'/%3E%3Cellipse cx='79.8' cy='73.2' rx='4.4' ry='4.2' transform='rotate(0 79.8 73.2)' fill='%23C8101C'/%3E%3Cellipse cx='84.6' cy='73.8' rx='7.9' ry='7.3' transform='rotate(0 84.6 73.8)' fill='%23C8101C'/%3E%3Cellipse cx='78.1' cy='72.1' rx='6.1' ry='5.0' transform='rotate(0 78.1 72.1)' fill='%23C8101C'/%3E%3Cellipse cx='78.0' cy='72.2' rx='5.9' ry='5.2' transform='rotate(0 78.0 72.2)' fill='%23C8101C'/%3E%3Cellipse cx='73.6' cy='71.5' rx='6.0' ry='5.6' transform='rotate(0 73.6 71.5)' fill='%23C8101C'/%3E%3Cellipse cx='76.8' cy='78.9' rx='8.0' ry='7.7' transform='rotate(0 76.8 78.9)' fill='%23C8101C'/%3E%3Cellipse cx='77.4' cy='73.5' rx='5.2' ry='4.2' transform='rotate(0 77.4 73.5)' fill='%23C8101C'/%3E%3Cellipse cx='107.4' cy='91.8' rx='4.7' ry='2.5' transform='rotate(28 107.4 91.8)' fill='%23C8101C'/%3E%3Cellipse cx='134.4' cy='109.9' rx='1.5' ry='0.8' transform='rotate(28 134.4 109.9)' fill='%23C8101C'/%3E%3Cellipse cx='97.9' cy='86.0' rx='5.8' ry='3.1' transform='rotate(28 97.9 86.0)' fill='%23C8101C'/%3E%3Cellipse cx='139.8' cy='102.5' rx='1.5' ry='0.8' transform='rotate(28 139.8 102.5)' fill='%23C8101C'/%3E%3Cellipse cx='118.9' cy='98.4' rx='3.3' ry='1.7' transform='rotate(28 118.9 98.4)' fill='%23C8101C'/%3E%3Cellipse cx='93.5' cy='79.3' rx='7.6' ry='4.0' transform='rotate(28 93.5 79.3)' fill='%23C8101C'/%3E%3Cellipse cx='130.4' cy='92.6' rx='2.6' ry='1.4' transform='rotate(28 130.4 92.6)' fill='%23C8101C'/%3E%3Cellipse cx='94.9' cy='78.3' rx='7.1' ry='3.7' transform='rotate(28 94.9 78.3)' fill='%23C8101C'/%3E%3Cellipse cx='97.5' cy='82.8' rx='5.9' ry='3.1' transform='rotate(28 97.5 82.8)' fill='%23C8101C'/%3E%3Cellipse cx='97.6' cy='84.2' rx='5.1' ry='2.7' transform='rotate(28 97.6 84.2)' fill='%23C8101C'/%3E%3Cellipse cx='124.2' cy='90.2' rx='3.5' ry='1.9' transform='rotate(28 124.2 90.2)' fill='%23C8101C'/%3E%3Cellipse cx='100.3' cy='81.9' rx='7.0' ry='3.7' transform='rotate(28 100.3 81.9)' fill='%23C8101C'/%3E%3Cellipse cx='131.4' cy='96.5' rx='3.8' ry='2.0' transform='rotate(28 131.4 96.5)' fill='%23C8101C'/%3E%3Cellipse cx='99.7' cy='82.7' rx='6.7' ry='3.5' transform='rotate(28 99.7 82.7)' fill='%23C8101C'/%3E%3Cellipse cx='124.2' cy='89.9' rx='4.8' ry='2.5' transform='rotate(28 124.2 89.9)' fill='%23C8101C'/%3E%3Cellipse cx='100.3' cy='81.9' rx='6.5' ry='3.4' transform='rotate(28 100.3 81.9)' fill='%23C8101C'/%3E%3Cellipse cx='68.6' cy='89.3' rx='1.0' ry='0.7' transform='rotate(118 68.6 89.3)' fill='%23C8101C'/%3E%3Cellipse cx='100.9' cy='86.6' rx='1.4' ry='1.0' transform='rotate(32 100.9 86.6)' fill='%23C8101C'/%3E%3Cellipse cx='60.6' cy='59.1' rx='1.9' ry='1.3' transform='rotate(216 60.6 59.1)' fill='%23C8101C'/%3E%3Cellipse cx='101.8' cy='65.8' rx='2.1' ry='1.5' transform='rotate(345 101.8 65.8)' fill='%23C8101C'/%3E%3Cellipse cx='89.2' cy='59.5' rx='1.2' ry='0.8' transform='rotate(311 89.2 59.5)' fill='%23C8101C'/%3E%3Cellipse cx='105.9' cy='53.9' rx='1.4' ry='1.0' transform='rotate(327 105.9 53.9)' fill='%23C8101C'/%3E%3Cellipse cx='89.5' cy='101.0' rx='2.9' ry='2.1' transform='rotate(68 89.5 101.0)' fill='%23C8101C'/%3E%3Cellipse cx='90.1' cy='106.7' rx='2.8' ry='2.0' transform='rotate(70 90.1 106.7)' fill='%23C8101C'/%3E%3Cellipse cx='59.7' cy='58.1' rx='1.1' ry='0.8' transform='rotate(217 59.7 58.1)' fill='%23C8101C'/%3E%3Cellipse cx='113.9' cy='80.9' rx='1.4' ry='1.0' transform='rotate(13 113.9 80.9)' fill='%23C8101C'/%3E%3Cellipse cx='72.7' cy='54.1' rx='2.7' ry='1.9' transform='rotate(253 72.7 54.1)' fill='%23C8101C'/%3E%3Cellipse cx='61.9' cy='60.8' rx='1.2' ry='0.9' transform='rotate(214 61.9 60.8)' fill='%23C8101C'/%3E%3Cellipse cx='75.4' cy='58.5' rx='1.4' ry='1.0' transform='rotate(259 75.4 58.5)' fill='%23C8101C'/%3E%3Cellipse cx='46.2' cy='59.6' rx='2.2' ry='1.6' transform='rotate(201 46.2 59.6)' fill='%23C8101C'/%3E%3Cellipse cx='71.2' cy='107.2' rx='1.3' ry='0.9' transform='rotate(100 71.2 107.2)' fill='%23C8101C'/%3E%3Cellipse cx='96.9' cy='74.0' rx='1.8' ry='1.3' transform='rotate(5 96.9 74.0)' fill='%23C8101C'/%3E%3Cellipse cx='93.4' cy='78.1' rx='1.7' ry='1.2' transform='rotate(21 93.4 78.1)' fill='%23C8101C'/%3E%3Cellipse cx='64.1' cy='65.2' rx='1.7' ry='1.2' transform='rotate(205 64.1 65.2)' fill='%23C8101C'/%3E%3Cellipse cx='107.0' cy='48.3' rx='2.3' ry='1.7' transform='rotate(320 107.0 48.3)' fill='%23C8101C'/%3E%3Cellipse cx='68.2' cy='46.6' rx='1.2' ry='0.8' transform='rotate(248 68.2 46.6)' fill='%23C8101C'/%3E%3Cellipse cx='90.2' cy='74.7' rx='2.9' ry='2.1' transform='rotate(12 90.2 74.7)' fill='%23C8101C'/%3E%3Cellipse cx='66.8' cy='36.7' rx='0.9' ry='0.6' transform='rotate(252 66.8 36.7)' fill='%23C8101C'/%3E%3Cellipse cx='100.0' cy='84.0' rx='1.8' ry='1.4' transform='rotate(20 100.0 84.0)' fill='%23141414'/%3E%3Cellipse cx='123.0' cy='92.0' rx='1.4' ry='1.1' transform='rotate(20 123.0 92.0)' fill='%23141414'/%3E%3Cellipse cx='64.0' cy='90.0' rx='1.3' ry='1.0' transform='rotate(20 64.0 90.0)' fill='%23141414'/%3E%3Cellipse cx='82.0' cy='52.0' rx='1.2' ry='0.9' transform='rotate(20 82.0 52.0)' fill='%23141414'/%3E%3Cellipse cx='138.0' cy='102.0' rx='1.7' ry='1.3' transform='rotate(20 138.0 102.0)' fill='%23141414'/%3E%3C/svg%3E") center/86% no-repeat,#FFFFFF;box-shadow:0 2px 0 rgba(0,0,0,.06),14px 10px 0 rgba(0,0,0,.05);}
:root[data-theme="ripple"] body::after{content:"";position:fixed;inset:-20vh 0 0 0;z-index:-1;pointer-events:none;opacity:.06;background:repeating-linear-gradient(100deg,transparent 0 22px,#000 22px 23px,transparent 23px 61px);background-size:240px 300px;animation:emRain 1.1s linear infinite;}
@keyframes emRain{to{background-position:-50px 300px}}
@media (prefers-reduced-motion: reduce){:root[data-theme="ripple"] body::after{animation:none}}
:root[data-theme="ripple"] .em-hero{background:linear-gradient(120deg,#0B0B0B,#3A3A3A 70%,#7A0A12) !important;box-shadow:0 8px 24px rgba(0,0,0,.18) !important;}
:root[data-theme="ripple"] .em-subj{background:linear-gradient(120deg,#3A3A3A,#0B0B0B) !important;}
:root[data-theme="ripple"] .em-subj[data-k="sci"],:root[data-theme="ripple"] .em-subj[data-k="eng"]{background:linear-gradient(120deg,#E3202C,#7A0A12) !important;}
:root[data-theme="ripple"] [fill="#0066CC"]{fill:#0B0B0B;} :root[data-theme="ripple"] [stroke="#0066CC"]{stroke:#0B0B0B;}
:root[data-theme="ripple"] stop[stop-color="#4A9EFF"]{stop-color:#E3202C;} :root[data-theme="ripple"] stop[stop-color="#0066CC"]{stop-color:#0B0B0B;}
:root[data-theme="${EGG_THEME}"] body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(110% 55% at 50% 108%,rgba(255,70,56,.34),rgba(255,70,56,0) 70%);animation:em2mhGlowLoop 6s ease-in-out infinite;}
:root[data-theme="${EGG_THEME}"] body::after{content:"";position:fixed;right:3vmin;bottom:12vh;z-index:-1;pointer-events:none;width:51vmin;height:15vmin;opacity:.14;background:url(${EGG_IMG[0]}) left center/15vmin no-repeat,url(${EGG_IMG[1]}) center/15vmin no-repeat,url(${EGG_IMG[2]}) right center/15vmin no-repeat;}
:root.em-apple[data-theme="${EGG_THEME}"] body::after{content:"${EGG_EMOJI}";width:auto;height:auto;background:none;font-size:15vmin;line-height:1;letter-spacing:1vmin;opacity:.12;}
.em-w-fx{position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;}
.em-w-runaway{background:#000;animation:emWFade 4.6s ease-in-out forwards;}
.em-w-runaway::before{content:"";position:absolute;left:50%;top:-20%;width:120vmax;height:120vmax;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(214,32,40,.55),rgba(214,32,40,0) 70%);animation:emWGlow 4.6s ease-in-out forwards;}
.em-w-key{position:relative;order:2;width:min(12vw,52px);height:min(24vh,170px);border-radius:0 0 8px 8px;background:#F4F1EA;opacity:.12;animation:emWKey .62s ease-out .5s 5;}
.em-w-title{position:relative;font-family:${FONT};color:#F4F1EA;font-weight:800;letter-spacing:.42em;text-indent:.42em;font-size:clamp(20px,5.5vw,40px);opacity:0;animation:emWTitle 4.6s ease-in-out forwards;}
.em-w-anecdote{background:#0D0D0D;animation:emWFade 4.8s ease-in-out forwards;}
.em-w-anecdote::before{content:"";position:absolute;inset:-50%;opacity:.08;background-image:repeating-radial-gradient(circle at 17% 32%,#fff 0 1px,transparent 1px 3px),repeating-radial-gradient(circle at 73% 61%,#fff 0 1px,transparent 1px 4px);animation:emWGrain .5s steps(4) infinite;}
.em-w-type{position:relative;font-family:ui-monospace,"Courier New",monospace;color:#EDEDED;font-size:clamp(20px,6vw,42px);letter-spacing:.08em;white-space:nowrap;overflow:hidden;width:0;border-right:2px solid #EDEDED;animation:emWType 1.8s steps(12) .5s forwards,emWCaret .75s step-end infinite;}
.em-w-ripple{background:#E9E9E6;animation:emWFade 4.6s ease-in-out forwards;}
.em-w-ripple::before{content:"";position:absolute;inset:0;background:#141414;opacity:.8;clip-path:polygon(56% 22%,74% 22%,100% 74%,100% 100%,62% 100%);}
.em-w-easel{position:absolute;left:50%;top:34%;width:min(64vw,340px);transform:translate(-56%,-50%) rotate(-3deg);opacity:0;animation:emWIn .45s ease-out .1s forwards;}
.em-w-easel::before,.em-w-easel::after{content:"";position:absolute;top:70%;width:6px;height:min(40vw,210px);background:#1A1A1A;border-radius:2px;z-index:-1;}
.em-w-easel::before{left:18%;transform:rotate(9deg);}
.em-w-easel::after{right:18%;transform:rotate(-9deg);}
.em-w-canvas{position:relative;width:100%;aspect-ratio:200/170;background:#FFFFFF;box-shadow:0 1px 0 rgba(0,0,0,.08),18px 12px 0 rgba(0,0,0,.12);overflow:hidden;}
.em-w-canvas svg{position:absolute;inset:0;width:100%;height:100%;}
.em-w-canvas ellipse{transform-box:fill-box;transform-origin:center;}
.em-w-dot{transform-box:fill-box;transform-origin:center;opacity:0;animation:emWDot .16s ease-out forwards;}
.em-w-drop{position:absolute;top:-14vh;width:2px;height:11vh;border-radius:1px;background:linear-gradient(transparent,rgba(20,20,20,.55));transform:skewX(-8deg);opacity:0;animation:emWDrop .7s linear infinite;}
.em-w-drop.r{background:linear-gradient(transparent,rgba(200,16,28,.75));}
.em-w-tap{position:fixed;width:120px;height:102px;margin:-51px 0 0 -46px;pointer-events:none;z-index:9999;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 170'%3E%3Cellipse cx='74.3' cy='73.2' rx='7.7' ry='6.9' transform='rotate(0 74.3 73.2)' fill='%23C8101C'/%3E%3Cellipse cx='76.9' cy='71.3' rx='6.0' ry='5.6' transform='rotate(0 76.9 71.3)' fill='%23C8101C'/%3E%3Cellipse cx='79.8' cy='73.2' rx='4.4' ry='4.2' transform='rotate(0 79.8 73.2)' fill='%23C8101C'/%3E%3Cellipse cx='84.6' cy='73.8' rx='7.9' ry='7.3' transform='rotate(0 84.6 73.8)' fill='%23C8101C'/%3E%3Cellipse cx='78.1' cy='72.1' rx='6.1' ry='5.0' transform='rotate(0 78.1 72.1)' fill='%23C8101C'/%3E%3Cellipse cx='78.0' cy='72.2' rx='5.9' ry='5.2' transform='rotate(0 78.0 72.2)' fill='%23C8101C'/%3E%3Cellipse cx='73.6' cy='71.5' rx='6.0' ry='5.6' transform='rotate(0 73.6 71.5)' fill='%23C8101C'/%3E%3Cellipse cx='76.8' cy='78.9' rx='8.0' ry='7.7' transform='rotate(0 76.8 78.9)' fill='%23C8101C'/%3E%3Cellipse cx='77.4' cy='73.5' rx='5.2' ry='4.2' transform='rotate(0 77.4 73.5)' fill='%23C8101C'/%3E%3Cellipse cx='107.4' cy='91.8' rx='4.7' ry='2.5' transform='rotate(28 107.4 91.8)' fill='%23C8101C'/%3E%3Cellipse cx='134.4' cy='109.9' rx='1.5' ry='0.8' transform='rotate(28 134.4 109.9)' fill='%23C8101C'/%3E%3Cellipse cx='97.9' cy='86.0' rx='5.8' ry='3.1' transform='rotate(28 97.9 86.0)' fill='%23C8101C'/%3E%3Cellipse cx='139.8' cy='102.5' rx='1.5' ry='0.8' transform='rotate(28 139.8 102.5)' fill='%23C8101C'/%3E%3Cellipse cx='118.9' cy='98.4' rx='3.3' ry='1.7' transform='rotate(28 118.9 98.4)' fill='%23C8101C'/%3E%3Cellipse cx='93.5' cy='79.3' rx='7.6' ry='4.0' transform='rotate(28 93.5 79.3)' fill='%23C8101C'/%3E%3Cellipse cx='130.4' cy='92.6' rx='2.6' ry='1.4' transform='rotate(28 130.4 92.6)' fill='%23C8101C'/%3E%3Cellipse cx='94.9' cy='78.3' rx='7.1' ry='3.7' transform='rotate(28 94.9 78.3)' fill='%23C8101C'/%3E%3Cellipse cx='97.5' cy='82.8' rx='5.9' ry='3.1' transform='rotate(28 97.5 82.8)' fill='%23C8101C'/%3E%3Cellipse cx='97.6' cy='84.2' rx='5.1' ry='2.7' transform='rotate(28 97.6 84.2)' fill='%23C8101C'/%3E%3Cellipse cx='124.2' cy='90.2' rx='3.5' ry='1.9' transform='rotate(28 124.2 90.2)' fill='%23C8101C'/%3E%3Cellipse cx='100.3' cy='81.9' rx='7.0' ry='3.7' transform='rotate(28 100.3 81.9)' fill='%23C8101C'/%3E%3Cellipse cx='131.4' cy='96.5' rx='3.8' ry='2.0' transform='rotate(28 131.4 96.5)' fill='%23C8101C'/%3E%3Cellipse cx='99.7' cy='82.7' rx='6.7' ry='3.5' transform='rotate(28 99.7 82.7)' fill='%23C8101C'/%3E%3Cellipse cx='124.2' cy='89.9' rx='4.8' ry='2.5' transform='rotate(28 124.2 89.9)' fill='%23C8101C'/%3E%3Cellipse cx='100.3' cy='81.9' rx='6.5' ry='3.4' transform='rotate(28 100.3 81.9)' fill='%23C8101C'/%3E%3Cellipse cx='68.6' cy='89.3' rx='1.0' ry='0.7' transform='rotate(118 68.6 89.3)' fill='%23C8101C'/%3E%3Cellipse cx='100.9' cy='86.6' rx='1.4' ry='1.0' transform='rotate(32 100.9 86.6)' fill='%23C8101C'/%3E%3Cellipse cx='60.6' cy='59.1' rx='1.9' ry='1.3' transform='rotate(216 60.6 59.1)' fill='%23C8101C'/%3E%3Cellipse cx='101.8' cy='65.8' rx='2.1' ry='1.5' transform='rotate(345 101.8 65.8)' fill='%23C8101C'/%3E%3Cellipse cx='89.2' cy='59.5' rx='1.2' ry='0.8' transform='rotate(311 89.2 59.5)' fill='%23C8101C'/%3E%3Cellipse cx='105.9' cy='53.9' rx='1.4' ry='1.0' transform='rotate(327 105.9 53.9)' fill='%23C8101C'/%3E%3Cellipse cx='89.5' cy='101.0' rx='2.9' ry='2.1' transform='rotate(68 89.5 101.0)' fill='%23C8101C'/%3E%3Cellipse cx='90.1' cy='106.7' rx='2.8' ry='2.0' transform='rotate(70 90.1 106.7)' fill='%23C8101C'/%3E%3Cellipse cx='59.7' cy='58.1' rx='1.1' ry='0.8' transform='rotate(217 59.7 58.1)' fill='%23C8101C'/%3E%3Cellipse cx='113.9' cy='80.9' rx='1.4' ry='1.0' transform='rotate(13 113.9 80.9)' fill='%23C8101C'/%3E%3Cellipse cx='72.7' cy='54.1' rx='2.7' ry='1.9' transform='rotate(253 72.7 54.1)' fill='%23C8101C'/%3E%3Cellipse cx='61.9' cy='60.8' rx='1.2' ry='0.9' transform='rotate(214 61.9 60.8)' fill='%23C8101C'/%3E%3Cellipse cx='75.4' cy='58.5' rx='1.4' ry='1.0' transform='rotate(259 75.4 58.5)' fill='%23C8101C'/%3E%3Cellipse cx='46.2' cy='59.6' rx='2.2' ry='1.6' transform='rotate(201 46.2 59.6)' fill='%23C8101C'/%3E%3Cellipse cx='71.2' cy='107.2' rx='1.3' ry='0.9' transform='rotate(100 71.2 107.2)' fill='%23C8101C'/%3E%3Cellipse cx='96.9' cy='74.0' rx='1.8' ry='1.3' transform='rotate(5 96.9 74.0)' fill='%23C8101C'/%3E%3Cellipse cx='93.4' cy='78.1' rx='1.7' ry='1.2' transform='rotate(21 93.4 78.1)' fill='%23C8101C'/%3E%3Cellipse cx='64.1' cy='65.2' rx='1.7' ry='1.2' transform='rotate(205 64.1 65.2)' fill='%23C8101C'/%3E%3Cellipse cx='107.0' cy='48.3' rx='2.3' ry='1.7' transform='rotate(320 107.0 48.3)' fill='%23C8101C'/%3E%3Cellipse cx='68.2' cy='46.6' rx='1.2' ry='0.8' transform='rotate(248 68.2 46.6)' fill='%23C8101C'/%3E%3Cellipse cx='90.2' cy='74.7' rx='2.9' ry='2.1' transform='rotate(12 90.2 74.7)' fill='%23C8101C'/%3E%3Cellipse cx='66.8' cy='36.7' rx='0.9' ry='0.6' transform='rotate(252 66.8 36.7)' fill='%23C8101C'/%3E%3Cellipse cx='100.0' cy='84.0' rx='1.8' ry='1.4' transform='rotate(20 100.0 84.0)' fill='%23141414'/%3E%3Cellipse cx='123.0' cy='92.0' rx='1.4' ry='1.1' transform='rotate(20 123.0 92.0)' fill='%23141414'/%3E%3Cellipse cx='64.0' cy='90.0' rx='1.3' ry='1.0' transform='rotate(20 64.0 90.0)' fill='%23141414'/%3E%3Cellipse cx='82.0' cy='52.0' rx='1.2' ry='0.9' transform='rotate(20 82.0 52.0)' fill='%23141414'/%3E%3Cellipse cx='138.0' cy='102.0' rx='1.7' ry='1.3' transform='rotate(20 138.0 102.0)' fill='%23141414'/%3E%3C/svg%3E") center/contain no-repeat;animation:emWTap 1.5s ease-out forwards;}
.em-w-pt{position:absolute;left:0;right:0;top:calc(34% + min(52vw,276px));text-align:center;font-family:${FONT};font-weight:900;color:#0B0B0B;font-size:clamp(26px,8vw,52px);letter-spacing:.2em;text-indent:.2em;opacity:0;animation:emWTitle 4.6s ease-in-out forwards;}
${EGG_PAINT.map(([id, hero, subj, fill, a, b]) => `:root[data-theme="${id}"] .em-hero{background:${hero} !important;box-shadow:none !important;}
:root[data-theme="${id}"] .em-subj{background:${subj} !important;}
:root[data-theme="${id}"] [fill="#0066CC"]{fill:${fill};} :root[data-theme="${id}"] [stroke="#0066CC"]{stroke:${fill};}
:root[data-theme="${id}"] stop[stop-color="#4A9EFF"]{stop-color:${a};} :root[data-theme="${id}"] stop[stop-color="#0066CC"]{stop-color:${b};}`).join("\n")}
:root[data-theme="fein"] body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(80% 45% at 50% -6%,rgba(160,0,16,.38),rgba(160,0,16,0) 70%),radial-gradient(ellipse at center,rgba(0,0,0,0) 50%,rgba(0,0,0,.55));animation:emFeinLoop 3.2s ease-in-out infinite;}
@keyframes emFeinLoop{0%,100%{opacity:.7}50%{opacity:1}}
@media (prefers-reduced-motion: reduce){:root[data-theme="fein"] body::before{animation:none}}
:root[data-theme="banghak"] body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(90% 40% at 50% 108%,rgba(150,110,200,.30),rgba(150,110,200,0) 70%),radial-gradient(1px 1px at 18% 22%,rgba(255,255,255,.5),transparent),radial-gradient(1px 1px at 72% 14%,rgba(255,255,255,.4),transparent),radial-gradient(1.5px 1.5px at 86% 34%,rgba(255,255,255,.35),transparent),radial-gradient(1px 1px at 38% 9%,rgba(255,255,255,.35),transparent);}
/* 시험 끝난 날 카드(05_home ExamOver): 기본값이 끝난 모습 → 움직임 줄이기(아래 animation:none)면 바로 끝 화면, 동그라미는 안 보임 */
.em-over{position:relative;overflow:hidden;}
.em-over-chip{display:inline-block;text-decoration:line-through;opacity:.55;animation:emOverFlip .5s ease both;}
@keyframes emOverFlip{0%{transform:rotateX(0);text-decoration:none;opacity:1}49%{text-decoration:none}50%{transform:rotateX(90deg);text-decoration:line-through;opacity:1}100%{transform:rotateX(0);opacity:.55}}
.em-over-stamp{position:absolute;right:16px;top:12px;z-index:1;pointer-events:none;transform:rotate(-12deg);border:3px solid ${C.bad};color:${C.bad};border-radius:8px;padding:1px 10px 1px 14px;font-weight:900;font-size:22px;letter-spacing:.3em;line-height:1.3;animation:emOverThud .35s cubic-bezier(.3,1.6,.6,1) both;}
@keyframes emOverThud{from{transform:rotate(-12deg) scale(3);opacity:0}to{transform:rotate(-12deg) scale(1);opacity:1}}
.em-over-dot{position:absolute;top:-16px;z-index:2;pointer-events:none;width:10px;height:14px;border-radius:50%;background:${C.ink};opacity:0;animation:emOverFall 1.9s linear both;}
@keyframes emOverFall{0%{transform:translateY(0);opacity:.85}85%{opacity:.85}100%{transform:translateY(300px);opacity:0}}
.em-over-msg{animation:emOverIn .5s ease both;}
@keyframes emOverIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
:root[data-theme="justhis"] body::after{content:"9:00";position:fixed;right:4vmin;bottom:3vh;z-index:-1;pointer-events:none;font:800 18vmin/1 ui-monospace,"Courier New",monospace;color:#FF3A2F;opacity:.1;}
:root[data-theme="justhis"] [style*="var(--em-card)"],:root[data-theme="justhis"] [style*="var(--em-field)"]{--em-ink:#12163F;--em-inkMid:#1D2350;--em-sub:#5C3B4A;}   /* 밝은 카드 안 글씨만 남색 */
:root[data-theme="irony"] body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(30% 12% at 18% 22%,rgba(255,255,255,.9),rgba(255,255,255,0) 70%),radial-gradient(36% 14% at 78% 46%,rgba(255,255,255,.85),rgba(255,255,255,0) 70%),radial-gradient(28% 10% at 30% 78%,rgba(255,255,255,.8),rgba(255,255,255,0) 70%);}
:root[data-theme="morning"] body::before{content:"";position:fixed;right:-8vmin;top:-8vmin;z-index:-1;pointer-events:none;width:52vmin;height:52vmin;border-radius:50%;background:radial-gradient(closest-side,rgba(255,200,80,.45),rgba(240,122,42,.18) 60%,rgba(240,122,42,0));}
:root[data-theme="blacknut"] body::after{content:"CENSORED";position:fixed;right:3vmin;bottom:8vh;z-index:-1;pointer-events:none;transform:rotate(-12deg);font:900 9vmin/1 ${FONT};letter-spacing:.08em;color:#9A9794;border:.8vmin solid #9A9794;padding:1vmin 2vmin;opacity:.08;}
:root[data-theme="karma"] body::before{content:"KC";position:fixed;right:3vmin;bottom:6vh;z-index:-1;pointer-events:none;font:900 34vmin/1 ${FONT};letter-spacing:-.04em;background:linear-gradient(180deg,#FFFFFF 0%,#C9CFD6 38%,#4A5058 50%,#E3E7EB 62%,#8D949C 100%);-webkit-background-clip:text;background-clip:text;color:transparent;opacity:.08;}
:root[data-theme="gwiro"] body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(90% 40% at 50% 112%,rgba(232,120,70,.28),rgba(232,120,70,0) 70%),radial-gradient(70% 30% at 50% -8%,rgba(40,48,100,.14),rgba(40,48,100,0) 70%);}   /* 사용자 "꽃무늬 할머니 벽지" → 해 질 녘 빛만 */
.em-w-fein{background:#050000;animation:emWFade 4.2s ease-in-out forwards;}
.em-w-fein::before{content:"";position:absolute;inset:0;background:radial-gradient(80% 65% at 50% 45%,#D4001E,#6A000C 50%,#160000);opacity:0;animation:emFlash .405s ease-out .3s 9;}
.em-w-fein::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 35%,rgba(0,0,0,.85));}
.em-w-jump{position:relative;z-index:1;animation:emJolt .405s ease-out .3s 9;}
.em-w-big{position:relative;font-family:${FONT};color:#F4ECEC;font-weight:900;letter-spacing:.06em;text-indent:.06em;font-size:clamp(70px,26vw,220px);line-height:1;text-shadow:0 0 24px rgba(200,0,20,.75),0 0 70px rgba(140,0,12,.6);opacity:0;animation:emLoom 4.2s cubic-bezier(.2,.8,.2,1) forwards;}
.em-w-seis{position:absolute;left:0;right:0;bottom:12vh;z-index:1;width:100%;height:60px;}
.em-w-seis polyline{stroke-dasharray:5000;stroke-dashoffset:5000;animation:emInk 3.2s linear .5s forwards;}
.em-w-mag{position:absolute;right:6vw;bottom:calc(12vh + 66px);z-index:1;font-family:ui-monospace,"Courier New",monospace;color:#E0283C;font-size:14px;letter-spacing:.1em;opacity:0;animation:emOn .01s linear 2.4s forwards;}
@keyframes emFlash{0%{opacity:1}30%{opacity:.85}100%{opacity:0}}
@keyframes emJolt{0%{transform:translate(0,0) scale(1.05)}25%{transform:translate(-7px,4px)}55%{transform:translate(5px,-3px)}100%{transform:none}}
@keyframes emLoom{0%{opacity:0;transform:scale(1.9);filter:blur(10px)}8%{opacity:1;transform:scale(1);filter:none}80%{opacity:1;transform:scale(1.12)}100%{opacity:0;transform:scale(1.16)}}
.em-w-justhis{background:#FF1E1E;animation:emCutR 4.6s linear forwards;}
.em-w-timer{position:relative;font-family:ui-monospace,"Courier New",monospace;color:#1A1F5C;font-size:clamp(34px,11vw,80px);font-weight:800;letter-spacing:.06em;opacity:0;animation:emOn .01s linear .35s forwards;}
.em-w-slams{position:relative;display:flex;gap:0;margin-top:.6em;font-family:"Arial Black","Helvetica Neue",${FONT};font-weight:900;color:#1A1F5C;font-size:clamp(30px,10.4vw,80px);letter-spacing:-.07em;line-height:1;filter:url(#emWarp);}
.em-w-slam{display:inline-block;opacity:0;animation:emSlam .22s cubic-bezier(.2,1.6,.4,1) forwards;}
.em-w-sky{background:linear-gradient(180deg,#7DB6EC,#CFE5FA 70%,#F3F9FF);animation:emWFade 4.6s ease-in-out forwards;}
.em-w-cloud{position:absolute;width:50vmin;height:17vmin;border-radius:50%;background:radial-gradient(closest-side,#fff,rgba(255,255,255,0));animation:emCloud 4.6s linear forwards;}
.em-w-plane{position:absolute;left:-14%;top:66%;animation:emPlane 1.7s ease-in-out 2.3s forwards;}
.em-w-ko{position:relative;font-family:${FONT};font-weight:900;letter-spacing:.3em;text-indent:.3em;font-size:clamp(34px,11vw,80px);opacity:0;animation:emWTitle 4.6s ease-in-out forwards;}
.em-w-morning{background:radial-gradient(ellipse at 50% 40%,#FFFCF4,#F3EBDB 75%,#E6D9C0);animation:emWFade 4.8s ease-in-out forwards;}
.em-w-morning::before{content:"";position:absolute;inset:-50%;opacity:.07;background-image:repeating-radial-gradient(circle at 17% 32%,#6B5A40 0 1px,transparent 1px 3px),repeating-radial-gradient(circle at 73% 61%,#6B5A40 0 1px,transparent 1px 4px);}
.em-w-glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(60% 45% at 50% 30%,rgba(255,196,92,.55),rgba(255,160,60,.18) 55%,rgba(255,160,60,0) 80%);mix-blend-mode:multiply;opacity:0;animation:emOnTo 1.4s ease-out 2.1s forwards;}
.em-w-rays{position:absolute;left:50%;top:22%;width:160vmax;height:160vmax;margin-left:-80vmax;pointer-events:none;background:repeating-conic-gradient(from 160deg at 50% 0%,rgba(255,206,110,.0) 0deg 5deg,rgba(255,206,110,.38) 6deg 9deg,rgba(255,206,110,0) 10deg 16deg);-webkit-mask-image:radial-gradient(closest-side at 50% 0%,#000 20%,transparent 70%);mask-image:radial-gradient(closest-side at 50% 0%,#000 20%,transparent 70%);mix-blend-mode:multiply;opacity:0;transform-origin:50% 0;animation:emRays 2.6s ease-out 2.0s forwards;}
.em-w-sketch{position:relative;width:min(84vw,440px);overflow:visible;}
.em-w-sketch .em-w-ink path,.em-w-sketch .em-w-ink rect,.em-w-sketch .em-w-ink circle{stroke-dasharray:420;stroke-dashoffset:420;animation:emInk 1.5s cubic-bezier(.4,0,.2,1) .2s forwards;}
.em-w-wash{opacity:0;animation:emOnTo 1.1s ease-out 1.5s forwards;}
.em-w-bleed{opacity:0;animation:emBleed 1.6s ease-out 1.7s forwards;}
.em-w-sun{opacity:0;transform-box:fill-box;transform-origin:center;transform:translateY(26px);animation:emSunUp 1.8s ease-out 1.7s forwards;}
.em-w-title{position:relative;width:min(70vw,340px);margin-top:4px;overflow:visible;}
.em-w-title text{font-family:${FONT};font-weight:700;font-size:30px;letter-spacing:.32em;fill:#1E1E1E;fill-opacity:0;stroke:#1E1E1E;stroke-width:.7;stroke-dasharray:160;stroke-dashoffset:160;animation:emInk 1.2s ease-out 2.4s forwards,emFill .5s ease-out 3.4s forwards;}
@keyframes emRays{0%{opacity:0;transform:rotate(-3deg)}100%{opacity:1;transform:rotate(2deg)}}
@keyframes emBleed{to{opacity:.38}}
@keyframes emFill{to{fill-opacity:1;stroke-opacity:.2}}
.em-w-blacknut{background:#000;animation:emBnFade 7.2s linear forwards;}
.em-w-blacknut::after{content:"";position:absolute;inset:0;background:#E8141E;opacity:0;animation:emBnFlash .6s ease-out 1.9s;}
.em-w-bndim{position:absolute;inset:0;z-index:2;background:#000;opacity:0;animation:emBnDim 7.2s linear forwards;}
.em-w-bnshake{position:relative;display:flex;align-items:center;justify-content:center;animation:emShake .35s ease-out 1.9s;}
.em-w-bntype{position:relative;font-family:ui-monospace,"Courier New",monospace;font-weight:700;color:#D6D3CF;font-size:clamp(34px,11vw,84px);letter-spacing:.08em;white-space:nowrap;}
.em-w-bntype span{opacity:0;animation:emOn .01s linear forwards;}
.em-w-caret{display:inline-block;width:.09em;height:.9em;margin-left:.06em;background:#D6D3CF;vertical-align:-.08em;animation:emBlink .5s steps(1) infinite;}
.em-w-stamp{position:absolute;left:50%;top:50%;z-index:1;font-family:${FONT};font-weight:900;font-size:clamp(30px,10vw,72px);letter-spacing:.08em;color:#E8141E;border:6px solid #E8141E;border-radius:8px;padding:.08em .3em;background:rgba(0,0,0,.72);white-space:nowrap;text-shadow:0 0 18px rgba(232,20,30,.5);box-shadow:0 0 24px rgba(232,20,30,.35);opacity:0;transform:translate(-50%,-50%) rotate(-14deg) scale(2.4);animation:emStampIn .22s cubic-bezier(.3,0,.4,1) 1.9s forwards;}
@keyframes emBnFade{0%{opacity:0;background:#000}3.5%{opacity:1;background:#000}86%{opacity:1;background:#000}93%{opacity:.85;background:#8A8784}100%{opacity:0;background:#8A8784}}
@keyframes emBnFlash{0%{opacity:.75}100%{opacity:0}}
@keyframes emBnDim{0%,38%{opacity:0}62%{opacity:.82}84%{opacity:.82}93%,100%{opacity:0}}
@keyframes emBlink{50%{opacity:0}}
@keyframes emStampIn{0%{opacity:0;transform:translate(-50%,-50%) rotate(-14deg) scale(2.4)}75%{opacity:1;transform:translate(-50%,-50%) rotate(-11deg) scale(.94)}100%{opacity:1;transform:translate(-50%,-50%) rotate(-11deg) scale(1)}}
.em-w-chrome{font-family:${FONT};font-weight:900;letter-spacing:.06em;background:linear-gradient(180deg,#FFFFFF 0%,#C9CFD6 38%,#4A5058 50%,#E3E7EB 62%,#8D949C 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 12px rgba(220,230,240,.22));}
.em-w-karma{background:radial-gradient(ellipse at center,#17181B,#050506 70%);animation:emWFade 5.3s ease-in-out forwards;}
.em-w-karma::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 32%,#000 78%);transform:scale(1.9);animation:emClose 2.8s ease-in .2s forwards;}
.em-w-stage{position:relative;display:flex;align-items:center;justify-content:center;animation:emStageOut .3s ease-in 3s forwards;}
.em-w-spine{position:absolute;left:50%;top:50%;width:min(28vw,120px);height:min(64vh,420px);transform:translate(-50%,-50%);opacity:.5;overflow:visible;}
.em-w-vert{opacity:0;transform-box:fill-box;transform-origin:center;animation:emVert .32s cubic-bezier(.2,1.5,.4,1) forwards;}
.em-w-squeeze{position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;animation:emSqueeze .8s ease-out .4s 4;}
.em-w-cap{font-family:ui-monospace,"Courier New",monospace;font-size:12px;letter-spacing:.32em;text-indent:.32em;color:#A9AFB8;}
.em-w-kcwrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;opacity:0;animation:emKcIn .36s cubic-bezier(.2,1.4,.4,1) 3.05s forwards;}
.em-w-kcbig{font-size:clamp(120px,42vw,300px);line-height:.9;letter-spacing:-.04em;background:linear-gradient(100deg,rgba(255,255,255,0) 42%,rgba(255,255,255,.95) 50%,rgba(255,255,255,0) 58%),linear-gradient(180deg,#FFFFFF 0%,#C9CFD6 38%,#4A5058 50%,#E3E7EB 62%,#8D949C 100%);background-size:260% 100%,100% 100%;background-repeat:no-repeat;background-position:160% 0,0 0;-webkit-background-clip:text;background-clip:text;animation:emGlint .7s ease-in-out 3.35s forwards;}
@keyframes emClose{to{transform:scale(1)}}
@keyframes emStageOut{to{opacity:0;transform:scale(.9)}}
@keyframes emVert{0%{opacity:0;transform:translateY(-16px) scale(1.35)}100%{opacity:1;transform:none}}
@keyframes emSqueeze{0%{transform:scale(1)}7%{transform:scale(.93,.88)}22%{transform:scale(1.02)}40%,100%{transform:none}}
@keyframes emKcIn{0%{opacity:0;transform:scale(1.7)}100%{opacity:1;transform:none}}
@keyframes emGlint{to{background-position:-60% 0,0 0}}
.em-w-count{font-family:ui-monospace,"Courier New",monospace;font-size:clamp(30px,10vw,72px);letter-spacing:.02em;}
.em-w-count.zero{animation:emShake .35s ease-out;}
.em-w-gwiro{background:linear-gradient(180deg,#141B3E 0%,#2B2D5C 22%,#6A3E6E 42%,#D0684A 66%,#F3A65E 84%,#F8CF8A 100%);background-size:100% 260%;background-position:0 100%;animation:emWFade 4.8s ease-in-out forwards,emDuskSky 4.8s ease-in-out forwards;}
.em-w-gwiro::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,0) 0 37px,rgba(255,255,255,.05) 37px 38px,rgba(255,255,255,0) 38px 151px);animation:emScratch .25s steps(3) infinite;}
.em-w-gwiro::after{content:"";position:absolute;inset:-50%;opacity:.09;background-image:repeating-radial-gradient(circle at 17% 32%,#fff 0 1px,transparent 1px 3px),repeating-radial-gradient(circle at 73% 61%,#fff 0 1px,transparent 1px 4px);animation:emWGrain .5s steps(4) infinite;}
@keyframes emDuskSky{to{background-position:0 0}}
@keyframes emScratch{0%{transform:translateX(0)}33%{transform:translateX(23px)}66%{transform:translateX(-41px)}}
.em-w-rec{position:relative;width:min(70vw,320px);aspect-ratio:1;animation:emWaltz 1.2s ease-out .3s 3;}
.em-w-rectext{position:absolute;inset:0;width:100%;height:100%;animation:emSpinR 12s linear infinite reverse;}
.em-w-rectext text{font-family:${FONT};font-size:10.5px;font-weight:800;letter-spacing:.14em;fill:#F6E9D6;}
.em-w-disc{position:absolute;inset:15%;border-radius:50%;background:repeating-radial-gradient(circle,#121212 0 2px,#202020 2px 3px);box-shadow:0 8px 22px rgba(0,0,0,.28);animation:emSpinR 1.8s linear infinite;}
.em-w-disc::before{content:"";position:absolute;inset:31%;border-radius:50%;background:radial-gradient(circle,#EFE7D8 0 9%,#C9A574 10% 100%);}
.em-w-disc::after{content:"";position:absolute;left:50%;top:33%;width:2px;height:14%;background:#5A3A1E;opacity:.7;}
.em-w-ko2{position:relative;font-family:${FONT};color:#FBF0E2;text-shadow:0 2px 18px rgba(240,140,80,.55);font-weight:800;letter-spacing:.5em;text-indent:.5em;font-size:clamp(28px,9vw,60px);opacity:0;animation:emWTitle 4.8s ease-in-out forwards;}
@keyframes emSpot{0%,6%{opacity:0}9%{opacity:1}12%{opacity:.6}15%,85%{opacity:1}100%{opacity:0}}
@keyframes emJump{0%{transform:translateY(0)}35%{transform:translateY(-18px)}70%{transform:translateY(2px)}100%{transform:none}}
@keyframes emInk{to{stroke-dashoffset:0}}
@keyframes emOn{to{opacity:1}}
@keyframes emOnTo{to{opacity:.92}}
@keyframes emCutR{0%,6%{background:#000;opacity:1}7%{background:#FF1E1E}85%{opacity:1}100%{background:#FF1E1E;opacity:0}}
@keyframes emSlam{0%{opacity:0;transform:scale(2.6,4.2)}100%{opacity:1;transform:scale(1,1.9)}}
@keyframes emCloud{from{transform:translateX(-10vw)}to{transform:translateX(10vw)}}
@keyframes emPlane{0%{transform:translate(0,0) rotate(-12deg)}100%{transform:translate(130vw,-44vh) rotate(-24deg)}}
@keyframes emSunUp{to{opacity:1;transform:none}}
@keyframes emShake{0%{transform:translateX(0)}20%{transform:translateX(-10px)}40%{transform:translateX(9px)}60%{transform:translateX(-6px)}80%{transform:translateX(3px)}100%{transform:none}}
@keyframes emSpinR{to{transform:rotate(360deg)}}
@keyframes emWaltz{0%{transform:scale(1.045)}12%{transform:scale(1)}33%{transform:scale(1.014)}45%{transform:scale(1)}66%{transform:scale(1.014)}78%,100%{transform:scale(1)}}
@keyframes emWFade{0%{opacity:0}10%{opacity:.97}80%{opacity:.97}100%{opacity:0}}
@keyframes emWGlow{0%,15%{opacity:0}40%{opacity:1}80%{opacity:.8}100%{opacity:0}}
@keyframes emWKey{0%{opacity:.85}100%{opacity:.12}}
.em-ko-caret{animation:emKoCaret 1s step-end infinite;}
@keyframes emKoCaret{50%{opacity:0}}
@keyframes emWTitle{0%,20%{opacity:0;transform:translateY(6px)}35%,80%{opacity:1;transform:none}100%{opacity:0}}
@keyframes emWGrain{0%{transform:translate(0,0)}25%{transform:translate(-3%,2%)}50%{transform:translate(2%,-3%)}75%{transform:translate(-2%,-1%)}}
@keyframes emWType{to{width:calc(12ch + .96em)}}
@keyframes emWCaret{50%{border-right-color:transparent}}
@keyframes emWIn{0%{opacity:0;transform:translate(-56%,-46%) rotate(-3deg)}100%{opacity:1;transform:translate(-56%,-50%) rotate(-3deg)}}
@keyframes emWDot{0%{opacity:0;transform:scale(.2)}100%{opacity:1;transform:scale(1)}}
@keyframes emWDrop{0%{transform:translateY(0) skewX(-8deg);opacity:.9}100%{transform:translateY(130vh) skewX(-8deg);opacity:.9}}
@keyframes emWTap{0%{transform:scale(0) rotate(-25deg);opacity:1}25%{transform:scale(1) rotate(0);opacity:1}100%{transform:scale(1.05);opacity:0}}
.em-2mh-house img{width:1em;height:1em;vertical-align:middle;margin:0 .06em;}
:root[data-theme="${EGG_THEME}"] .em-hero{background:linear-gradient(120deg,#0C6A28,#1C8A3A 45%,#A8231B) !important;box-shadow:0 8px 24px rgba(255,64,48,.18) !important;}
:root[data-theme="${EGG_THEME}"] .em-subj[data-k="math"],:root[data-theme="${EGG_THEME}"] .em-subj[data-k="ai"]{background:linear-gradient(120deg,#3BE36A,#13782F) !important;}
:root[data-theme="${EGG_THEME}"] .em-subj[data-k="eng"]{background:linear-gradient(120deg,#FF5A4E,#9E1C15) !important;}
:root[data-theme="${EGG_THEME}"] .em-subj[data-k="sci"]{background:linear-gradient(120deg,#E6C23A,#B8321F) !important;}
:root[data-theme="${EGG_THEME}"] .em-subj[data-k="book"]{background:linear-gradient(120deg,#2E5A34,#5E2A26) !important;}
:root[data-theme="${EGG_THEME}"] [fill="#0066CC"]{fill:#1FA846;}
:root[data-theme="${EGG_THEME}"] [stroke="#0066CC"]{stroke:#1FA846;}
:root[data-theme="${EGG_THEME}"] stop[stop-color="#4A9EFF"]{stop-color:#3BE36A;}
:root[data-theme="${EGG_THEME}"] stop[stop-color="#0066CC"]{stop-color:#B3261E;}
@keyframes em2mhGlowLoop{0%,100%{opacity:.7}50%{opacity:1}}
.em-2mh-fx{position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;background:#D9EFD6;animation:em2mhFx 4.2s ease-in-out forwards;}
.em-2mh-fx::after{content:"";position:absolute;inset:0;background:radial-gradient(90% 55% at 50% 100%,rgba(255,64,48,.55),rgba(255,64,48,0) 70%);opacity:0;animation:em2mhGlow 4.2s ease-in-out forwards;}
.em-2mh-house{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);font-size:min(22vw,130px);line-height:1;white-space:nowrap;letter-spacing:.06em;animation:em2mhHouse 4.2s ease-in-out forwards;}
@keyframes em2mhFx{0%{opacity:0;background:#D9EFD6}12%{opacity:1;background:#D9EFD6}40%{opacity:1;background:#CFE8CB}75%{opacity:1;background:#060A06}100%{opacity:0;background:#060A06}}
@keyframes em2mhGlow{0%,22%{opacity:0}48%{opacity:.55}75%,100%{opacity:1}}
@keyframes em2mhHouse{0%{opacity:0;transform:translate(-50%,-46%) scale(.96)}15%{opacity:1;transform:translate(-50%,-50%)}55%{opacity:1;filter:none}80%{opacity:.35;filter:brightness(.45)}100%{opacity:0;filter:brightness(.45)}}
@keyframes emIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.em-page{animation:emIn .25s ease-out;}
/* 밝은 테마는 카드도 입력칸도 흰색이라 빈 칸은 테두리가 유일한 표시(3:1 이상, design/README.md) */
:root:not([data-theme]) .em-in:not(:focus),:root[data-theme="light"] .em-in:not(:focus),:root:not([data-theme]) .em-ck,:root[data-theme="light"] .em-ck{border-color:#8A8A8F !important;}
.em-in:focus{border-color:${C.accent} !important;box-shadow:0 0 0 3px ${C.accentSoft};}
.em-btn:focus-visible{outline:2px solid ${C.accent};outline-offset:2px;}
.em-row{transition:border-color .15s,background .15s,transform .15s;}
.em-row:focus-visible{outline:2px solid ${C.accent};outline-offset:2px;}
.em-row:hover{border-color:${C.accent};}
.em-stat:hover{transform:translateY(-1px);}
.em-stats{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin:0 0 18px;}
.em-hstat{display:flex;align-items:center;gap:16px;width:100%;text-align:left;border:1px solid ${C.cardLine};border-radius:20px;padding:18px 20px;cursor:pointer;font-family:${FONT};box-shadow:${C.shadow};color:${C.ink};}
.em-hstat > span:first-child > span{display:block;}
.em-hstat .em-hstat-chip{display:inline-block !important;font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;border:1px solid ${C.line};}
.em-hstat-val{font-size:40px;font-weight:800;letter-spacing:-0.03em;line-height:1.05;color:${C.ink};}
.em-clamp2{display:-webkit-box !important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}
.em-ring{position:relative;flex:0 0 auto;width:84px;height:84px;display:inline-flex;align-items:center;justify-content:center;}
.em-ring-num{position:relative;font-size:19px;font-weight:800;color:${C.ink};letter-spacing:-0.02em;}
.em-ring-ico{width:42px;height:42px;display:inline-flex;}
.em-mini-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;}
.em-mstat{display:block;width:100%;min-width:0;text-align:left;background:${C.card};border:1px solid ${C.cardLine};border-radius:16px;padding:12px 14px;cursor:pointer;font-family:${FONT};box-shadow:${C.shadow};}
.em-mstat-val{display:block;font-size:22px;font-weight:800;letter-spacing:-0.02em;line-height:1.2;margin:4px 0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
@media (min-width:1200px){.em-stats{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);} .em-mini-row{grid-template-columns:minmax(0,1fr);} .em-hstat{height:100%;align-items:center;padding:22px 24px;} .em-ring{width:112px;height:112px;} .em-ring-num{font-size:25px;} .em-ring-ico{width:52px;height:52px;} .em-hstat-val{font-size:46px;}}   /* 넓은 PC: 주인공 왼쪽, 작은 카드 셋은 오른쪽에 세로로(1024~1199 는 홈 본문이 400px 남짓이라 폰처럼 위아래) */
.em-hstat:disabled{cursor:default;}
:root[data-theme="justhis"] .em-hstat-chip{color:#12163F !important;}   /* 밝은 분홍 칩 위 연두·주황 글씨 대비 부족 */
@media (max-width:420px){.em-hstat{padding:16px;gap:12px;} .em-hstat-val{font-size:34px;} .em-mini-row{gap:8px;} .em-mstat{padding:10px 11px;border-radius:14px;} .em-mstat-val{font-size:19px;}}
.em-nav{position:fixed;left:0;right:0;bottom:0;display:flex;justify-content:space-around;border-top:1px solid ${C.line};background:${C.bg};backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);z-index:50;padding:6px 4px calc(6px + env(safe-area-inset-bottom));box-sizing:border-box;}
.em-nav-item{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:none;border:none;font-family:inherit;font-size:11.5px;font-weight:600;color:${C.sub};padding:6px 2px;border-radius:12px;cursor:pointer;min-height:48px;transition:background .15s,color .15s;}
.em-nav-item[aria-current="page"]{color:${C.accent};}
.em-nav-item svg{width:22px;height:22px;flex:0 0 auto;}
.em-nav-logo{display:none;}
.em-nav-item.em-nav-more{display:none;}
.em-nav-profile{display:none;}
.em-fig svg{max-width:100%;height:auto;display:block;background:#fff;border-radius:10px;}
.em-tbl-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%;}
.em-tbl td,.em-tbl th{min-width:60px;box-sizing:border-box;}
.em-tbl td.em-wrap{min-width:160px;word-break:keep-all;}
@media (max-width:639px){.em-tbl{min-width:560px;}}
.em-modal{--em-modal-max:calc(100vh - 40px);--em-modal-max:calc(100dvh - 40px);}
body.em-has-nav .em-modal{padding-bottom:calc(84px + env(safe-area-inset-bottom)) !important;--em-modal-max:calc(100vh - 124px - env(safe-area-inset-bottom));--em-modal-max:calc(100dvh - 124px - env(safe-area-inset-bottom));}
.em-toast{bottom:24px;}
body.em-has-nav .em-toast{bottom:calc(84px + env(safe-area-inset-bottom));}
.em-jump{position:fixed;right:14px;bottom:18px;display:flex;flex-direction:column;gap:8px;z-index:40;}
.em-jump button{width:36px;height:36px;border-radius:999px;border:none;background:${C.lineSoft};color:${C.inkMid};padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:${C.shadow};}
.em-jump button svg{width:20px;height:20px;display:block;}
.em-jump button:hover{background:${C.line};}
@media (min-width:1024px){.em-jump{right:max(14px, calc(50% - 584px));}}
.em-nav-dot{position:absolute;top:-6px;right:-10px;min-width:16px;height:16px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:${C.badChip};color:${C.onBadChip};font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;line-height:1;}
.em-nav-dot.warn{background:${C.warnChip};color:${C.onWarnChip};}
.em-chip{display:inline-flex;align-items:center;border-radius:999px;padding:2px 8px;font-size:12px;font-weight:800;line-height:1.4;white-space:nowrap;}
.em-chip.bad{background:${C.badChip};color:${C.onBadChip};} .em-chip.warn{background:${C.warnChip};color:${C.onWarnChip};} .em-chip.neutral{background:${C.bg};color:${C.inkMid};box-shadow:inset 0 0 0 1px ${C.line};}
.em-hero:hover{filter:brightness(1.04);} .em-hero:focus-visible{outline:2px solid ${C.ink};outline-offset:2px;}
body.em-has-nav .em-page{padding-bottom:104px !important;}
.em-split-side{display:none;}
@media (min-width:1024px){
  .em-nav{left:0;top:0;bottom:0;right:auto;width:220px;flex-direction:column;justify-content:flex-start;border-top:none;border-right:1px solid ${C.line};padding:22px 12px;gap:4px;}
  .em-nav-logo{display:block;font-size:20px;font-weight:800;padding:6px 12px 18px;color:${C.ink};letter-spacing:-0.02em;}
  .em-nav-item{flex:0 0 auto;flex-direction:row;justify-content:flex-start;gap:10px;font-size:15px;padding:10px 12px;width:100%;box-sizing:border-box;min-height:44px;}
  .em-nav-item[aria-current="page"]{background:${C.navOn};color:${C.ink};}
  .em-nav-item:hover{background:${C.navOn};}
  .em-nav-item.em-nav-more{display:flex;}
  .em-nav-item.em-nav-acct{display:none;}
  .em-nav-profile{display:flex;align-items:center;gap:10px;margin-top:auto;width:100%;box-sizing:border-box;background:${C.card};border:1px solid ${C.line};border-radius:16px;padding:12px;cursor:pointer;font-family:inherit;text-align:left;}
  .em-nav-profile:hover{border-color:${C.accent};}
  body.em-has-nav .em-root{padding-left:220px;}
  body.em-has-nav .em-page{padding-bottom:60px !important;}
  body.em-has-nav .em-toast{bottom:24px;}
  body.em-has-nav .em-modal{padding-bottom:20px !important;--em-modal-max:calc(100vh - 40px);--em-modal-max:calc(100dvh - 40px);}
  .em-split{display:grid;grid-template-columns:300px minmax(0,1fr);gap:22px;align-items:start;}
  .em-split-side{display:block;}
}
.em-only-d{display:none;}
/* 하위 화면: PC 에선 옆 메뉴가 있으니 "← 홈으로"를 숨기고 본문을 넓힌다 */
@media (min-width:1024px){body.em-has-nav .em-back-home{display:none;} body.em-has-nav .em-page.em-narrow{max-width:760px !important;}}
/* 휴대폰: 위/아래 이동 버튼이 보기를 가리지 않게 숨김(손가락으로 스크롤) */
@media (max-width:639px){.em-jump{display:none;}}
/* 문제지 편집(종이 모양): 테마와 무관하게 흰 종이 */
.em-ebar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:6px;background:${C.bg};padding:8px 0;margin-bottom:12px;border-bottom:1px solid ${C.line};}
.em-ebar .eb{width:40px;height:40px;border-radius:10px;border:1px solid ${C.line};background:${C.card};color:${C.ink};display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;}
.em-ebar .eb:disabled{opacity:.35;cursor:default;} .em-ebar .eb svg{width:20px;height:20px;display:block;}
.eb-add{position:relative;display:inline-flex;} .eb-add .eb.main{border-radius:10px 0 0 10px;background:${C.accent};border-color:${C.accent};color:#fff;} .eb-add .eb.caret{width:28px;border-radius:0 10px 10px 0;border-left:none;}
.em-paper{background:#fff;color:#1D1D1F;border-radius:6px;box-shadow:0 2px 14px rgba(0,0,0,.12);padding:26px 28px 40px;font-size:15px;line-height:1.6;}
@media (max-width:639px){.em-paper{padding:16px 14px 28px;}}
.pp-hd{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;border:2px solid var(--pac);border-radius:14px;padding:12px 14px;margin:0 0 14px;}
.pp-tag{display:flex;flex-direction:column;gap:3px;font-size:12px;font-weight:800;} .pp-tag span{border-radius:6px;padding:1px 8px;text-align:center;} .pp-tag span:first-child{background:var(--pacs);color:var(--pac);} .pp-tag span:last-child{background:var(--pac);color:#fff;}
.pp-ttl{text-align:center;font-size:20px;font-weight:800;min-width:0;} .pp-kind{font-size:12px;font-weight:800;color:var(--pac);border:1.5px solid var(--pac);border-radius:999px;padding:2px 10px;white-space:nowrap;}
@media (max-width:639px){.pp-hd{grid-template-columns:1fr;text-align:center;} .pp-tag{flex-direction:row;justify-content:center;} .pp-kind{justify-self:center;white-space:normal;}}
.pp-box{border:1.5px solid var(--pac);border-radius:10px;padding:8px 12px;margin:0 0 14px;font-size:14px;white-space:pre-wrap;}
.pp-pill{display:inline-block;border:1.5px solid var(--pac);color:var(--pac);font-weight:800;font-size:13.5px;border-radius:999px;padding:3px 16px;margin:0 0 10px;}
.pp-cols{columns:2;column-gap:30px;column-rule:1px dashed #E5E5EA;} @media (max-width:760px){.pp-cols{columns:1;}}
.em-pq{position:relative;break-inside:avoid;padding:10px 12px;margin:0 -12px 6px;border:2px solid transparent;border-radius:10px;cursor:pointer;}
.em-pq:hover{border-color:#E8F1FB;} .em-pq.on{border-color:#80B3E6;background:#F6FBFF;cursor:default;}
.pq-grip{position:absolute;top:4px;right:4px;width:28px;height:32px;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;border:none;border-radius:8px;background:none;color:#A1A1A6;display:flex;align-items:center;justify-content:center;cursor:grab;padding:0;touch-action:none;opacity:.55;} .pq-grip svg{width:18px;height:18px;} .em-pq:hover .pq-grip,.em-pq.on .pq-grip,.pq-grip:focus-visible{opacity:1;color:#0066CC;background:#E8F1FB;}
.em-pq.on .pq-grip{right:40px;} .em-pq.on .pq-h{padding-right:70px;}
[data-drop="before"]{box-shadow:0 -4px 0 0 #0066CC;} [data-drop="after"]{box-shadow:0 4px 0 0 #0066CC;} [data-dragging]{opacity:.35;}
.em-grip{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;width:36px;height:36px;border:none;border-radius:8px;background:none;color:#A1A1A6;display:inline-flex;align-items:center;justify-content:center;cursor:grab;padding:0;touch-action:none;} .em-grip:hover,.em-grip:focus-visible{color:#0066CC;background:#E8F1FB;} .em-grip svg{width:18px;height:18px;}
.pq-dots{position:absolute;top:4px;right:4px;width:32px;height:32px;border:none;border-radius:8px;background:#E8F1FB;color:#0066CC;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;} .pq-dots svg{width:20px;height:20px;}
.pq-menu{position:absolute;top:40px;right:4px;z-index:25;background:#fff;color:#1D1D1F;border:1px solid #D5D5DA;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.16);padding:6px;min-width:180px;display:grid;}
.pq-menu button{text-align:left;font:inherit;font-size:14.5px;padding:9px 12px;border:none;background:none;border-radius:8px;cursor:pointer;color:inherit;} .pq-menu button:hover{background:#F2F2F5;} .pq-menu button.danger{color:#C0392B;}
.eb-types{top:46px;right:0;}
.pq-h{display:flex;gap:8px;align-items:flex-start;margin-bottom:8px;padding-right:32px;} .pq-n{font-weight:800;font-size:16px;white-space:nowrap;} .pq-t{font-weight:500;white-space:pre-wrap;flex:1;min-width:0;} .pq-sub{color:#6E6E73;font-weight:400;font-size:13px;}
.pq-src{flex:0 0 auto;font-size:12px;font-weight:700;color:#6E6E73;border:1px solid #D5D5DA;border-radius:99px;padding:1px 8px;white-space:nowrap;}
.em-gen-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:currentColor;margin-right:5px;vertical-align:1px;animation:emGenPulse 1.4s ease-in-out infinite;} @keyframes emGenPulse{0%,100%{opacity:1}50%{opacity:.25}} @media (prefers-reduced-motion:reduce){.em-gen-dot{animation:none}}
.pq-src.pq-new{color:#1A7F37;border-color:#9AD3A9;background:#EEF8F0;} .pq-src.pq-weak{color:#9A5B00;border-color:#E7C48A;background:#FFF7E8;max-width:180px;overflow:hidden;text-overflow:ellipsis;}
.em-pq.on .pq-ed{cursor:text;border-radius:4px;} .em-pq.on .pq-ed:hover,.pp-ttl .pq-ed:hover,.pp-box .pq-ed:hover{background:#E8F1FB;cursor:text;} .pq-ph{color:#A1A1A6;font-weight:400;}
.pq-in{width:100%;box-sizing:border-box;font:inherit;color:inherit;background:#fff;border:1.5px solid #0066CC;border-radius:6px;padding:2px 6px;resize:none;overflow:hidden;outline:none;display:block;}
.pq-opts{display:grid;gap:4px 14px;margin:0 0 4px 2px;} .pq-opts.two{grid-template-columns:1fr 1fr;} .pq-o{display:flex;gap:6px;min-width:0;} .pq-ot{flex:1;min-width:0;} .pq-m{color:var(--pac);font-weight:700;}
.pq-o.ans .pq-m{text-decoration:underline 2px;text-underline-offset:3px;}
/* 풀기 화면 문제지: 보기를 눌러 고른다(편집기 문제지와 같은 모양) */
.pq-pick{display:flex;gap:6px;align-items:flex-start;width:100%;box-sizing:border-box;text-align:left;font:inherit;color:inherit;background:none;border:1.5px solid transparent;border-radius:8px;padding:6px 8px;margin:0 -8px;cursor:pointer;min-height:40px;line-height:1.5;}
.pq-pick:hover{background:#F2F7FD;} .pq-pick:focus-visible{outline:2px solid #0066CC;outline-offset:1px;}
.pq-pick[aria-pressed="true"]{border-color:var(--pac);background:var(--pacs);box-shadow:inset 0 0 0 1px var(--pac);}
.pq-pick .pq-m{flex:0 0 auto;} .pq-pick[aria-pressed="true"] .pq-m{color:#fff;background:#1D1D1F;border-radius:999px;padding:0 5px;}
.pq-pick[aria-pressed="true"]::after{content:"✓";margin-left:auto;padding-left:6px;color:#1D1D1F;font-weight:800;}
@media (max-width:639px){.em-pq.take .pq-opts{gap:8px 10px;} .pq-pick{min-height:44px;}}
.em-pq.take{cursor:default;} .em-pq.take:hover{border-color:transparent;} .em-pq.take.done .pq-n{color:var(--pac);}
.pq-ans{width:100%;box-sizing:border-box;font:inherit;font-size:16px;color:#1D1D1F;background:#fff;border:none;border-bottom:1.5px solid #1D1D1F;padding:4px 2px;outline:none;}
.pq-ans::placeholder{color:#6E6E73;opacity:1;} .em-paper{color-scheme:light;}
.pq-ans:focus{border-bottom-color:#0066CC;background:#F2F7FD;} .pq-ans:focus-visible{outline:2px solid #0066CC;outline-offset:1px;} textarea.pq-ans{border:1px solid #C7C7CC;border-radius:6px;padding:6px 8px;min-height:96px;resize:vertical;}
.pq-pas{border:1px solid #D5D5DA;border-radius:6px;padding:8px 10px;margin:0 0 8px;font-size:14px;white-space:pre-wrap;background:#FAFAFA;}
/* 분석 리포트 응시 기록: 줄을 누르면 그때 결과 화면 */
tr.em-rt-open:hover td{background:${C.lineSoft};} div.em-rt-open:hover{border-color:${C.accent} !important;} div.em-rt-open:focus-visible{outline:2px solid ${C.accent};outline-offset:2px;}
/* 문항 안 [자료]·<보기>·<조건>·[증명] 상자: 발문만 굵게, 상자는 보통 굵기(지문 상자와 같은 테두리). <보기> 표지는 위쪽 가운데 */
.q-box{border:1px solid ${C.line};border-radius:6px;padding:6px 10px 8px;margin:4px 0 8px;font-size:.94em;font-weight:400;line-height:1.6;white-space:pre-wrap;color:${C.ink};background:${C.field};}
.q-box-lb{display:block;font-size:12px;font-weight:800;color:${C.sub};letter-spacing:.04em;margin:0 0 2px;white-space:nowrap;} .q-box.bogi .q-box-lb{text-align:center;}
.q-stem2{font-weight:700;white-space:pre-wrap;margin:2px 0 8px;}
.em-paper .q-box{border-color:#D5D5DA;background:#FAFAFA;color:#1D1D1F;font-size:14px;} .em-paper .q-box-lb{color:#6E6E73;}
.pq-fig{position:relative;display:block;width:100%;max-width:420px;margin:2px 0 8px;} .pq-fig.on{outline:2px dashed #80B3E6;outline-offset:3px;border-radius:4px;}
.pq-trash{position:absolute;top:-12px;right:-12px;width:32px;height:32px;border-radius:999px;border:none;background:#C0392B;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 2px 6px rgba(0,0,0,.2);} .pq-trash svg{width:18px;height:18px;}
.pq-figph{border:1.5px dashed #C7C7CC;border-radius:8px;padding:16px;text-align:center;color:#8E8E93;font-size:13px;margin:2px 0 8px;}
.pq-short{margin:4px 0;font-size:14px;} .pq-short i{display:inline-block;width:60%;border-bottom:1px solid #1D1D1F;vertical-align:-3px;} .pq-essay{border:1px solid #D5D5DA;border-radius:6px;height:80px;margin:4px 0;}
input[aria-label="공유 코드"]::placeholder{font-size:17px;font-weight:500;letter-spacing:0.02em;color:${C.sub};}
.em-filepick{position:relative;display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;border:1px solid ${C.line};background:${C.field};color:${C.accent};font-size:15px;font-weight:700;cursor:pointer;min-height:44px;box-sizing:border-box;}
.em-filepick:hover{border-color:${C.accent};} .em-filepick:focus-within{outline:2px solid ${C.accent};outline-offset:2px;}
.em-filepick input{position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;}
.em-filepick svg{width:20px;height:20px;}
/* 응시 기록: 휴대폰은 카드, 그 이상은 표 */
.em-rt-cards{display:none;}
@media (max-width:639px){.em-rt-table{display:none;} .em-rt-cards{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;}}
.em-quick{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.em-quick .em-quick-wide{grid-column:1 / -1;}
.em-savebar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:10px;min-height:52px;margin:0 -18px 10px;padding:6px 18px;padding-top:max(6px, env(safe-area-inset-top));background:${C.bg};border-bottom:1px solid ${C.line};box-sizing:border-box;}
.em-new-top{display:block;width:100%;min-height:48px;margin:4px 0 0;padding:12px 20px;border-radius:999px;border:1px solid transparent;background:${C.accent};color:${C.onAccent};font-family:inherit;font-size:16px;font-weight:700;cursor:pointer;}
@media (min-width:600px){.em-new-top{width:auto;}}
.em-ico svg{width:100%;height:100%;display:block;}
.em-btn-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;}
@media (max-width:639px){.em-btn-grid{grid-template-columns:1fr 1fr;} .em-btn-grid > :last-child:nth-child(odd){grid-column:1 / -1;}}
/* 내 시험지: 휴대폰은 카드, PC(1024px+)는 한 줄 목록 */
.em-exam-list{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;}   /* minmax(0,…): 긴 제목(줄바꿈 없음)이 칸 폭을 늘려 휴대폰에서 카드가 화면 밖으로 넘치던 것 막음(2026-12-13) */
.em-exam-main{max-width:100%;}
.em-exam-item{background:${C.card};border:1px solid ${C.cardLine};border-radius:18px;padding:14px 16px;box-shadow:${C.shadow};}
.em-exam-item .em-exam-act{margin-top:8px;}
@media (min-width:1024px){
  .em-exam-list{gap:0;border:1px solid ${C.cardLine};border-radius:18px;background:${C.card};overflow:hidden;box-shadow:${C.shadow};}
  .em-exam-item{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;border:none;border-radius:0;border-bottom:1px solid ${C.line};padding:10px 16px;box-shadow:none;background:transparent;}
  .em-exam-item:last-child{border-bottom:none;} .em-exam-item:hover{background:${C.accentSoft};}
  .em-exam-item .em-exam-act{margin-top:0;white-space:nowrap;}
  .em-exam-item.em-exam-ask .em-exam-act{grid-column:1/-1;white-space:normal;justify-content:flex-end;}   /* 휴지통·발주 취소 확인 문구는 카드 아래 줄로(제목 칸이 찌그러져 겹치던 문제) */
}
@media (min-width:1024px){
  .em-only-d{display:block;} .em-only-m{display:none;}
  .em-home{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:28px;align-items:start;}
}
@media (prefers-reduced-motion: reduce){*{transition:none !important;animation:none !important;}}
.m-rt{white-space:nowrap;} .m-rad{border-top:1.5px solid currentColor;padding:0 2px 0 1px;margin-left:1px;}
.m-frac{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;font-size:.88em;line-height:1.15;margin:0 2px;}
.m-frac>span:first-child{border-bottom:1.5px solid currentColor;padding:0 3px 1px;} .m-frac>span:last-child{padding:1px 3px 0;}
.m-txt sup,.m-txt sub{font-size:.72em;line-height:0;} .m-tex .katex{font-size:1.06em;} .m-tex-raw{font-family:ui-monospace,Consolas,monospace;font-size:.92em;color:var(--em-inkMid);}
`;
(function installTheme() {
  const st = document.createElement("style"); st.textContent = UI_CSS; document.head.appendChild(st);
  if (EGG_APPLE) document.documentElement.classList.add("em-apple");
  applyTheme();
  try { window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme); } catch (e) {}
})();
const memKey = (k, shared) => (shared ? "s:" : "p:") + k;
const hasClaudeStorage = () =>
  typeof window !== "undefined" && window.storage && typeof window.storage.get === "function";
const hasLocal = () => {
  try {
    return typeof localStorage !== "undefined" && !!localStorage;
  } catch (e) {
    return false;
  }
};

const store = {
  mode() {
    return hasClaudeStorage() ? "claude" : hasLocal() ? "local" : "memory";
  },
  async get(key, shared = false) {
    if (hasClaudeStorage()) {
      try {
        const r = await window.storage.get(key, shared);
        return r && r.value != null ? r.value : null;
      } catch (e) {
        /* 아래 대체 저장소로 */
      }
    }
    if (hasLocal()) {
      try {
        const v = localStorage.getItem(LS_PREFIX + memKey(key, shared));
        if (v !== null) return v;
      } catch (e) {}
    }
    return mem[memKey(key, shared)] ?? null;
  },
  async set(key, value, shared = false) {
    mem[memKey(key, shared)] = value;
    let ok = false;
    if (hasClaudeStorage()) {
      try {
        await window.storage.set(key, value, shared);
        ok = true;
      } catch (e) {}
    }
    if (hasLocal()) {
      try {
        localStorage.setItem(LS_PREFIX + memKey(key, shared), value);
        ok = true;
      } catch (e) {}
    }
    return ok;
  },
  async del(key, shared = false) {
    delete mem[memKey(key, shared)];
    if (hasClaudeStorage()) {
      try {
        await window.storage.delete(key, shared);
      } catch (e) {}
    }
    if (hasLocal()) {
      try {
        localStorage.removeItem(LS_PREFIX + memKey(key, shared));
      } catch (e) {}
    }
  },
};


/* ── 서버 연동 (Apps Script) ─────────────────────
   서버 주소가 없으면 localStorage 로 같은 API 를 흉내 내어 한 기기 안에서 동작합니다. */
const LOCAL_PAGE = typeof location !== "undefined" && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);   // 서버 주소 바꾸기(localStorage sync)는 로컬 시험에서만 — 라이브에서 남이 심은 주소로 토큰이 가지 않게
const syncUrl = () => {
  if (!LOCAL_PAGE) return SYNC_URL;
  // 예전 기본 주소(workers.dev, 한국에서 LA 로 연결돼 느림)를 저장해 둔 기기는 지금 기본 주소(서울 연결)로(2026-11-05)
  try { const s = localStorage.getItem(LS_PREFIX + "sync"); return (s && !/^https:\/\/exam-api\.dawn-sea-4052\.workers\.dev\/?$/.test(s)) ? s : SYNC_URL; } catch (e) { return SYNC_URL; }
};
async function apiGet(params) {
  // 조회도 POST 로 보낸다: 토큰이 주소(브라우저 기록·로그)에 남지 않게
  return apiPost(params);
}
/* 관리자 보안 코드가 필요한 작업(관리자 계정 만들기·관리자로 바꾸기·다른 관리자 비밀번호·워커 연결 코드 바꾸기, 12-11):
   서버가 need_rc_code(또는 틀림 bad_rc_code)를 주면 원격 Claude 보안 코드 6자리를 물어 같은 요청을 다시 보낸다(최대 3번, 취소하면 canceled) */
async function withRcCode(send) {
  let r = await send({});
  for (let i = 0; i < 3 && r && (r.error === "need_rc_code" || r.error === "bad_rc_code"); i++) {
    const code = window.prompt((r.error === "bad_rc_code" ? "보안 코드가 맞지 않아요. " : "") + "관리자 계정·워커 연결 코드를 바꾸려면 원격 Claude 보안 코드 6자리를 넣어 주세요.");
    if (code === null) return { ok: false, error: "canceled" };
    r = await send({ code: code.trim() });
  }
  return r;
}
async function apiPost(body) {
  let r;
  const a = authGet();
  try {
    /* 서버가 응답하지 않으면 무한 "불러오는 중" 대신 시간 초과로 끝낸다(AI 생성·사진 올리기는 넉넉히) */
    const long = /^(generate|aiEdit|jobCreate|jobPhoto|sh_upload|sh_confirm|reportRequest|reportGet|sh_note|sh_detail|jobFile)$/.test(String(body.action || ""));
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), long ? 150000 : 35000) : null;
    try {
      r = await fetch(syncUrl(), { method: "POST", body: JSON.stringify({ ...(a && a.token ? { token: a.token } : {}), ...body }), ...(ctl ? { signal: ctl.signal } : {}) });
    } finally { if (timer) clearTimeout(timer); }
  } catch (e) { return { ok: false, error: e && e.name === "AbortError" ? "timeout" : "network" }; }
  let j;
  try { j = await r.json(); } catch (e) { return { ok: false, error: "server", message: `HTTP ${r.status}` }; }   // 로그인 페이지·502 같은 HTML 응답은 "인터넷 연결" 이 아니라 서버 오류
  if (j && j.ok === false && j.error === "bad_token" && body.action !== "logout") {
    /* 토큰이 죽었으면 저장된 로그인 정보를 지우고 앱(ExamMaker)에 알려 로그인 화면으로 보낸다.
       보낸 토큰이 지금 토큰과 다르면(그사이 다시 로그인함) 늦게 온 옛 응답이니 새 로그인은 두고 알리지도 않는다 */
    const now = authGet();
    if (((now && now.token) || "") !== ((a && a.token) || "")) return j;
    authSet(null);
    try { window.dispatchEvent(new Event("em-logout")); } catch (e) {}
  }
  return j;
}
const serverRemote = {
  kind: "server",
  getQuiz: (code) => apiGet({ action: "quiz", code }),
  itemReport: (code, qid, reason, note) => apiPost({ action: "itemReport", code, qid, reason, note: note || "" }),
  quizReview: (code, studentId) => apiGet({ action: "quizReview", code, ...(studentId ? { studentId } : {}) }),
  results: (code, key) => apiGet({ action: "results", code, key }),
  share: (code, key, quiz) => apiPost({ action: "share", code, key, quiz }),
  deleteQuiz: (code, key) => apiPost({ action: "delete", code, key }),
  submit: (code, entry) => apiPost({ action: "submit", code, entry }),
  clearResults: (code, key) => apiPost({ action: "clearResults", code, key }),
  generate: (params) => apiPost({ action: "generate", ...params }),
  aiEdit: (params) => apiPost({ action: "aiEdit", ...params }),
  matGet: (shas, ver) => apiPost({ action: "matGet", shas, ver }),   // 자료 분석 저장: 내용 해시로 계정에 저장된 분석 꺼내기
  matPut: (b) => apiPost({ action: "matPut", ...b }),
  matDel: (sha) => apiPost({ action: "matDel", sha }),
  matOcr: (data) => apiPost({ action: "matOcr", data }),   // 사진·스캔 쪽 한 장 → 글자(하루 몫 'mat')
  genAvailable: async () => { const r = await apiGet({ action: "ping" }); return !!(r && r.ok && r.gen); },
  shList: () => apiGet({ action: "sh_list" }),
  shDetail: (ws) => apiGet({ action: "sh_detail", ws }),
  shNote: (ws) => apiGet({ action: "sh_note", ws }),
  shUpload: (params) => apiPost({ action: "sh_upload", ...params }),
  shConfirm: (params) => apiPost({ action: "sh_confirm", ...params }),
  shSubject: (worksheet, subject, scope) => apiPost({ action: "sh_subject", worksheet, ...(subject !== undefined ? { subject } : {}), ...(scope ? { scope } : {}) }),
  ping: () => apiGet({ action: "ping" }),
  setup: (b) => apiPost({ action: "setup", ...b }),
  login: (b) => apiPost({ action: "login", ...b }),
  signup: (b) => apiPost({ action: "signup", ...b }),
  permRequest: (b) => apiPost({ action: "permRequest", ...b }),
  adminNotify: (b) => apiPost({ action: "adminNotify", ...b }),
  examListAll: () => apiGet({ action: "examList", all: "1" }),
  logout: () => apiPost({ action: "logout" }),
  me: () => apiGet({ action: "me" }),
  aiUsage: () => apiPost({ action: "aiUsage" }),   // 오늘 AI 사용량(기능별 사용/한도·다시 채워지는 시각)
  changePw: (b) => apiPost({ action: "changePw", ...b }),
  userList: () => apiGet({ action: "userList" }),
  userCreate: (b) => withRcCode((c) => apiPost({ action: "userCreate", ...b, ...c })),
  userUpdate: (b) => withRcCode((c) => apiPost({ action: "userUpdate", ...b, ...c })),
  userDelete: (id) => withRcCode((c) => apiPost({ action: "userDelete", id, ...c })),
  examList: () => apiGet({ action: "examList" }),
  examSave: (exam) => apiPost({ action: "examSave", exam }),
  examDelete: (id) => apiPost({ action: "examDelete", id }),
  myResults: () => apiGet({ action: "myResults" }),
  studentResults: (studentId) => apiGet({ action: "studentResults", studentId }),
  allResults: () => apiGet({ action: "allResults" }),
  resultDelete: (id) => apiPost({ action: "resultDelete", id }),
  resultUpdate: (b) => apiPost({ action: "resultUpdate", ...b }),
  resultAi: (id) => apiPost({ action: "resultAi", id }),
  explainMe: (id, q) => apiPost({ action: "explainMe", id, q }),   // 개인 해설(svc/explain.js)
  explainGet: (job) => apiPost({ action: "explainGet", job }),
  graderCheck: (b) => apiPost({ action: "graderCheck", ...b }),
  resultManual: (b) => apiPost({ action: "resultManual", ...b }),
  activityList: (params) => apiGet({ action: "activityList", ...(params || {}) }),
  reportGet: (studentId, subject) => apiGet({ action: "reportGet", studentId, ...(subject ? { subject } : {}) }),   // subject 가 있으면 과목별 리포트
  reportRequest: (studentId, subject) => apiPost({ action: "reportRequest", ...(studentId ? { studentId } : {}), ...(subject ? { subject } : {}) }),
  repSelSet: (ids, notes, on) => apiPost({ action: "repSelSet", ids: ids || [], notes: notes || [], on: !!on }),
  repSubjSet: (code, subject) => apiPost({ action: "repSubjSet", code, subject: subject || "" }),
  workerKeySet: (key) => withRcCode((c) => apiPost({ action: "workerKeySet", key, ...c })),
  genApiGet: () => apiPost({ action: "genApiGet" }),
  genApiSet: (cfg) => apiPost({ action: "genApiSet", ...cfg }),
  assignList: (code) => apiGet(code ? { action: "assignList", code } : { action: "assignList" }),
  assignListMany: (codes) => apiGet({ action: "assignList", codes }),
  assignSet: (code, studentIds, dueAt, memo, purgeDays) => apiPost({ action: "assignSet", code, studentIds, dueAt: dueAt || 0, memo: memo || "", purgeDays: purgeDays == null ? 30 : purgeDays }),
  assignUpdate: (code, dueAt, memo, purgeDays) => apiPost({ action: "assignUpdate", code, dueAt: dueAt || 0, memo: memo || "", purgeDays: purgeDays == null ? 30 : purgeDays }),
  // seen: 사이트가 이 목록으로 삭제 예정 알림(배지·홈 안내·휴지통 창)을 그린다 → 서버가 '주인이 알림을 본 시각'을 남김(2026-12-11, 못 보면 지우지 않음)
  examTrashList: (all, seen) => apiGet({ action: "examTrashList", ...(all ? { all: "1" } : {}), ...(seen ? { seen: "1" } : {}) }),
  examTrash: (id) => apiPost({ action: "examTrash", id }),
  examRestore: (id, keep) => apiPost({ action: "examRestore", id, ...(keep ? { keep: true } : {}) }),
  examPurge: (id) => apiPost({ action: "examPurge", id }),   // 휴지통에서 바로 영구 삭제(응시 기록은 남음)
  examKeep: (id, keep) => apiPost({ action: "examKeep", id, keep: !!keep }),   // 보관(자동 정리 안 함)
  examCleanupStats: () => apiGet({ action: "examCleanupStats" }),   // 관리자: 정리 현황
  pushKey: () => apiGet({ action: "pushKey" }),
  pushSubscribe: (sub) => apiPost({ action: "pushSubscribe", sub }),
  pushUnsubscribe: (endpoint) => apiPost({ action: "pushUnsubscribe", endpoint }),
  assignRemind: (code) => apiPost({ action: "assignRemind", code }),
  assignRemove: (code, studentId) => apiPost({ action: "assignRemove", code, studentId }),
  profileUpdate: (b) => apiPost({ action: "profileUpdate", ...b }),
  jobCreate: (params, type, pending) => apiPost({ action: "jobCreate", params, type: type || "gen", pending: pending || 0 }),
  jobPhoto: (id, filename, mime, data) => apiPost({ action: "jobPhoto", id, filename, mime, data }),
  jobReady: (id) => apiPost({ action: "jobReady", id }),
  jobList: () => apiGet({ action: "jobList" }),
  jobCancel: (id) => apiPost({ action: "jobCancel", id }),
  jobRetry: (id) => apiPost({ action: "jobRetry", id }),
  noteList: () => apiGet({ action: "noteList" }),
  noteSeen: (ids) => apiPost({ action: "noteSeen", ids }),
  textbookGet: (school, year) => apiGet({ action: "textbookGet", school, year }),
  textbookSet: (b) => apiPost({ action: "textbookSet", ...b }),
  schoolLookup: (b) => apiPost({ action: "schoolLookup", ...b }),
  usage: () => apiGet({ action: "usage" }),
};
const localBase = {
  kind: "local",
  async getQuiz(code) {
    const raw = await store.get(`quiz:${code}`, true);
    if (!raw) return { ok: false, error: "not_found" };
    try { return { ok: true, code, quiz: JSON.parse(raw) }; } catch (e) { return { ok: false, error: "corrupt" }; }
  },
  async results(code) {
    const raw = await store.get(`results:${code}`, true);
    try { return { ok: true, items: raw ? JSON.parse(raw) : [] }; } catch (e) { return { ok: true, items: [] }; }
  },
  async share(code, key, quiz) {
    if (!code) { do { code = makeCode(); } while (await store.get(`quiz:${code}`, true)); key = uid() + uid(); }
    await store.set(`quiz:${code}`, JSON.stringify(quiz), true);
    return { ok: true, code, key };
  },
  async deleteQuiz(code) { await store.del(`quiz:${code}`, true); await store.del(`results:${code}`, true); return { ok: true }; },
  async submit(code, entry) {
    const r = await this.results(code);
    await store.set(`results:${code}`, JSON.stringify([{ id: uid(), ...entry, at: Date.now() }, ...r.items].slice(0, 300)), true);
    return { ok: true };
  },
  async clearResults(code) { await store.del(`results:${code}`, true); return { ok: true }; },
  async generate() { return { ok: false, error: "gen_local" }; },
  async aiEdit() { return { ok: false, error: "gen_local" }; },
  async matGet() { return { ok: true, items: [] }; },
  async matPut() { return { ok: false, error: "gen_local" }; },
  async matDel() { return { ok: true }; },
  async matOcr() { return { ok: false, error: "gen_local" }; },
  async genAvailable() { return false; },
  async shList() { return { ok: false, error: "sh_local" }; },
  async shDetail() { return { ok: false, error: "sh_local" }; },
  async shNote() { return { ok: false, error: "sh_local" }; },
  async shUpload() { return { ok: false, error: "sh_local" }; },
  async shConfirm() { return { ok: false, error: "sh_local" }; },
  async shSubject() { return { ok: false, error: "sh_local" }; },
  // 로컬(서버 없음) 모드: 로그인 없이 관리자로 동작 — 개발·오프라인용
  async ping() { return { ok: true, gen: false, setup: false }; },
  async setup() { return { ok: false, error: "sh_local" }; },
  async login() { return { ok: true, token: "local", user: { id: "local", role: "admin", name: "로컬" } }; },
  async logout() { return { ok: true }; },
  async me() { return { ok: true, user: { id: "local", role: "admin", name: "로컬" } }; },
  async changePw() { return { ok: false, error: "sh_local" }; },
  async userList() { return { ok: true, users: [] }; },
  async userCreate() { return { ok: false, error: "sh_local" }; },
  async userUpdate() { return { ok: false, error: "sh_local" }; },
  async userDelete() { return { ok: false, error: "sh_local" }; },
  async examList() { return { ok: false, error: "sh_local" }; },
  async examSave() { return { ok: true }; },
  async examDelete() { return { ok: true }; },
  async myResults() { return { ok: true, items: [] }; },
  async studentResults() { return { ok: false, error: "sh_local" }; },
  async allResults() { return { ok: true, items: [] }; },
  async resultDelete() { return { ok: false, error: "sh_local" }; },
  async reportGet() { return { ok: false, error: "no_report" }; },
  async reportRequest() { return { ok: false, error: "sh_local" }; },
  async repSelSet() { return { ok: false, error: "sh_local" }; },
  async repSubjSet() { return { ok: false, error: "sh_local" }; },
  async workerKeySet() { return { ok: false, error: "sh_local" }; },
  async genApiGet() { return { ok: false, error: "sh_local" }; },
  async genApiSet() { return { ok: false, error: "sh_local" }; },
  async usage() { return { ok: false, error: "sh_local" }; },
  /* 목록을 그리는 화면은 빈 목록을 받아 "없음" 으로 보이게 */
  async examListAll() { return { ok: true, exams: [] }; },
  async activityList() { return { ok: true, items: [], total: 0 }; },
  async assignList() { return { ok: true, mine: [], forCode: [] }; },
  async assignListMany() { return { ok: true, forCodes: {} }; },
  async noteList() { return { ok: true, notes: [], unseen: 0 }; },
  async noteSeen() { return { ok: true }; },
  async jobList() { return { ok: true, jobs: [] }; },
  async textbookGet() { return { ok: true, items: [] }; },
  async resultUpdate() { return { ok: false, error: "offline" }; },
  async resultAi() { return { ok: false, error: "offline" }; },
};
/* 서버 없는(로컬) 모드: serverRemote 에만 있는 메서드를 불러도 크래시 대신 offline 오류를 돌려준다 */
const localRemote = new Proxy(localBase, { get: (t, k) => (k in t ? t[k] : async () => ({ ok: false, error: "offline" })) });
const remote = () => (syncUrl() ? serverRemote : localRemote);
/* 계정별 하루 AI 한도를 다 썼을 때(2026-10-22 계획서 문구 그대로). 서버 lib/ailimit.js AI_LIMIT_MSG 와 같은 글 */
const AI_LIMIT_TEXT = "오늘 AI 횟수를 다 썼어요. 내일 0시에 다시 채워져요.";
const ERR = {
  network: "서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.",
  not_found: "그 코드로 등록된 시험지가 없습니다. 코드를 다시 확인해 주세요.",
  bad_key: "이 시험지를 고칠 권한이 없습니다.",
  too_big: "시험지가 너무 큽니다. 문제 수를 줄여 주세요.",
  busy: "서버가 바쁩니다. 잠시 후 다시 시도해 주세요.",
  changed: "그 사이 채점 결과가 바뀌었어요. 창을 닫고 다시 열어 주세요.",
  has_subject: "이 시험지는 이미 과목이 있어요.",
  gen_empty: "만든 문제가 모두 정답 검증에서 빠졌습니다. 범위를 더 자세히 적거나 자료를 넣어 다시 해 주세요.",
  report_limit: "오늘은 문항 신고를 더 할 수 없습니다.",
  timeout: "서버 응답이 너무 늦습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.",
  trashed: "휴지통으로 옮겨진 시험지입니다. 출제자에게 문의하세요.",
  need_login: "배정된 시험지라 로그인해야 풀 수 있어요.",
  push_off: "서버에 알림 설정이 아직 없습니다.",
  bad_id_chars: "아이디는 한글·영문·숫자·_ 로 2~30자만 쓸 수 있습니다.",
  weak_pw: "비밀번호는 4자 이상으로 정해 주세요.",
  ip_limit: "이 기기에서는 오늘 더 가입할 수 없습니다. 내일 다시 해 주세요.",
  gen_user_limit: AI_LIMIT_TEXT,
  ai_daily_limit: AI_LIMIT_TEXT,
  ai_full: "오늘 전체 AI 사용량이 다 찼어요. 내일 다시 시도해 주세요.",
  bad_origin: "허용되지 않은 주소에서 연 페이지입니다. 사이트 주소로 다시 열어 주세요.",
  length_required: "요청 형식이 올바르지 않습니다. 새로고침한 뒤 다시 시도해 주세요.",
  gen_disabled: "AI 생성 기능이 꺼져 있습니다. 관리자에게 문의하세요.",
  gen_not_configured: "지금은 AI 생성을 쓸 수 없습니다. 관리자에게 문의하세요.",
  gen_limit: "오늘 AI 생성 한도를 모두 썼습니다. 내일 다시 시도해 주세요.",
  gen_quota: "AI 사용이 잠시 몰렸습니다. 1분 뒤 다시 해 주세요.",
  refused: "이 범위로는 문제를 만들 수 없었습니다. 범위를 바꿔 보세요.",
  truncated: "결과가 너무 길어 잘렸습니다. 문제 수를 줄여 주세요.",
  gen_local: "서버가 연결되어 있어야 AI 생성을 쓸 수 있습니다.",
  sh_local: "서버가 연결되어 있어야 쓸 수 있는 기능입니다.",
  sh_forbidden: "오답노트 사용 권한이 없습니다. 관리자에게 문의하세요.",
  rep_forbidden: "이 계정은 아직 분석 리포트를 받을 수 없습니다. 관리자에게 문의하세요.",
  job_limit: "이미 요청한 작업이 3개 있습니다. 끝난 뒤 다시 요청해 주세요.",
  perm_share: "이 계정은 문제 공유 권한이 없습니다. 내 계정에서 관리자에게 권한을 요청하세요.",
  perm_gen: "이 계정은 문제 생성 권한이 없습니다. 내 계정에서 관리자에게 권한을 요청하세요.",
  perm_solve: "이 계정은 문제 풀기 권한이 없습니다. 내 계정에서 관리자에게 권한을 요청하세요.",
  perm_rename: "이 계정은 이름·아이디·비밀번호 변경 권한이 없습니다. 관리자에게 권한을 요청하세요.",
  perm_custom: "이 계정은 맞춤 설정 권한이 없습니다. 관리자에게 권한을 요청하세요.",
  req_limit: "오늘 보낼 수 있는 요청 수를 넘었습니다. 내일 다시 해 주세요.",
  need_setup: "아직 관리자 계정이 없습니다. 관리자가 먼저 만들어야 합니다.",
  no_admin: "알림을 받을 관리자 계정이 없습니다.",
  bad_note: "알림 제목이나 내용을 적어 주세요.",
  job_started: "이미 처리가 시작된 작업이라 취소할 수 없습니다.",
  job_busy: "이 시험지는 이미 문제를 만드는 중이에요. 끝난 뒤 다시 요청해 주세요.",
  gen_stale: "이 시험지에 새로 만든 문항이 들어와 있어요. 목록을 다시 불러왔으니 열어서 다시 고쳐 주세요.",
  bad_scope: "범위를 적어 주세요.",
  no_photo: "사진을 한 장 이상 골라 주세요.",
  too_many: "사진 수 한도를 넘었습니다(기본 10장, 확장 생성 권한은 30장).",
  no_detail: "문항별 기록이 없는 결과라 오답노트를 만들 수 없습니다.",
  no_wrong: "틀린 문제가 없어 오답노트를 만들 필요가 없습니다.",
  job_dup: "이 결과의 오답노트는 이미 요청했습니다. 완료되면 알림이 뜹니다.",
  sh_not_ready: "오답노트 서버가 아직 준비되지 않았습니다. 관리자에게 문의하세요.",
  bad_login: "아이디 또는 비밀번호가 맞지 않습니다.",
  locked: "로그인 실패가 많아 15분 동안 잠겼습니다. 잠시 뒤 다시 시도해 주세요.",
  bad_pw: "비밀번호는 4자 이상이어야 합니다.",
  bad_token: "로그인이 풀렸습니다. 다시 들어와 주세요.",
  forbidden: "이 계정에는 권한이 없습니다.",
  bad_id: "아이디는 한글·영문·숫자·_ . - 로 2~30자입니다.",
  dup_id: "이미 있는 아이디입니다.",
  rename_limit: "아이디는 하루에 한 번만 바꿀 수 있어요. 내일 다시 해 주세요.",
  bad_teacher: "담당 선생님 아이디가 없습니다.",
  self_delete: "자기 계정은 지울 수 없습니다.",
  self_demote: "자기 계정의 관리자 권한은 뺄 수 없습니다.",
  self_disable: "자기 계정은 정지할 수 없습니다.",
  already_setup: "이미 관리자가 있습니다. 로그인해 주세요.",
  no_report: "아직 리포트가 없습니다.",
  no_results: "응시 기록이 있어야 리포트를 만들 수 있습니다(리포트에서 뺀 기록은 세지 않아요).",
  not_open: "아직 응시 시작 전입니다.",
  closed: "응시가 마감된 시험지입니다.",
  /* 서버(worker/src/index.js) 가 내는 나머지 코드 */
  corrupt: "시험지 데이터가 손상되어 열 수 없습니다.",
  bad_quiz: "시험지 형식이 올바르지 않습니다. 문제와 보기를 확인해 주세요.",
  bad_exam: "시험지 데이터가 비어 있습니다.",
  bad_entry: "채점 결과가 올바르지 않습니다.",
  bad_worksheet: "문제지 이름은 한글·영문·숫자·_ 로 적어 주세요.",
  has_real_users: "이미 실제 계정이 있어 초기화할 수 없습니다.",
  no_note: "아직 오답노트가 없습니다.",
  bad_action: "서버와 통신 형식이 맞지 않습니다. 새로고침해 주세요.",
  bad_json: "서버와 통신 형식이 맞지 않습니다. 새로고침해 주세요.",
  fs_bad_response: "파일 서버 응답이 올바르지 않습니다. 잠시 후 다시 시도해 주세요.",
  bad_code: "코드는 영문·숫자 5자입니다.",
  offline: "서버가 연결되어 있어야 쓸 수 있는 기능입니다.",
  need_rc_code: "원격 Claude 보안 코드 6자리가 필요한 작업입니다.",
  bad_rc_code: "보안 코드가 맞지 않습니다.",
  rc_code_locked: "보안 코드를 여러 번 틀려 30분 동안 잠겼습니다.",
  need_rc_setup: "이 작업은 원격 Claude 보안 코드로 확인합니다. 원격 Claude 사이트에서 보안 코드를 먼저 정해 주세요.",
  canceled: "취소했습니다.",
};
/* 오류 코드 → 문구. 같은 코드가 상황마다 다른 뜻이면(사진 too_big, 워커 bad_key) 호출처가 over 로 덮는다 */
const errMsg = (r, over) => (over && r && over[r.error]) || ERR[r && r.error] || (r && r.message ? `서버 오류: ${r.message}` : "요청에 실패했습니다. 잠시 후 다시 시도해 주세요.");

/* ── 유틸 ────────────────────────────────────── */
const uid = () => Math.random().toString(36).slice(2, 10);
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () => {   // 로컬 모드 발급: 이스터에그·장난 단어 코드는 피함(서버는 worker codeReserved)
  for (;;) { const c = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(""); if (!EGG_PRANK[c] && !EGG_RESERVED.some((p) => c.startsWith(p))) return c; }
};
const cleanCode = (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
/* 한글 자판(두벌식) 상태로 친 글자 → 같은 자리 영어 글자(2026-12-13 사용자: 코드 칸은 한/영 키가 한글이어도 먹게). 시 → TL, ㅋ → Z, 왜 → DHO */
const KEY2 = { "ㄱ": "r", "ㄲ": "R", "ㄴ": "s", "ㄷ": "e", "ㄸ": "E", "ㄹ": "f", "ㅁ": "a", "ㅂ": "q", "ㅃ": "Q", "ㅅ": "t", "ㅆ": "T", "ㅇ": "d", "ㅈ": "w", "ㅉ": "W", "ㅊ": "c", "ㅋ": "z", "ㅌ": "x", "ㅍ": "v", "ㅎ": "g",
  "ㅏ": "k", "ㅐ": "o", "ㅑ": "i", "ㅒ": "O", "ㅓ": "j", "ㅔ": "p", "ㅕ": "u", "ㅖ": "P", "ㅗ": "h", "ㅘ": "hk", "ㅙ": "ho", "ㅚ": "hl", "ㅛ": "y", "ㅜ": "n", "ㅝ": "nj", "ㅞ": "np", "ㅟ": "nl", "ㅠ": "b", "ㅡ": "m", "ㅢ": "ml", "ㅣ": "l",
  "ㄳ": "rt", "ㄵ": "sw", "ㄶ": "sg", "ㄺ": "fr", "ㄻ": "fa", "ㄼ": "fq", "ㄽ": "ft", "ㄾ": "fx", "ㄿ": "fv", "ㅀ": "fg", "ㅄ": "qt" };
const HG_CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", HG_JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ", HG_JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const HANGUL_RE = /[\u3131-\u318E\uAC00-\uD7A3]/;
const hangulToKeys = (v) => Array.from(String(v == null ? "" : v)).map((ch) => {
  const n = ch.charCodeAt(0) - 0xAC00;
  if (n >= 0 && n < 11172) return KEY2[HG_CHO[Math.floor(n / 588)]] + KEY2[HG_JUNG[Math.floor((n % 588) / 28)]] + (n % 28 ? KEY2[HG_JONG[n % 28]] : "");
  return KEY2[ch] || ch;
}).join("");
const range = (n) => [...Array(n).keys()];

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const sameSet = (a, b) => {
  if (a.length !== b.length) return false;
  const s = new Set(b);
  return a.every((x) => s.has(x));
};

/* 결과의 채점 대기 문항 수(대기는 점수 분모에서 빠지므로 목록에도 따로 표시, 2026-12-12) */
const pendN = (it) => (it && Array.isArray(it.detail) ? it.detail.filter((d) => d && d.p).length : 0);
const fmtDate = (t) => {
  try {
    return new Date(t).toLocaleDateString("ko-KR", { year: "numeric", month: "short", day: "numeric" });
  } catch (e) {
    return "";
  }
};

/* ── 휴지통 영구 삭제 예정(2026-12-10): 날짜·남은 일수는 기기 시간대와 상관없이 한국 시간(KST) 달력 기준 ── */
const KST_MS = 9 * 3600000;
const kstDayNo = (t) => Math.floor((Number(t) + KST_MS) / 86400000);
const purgeDaysLeft = (purgeAt, now) => kstDayNo(purgeAt) - kstDayNo(now == null ? Date.now() : now);   // 0 = 오늘, 음수 = 지났는데 아직 정리 전(매시 정각에 지움)
const fmtKDay = (t) => { const d = new Date(Number(t) + KST_MS); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${"일월화수목금토"[d.getUTCDay()]})`; };
// 빈 초안(제목 없음 + 문항 1개 이하)은 알림 개수에서 뺀다. nq 를 모르는 옛 서버 응답이면 빈 초안으로 보지 않는다(알림을 숨기지 않는 쪽)
const isBlankDraft = (it) => !!it && !String(it.title || "").trim() && it.nq != null && Number(it.nq) <= 1;
const TRASH_WARN_DAYS = 7;
const trashSoonOf = (items, now) => (items || []).filter((it) => it && it.purgeAt && !isBlankDraft(it) && purgeDaysLeft(it.purgeAt, now) <= TRASH_WARN_DAYS);
// 영구 삭제 날짜 글자: 주인이 아직 삭제 예정 알림을 못 본 것(seen=false)은 '빨라도'(알림을 본 날부터 7일은 남긴다, 2026-12-11)
const purgeWhen = (it) => (it && it.seen === false ? `빨라도 ${fmtKDay(it.purgeAt)}` : fmtKDay(it.purgeAt));
// 휴지통 줄의 남은 일수 표시: 색만이 아니라 글자로도 알린다
const purgeTag = (purgeAt, now) => {
  const d = purgeDaysLeft(purgeAt, now);
  if (d < 0) return { t: "곧 삭제", tone: "bad", d };
  if (d === 0) return { t: "오늘 삭제", tone: "bad", d };
  if (d === 1) return { t: "내일 삭제", tone: "bad", d };
  return { t: `${d}일 남음`, tone: d <= TRASH_WARN_DAYS ? "warn" : "neutral", d };
};
const fmtDateTime = (t) => {
  try {
    return new Date(t).toLocaleString("ko-KR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    return "";
  }
};
const fmtSec = (s) => {
  s = Math.max(0, Math.round(s));
  const m = Math.floor(s / 60);
  return m ? `${m}분 ${s % 60}초` : `${s}초`;
};
/* 기록의 풀이 시간 칸: 종이로 풀고 답만 입력한 기록은 시간 대신 '종이 풀이'(풀이 시간 통계에서 뺀다) */
const fmtRunTime = (r) => (r && r.paper ? "종이 풀이" : fmtSec((r && r.sec) || 0));

const fmtClock = (s) => { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, "0")}`; };
/* datetime-local ↔ ms (기기 시간대 기준) */
const toLocalInput = (ms) => { if (!ms) return ""; const d = new Date(ms); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const fromLocalInput = (s) => { if (!s) return 0; const t = new Date(s).getTime(); return Number.isFinite(t) ? t : 0; };
const splitTags = (s) => String(s || "").split(/[,，]/).map((t) => t.trim()).filter(Boolean).slice(0, 8);
/* 배정 상태 */
function assignStatus(a) {
  const now = Date.now();
  if (a.done) return { t: `완료 ${a.score}/${a.total}`, tone: "good", open: true };
  if (a.openAt && now < a.openAt) return { t: `${fmtDateTime(a.openAt)} 시작`, tone: "neutral", open: false };
  if (a.closeAt && now > a.closeAt) return { t: "마감", tone: "bad", open: false };
  const dl = a.dueAt || a.closeAt;   // 배정 마감이 우선, 없으면 응시 마감
  if (a.dueAt && now > a.dueAt) return { t: `기한 지남 · ${fmtDateTime(a.dueAt)}`, tone: "bad", open: true };
  if (dl && dl - now < 3 * 86400000) return { t: `곧 마감 · ${fmtDateTime(dl)}`, tone: "warn", open: true };   // 마감 임박(3일 안)만 노랑(시험지UI 5-5)
  if (dl) return { t: `${fmtDateTime(dl)} 마감`, tone: "accent", open: true };
  return { t: "", tone: "accent", open: true };   // 그냥 열려 있으면 배지 없음("열림"은 모든 줄에 같아서 정보가 없음)
}
const assignDeadline = (a) => a.dueAt || a.closeAt || 0;
/* 과목 계열(2026-12-05 분석 리포트 과목 칸): 세부 과목 이름 → 국어·영어·수학·과학·사회·한국사·기타. 서버 worker/src/lib/subj.js 와 같은 규칙 */
const SUBJ_FAMS = ["국어", "영어", "수학", "과학", "사회", "한국사", "기타"];
const SUBJ_FAM_RE = [["기타", /중국어|일본어|외국어|독일어|프랑스어|스페인어|러시아어|아랍어|베트남어|한문/], ["영어", /영어|영문|영미|english/i], ["한국사", /한국사|^국사/], ["국어", /(?<![중외])국어|문학|독서|화법|작문|언어\s*와?\s*매체|문법/], ["수학", /수학|대수|미적분|확률|통계|기하|산수/], ["과학", /과학|물리|화학|생명|생물|지구|역학|에너지|전자기|양자|세포|물질대사|천문/], ["사회", /사회|지리|세계사|동아시아사|역사|경제|정치|법과|윤리|사문|사탐/]];   // 위에서부터 먼저 맞는 것(제2외국어 → 기타, 영어 독해와 작문 → 영어)
const subjKeyOf = (v) => String(v || "").replace(/\|/g, "").trim().slice(0, 20).trim() || "기타";   // 서버 repSubject 와 같은 규칙, 비면 '기타'
const subjFamily = (v) => { const s = subjKeyOf(v); if (s === "기타") return "기타"; const hit = SUBJ_FAM_RE.find(([, re]) => re.test(s)); return hit ? hit[0] : "기타"; };
const subjGuess = (title) => { const t = String(title || ""); const hit = SUBJ_FAM_RE.find(([, re]) => re.test(t)); return hit && hit[0] !== "기타" ? hit[0] : ""; };   // 제목으로 과목 추천(확정은 사용자)
/* 사용자 값(시험지 코드·문항 id·과목)이 키인 객체에서 자기 칸만 읽는다(toString·__proto__ 가 상속 값을 돌려주지 않게) */
const ownGet = (o, k) => (o && typeof o === "object" && Object.prototype.hasOwnProperty.call(o, String(k)) ? o[String(k)] : undefined);
/* 분석 리포트에 쓸 기록(2026-12-05 '리포트에 넣을 기록 고르기'): 서버 studentResults 의 sel = {x:[빼 둔 결과 id], xn:[빼 둔 오답노트 이름], s:{시험지 코드: 고른 과목}}.
   반환 quizzes 는 고른 과목을 덮어쓴 사본, items·notes 는 keepAll 이 아니면 뺀 기록을 걸러 낸 것(선생님 화면은 keepAll: 숫자는 다 넣고 흐리게만) */
function repView(detail, keepAll) {
  const sel = (detail && detail.sel) || {}, xs = new Set((sel.x || []).map(String)), xn = new Set((sel.xn || []).map(String)), ov = sel.s || {};
  const quizzes = Object.create(null); Object.entries((detail && detail.quizzes) || {}).forEach(([c, q]) => { const o = ownGet(ov, c); quizzes[c] = o ? { ...q, subject: o } : q; });   // 코드가 키: "__proto__" 여도 보통 칸
  const allItems = (detail && detail.items) || [], allNotes = (detail && detail.notes) || [];
  const offItem = (it) => xs.has(String(it.id)), offNote = (n) => xn.has(String(n.name));
  return { quizzes, items: keepAll ? allItems : allItems.filter((it) => !offItem(it)), notes: keepAll ? allNotes : allNotes.filter((n) => !offNote(n)), allItems, allNotes, offItem, offNote, report: detail && detail.report };
}
/* 기록을 과목·태그별로 집계 (quizzes: 서버가 준 code → {subject, tags:{문항id:[태그]}})
   notes: 사진 오답노트(서버 shStatNote). 시험지 전체를 찍은 것(full)만 정답률·평균에 넣고(맞은 수 = 문항 수 − 틀린 수),
   틀린 문제만 찍은 것은 정답률을 왜곡하니 '오답노트에서 틀린 단원'(noteTopics)으로만 센다. 리포트(파이썬 report_stats)와 같은 계산 */
function aggregateResults(items, quizzes, notes, group) {   // group: 과목 이름 → 묶을 칸 이름(분석 리포트 과목 칸: 계열·세부 과목). 없으면 과목 이름 그대로(리포트 파이썬과 같음)
  const gk = (v) => { const k = String(v || "").trim(); return group ? group(k) : k || "(과목 없음)"; };
  const bySub = Object.create(null), byTag = Object.create(null), topics = Object.create(null);   // 과목·태그 이름이 키: constructor·__proto__ 같은 이름도 보통 칸으로
  const addTag = (tag, ok) => { tag = String(tag); const g = (byTag[tag] = byTag[tag] || { c: 0, t: 0 }); g.t++; if (ok) g.c++; };
  (items || []).forEach((it) => {
    const q = ownGet(quizzes, it.code) || {};
    const sub = gk(q.subject);
    const s = (bySub[sub] = bySub[sub] || { c: 0, t: 0, n: 0 });
    s.c += it.score; s.t += it.total; s.n++;
    if (Array.isArray(it.detail) && q.tags) it.detail.forEach((d) => { if (!d || d.p) return; const tg = ownGet(q.tags, d.q); (Array.isArray(tg) ? tg : []).forEach((tag) => addTag(tag, d.ok)); });   // 채점 대기(p)는 분자·분모 모두 뺀다(점수 분모와 같게, 2026-12-06) — report_stats.py 와 같은 규칙
  });
  (notes || []).forEach((n) => {
    if (!n.full) { (n.items || []).forEach((x) => { if (x.t && !x.ok) { const k = String(x.t); topics[k] = (topics[k] || 0) + 1; } }); return; }
    const nk = gk(n.subject), s = (bySub[nk] = bySub[nk] || { c: 0, t: 0, n: 0 });
    s.c += n.total - n.wrong; s.t += n.total; s.n++;
    (n.items || []).forEach((x) => { if (x.t) addTag(x.t, x.ok); });
  });
  const pct = (v) => (v.t ? Math.round((v.c / v.t) * 100) : 0);
  const all = Object.values(bySub).reduce((a, v) => ({ c: a.c + v.c, t: a.t + v.t }), { c: 0, t: 0 });
  return {
    overall: all.t ? { pct: pct(all), n: all.t } : null,   // 평균 정답률 = 맞은 문항 합 ÷ 문항 합(홈·기록 표·리포트 모두 이 값)
    noteTopics: Object.entries(topics).map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n),
    subs: Object.entries(bySub).map(([k, v]) => ({ k, pct: pct(v), n: v.t, runs: v.n })).sort((a, b) => a.pct - b.pct),
    tags: Object.entries(byTag).filter(([, v]) => v.t >= 2).map(([k, v]) => ({ k, pct: pct(v), n: v.t })).sort((a, b) => a.pct - b.pct),
  };
}
/* 약점 목록을 만드는 한 곳(2026-12-05). 분석 리포트 '추천 학습' 카드와 AI 문제 만들기 '내 분석 리포트 반영'이 같이 쓴다.
   src = studentResults 응답에서 쓸 기록 {items, quizzes, notes, report} — 나중에 '리포트에 넣을 기록 고르기'가 생기면 여기로 들어오는 items·notes 만 바꾸면 된다.
   o.subject: 그 과목 기록만(리포트 전체 요약의 약점은 과목을 모르니 뺌). o.scope: 과목이 없을 때 범위 글에 과목 이름이 있으면 그 과목, 없으면 범위 낱말과 겹치는 약점만.
   돌려주는 값 [{k, why}] — why: '리포트' | '정답률 n%' | '오답노트 n번' */
const WEAK_STOP = new Set(["단원", "범위", "문제", "시험", "중간", "기말", "고사", "학년", "학기", "전체", "기본", "개념", "자료", "내용", "고1", "고2", "고3", "중1", "중2", "중3"]);
function weakPoints(src, o) {
  const opt = o || {}, quizzes = src.quizzes || {};
  let items = src.items || [], notes = src.notes || [];
  const subjOf = (it) => String((ownGet(quizzes, it.code) || {}).subject || "").trim();
  let subj = String(opt.subject || "").trim();
  const scope = String(opt.scope || "").trim();
  if (!subj && scope) {   // 범위 글에 내가 푼 과목 이름이 있으면 그 과목으로
    const subs = [...new Set([...items.map(subjOf), ...notes.map((n) => String(n.subject || "").trim())].filter(Boolean))];
    const words = scope.split(/[^0-9A-Za-z가-힣]+/).map((w) => w.replace(/^[0-9]+/, "")).filter((w) => w.length >= 2 && !WEAK_STOP.has(w));   // "1단원" → "단원"(흔한 낱말이라 뺌)
    subj = subs.sort((a, b) => b.length - a.length).find((x) => words.some((w) => w.startsWith(x))) || "";   // 낱말 앞머리로만("한국어"는 국어가 아님)
    if (!subj) {   // 과목 이름이 없으면("이차방정식"): 내가 푼 시험지 중 제목이 범위 낱말과 겹치는 것들의 과목 — 한 과목이 뚜렷할 때만(2등의 2배 넘게)
      const cnt = Object.create(null);
      items.forEach((it) => { const q = ownGet(quizzes, it.code) || {}, t = String(q.title || it.title || ""), s = subjOf(it); if (s && words.some((w) => t.includes(w))) cnt[s] = (cnt[s] || 0) + 1; });
      const rank = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
      subj = rank.length && (rank.length === 1 || cnt[rank[0]] > 2 * cnt[rank[1]]) ? rank[0] : "";
    }
  }
  if (subj) {   // 같은 계열이면 같은 과목으로(모달 '수학' ↔ 시험지 '공통수학'). '기타' 계열은 이름이 같을 때만(정보·음악이 섞이지 않게)
    // 과학·사회는 세부 과목끼리 내용이 달라(물리↔화학) 이름이 같을 때만, 계열 이름('과학')을 골랐으면 계열 전체
    const fam = subjFamily(subj), wide = fam !== "기타" && (["국어", "영어", "수학", "한국사"].includes(fam) || SUBJ_FAMS.includes(subjKeyOf(subj)));
    const same = (s) => (wide ? subjFamily(s) === fam : subjKeyOf(s) === subjKeyOf(subj));
    items = items.filter((it) => same(subjOf(it))); notes = notes.filter((n) => same(n.subject));
  }
  const agg = aggregateResults(items, quizzes, notes);
  const out = [];
  const add = (k, why) => { const t = String(k || "").replace(/\s+/g, " ").trim().slice(0, 40); if (t && !out.some((x) => x.k === t)) out.push({ k: t, why }); };
  if (!subj && !opt.subject && src.report && src.report.summary && Array.isArray(src.report.summary.weak)) src.report.summary.weak.forEach((k) => add(k, "리포트"));
  agg.tags.filter((t) => t.pct < 60).forEach((t) => add(t.k, `정답률 ${t.pct}%`));
  agg.noteTopics.filter((t) => t.n >= 2).forEach((t) => add(t.k, `오답노트 ${t.n}번`));
  let list = out;
  if (!subj && scope) {   // 과목을 못 정했으면 범위 낱말과 겹치는 약점만(다른 과목 약점이 섞이지 않게)
    const words = scope.split(/[^0-9A-Za-z가-힣]+/).filter((w) => w.length >= 2 && !WEAK_STOP.has(w));
    list = out.filter((x) => words.some((w) => x.k.includes(w) || (x.k.length >= 2 && w.includes(x.k))));
  }
  return list.slice(0, opt.max || 6);
}
/* 난이도: 기초 → 기본 → 발전 → 심화. 인쇄 양식 색(초록·파랑·노랑·빨강)에 쓰인다 */
const LEVELS = ["기초", "기본", "발전", "심화"];
const QTYPES = ["mc", "short", "essay"];
/* 문항 그림: inline SVG 만 허용. 스크립트·이벤트·외부 참조를 지운다 */
const SVG_TAGS = new Set(["svg", "g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "text", "tspan", "defs", "marker", "clippath", "lineargradient", "radialgradient", "stop", "title", "desc"]);
const SVG_ATTRS = new Set(["d", "points", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "dx", "dy", "width", "height", "viewbox", "transform", "fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "opacity", "fill-opacity", "stroke-opacity", "fill-rule", "font-size", "font-family", "font-weight", "font-style", "text-anchor", "dominant-baseline", "id", "marker-end", "marker-start", "marker-mid", "clip-path", "offset", "stop-color", "stop-opacity", "gradientunits", "gradienttransform", "preserveaspectratio", "xmlns", "refx", "refy", "markerwidth", "markerheight", "orient", "fx", "fy"]);
/* 속성값: javascript: 금지, url(...) 은 문서 안 참조(url(#id))만 허용 */
const svgValueOk = (v) => { const t = String(v).replace(/\s+/g, "").toLowerCase(); if (/javascript:|&#|<|expression\(/.test(t)) return false; if (t.includes("url(") && !/^url\(#[\w-]+\)$/.test(t)) return false; return true; };
function sanitizeSvg(v) {
  const t = String(v || "").trim().slice(0, 20000);
  if (!/^<svg[\s>]/i.test(t) || typeof DOMParser === "undefined") return "";
  let doc;
  try { doc = new DOMParser().parseFromString(t, "image/svg+xml"); } catch (e) { return ""; }
  if (!doc || doc.getElementsByTagName("parsererror").length) return "";   // 형식이 깨진 SVG 는 버린다
  const root = doc.documentElement;
  if (!root || root.localName.toLowerCase() !== "svg") return "";
  /* 요소는 허용 목록만 남기고(자식까지 통째로 제거), 속성도 허용 목록·안전한 값만 남긴다 */
  const walk = (el) => {
    [...el.childNodes].forEach((c) => {
      if (c.nodeType === 1) { if (!SVG_TAGS.has(c.localName.toLowerCase())) el.removeChild(c); else walk(c); }
      else if (c.nodeType !== 3) el.removeChild(c);   // 주석·CDATA·처리 지시문 제거
    });
    [...el.attributes].forEach((a) => {
      const nm = a.name.toLowerCase();
      if (nm.startsWith("on") || nm === "style" || nm.includes("href") || !SVG_ATTRS.has(nm) || !svgValueOk(a.value)) el.removeAttribute(a.name);
    });
  };
  walk(root);
  try { return new XMLSerializer().serializeToString(root); } catch (e) { return ""; }
}
/* ── 수식 표시: 글자 표기(x^2, √(x+1), (a+b)/(c+d), x_1, <=)를 손글씨처럼(위첨자·근호 막대·세로 분수) 바꾼 HTML.
   먼저 글자를 이스케이프해 만들므로 dangerouslySetInnerHTML 에 써도 안전하다. 수식 기호가 없으면 그대로 */
const MATH_HINT = /[√^_\/<>!=*]|sqrt\(/;
const escHtml = (v) => String(v == null ? "" : v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/* 단위(숫자가 앞에 붙어도: 60km/h, 10m/s, 5g/L)와 and/or 는 분수가 아님. 수식(xy/z, dy/dx, n/m)은 분수 */
const FRAC_UNIT_A = new Set(["km", "m", "cm", "mm", "kg", "g", "mg", "l", "ml", "mol", "w", "j", "n", "kwh"]);
const FRAC_UNIT_B = new Set(["s", "h", "min", "l", "ml", "kg", "g", "m", "cm", "km", "mol"]);
const FRAC_WORD2 = new Set("is am be do go he we me my no on in at to of or if it up so an as by us ok".split(" "));
function notFrac(a, b, after, before) {
  if (a.toLowerCase() === "and" && b.toLowerCase() === "or") return true;
  // 영문 낱말끼리(is/are, he/she, TCP/IP, yes/no)는 빗금 그대로. 두 글자끼리는 흔한 영어 낱말일 때만(선분 비 AB/CD·식 ab/cd·미분 dy/dx 는 분수, 12-09 2바퀴)
  if (/^[A-Za-z]{2,}$/.test(a) && /^[A-Za-z]{2,}$/.test(b) && (a.length > 2 || b.length > 2 || (FRAC_WORD2.has(a.toLowerCase()) && FRAC_WORD2.has(b.toLowerCase())))) return true;
  const au = a.replace(/^\d+/, "").toLowerCase(), bu = b.toLowerCase();
  if (au && FRAC_UNIT_A.has(au) && FRAC_UNIT_B.has(bu) && au !== bu && !(au === "n" && !/^\d/.test(a))) return true;   // n/m 같은 글자 하나 수식은 분수(숫자가 붙은 5N/m 은 단위)
  if (/^\d+$/.test(a) && /^\d+$/.test(b)) {                                                   // 날짜: 12/05, 9/30까지, 10/3(금), 9/30~10/2
    const mo = Number(a), d = Number(b);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && (/^0\d/.test(b) || /^0\d/.test(a) || /^(\s*\([월화수목금토일]\)|\s*까지|\s*부터|\s*~\s*\d{1,2}\/\d{1,2})/.test(after) || /\d{1,2}\/\d{1,2}\s*~\s*$/.test(before || ""))) return true;
  }
  return false;
}
/* ── $…$ 구간만 KaTeX(2026-12-12). 처음 필요할 때 cdnjs 에서 받고, 받기 전·실패면 글자 그대로.
   돈 표기($5와 $10)는 안 바뀌게: 여는 $ 뒤·닫는 $ 앞이 공백이 아니고, 닫는 $ 뒤가 숫자가 아니고, 안에 한글이 없을 때만 */
const TEX_RE = /\$(?=[^\s$])((?:\\\$|[^$\n가-힣]){1,400}?)(?<=[^\s\\])\$(?!\d)/g;
const KATEX_URL = "https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.11/";
let katexState = 0;   // 0 아직, 1 받는 중, 2 준비, 3 실패
// 인쇄처럼 한 번에 그려야 할 때: KaTeX 가 받아질 때까지(최대 ms) 기다림. 실패·시간 초과면 그냥 진행(수식은 글자 그대로)
function katexReady(ms) {
  if (katexState >= 2 || typeof window === "undefined") return Promise.resolve();
  loadKatex();
  return new Promise((ok) => { const t = setTimeout(ok, ms); window.addEventListener("em-katex", () => { clearTimeout(t); ok(); }, { once: true }); });
}
function loadKatex() {
  if (katexState || typeof document === "undefined") return;
  katexState = 1;
  try {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = KATEX_URL + "katex.min.css"; l.crossOrigin = "anonymous"; document.head.appendChild(l);
    const s = document.createElement("script"); s.src = KATEX_URL + "katex.min.js"; s.crossOrigin = "anonymous"; s.async = true;
    s.onload = () => { katexState = window.katex && window.katex.renderToString ? 2 : 3; window.dispatchEvent(new Event("em-katex")); };
    s.onerror = () => { katexState = 3; window.dispatchEvent(new Event("em-katex")); };
    document.head.appendChild(s);
  } catch (e) { katexState = 3; }
}
let katexTick = 0;
if (typeof window !== "undefined") window.addEventListener("em-katex", () => { katexTick++; });
function useKatexTick() {
  const [n, setN] = useState(katexTick);
  useEffect(() => { const f = () => setN(katexTick); window.addEventListener("em-katex", f); if (n !== katexTick) f(); return () => window.removeEventListener("em-katex", f); }, []);
  return n;
}
const hasTex = (t) => { TEX_RE.lastIndex = 0; return String(t || "").indexOf("$") >= 0 && TEX_RE.test(String(t)); };
function mathHtml(raw, depth) {
  const t0 = String(raw == null ? "" : raw).replace(/\$\$([^$\n]{1,400}?)\$\$/g, "$$$1$$");   // $$…$$(표시 수식 표기)도 $…$ 로(2026-12-12 교차 검토)
  if (!depth && t0.indexOf("$") >= 0 && t0.length <= 5000 && hasTex(t0)) {
    let out = "", last = 0, m;
    TEX_RE.lastIndex = 0;
    while ((m = TEX_RE.exec(t0))) {
      out += mathHtml0(t0.slice(last, m.index), 1);
      const tex = m[1].replace(/\\\$/g, "$");
      let h = "";
      if (katexState === 2) { try { h = window.katex.renderToString((/\\(frac|int|sum|lim|prod)\b/.test(tex) && !/\\(text|display)style/.test(tex) ? "\\displaystyle " : "") + tex, { throwOnError: false, output: "html", maxSize: 20, maxExpand: 200, strict: "ignore" }); } catch (e) { h = ""; } }
      else loadKatex();
      out += h ? `<span class="m-tex">${h}</span>` : `<span class="m-tex-raw">${escHtml(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    return out + mathHtml0(t0.slice(last), 1);
  }
  return mathHtml0(t0, depth);
}
function mathHtml0(raw, depth) {
  const t = String(raw == null ? "" : raw);
  if (!MATH_HINT.test(t) || t.length > 5000 || (depth || 0) > 40) return escHtml(t);   // 아주 긴 글·깊은 괄호는 수식 처리 없이(괄호 짝 찾기가 길이 제곱으로 느려지고 재귀가 넘침)
  const sub = (s) => mathHtml0(s, (depth || 0) + 1);
  // 괄호 짝은 종류별로 한 번만 훑어 표로(여는 괄호마다 끝까지 다시 세면 길이 제곱 — 5000자 바로 아래 칸 100개로 25초 멈추던 것, 12-09 2바퀴)
  const pairs = {};
  const close = (i, open, shut) => {
    let m = pairs[open];
    if (!m) { m = pairs[open] = new Int32Array(t.length).fill(-1); const st = []; for (let j = 0; j < t.length; j++) { if (t[j] === open) st.push(j); else if (t[j] === shut && st.length) m[st.pop()] = j; } }
    return m[i];
  };
  const tokenAt = (i) => { const m = /^-?[0-9A-Za-z.]+/.exec(t.slice(i)); return m ? m[0] : ""; };
  const isWord = (c) => !!c && /[0-9A-Za-z가-힣]/.test(c);
  const frac = (a, b) => `<span class="m-frac"><span>${a}</span><span>${b}</span></span>`;
  let out = "", i = 0;
  while (i < t.length) {
    const c = t[i];
    // 근호: √( … ) / sqrt( … ) / √토큰
    if (c === "√" || t.startsWith("sqrt(", i)) {
      const st = c === "√" ? i + 1 : i + 4;
      if (t[st] === "(") { const e = close(st, "(", ")"); if (e > 0) { out += `<span class="m-rt"><span class="m-sq">√</span><span class="m-rad">${sub(t.slice(st + 1, e))}</span></span>`; i = e + 1; continue; } }
      const tk = c === "√" ? /^[0-9A-Za-z.]+/.exec(t.slice(st)) : null;
      if (tk) { out += `<span class="m-rt"><span class="m-sq">√</span><span class="m-rad">${escHtml(tk[0])}</span></span>`; i = st + tk[0].length; continue; }
      out += escHtml(c); i++; continue;
    }
    // 괄호 분수: (A)/(B)
    if (c === "(") {
      const e = close(i, "(", ")");
      if (e > 0 && t[e + 1] === "/" && t[e + 2] === "(") { const e2 = close(e + 2, "(", ")"); if (e2 > 0) { out += frac(sub(t.slice(i + 1, e)), sub(t.slice(e + 3, e2))); i = e2 + 1; continue; } }
      if (e > 0 && t[e + 1] === "/") { const m = /^[0-9A-Za-z]{1,4}(?![0-9A-Za-z\/])/.exec(t.slice(e + 2)); if (m) { out += frac(sub(t.slice(i + 1, e)), escHtml(m[0])); i = e + 2 + m[0].length; continue; } }
    }
    // 짧은 토큰 분수: 1/2, a/b (앞이 글자에 붙어 있지 않을 때, 각 4자 이하). 뒤에 조사가 붙어도(9/x의, n/m으로) 분수.
    // 수식이 아닌 빗금은 그대로: 영문 단어끼리(km/h, and/or), 단위(m/s, g/L), 날짜(12/05, 9/30까지)
    if (/[0-9A-Za-z]/.test(c) && !isWord(t[i - 1]) && t[i - 1] !== "/" && t[i - 1] !== ".") {
      const m = /^([0-9A-Za-z]{1,4})\/([0-9A-Za-z]{1,4})(?![0-9A-Za-z\/])/.exec(t.slice(i));
      if (m && notFrac(m[1], m[2], t.slice(i + m[0].length), t.slice(Math.max(0, i - 12), i))) { out += escHtml(m[0]); i += m[0].length; continue; }
      if (m) { out += frac(escHtml(m[1]), escHtml(m[2])); i += m[0].length; continue; }
      const m2 = /^([0-9A-Za-z]{1,4})\/\(/.exec(t.slice(i));
      if (m2) { const st = i + m2[0].length - 1, e2 = close(st, "(", ")"); if (e2 > 0) { out += frac(escHtml(m2[1]), sub(t.slice(st + 1, e2))); i = e2 + 1; continue; } }
    }
    // 위첨자·아래첨자: x^2, x^(n+1), x^{2}, x_1, a_(n+1)
    if ((c === "^" || (c === "_" && /[A-Za-z)]/.test(t[i - 1] || ""))) && i > 0) {
      const tag = c === "^" ? "sup" : "sub", n1 = t[i + 1];
      if (n1 === "(" || n1 === "{") { const e = close(i + 1, n1, n1 === "(" ? ")" : "}"); if (e > 0) { out += `<${tag}>${sub(t.slice(i + 2, e))}</${tag}>`; i = e + 1; continue; } }
      const tk = tokenAt(i + 1);
      if (tk) { out += `<${tag}>${escHtml(tk)}</${tag}>`; i += 1 + tk.length; continue; }
    }
    // 부등호·기호
    const two = t.slice(i, i + 2);
    if (two === "<=") { out += "≤"; i += 2; continue; }
    if (two === ">=") { out += "≥"; i += 2; continue; }
    if (two === "!=") { out += "≠"; i += 2; continue; }
    if (two === "+-") { out += "±"; i += 2; continue; }
    if (c === "*" && /[0-9A-Za-z)\s]/.test(t[i - 1] || "") && /[0-9A-Za-z(\s]/.test(t[i + 1] || "")) { out += "×"; i++; continue; }
    out += escHtml(c); i++;
  }
  return out;
}
/* 수식이 들어간 글을 손글씨처럼 보여 주는 span (부모의 pre-wrap 줄바꿈은 그대로) */
function M({ t }) {
  const kv = useKatexTick();
  const html = useMemo(() => mathHtml(t), [t, kv]);
  return <span className="m-txt" dangerouslySetInnerHTML={{ __html: html }} />;
}
/* 원본 문제 번호 알약(문제 오른쪽 위) */
function SrcPill({ src }) {
  if (!src) return null;
  return <span title="원본 문제 번호" style={{ marginLeft: "auto", flex: "0 0 auto", fontSize: 12.5, fontWeight: 700, color: C.inkMid, background: C.lineSoft, border: `1px solid ${C.line}`, borderRadius: 999, padding: "3px 10px", whiteSpace: "nowrap" }}>원본 {src}</span>;
}

function PassageBox({ text }) {
  if (!text) return null;
  return (
    <div style={{ border: `1px solid ${C.line}`, background: C.card, borderRadius: 14, padding: "12px 14px", margin: "4px 0 10px" }}>
      <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", color: C.sub, marginBottom: 4 }}>지문</div>
      <div style={{ fontSize: 15, lineHeight: 1.7, whiteSpace: "pre-wrap" }}><M t={text} /></div>
    </div>
  );
}
function Figure({ svg, style }) {
  const safe = useMemo(() => sanitizeSvg(svg), [svg]);   // 어떤 경로로 들어온 SVG 든 그리기 직전에 한 번 더 정화
  if (!safe) return null;
  return <div className="em-fig" role="img" aria-label="문항 그림" style={{ margin: "6px 0 12px", maxWidth: 420, ...style }} dangerouslySetInnerHTML={{ __html: safe }} />;
}
/* ── 문항 글 나누기(보여 줄 때만, 저장된 글은 그대로) ──
   한 줄에 표지만 있는 [자료]·<보기>·<조건>·[증명] 부터 그 덩어리 끝까지는 상자(보통 굵기), 나머지는 발문(굵게).
   덩어리 끝: 다음 표지, 빈 줄(그 뒤는 다시 발문), 또는 마지막 줄이 '?'로 끝나는 질문이면 그 줄은 발문으로 뺀다.
   → { lead: 첫 발문, rest: [{ box: 표지|null, t }] }. 표지 없이 조건 줄만 끼어 있는 글은 그대로(lead 만) */
const QBOX_RE = /^\s*(\[\s*자\s*료\s*\d*\s*\]|<\s*보\s*기\s*>|\[\s*보\s*기\s*\]|<\s*조\s*건\s*>|\[\s*조\s*건\s*\]|\[\s*증\s*명\s*\])\s*$/;
function splitQ(text) {
  const lines = String(text == null ? "" : text).split("\n");
  if (!lines.some((l) => QBOX_RE.test(l))) return { lead: String(text == null ? "" : text), rest: [] };
  const segs = []; let cur = { box: null, lines: [] };
  const push = () => { if (cur.lines.length || cur.box) segs.push(cur); };
  lines.forEach((l) => {
    const m = QBOX_RE.exec(l);
    if (m) { push(); cur = { box: m[1].replace(/\s+/g, ""), lines: [] }; return; }
    if (cur.box && !l.trim()) { if (cur.lines.length) { push(); cur = { box: null, lines: [] }; } return; }   // 상자 안 빈 줄 = 상자 끝
    cur.lines.push(l);
  });
  push();
  /* 마지막 상자의 마지막 줄이 질문이면 발문으로 */
  const last = segs[segs.length - 1];
  if (last && last.box && last.lines.length >= 2 && /(\?|시오\.?|하라\.?)\s*$/.test(last.lines[last.lines.length - 1])) segs.push({ box: null, lines: [last.lines.pop()] });
  const trim = (ls) => ls.join("\n").replace(/^\n+|\n+$/g, "");
  const out = segs.map((g) => ({ box: g.box, t: trim(g.lines) })).filter((g) => g.box || g.t);
  const lead = out.length && !out[0].box ? out.shift().t : "";
  return { lead, rest: out };
}
const qboxLabel = (b) => b.replace(/^\[(보기|조건)\]$/, "<$1>");
const qboxBogi = (b) => /보기/.test(b);
/* 상자·뒤 발문 그리기(문제지·응시·결과 화면 공통). 인쇄는 buildPrintHtml 의 같은 구조 */
function QRest({ rest }) {
  if (!rest || !rest.length) return null;
  return rest.map((g, k) => g.box
    ? <div key={k} className={"q-box" + (qboxBogi(g.box) ? " bogi" : "")}><span className="q-box-lb">{qboxLabel(g.box)}</span><M t={g.t} /></div>
    : <div key={k} className="q-stem2"><M t={g.t} /></div>);
}
/* 카드 모양(크게 보기·결과 화면): 발문 → 그림 → 상자 → (보기는 부른 쪽에서) */
function QCardText({ text, suffix, svg }) {
  const sp = useMemo(() => splitQ(text), [text]);
  return (
    <>
      {(sp.lead || suffix) && <p style={{ fontSize: 16.5, lineHeight: 1.55, margin: "0 0 12px", whiteSpace: "pre-wrap", fontWeight: 600 }}><M t={sp.lead} />{suffix}</p>}
      <Figure svg={svg} />
      {sp.rest.length > 0 && <div style={{ fontSize: 15.5, marginBottom: 8 }}><QRest rest={sp.rest} /></div>}
    </>
  );
}
const QTYPE_KO = { mc: "객관식", short: "주관식", essay: "서술형" };
const DEFAULT_OPTS = () => ["", "", "", "", ""];   // 새 문항의 보기는 5개
const normAns = (t) => String(t || "").replace(/[\p{Cf}\u115f\u1160\u3164\uffa0]/gu, "").trim().toLowerCase().replace(/\s+/g, "").replace(/[.。]$/, "");
const maxMulti = (n) => Math.max(1, Math.floor(n / 2));   // 복수 정답은 보기 수의 절반까지
/* 편집 화면은 공용 보기 없이 문항마다 보기를 가진다. 옛 시험지(공용 보기 사용)는 열 때 문항별 보기로 복사한다 */
const withOwnOptions = (exam) => ({ ...exam, questions: exam.questions.map((q) => (q.options || (q.type && q.type !== "mc") ? q : { ...q, options: exam.options.some((o) => o.trim()) ? [...exam.options] : DEFAULT_OPTS() })) });
const LEVEL_COLOR = { 기초: "#15803D", 기본: "#0066CC", 발전: "#D4A017", 심화: "#C0392B" };
const LEVEL_SOFT = { 기초: "#E6F4EA", 기본: "#E8F1FB", 발전: "#FBF3D6", 심화: "#FBE9E7" };
const CIRCLED = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩", "⑪", "⑫"];
const mark = (i) => (Number.isInteger(i) && i >= 0 ? CIRCLED[i] || `(${i + 1})` : "");   // 정수 번호만(인쇄 창 HTML 에 그대로 들어가므로 문자열 정답은 버림)
const ansIdx = (v) => (Array.isArray(v) ? v.map((x) => (typeof x === "string" && /^\d{1,3}$/.test(x) ? Number(x) : x)).filter((x) => Number.isInteger(x) && x >= 0) : []);   // 정답 번호 배열을 0 이상 정수만으로
/* 문항 번호: 가지형(같은 원본 번호의 (1)(2)… — src "03 (1)"·"3-1", 또는 같은 지문 아래 "(1) …"로 시작하는 문제)이 이어지면
   한 번호 아래 3-1, 3-2 로 묶어 뒤 번호가 밀리지 않게 한다. 저장된 문제는 그대로 두고 보여 주는 번호만 바꾼다 */
function branchKey(q) {
  if (!q) return null;
  const m = /^(\d{1,3})\s*(?:\(\s*\d{1,2}\s*\)|[-–]\s*\d{1,2})$/.exec(String(q.src || "").trim());
  if (m) return "s:" + Number(m[1]);
  if (String(q.passage || "").trim() && /^\s*\(\d{1,2}\)(?=\s|$)/.test(String(q.text || ""))) return "p:" + q.passage;
  return null;
}
/* 자동으로 붙는 시험지 제목(범위 → 제목)을 짧게(2026-12-13 사용자: 제목이 말이 많음, 이전 시험지 제목·범위를 참고). prior = 이 사용자의 이전 시험지 제목들.
   ① 길이: prior 가 3개 이상이면 그 제목들의 가운데 길이×1.3(12~24자), 아니면 22자. ② 그 안이면 그대로, 길면 괄호 속 부연을 빼고 줄표·쌍점으로 나뉘면 마지막 덩어리(주제), 괄호 속 "A ~ B" 범위는 "A~B" 한 토막으로 붙임, 그래도 길면 낱말 끝에서 자름. ③ prior 에 같은 제목이 있으면 뒤에 번호(2, 3…)를 붙여 구분 */
function autoTitle(raw, max, prior) {
  const clean = (x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim();
  const s = clean(raw);
  const pl = (Array.isArray(prior) ? prior : []).map(clean).filter(Boolean);
  if (!max) {
    const ls = pl.slice(0, 8).map((x) => x.length).sort((a, b) => a - b);
    max = ls.length >= 3 ? Math.min(24, Math.max(18, Math.round(ls[Math.floor(ls.length / 2)] * 1.3))) : 22;
  }
  let t = s;
  if (s.length > max) {
    const br = /[(（\[【]([^)）\]】]*)[)）\]】]/.exec(s);
    t = s.replace(/\s*[(（\[【][^)）\]】]*[)）\]】]/g, "").trim();
    const parts = t.split(/\s[—–-]\s|\s*[:：]\s+/).map((x) => x.trim()).filter(Boolean);
    if (parts.length > 1) t = parts[parts.length - 1].length >= 4 ? parts[parts.length - 1] : parts[0];
    const ends = (br ? br[1] : "").split(/\s*[~∼〜→]\s*/);
    const chunk = (x) => x.split(/(?<!\d)·|·(?!\d)|,\s*/).map((y) => y.trim()).filter(Boolean);
    const rg = ends.length === 2 && chunk(ends[0])[0] && chunk(ends[1]).length ? chunk(ends[0])[0] + "~" + chunk(ends[1]).pop() : "";
    if (rg && (t + " (" + rg + ")").length <= max + 2) t = t + " (" + rg + ")";
    else if (t.length > max) { const cut = t.slice(0, max); const i = Math.max(cut.lastIndexOf(" "), cut.lastIndexOf("·"), cut.lastIndexOf(",")); t = i >= 8 ? cut.slice(0, i) : cut; }
    t = t.replace(/[\s·,~\-—–:：(（]+$/g, "") || s.slice(0, max);
  }
  const norm = (x) => x.replace(/\s+/g, "").toLowerCase();
  const taken = new Set(pl.map(norm));
  if (t && taken.has(norm(t))) { let n = 2; while (taken.has(norm(t + " " + n)) && n < 99) n++; t = t + " " + n; }
  return t;
}
function qNums(qs) {
  const list = qs || [], keys = list.map(branchKey), out = [];
  let n = 0;
  for (let i = 0; i < list.length; ) {
    let j = i + 1;
    if (keys[i]) while (j < list.length && keys[j] === keys[i]) j++;
    n++;
    for (let k = i; k < j; k++) out.push(j - i > 1 ? `${n}-${k - i + 1}` : String(n));
    i = j;
  }
  return out;
}
const qNumMap = (qs) => { const m = Object.create(null); const nums = qNums(qs); (qs || []).forEach((q, i) => { m[String(q.id)] = nums[i]; }); return m; };
/* 3-1 처럼 보일 때 문제 글 앞의 "(1) "은 번호와 겹치므로 화면에서만 뺀다 */
const branchText = (t, no) => (String(no).indexOf("-") > 0 ? String(t || "").replace(/^\s*\(\d{1,2}\)(?=\s|$)\s*/, "") : t);

/* ── 데이터 정규화 ───────────────────────────── */
const asStr = (v) => (typeof v === "string" ? v : "");
const asIntList = (v, max) =>
  Array.isArray(v)
    ? [...new Set(v.filter((x) => Number.isInteger(x) && x >= 0 && x < max))].sort((a, b) => a - b)
    : [];

function normalizeQuestion(q, nOpt) {
  const src = q && typeof q === "object" ? q : {};
  const ownRaw = Array.isArray(src.options) ? src.options.map(asStr) : null;
  const own = ownRaw && ownRaw.length >= 2 ? ownRaw : null; // 문제별 보기 (없으면 공용 보기 사용)
  return {
    id: asStr(src.id) || uid(),
    text: asStr(src.text),
    explain: asStr(src.explain),
    options: own,
    answers: asIntList(src.answers, own ? own.length : nOpt),
    type: QTYPES.indexOf(src.type) >= 0 ? src.type : "mc",     // mc 객관식 / short 주관식 / essay 서술형
    svg: sanitizeSvg(src.svg),                                   // 그림(도형·그래프·표) inline SVG
    passage: asStr(src.passage).slice(0, 4000),                  // 세트형 지문(같은 지문을 이어지는 문항에 두면 한 번만 표시)
    answerText: asStr(src.answerText),                          // 주관식 정답(| 로 여러 개) / 서술형 모범 답안
    tags: Array.isArray(src.tags) ? src.tags.map(asStr).map((t) => t.trim()).filter(Boolean).slice(0, 8) : [],
    src: asStr(src.src).slice(0, 20),                            // 원본 문제 번호(변형 문제). 문제 글에 넣지 않고 오른쪽 위 알약으로 표시
    ...(asStr(src.weak).trim() ? { weak: asStr(src.weak).trim().slice(0, 40) } : {}),
    ...(Number(src.na) > 1 ? { na: Math.min(20, Math.floor(Number(src.na))) } : {}),   // 정답 뺀 응시용 시험지(서버 QUIZ_MASK)의 정답 개수: '정답 여러 개' 표시만   // 분석 리포트 반영으로 만든 문항: 겨냥한 약점 이름(편집 화면 표시, 공유본에는 안 들어감)
  };
}
/* 서버가 발주 문항을 넣은 표시(jobs.js examAppend): {at, job, ids, n, dropped, seen}. 저장할 때 at 을 그대로 보내야 서버가 옛 사본으로 덮어쓰지 않았다고 본다 */
function normGen(g) {
  if (!g || typeof g !== "object" || !(Number(g.at) > 0)) return null;
  return { at: Number(g.at), job: asStr(g.job).slice(0, 20), ids: Array.isArray(g.ids) ? g.ids.map(asStr).slice(0, 200) : [], n: Math.max(0, Math.floor(Number(g.n) || 0)), dropped: Math.max(0, Math.floor(Number(g.dropped) || 0)), seen: !!g.seen, ...(g.undone ? { undone: true } : {}) };
}

/* 옛 "[변형]" 시험지는 문제 글 앞에 원본 번호("08 ", "01 (2) ")가 붙어 있었다 → src 로 옮긴다 */
const LEGACY_NUM = /^\d{2}(?:\s*\(\d{1,2}\))?\s+(?=\S)/;
const legacyAll = (qs) => qs.length >= 2 && qs.every((q) => LEGACY_NUM.test(asStr(q && q.text)));   // 문항이 모두 두 자리 번호로 시작하면 옛 모양으로 본다("12 다음 중…")
function legacySrc(q, title, all) {
  if (q.src || !/^\[변형\]/.test(title || "")) return q;
  // 옛 모양(앞 0 붙은 두 자리 "08 ", 가지 번호 "13 (2) ")만 — "100 이하의 자연수…" 같은 글의 숫자는 그대로. 10~99 는 시험지 문항이 모두 그런 모양일 때만(all)
  const m = (all ? /^(\d{2}(?:\s*\(\d{1,2}\))?)\s+(?=\S)/ : /^(0\d(?:\s*\(\d{1,2}\))?|\d{2}\s*\(\d{1,2}\))\s+(?=\S)/).exec(q.text);
  return m ? { ...q, src: m[1].replace(/\s+/g, " "), text: q.text.slice(m[0].length) } : q;
}
function normalizeExam(x) {
  const src = x && typeof x === "object" ? x : {};
  const options = Array.isArray(src.options) ? src.options.map(asStr) : [];
  while (options.length < 2) options.push("");
  const questionsRaw = Array.isArray(src.questions) && src.questions.length ? src.questions : [{}];
  return {
    id: asStr(src.id) || uid(),
    title: asStr(src.title),
    desc: asStr(src.desc),
    options,
    questions: ((qs) => { const all = legacyAll(qs); return qs.map((q) => legacySrc(q, asStr(src.title), all)); })(questionsRaw.map((q) => normalizeQuestion(q, options.length))),
    shuffle: !!src.shuffle,
    keep: !!src.keep,   // 보관(자동 정리 안 함). 서버는 exams.keep 열이 기준이고 json 에는 저장하지 않는다(2026-12-11)
    subject: asStr(src.subject),
    level: LEVELS.indexOf(src.level) >= 0 ? src.level : "기본",
    timeLimit: Math.max(0, Math.min(300, Math.floor(Number(src.timeLimit) || 0))),
    openAt: Number(src.openAt) || 0,
    closeAt: Number(src.closeAt) || 0,
    code: /^[A-Z0-9]{5}$/i.test(asStr(src.code)) ? asStr(src.code).toUpperCase() : null, /* 가져온 JSON 의 code 가 인쇄 창 스크립트에 들어가므로 영숫자 5자가 아니면 버림 */
    ownerKey: asStr(src.ownerKey) || null,
    sharedHash: asStr(src.sharedHash) || null,
    sharedAt: Number(src.sharedAt) || null,
    createdAt: Number(src.createdAt) || Date.now(),
    updatedAt: Number(src.updatedAt) || Date.now(),
    ...(normGen(src.gen) ? { gen: normGen(src.gen) } : {}),
    ...(src.genAutoShare ? { genAutoShare: true } : {}),   // 새 시험지로 고급 발주: 문항이 들어온 뒤 처음 저장할 때 공유 코드(1/3 규칙)
  };
}

/* 공유 페이로드: 응시자가 받는 데이터 */
function payloadOf(exam) {
  return {
    v: 2,
    title: exam.title.trim(),
    desc: exam.desc.trim(),
    options: exam.options.map((o) => o.trim()),
    questions: exam.questions.map((q) => ({
      id: q.id,
      text: q.text.trim(),
      explain: q.explain.trim(),
      ...(q.options ? { options: q.options.map((o) => o.trim()) } : {}),
      answers: q.answers,
      ...(q.tags && q.tags.length ? { tags: q.tags } : {}),
      ...(q.type && q.type !== "mc" ? { type: q.type, answerText: q.answerText || "" } : {}),
      ...(q.svg ? { svg: q.svg } : {}),
      ...(q.passage ? { passage: q.passage } : {}),
      ...(q.src ? { src: q.src } : {}),
    })),
    shuffle: !!exam.shuffle,
    /* 아래는 값이 있을 때만 넣어 기존 공유본의 해시가 바뀌지 않게 한다 */
    ...(exam.subject && exam.subject.trim() ? { subject: exam.subject.trim() } : {}),
    ...(exam.timeLimit ? { timeLimit: exam.timeLimit } : {}),
    ...(exam.openAt ? { openAt: exam.openAt } : {}),
    ...(exam.closeAt ? { closeAt: exam.closeAt } : {}),
    ...(exam.level && exam.level !== "기본" ? { level: exam.level } : {}),
  };
}
const hashOf = (exam) => JSON.stringify(payloadOf(exam));
/* 문항 지문(指紋): 응시 기록의 detail 에 h 로 남겨, 나중에 기록을 다시 열 때 그 문항이 고쳐졌는지 안다(섞기 전 원본 기준) */
function qSig(q, shared) {
  const own = Array.isArray(q.options) && q.options.length >= 2 ? q.options : shared || [];
  const s = JSON.stringify([q.type || "mc", q.text || "", (q.type && q.type !== "mc") ? [] : own, q.answers || [], q.answerText || "", q.passage || "", q.svg ? q.svg.length : 0]);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36);
}
/* 분석 리포트 기록 한 건 → 결과 화면에 넣을 run·result. src 는 quizReview 로 받은 지금 시험지(없으면 점수만).
   보기 순서는 원본 그대로(v:2 기록의 m 은 원본 번호), 문항 순서는 응시 때 순서(detail 순서). 시험지에서 지워진 문항은 빼고 수를 센다 */
/* 서버 채점 표시(2026-12-05): g = w(AI 채점 중)·n(AI 못 함, 선생님 대기)·o/p/x(AI 판정), w = 이유, hm = 선생님이 고침 */
const gradeMark = (d) => (d && typeof d.g === "string" ? { g: d.g, why: typeof d.w === "string" ? d.w : "", hm: !!d.hm } : d && d.hm ? { hm: true } : {});
function pastResult(it, src) {
  const det = Array.isArray(it.detail) ? it.detail : [];
  const wrongN = det.length ? det.filter((d) => !d.ok && !d.p).length : Math.max(0, (Number(it.total) || 0) - (Number(it.score) || 0));   // 문항 기록이 없는 옛 기록은 점수로
  const meta = { id: String(it.id), at: it.at, title: it.title || it.code, wrongN, missing: 0, changed: 0, noMine: false, scoreOnly: !src || !det.length };
  const result = { rows: [], score: it.score, total: it.total, pending: det.filter((d) => d.p).length, sec: it.sec, paper: !!it.paper };
  if (meta.scoreOnly) return { run: { code: it.code, src: null, title: meta.title, desc: "", options: [], questions: [], partial: false, subject: "", level: "기본", past: meta }, result };
  const base = buildRun({ ...src, shuffle: false }, it.code, null);
  base.src = src;   // 다시 풀기는 원래 설정(섞기 포함)으로
  const byId = new Map(base.questions.map((q) => [String(q.id), q]));
  const srcById = new Map(src.questions.map((q) => [String(q.id), q]));
  meta.noMine = !(Number(it.v) >= 2) && !!src.shuffle;   // 옛 기록(v<2)+섞기: 고른 보기 번호가 섞인 순서라 원본 위치를 알 수 없음
  det.forEach((d) => {
    const q = byId.get(String(d.q));
    if (!q) { meta.missing++; return; }
    const changed = !!d.h && d.h !== qSig(srcById.get(String(d.q)), src.options);
    if (changed) meta.changed++;
    const n = (q.options || []).length;
    const mine = meta.noMine ? [] : (Array.isArray(d.m) ? d.m : []).filter((x) => Number.isInteger(x) && x >= 0 && x < n);
    result.rows.push({ q, mine, ok: !!d.ok, pending: !!d.p, changed, ...gradeMark(d), ...(q.type === "short" || q.type === "essay" ? { typed: String(d.t || "") } : {}) });
  });
  if (!result.rows.length) meta.scoreOnly = true;
  base.questions = result.rows.map((r) => r.q);
  base.past = meta;
  return { run: base, result };
}

function parsePayload(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const options = Array.isArray(data.options) ? data.options.map(asStr) : [];
  if (options.length < 2) return null;
  const questionsN = Array.isArray(data.questions) ? data.questions.map((q) => normalizeQuestion(q, options.length)) : [], legAll = legacyAll(questionsN);
  const questions = questionsN.map((q) => legacySrc(q, asStr(data.title), legAll));
  if (!questions.length) return null;
  return {
    title: asStr(data.title) || "제목 없음",
    desc: asStr(data.desc),
    options,
    questions,
    shuffle: !!data.shuffle,
    subject: asStr(data.subject),
    timeLimit: Math.max(0, Math.min(300, Math.floor(Number(data.timeLimit) || 0))),
    openAt: Number(data.openAt) || 0,
    closeAt: Number(data.closeAt) || 0,
    level: LEVELS.indexOf(data.level) >= 0 ? data.level : "기본",
  };
}

function problemsOf(draft) {
  const out = [];
  if (!draft.title.trim()) out.push("시험지 제목을 적어 주세요.");
  const usesShared = draft.questions.some((q) => (q.type || "mc") === "mc" && !q.options);
  if (usesShared && draft.options.some((o) => !o.trim())) out.push("비어 있는 보기가 있습니다.");
  const seen = new Set();
  if (usesShared) draft.options.forEach((o) => {
    const k = o.trim();
    if (k && seen.has(k)) out.push(`보기 “${k}”가 두 번 이상 있습니다.`);
    seen.add(k);
  });
  const nos = qNums(draft.questions);
  draft.questions.forEach((q, i) => {
    if (!q.text.trim()) { out.push(`${nos[i]}번 문제의 내용이 비어 있습니다.`); return; }
    if (q.type === "short") { if (!(q.answerText || "").trim()) out.push(`${nos[i]}번(주관식)의 정답을 적어 주세요.`); return; }
    if (q.type === "essay") return;
    if (q.options && q.options.some((o) => !o.trim())) out.push(`${nos[i]}번 문제의 보기 중 비어 있는 것이 있습니다.`);
    if (q.answers.length === 0) out.push(`${nos[i]}번 문제의 정답을 하나 이상 골라 주세요.`);
    else if (q.answers.length > maxMulti((q.options || draft.options).length)) out.push(`${nos[i]}번 문제의 정답이 너무 많습니다(보기의 절반까지).`);
  });
  return out;
}

/* 같은 지문(세트형)이나 같은 원본 번호의 가지형((1)(2)…)으로 이어지는 문항은 한 묶음으로 섞어 흩어지지 않게 한다 */
function shuffleGroups(qs) {
  const groups = [];
  qs.forEach((q) => {
    const g = groups[groups.length - 1], last = g && g[g.length - 1], k = branchKey(q);
    if (g && ((q.passage && g[0].passage === q.passage) || (k && k === branchKey(last)))) g.push(q); else groups.push([q]);
  });
  return shuffled(groups).flat();
}
/* 응시 런타임 만들기: 문제마다 쓰는 보기를 확정하고(문제별 보기 또는 공용 보기),
   셔플이 켜져 있으면 보기·문제 순서를 섞은 뒤 정답 위치를 재계산합니다. */
const SCREENS = ["home", "list", "editor", "code", "take", "result", "study", "myresults", "students", "admin"];
const INITIAL_HASH = typeof location !== "undefined" ? location.hash : "";   // 첫 화면 효과가 주소를 #/home 으로 바꾸기 전에 기억
/* 스캐너(같은 주소 treditor88.github.io/scanner)가 '시험지로 보내기'로 남긴 사진·글자를 한 번만 꺼낸다(IndexedDB 'heo-handoff').
   30분 넘은 것은 버린다. 꺼내면 지운다 */
async function scanHandoffTake(userId) {   // userId: 지금 로그인한 계정. 스캐너에서 보낸 계정과 다르면 버린다
  try {
    const db = await new Promise((res, rej) => { const r = indexedDB.open("heo-handoff", 1); r.onupgradeneeded = () => r.result.createObjectStore("items"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const v = await new Promise((res, rej) => { const t = db.transaction("items", "readwrite"), st = t.objectStore("items"), g = st.get("scan2exam"); g.onsuccess = () => { st.delete("scan2exam"); res(g.result); }; g.onerror = () => rej(g.error); });
    db.close();
    if (!v || !(Date.now() - Number(v.at) < 30 * 60000) || !Array.isArray(v.files)) return null;
    if (!v.uid || String(v.uid) !== String(userId || "")) return null;
    const files = v.files.filter((f) => f && f.blob instanceof Blob && /^image\//.test(f.blob.type)).slice(0, 30)
      .map((f, i) => new File([f.blob], String(f.name || `스캔_${i + 1}.jpg`).replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, "_").slice(0, 80), { type: f.blob.type }));
    const text = typeof v.text === "string" ? v.text.slice(0, 20000) : "";
    return files.length || text ? { files, text, copy: v.copy === true && files.length > 0 } : null;   // copy: 스캐너 '문제 그대로 옮기기'(2026-12-14)
  } catch (e) { return null; }
}
const RESTORE_SCREENS = ["list", "study", "myresults", "code"];   // 새로고침해도 그대로 여는 화면(따로 불러올 상태가 없는 것)
/* 역할이 맞을 때만 주소로 바로 여는 화면(2026-12-10 시험지UI 7-2: #/admin 을 직접 넣으면 홈으로 튕기던 것). 서버 쪽 권한 확인은 그대로, 화면 이동만 */
const ROLE_SCREENS = ["admin", "students"];
/* 자동 정리 예고(2026-12-10 시험지UI 1-1): 서버 examList 가 준 trashAt(휴지통으로 옮겨질 수 있는 가장 이른 시각)에서 7일 안 것만 고른다.
   기준은 서버(정기 작업과 같은 조건) 한 곳, 화면은 한국 날짜만 센다. 휴지통 안의 영구 삭제 예고는 위 trashSoonOf(삭제 예정 알림 1단계)가 맡는다.
   정기 작업은 매시 정각에 돌므로 예고 시각을 다음 정각으로 올려 센다(23:20 예고가 '오늘'로 보이던 것) */
const cleanDays = (at, now) => kstDayNo(at) - kstDayNo(now);
const cleanMD = (at) => { const d = new Date(at + KST_MS); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const cleanWhen = (at, now, verb) => { const d = cleanDays(at, now); return d <= 0 ? `오늘 ${verb}` : `${d}일 뒤 ${verb} (${cleanMD(at)})`; };
function cleanupSoon(cleanup, exams, uid, now) {
  const c = cleanup || {}, ta = c.trashAt || {};
  const trash = (exams || [])
    .filter((e) => (!e.ownerId || e.ownerId === uid) && !e.keep && ta[e.id] && !((e.updatedAt || 0) > (c.at || 0)))   // 받은 뒤 이 기기에서 고친 시험지는 예고가 낡았으니 빼기
    .map((e) => ({ id: e.id, title: e.title || "제목 없음", at: Math.ceil(ta[e.id] / 3600000) * 3600000 }))
    .filter((x) => cleanDays(x.at, now) <= TRASH_WARN_DAYS).sort((a, b) => a.at - b.at);
  return { trash };
}
const canOpenScreen = (u, h) => !!u && (h === "admin" ? isLite(u) : h === "students" ? u.role !== "student" : true);
const TAKE_KEEP_MS = 24 * 3600 * 1000;
/* 이어 풀기 저장본이 같은 시험지 모양일 때만 되살린다(문항 id·보기 수) */
const takeSig = (src) => src.questions.map((q) => `${q.id}:${(Array.isArray(q.options) && q.options.length >= 2 ? q.options : src.options || []).length}`).join(",");   // 이어 풀기 저장은 하루만 유지
/* 정답 뺀 응시용 시험지(서버 QUIZ_MASK, 12-11)에 제출 뒤 받은 정답(key: [{id, answers, answerText, explain}])을 채운다.
   src 문항은 원본 보기 번호 그대로, run.questions 는 섞은 표시 위치(perm)로 바꿔 넣는다 */
function runWithKey(run, key) {
  if (!run || !run.masked || !Array.isArray(key)) return run;
  const by = new Map(key.map((k) => [String(k && k.id), k]));
  const ints = (a) => (Array.isArray(a) ? a.map(Number).filter((x) => Number.isInteger(x) && x >= 0) : []);
  const kOf = (q) => { const k = by.get(String(q.id)); return k ? { answers: ints(k.answers), answerText: asStr(k.answerText), explain: asStr(k.explain) } : null; };
  const srcQs = run.src.questions.map((q) => { const k = kOf(q); return k ? { ...q, ...k } : q; });
  const qs = run.questions.map((q) => {
    const k = kOf(q); if (!k) return q;
    const pos = {}; (q.perm || []).forEach((orig, disp) => (pos[orig] = disp));
    return { ...q, ...k, answers: q.perm ? k.answers.map((a) => pos[a]).filter((x) => x != null).sort((x, y) => x - y) : k.answers };
  });
  return { ...run, masked: false, src: { ...run.src, questions: srcQs }, questions: qs };
}
function buildRun(src, code, onlyIds, fixed) {
  const shared = src.options;
  /* fixed: 새로고침 뒤 이어 풀기용으로 저장해 둔 { at, sp, perm, order } — 같은 섞기·시작 시각을 되살린다 */
  const okPerm = (p, n) => Array.isArray(p) && p.length === n && range(n).every((i) => p.includes(i));
  const sharedPerm = fixed && okPerm(fixed.sp, shared.length) ? fixed.sp : src.shuffle ? shuffled(range(shared.length)) : range(shared.length);
  let qs = src.questions.map((q) => {
    const own = Array.isArray(q.options) && q.options.length >= 2 ? q.options : null;
    const base = own || shared;
    const saved = fixed && fixed.perm ? ownGet(fixed.perm, q.id) : null;
    const perm = own ? (okPerm(saved, base.length) ? saved : src.shuffle ? shuffled(range(base.length)) : range(base.length)) : sharedPerm;
    const pos = {};
    perm.forEach((orig, disp) => (pos[orig] = disp));
    return {
      ...q,
      options: perm.map((i) => base[i]),
      answers: q.answers.map((a) => pos[a]).filter((x) => x != null).sort((x, y) => x - y),
      perm,   // perm[표시 위치] = 원본 위치. 제출 때 고른 보기를 원본 번호로 되돌린다(결과 v:2)
    };
  });
  if (onlyIds) qs = qs.filter((q) => onlyIds.has(q.id));
  if (fixed && Array.isArray(fixed.order)) {
    const at = Object.create(null); fixed.order.forEach((id, i) => (at[id] = i));
    qs = [...qs].sort((a, b) => (at[a.id] ?? 1e9) - (at[b.id] ?? 1e9));
  } else if (src.shuffle) qs = shuffleGroups(qs);
  return {
    code,
    src,
    title: src.title,
    desc: src.desc,
    options: sharedPerm.map((i) => shared[i]),
    questions: qs,
    partial: !!onlyIds,
    sharedPerm,
    startedAt: fixed && fixed.at > 0 ? fixed.at : Date.now(),
    subject: src.subject || "",
    timeLimit: src.timeLimit || 0,
    openAt: src.openAt || 0,
    closeAt: src.closeAt || 0,
    level: src.level || "기본",
  };
}


/* 오답만 다시 풀기(2026-12-14): 다시 풀어서 맞힌 문항은 이 기기에 '맞힘 시각'으로 적어 두고, 그보다 나중에 다시 틀린 기록이 없으면 오답 모음에서 뺀다.
   키 "시험지코드:문항id" → 맞힌 시각(ms). 계정별 localStorage, 최근 1500개만. 사용자 값이 키라 Map 으로만 읽고 쓴다 */
const WRONG_OK = (uid) => "exam-maker:wrongOk:" + uid;
function wrongOkMap(uid) {
  try { const o = JSON.parse(localStorage.getItem(WRONG_OK(uid)) || "{}"); return new Map(o && typeof o === "object" && !Array.isArray(o) ? Object.entries(o).filter(([, t]) => typeof t === "number") : []); } catch (e) { return new Map(); }
}
function wrongOkAdd(uid, keys) {
  if (!uid || !keys.length) return;
  const m = wrongOkMap(uid), now = Date.now();
  keys.forEach((k) => { m.delete(String(k)); m.set(String(k), now); });
  try { localStorage.setItem(WRONG_OK(uid), JSON.stringify(Object.fromEntries([...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 1500)))); } catch (e) {}
}
/* 기록(최신 먼저) → 시험지마다 문항 기록이 있는 마지막 응시에서 틀린 문항(채점 대기 제외). done = 그 뒤 다시 풀어 맞혀서 뺀 수. all 이면 맞힌 것도 넣는다.
   subj = 과목 계열(수학·영어…, 분석 리포트 과목 칸과 같은 묶음).
   "코드:*" = 그 시험지를 열 수 없었던 시각(마감·휴지통·삭제·정답 뺀 시험지, wrongBank 가 적음) → 그 뒤 다시 푼 기록이 없으면 통째로 뺀다 */
function wrongPool(items, quizzes, uid, all) {
  const ok = wrongOkMap(uid), seen = new Set(), groups = [];
  (items || []).forEach((it) => {
    if (!it || !Array.isArray(it.detail) || seen.has(String(it.code))) return;
    seen.add(String(it.code));
    const at = Number(it.at) || 0, ids = [];
    if ((ok.get(it.code + ":*") || 0) > at) return;
    let done = 0;
    it.detail.forEach((d) => { if (!d || d.ok || d.p) return; const id = String(d.q); if (!all && (ok.get(it.code + ":" + id) || 0) > at) done++; else ids.push(id); });
    if (ids.length || done) groups.push({ code: String(it.code), at, subj: subjFamily((ownGet(quizzes, it.code) || {}).subject), ids, done });
  });
  return groups;
}
const WRONG_MAX_EX = 20;   // 한 번에 가져올 시험지 수(홈 카드 숫자도 같은 상한으로 센다)

/* ── 고급 발주 진행률(2026-12-23) ──
   숫자는 서버가 알려 준 단계(jobPublic.stage)가 끝날 때만 오른다. 시간으로 어림해 올리지 않는다.
   top = 이 발주가 가장 멀리 간 단계(loadJobs 가 기억) → 다시 처음부터 만들게 돼도 숫자는 안 내려간다. 끝나기 전에는 99 가 끝 */
const GEN_STEPS = ["문제 쓰기", "다시 풀어 검증", "답이 갈린 문제 심판", "시험지에 넣기"];
const GEN_PCT = [0, 25, 50, 75, 99];
const genRank = (j) => (j && j.status === "running" ? Math.max(1, ["", "write", "check", "judge", "save"].indexOf(j.stage || "")) : 0);
function genProg(j) {
  const now = genRank(j), top = Math.max(now, Number(j.top) || 0), done = j.status === "done";
  const n = j.params && j.params.count;
  const say = done ? "다 만들었어요"
    : j.status === "error" ? "만들지 못했어요"
    : j.status === "uploading" ? "사진을 올리는 중"
    : now < top ? (now ? "중간에 끊겨 다시 만드는 중" : "중간에 끊겨 다시 기다리는 중")
    : ["차례를 기다리는 중", n && j.type !== "photo" ? `${n}문제를 쓰는 중` : "문제를 쓰는 중", "답을 가리고 다시 푸는 중", "답이 갈린 문제를 다시 보는 중", "시험지에 넣는 중"][now];
  return { now, top, pct: done ? 100 : GEN_PCT[top], say, keeps: j.status === "queued" || j.status === "running" };   // keeps: 창을 닫아도 서버에서 계속 도는 상태(사진 올리는 중은 브라우저가 올리므로 아님)
}
const genSince = (t) => { const m = Math.max(0, Math.floor((Date.now() - t) / 60000)); return m < 1 ? "방금 시작" : m < 60 ? `${m}분째` : `${Math.floor(m / 60)}시간 ${m % 60}분째`; };
/* ── 공용 UI ─────────────────────────────────── */
function Btn({ children, onClick, kind = "primary", disabled, style, ariaLabel }) {
  const base = {
    fontFamily: FONT,
    fontSize: 16,
    fontWeight: 600,
    borderRadius: 999,
    padding: "13px 20px",
    cursor: disabled ? "default" : "pointer",
    border: "1px solid transparent",
    transition: "background .15s, border-color .15s",
    opacity: disabled ? 0.45 : 1,
    width: "100%",
  };
  const kinds = {
    primary: { background: C.accent, color: C.onAccent },
    soft: { background: C.accentSoft, color: C.accent, border: `1px solid ${C.line}` },
    ghost: { background: "transparent", color: C.sub, border: `1px solid ${C.line}` },
    danger: { background: C.badSoft, color: C.bad, border: `1px solid ${C.badSoft}` },
  };
  return (
    <button
      className="em-btn"
      aria-label={ariaLabel}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      style={{ ...base, ...kinds[kind], ...style }}
    >
      {children}
    </button>
  );
}

/* 테두리 없는 텍스트 버튼 */
/* 더보기(⋯) 메뉴: 드문 동작을 접어 둔다(2026-12-10 시험지UI 4-1, 뒤 장의 문항·목록 메뉴도 이것을 쓴다).
   items: [{ t: 글자, on: 누르면, disabled, sep: 위에 구분선 }]. 떠 있는 창 대신 버튼 아래로 펼쳐지는 목록이라 화면 밖으로 잘리지 않는다.
   Esc·바깥 누르기로 닫히고, 열면 첫 항목에 초점, 닫으면 버튼으로 초점이 돌아간다 */
function MoreMenu({ items, label = "더보기", ariaLabel, style }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null), btn = useRef(null), list = useRef(null);
  const live = (items || []).filter(Boolean);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") { setOpen(false); btn.current && btn.current.focus(); } };
    document.addEventListener("pointerdown", onDown); document.addEventListener("keydown", onKey);
    const f = list.current && list.current.querySelector("button:not([disabled])"); if (f) f.focus();
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  if (!live.length) return null;
  return (
    <div ref={wrap} style={style}>
      <button ref={btn} type="button" className="em-btn" aria-expanded={open} aria-label={ariaLabel} onClick={() => setOpen((v) => !v)}
        style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", minHeight: 44, borderRadius: 999, border: `1px solid ${C.line}`, background: "transparent", color: C.sub, fontFamily: FONT, fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
        {label}<span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⋯</span>
      </button>
      {open && (
        <div ref={list} role="group" aria-label={ariaLabel || label} style={{ marginTop: 6, border: `1px solid ${C.line}`, borderRadius: 14, background: C.card, padding: 4 }}>
          {live.map((it, i) => (
            <React.Fragment key={i}>
              {it.sep && i > 0 && <div aria-hidden="true" style={{ height: 1, background: C.line, margin: "4px 8px" }} />}
              <button type="button" className="em-btn" disabled={it.disabled} onClick={() => { setOpen(false); it.on && it.on(); }}
                style={{ display: "block", width: "100%", minHeight: 44, textAlign: "left", padding: "10px 14px", border: "none", borderRadius: 10, background: "none", color: it.disabled ? C.sub : C.ink, fontFamily: FONT, fontSize: 15, cursor: it.disabled ? "default" : "pointer", opacity: it.disabled ? 0.55 : 1 }}>{it.t}</button>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
function TextBtn({ children, onClick, disabled, style, ariaLabel, tone = "accent" }) {
  const color = disabled ? C.line : tone === "sub" ? C.sub : tone === "bad" ? C.bad : C.accent;
  return (
    <button
      className="em-btn"
      aria-label={ariaLabel}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      style={{
        background: "none",
        border: "none",
        color,
        fontFamily: FONT,
        fontSize: 14.5,
        fontWeight: 600,
        cursor: disabled ? "default" : "pointer",
        padding: "5px 8px",
        minHeight: 44, margin: "-6px 0",   // 터치 타깃 44px(휴대폰 오터치 방지). 음수 여백으로 보이는 간격은 그대로
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function Field({ value, onChange, placeholder, multiline, style, maxLength, onEnter, ariaLabel, rows = 2, autoFocus, type = "text", list }) {
  const s = {
    width: "100%",
    boxSizing: "border-box",
    fontFamily: FONT,
    fontSize: 16,
    color: C.ink,
    background: C.field,
    border: `1px solid ${C.line}`,
    borderRadius: 12,
    padding: "12px 13px",
    outline: "none",
    resize: "vertical",
    lineHeight: 1.5,
    ...style,
  };
  const common = {
    className: "em-in",
    value,
    placeholder,
    maxLength,
    autoFocus,
    ...(list ? { list } : {}),   // <datalist> 추천 값
    "aria-label": ariaLabel || placeholder,
    onChange: (e) => onChange(e.target.value),
    style: s,
  };
  if (multiline) return <textarea {...common} rows={rows} />;
  return (
    <input
      {...common}
      type={type}
      onKeyDown={(e) => {
        if (onEnter && e.key === "Enter") {
          e.preventDefault();
          onEnter();
        }
      }}
    />
  );
}

function Check({ on, size = 22 }) {
  return (
    <span
      className={on ? undefined : "em-ck"}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        flex: `0 0 ${size}px`,
        borderRadius: 6,
        border: `1.5px solid ${on ? C.accent : C.line}`,
        background: on ? C.accent : C.field,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#fff",
        fontSize: size * 0.62,
        fontWeight: 700,
        lineHeight: 1,
      }}
    >
      {on ? "✓" : ""}
    </span>
  );
}

/* 체크박스처럼 동작하는 행 (키보드 접근 가능) */
function CheckRow({ on, onToggle, children, padding = "10px 12px", style }) {
  return (
    <div
      className="em-row"
      role="checkbox"
      aria-checked={on}
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onToggle();
        }
      }}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding,
        border: `1px solid ${on ? C.accent : C.line}`,
        background: on ? C.accentSoft : C.field,
        borderRadius: 12,
        cursor: "pointer",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function Card({ children, style, className }) {
  return (
    <div className={"em-card" + (className ? " " + className : "")} style={{ background: C.card, border: `1px solid ${C.cardLine}`, borderRadius: 18, padding: 18, boxShadow: C.shadow, ...style }}>
      {children}
    </div>
  );
}

function Badge({ tone = "neutral", children }) {
  const tones = {
    neutral: { bg: C.lineSoft, fg: C.sub },
    accent: { bg: C.accentSoft, fg: C.accent },
    good: { bg: C.goodSoft, fg: C.good },
    warn: { bg: C.warnSoft, fg: C.warn },
    bad: { bg: C.badSoft, fg: C.bad },
  };
  const t = tones[tone];
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: 12.5,
        fontWeight: 700,
        padding: "3px 9px",
        borderRadius: 999,
        background: t.bg,
        color: t.fg,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

function Modal({ title, children, onClose, wide, closeOnBackdrop = true }) {
  const closeRef = useRef(onClose); closeRef.current = onClose;
  const boxRef = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;   // 닫힐 때 원래 자리로 포커스 복귀
    const focusables = () => (boxRef.current ? [...boxRef.current.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')] : []);
    const inBox = () => !!(boxRef.current && boxRef.current.contains(document.activeElement));
    if (!inBox()) { const f = focusables()[0]; if (f) f.focus(); }   // autoFocus 입력칸이 없으면 첫 요소로
    const onKey = (e) => {
      if (e.key === "Escape") return closeRef.current();
      if (e.key !== "Tab") return;   // Tab 은 모달 안에서만 돈다
      const f = focusables(); if (!f.length) return;
      const a = document.activeElement;
      if (e.shiftKey && (a === f[0] || !inBox())) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (a === f[f.length - 1] || !inBox())) { e.preventDefault(); f[0].focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); try { prev && prev.focus && prev.focus(); } catch (e) {} };
  }, []);
  return (
    <div
      className="em-modal"
      onClick={closeOnBackdrop ? onClose : undefined}
      style={{
        position: "fixed",
        inset: 0,
        background: C.dim,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        zIndex: 60,
      }}
    >
      <div ref={boxRef} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: wide ? 520 : 400 }}>
        <Card style={{ maxHeight: "var(--em-modal-max, 86vh)", overflowY: "auto" }}>
          {title && <h3 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 10px" }}>{title}</h3>}
          {children}
        </Card>
      </div>
    </div>
  );
}

function ProgressBar({ value, max }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div aria-label={`진행률 ${pct}%`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ height: 6, background: C.lineSoft, borderRadius: 999, overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: C.accent, transition: "width .2s" }} />
    </div>
  );
}

/* 고급 발주 진행률(2026-12-23): 막대 + 진행 창. 색은 토큰(C)만 */
function GenBar({ pct, height = 6, bad, label }) {
  return (
    <div role="progressbar" aria-label={label || "문제 만들기 진행률"} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ height, background: C.line, borderRadius: 999, overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", borderRadius: 999, background: bad ? C.bad : C.accent, transition: "width .6s cubic-bezier(.16,1,.3,1)" }} />
    </div>
  );
}
function GenProgressModal({ job, title, shared, onClose, onOpen, onRetry }) {
  const [, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick((t) => t + 1), 15000); return () => clearInterval(id); }, []);
  const p = genProg(job), done = job.status === "done", fail = job.status === "error", res = job.result || {};
  const more = done ? `문제 ${res.count || 0}개를 시험지에 넣었어요.${res.dropped ? ` 정답 검사에서 ${res.dropped}개는 뺐어요.` : ""}`
    : fail ? job.error || "잠시 후 다시 발주해 주세요."
    : job.status === "uploading" ? "다 올라갈 때까지 창을 닫지 마세요."
    : p.now < p.top ? (p.now ? "문제 쓰기부터 다시 하고 있어요." : "차례가 오면 문제 쓰기부터 다시 해요.") + " 숫자는 여기서 이어 가요."
    : p.now === 1 ? "가장 오래 걸리는 단계예요. 숫자는 단계가 끝날 때마다 올라가요."
    : "숫자는 단계가 끝날 때마다 올라가요.";
  return (
    <div style={{ fontFamily: FONT, color: C.ink, wordBreak: "keep-all" }}>{/* 떠 있는 창은 Shell 밖에 그려져 글꼴·글자색을 여기서 준다 */}
    <Modal title={done ? "문제가 다 됐어요" : fail ? "문제를 만들지 못했어요" : "문제 만드는 중"} onClose={onClose}>
      <div className="em-genp">
        {title && <div style={{ fontSize: 14, color: C.sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</div>}
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "14px 0 10px" }}>
          <span style={{ fontSize: 48, fontWeight: 700, lineHeight: 1, letterSpacing: "-.03em", fontVariantNumeric: "tabular-nums", color: fail ? C.sub : C.ink }}>{p.pct}<span style={{ fontSize: 24, marginLeft: 2 }}>%</span></span>
          {!done && !fail && <span style={{ fontSize: 14, color: C.sub }}>{genSince(job.createdAt)}</span>}
        </div>
        <GenBar pct={p.pct} height={8} bad={fail} />
        <div role="status" aria-live="polite" style={{ margin: "14px 0 0" }}>
          {!done && !fail && <div style={{ fontSize: 17, fontWeight: 600 }}>{p.say}</div>}
          <div style={{ fontSize: done || fail ? 15 : 14, color: fail ? C.bad : C.sub, lineHeight: 1.6, marginTop: 4 }}>{more}</div>
        </div>
        {!fail && !done && (
          <ol style={{ listStyle: "none", margin: "16px 0 0", padding: "14px 0 0", borderTop: `1px solid ${C.line}`, display: "grid", gap: 10 }}>
            {GEN_STEPS.map((s, i) => {
              const k = i + 1, st = k < p.now ? "done" : k === p.now ? "now" : "wait";
              return (
                <li key={s} aria-current={st === "now" ? "step" : undefined} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, fontWeight: st === "now" ? 600 : 400, color: st === "now" ? C.ink : C.sub }}>
                  <span aria-hidden="true" style={{ width: 20, height: 20, flex: "0 0 auto", borderRadius: "50%", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, background: st === "done" ? C.accent : "transparent", color: st === "done" ? C.onAccent : C.accent, border: `2px solid ${st === "wait" ? C.line : C.accent}` }}>{st === "done" ? "✓" : st === "now" ? <span className="em-gen-dot" style={{ marginRight: 0 }} /> : ""}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>{s}</span>
                  {k === 3 && p.now !== 3 && <span style={{ fontSize: 13, color: C.sub }}>필요할 때만</span>}
                </li>
              );
            })}
          </ol>
        )}
        {p.keeps && <p style={{ margin: "16px 0 0", fontSize: 14, color: C.inkMid, lineHeight: 1.6 }}>창을 닫아도 계속 만들어요. 끝나면 알려 드려요.{shared && " 공유한 시험지는 편집만 잠시 막히고 풀기는 그대로 돼요."}</p>}
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <Btn kind="ghost" onClick={onClose}>닫기</Btn>
          {done && onOpen && <Btn onClick={onOpen}>시험지 열기</Btn>}
          {fail && onRetry && <Btn onClick={onRetry}>다시 발주</Btn>}
        </div>
      </div>
    </Modal>
    </div>
  );
}

/* 화면 껍데기 — 반드시 컴포넌트 밖에 정의 (안에 두면 매 렌더마다 리마운트되어 입력 포커스가 사라짐) */
function Shell({ children, back, backTo, toast, wide }) {
  return (
    <div className="em-root" style={{ minHeight: "100vh", background: C.bg, fontFamily: FONT, color: C.ink }}>
      <div className={"em-page" + (wide ? "" : " em-narrow")} style={{ maxWidth: wide ? 1040 : 560, margin: "0 auto", padding: "22px 18px 60px" }}>
        {back && (
          <button
            className={"em-btn" + (back === "홈으로" ? " em-back-home" : "")}
            onClick={backTo}
            style={{ background: "none", border: "none", color: C.accent, fontFamily: FONT, fontSize: 15, fontWeight: 600, padding: "4px 0 14px", cursor: "pointer" }}
          >
            ← {back}
          </button>
        )}
        {children}
      </div>
      {toast && (
        <div
          role="status"
          className="em-toast"
          style={{
            position: "fixed",
            left: "50%",
            transform: "translateX(-50%)",
            background: C.ink,
            color: C.bg,
            padding: "12px 18px",
            borderRadius: 12,
            fontSize: 14.5,
            maxWidth: "88vw",
            textAlign: "center",
            zIndex: 70,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    return false;
  }
}

/* ── 이미지 자산 (인라인 SVG, 외부 파일 없음) ────────
   과목 썸네일·아바타·AI 마스코트·QR 아이콘·히어로 배너. 그라데이션은 이미지 안에서만 쓴다. */
const SUBJ_ICON = {
  math: <><path d="M20 75 55 25v50Z" fill="none" stroke="#fff" strokeWidth="7" strokeLinejoin="round" /><path d="M66 40h18M66 56h14M66 72h18" stroke="#fff" strokeWidth="7" strokeLinecap="round" /></>,
  eng: <><path d="M50 30c-8-6-19-8-29-6v46c10-2 21 0 29 6 8-6 19-8 29-6V24c-10-2-21 0-29 6Z" fill="none" stroke="#fff" strokeWidth="7" strokeLinejoin="round" /><path d="M50 30v46" stroke="#fff" strokeWidth="7" /></>,
  sci: <><path d="M40 20h20M45 20v22L29 71a8 8 0 0 0 7 12h28a8 8 0 0 0 7-12L55 42V20" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /><circle cx="45" cy="66" r="4" fill="#fff" /><circle cx="58" cy="73" r="3" fill="#fff" /></>,
  book: <><rect x="25" y="18" width="50" height="64" rx="6" fill="none" stroke="#fff" strokeWidth="7" /><path d="M39 18v64M50 38h14M50 52h14" stroke="#fff" strokeWidth="7" strokeLinecap="round" /></>,
  ai: <><rect x="20" y="28" width="60" height="46" rx="12" fill="none" stroke="#fff" strokeWidth="7" /><circle cx="38" cy="50" r="5" fill="#fff" /><circle cx="62" cy="50" r="5" fill="#fff" /><path d="M40 62c6 5 14 5 20 0" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" /><path d="M50 28V12M30 32 20 20M70 32l10-12" stroke="#fff" strokeWidth="6" strokeLinecap="round" /></>,
};
const SUBJ_GRAD = {
  math: "linear-gradient(120deg,#4A9EFF,#0066CC)", eng: "linear-gradient(120deg,#34C759,#15803D)",
  sci: "linear-gradient(120deg,#F5A623,#E67E22)", book: "linear-gradient(120deg,#9A9AA0,#5C5C60)", ai: "linear-gradient(120deg,#4A9EFF,#0066CC)",
};
const SUBJ_LABEL = { math: "수학", eng: "영어", sci: "과학", book: "시험지", ai: "AI" };
function subjKind(subject) {
  const t = String(subject || "");
  if (/수학|math/i.test(t)) return "math";
  if (/영어|english|eng/i.test(t)) return "eng";
  if (/과학|화학|물리|생명|지구|sci/i.test(t)) return "sci";
  return "book";
}
function SubjThumb({ subject, kind, size = 48 }) {
  const k = kind || subjKind(subject);
  return (
    <span role="img" className="em-subj" data-k={k} aria-label={subject || SUBJ_LABEL[k]} style={{ width: size, height: size, flex: `0 0 ${size}px`, borderRadius: Math.round(size * 0.27), background: SUBJ_GRAD[k], display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: size * 0.66, height: size * 0.66, display: "block" }}>{SUBJ_ICON[k]}</svg>
    </span>
  );
}
function Avatar({ size = 40 }) {
  return (
    <span aria-hidden="true" style={{ width: size, height: size, flex: `0 0 ${size}px`, borderRadius: 999, overflow: "hidden", display: "block" }}>
      <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%", display: "block" }}>
        <defs><linearGradient id="emAvG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4A9EFF" /><stop offset="1" stopColor="#0066CC" /></linearGradient></defs>
        <circle cx="50" cy="50" r="50" fill="url(#emAvG)" />
        <circle cx="50" cy="38" r="16" fill="#fff" opacity=".92" />
        <path d="M20 84c5-17 16-25 30-25s25 8 30 25" fill="#fff" opacity=".92" />
      </svg>
    </span>
  );
}
function QrIcon({ size = 26, color }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: size, height: size, display: "block", color: color || C.ink }}>
      <g fill="currentColor"><rect x="5" y="5" width="26" height="26" rx="4" /><rect x="69" y="5" width="26" height="26" rx="4" /><rect x="5" y="69" width="26" height="26" rx="4" /><rect x="40" y="40" width="10" height="10" /><rect x="58" y="58" width="10" height="10" /><rect x="76" y="76" width="10" height="10" /><rect x="58" y="76" width="10" height="10" /><rect x="76" y="58" width="10" height="10" /><rect x="40" y="58" width="10" height="10" /></g>
      <g fill="currentColor" opacity=".35"><rect x="40" y="76" width="10" height="10" /><rect x="58" y="40" width="10" height="10" /><rect x="76" y="40" width="10" height="10" /></g>
    </svg>
  );
}
/* 앱 아이콘(겹친 시험지 + 체크) — tools\site_icons.py 의 icon.svg 와 같은 그림. bare 면 파란 바탕 없이 그림만(파란 배너 위) */
function AppMark({ size = 28, bare }) {
  return (
    <svg viewBox={bare ? "15 12 34 41" : "0 0 64 64"} aria-hidden="true" style={{ width: size, height: size, display: "block", flex: `0 0 ${size}px` }}>
      {!bare && <rect width="64" height="64" rx="16" fill="#0066CC" />}
      <rect x="24.5" y="14.5" width="22" height="29.5" rx="3.5" fill="#fff" opacity=".6" />
      <rect x="17.5" y="19.5" width="24.5" height="31" rx="3.5" fill="#fff" />
      <path d="M22 26h15.5M22 30.5h12M22 35h7.5" stroke="#0066CC" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M22.5 42.5l3.5 3.5 6.5-7" fill="none" stroke="#0066CC" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
/* 사진 고르기: 브라우저 기본 파일 버튼(영어) 대신 한국어 버튼 + 고른 장수 */
function FilePick({ onFiles, count, inputRef, label = "사진 고르기", accept = "image/*", countText, disabled }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
      <label className="em-filepick" style={disabled ? { opacity: 0.55, cursor: "default" } : undefined}>
        <input ref={inputRef} type="file" accept={accept} multiple disabled={disabled} onChange={(e) => { onFiles(Array.from(e.target.files || [])); e.target.value = ""; }} aria-label={label} />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
        {label}
      </label>
      <span aria-live="polite" style={{ fontSize: 13.5, color: C.sub }}>{countText !== undefined ? countText : count ? `${count}장 골랐어요` : "아직 고른 사진이 없어요"}</span>
    </div>
  );
}
/* D-날짜: 지났는지는 시각으로, 남은 날은 한국 날짜(자정) 차이로(30분 뒤 마감이 D-1 로 보이지 않게). 지났으면 "" */
const kstDay = (ms) => Math.floor((ms + 9 * 3600000) / 86400000);
const dDayLabel = (dl, now) => { if (dl < now) return ""; const days = kstDay(dl) - kstDay(now); return days === 0 ? "D-0 (오늘)" : `D-${days}`; };
/* 홈 히어로: 가장 가까운 마감 → 남은 배정 → 확인 질문 → 인사, 순서로 실제 데이터를 보여 준다 */
function HomeHero({ d, user, onOpen, onAssign, onStudy, onCode }) {
  const now = Date.now();
  const todo = ((d && d.assigns) || []).filter((a) => !a.done && (!a.openAt || now >= a.openAt) && !(a.closeAt && now > a.closeAt));
  const next = todo.filter(assignDeadline).sort((a, b) => assignDeadline(a) - assignDeadline(b))[0];
  let title, sub, go;
  /* 2026-12-13 사용자 지시: 인사만 있는 파란 창(이름이 맨 위에 뜸)은 뺀다. 마감·확인 질문이 있을 때만 보여 준다 */
  if (d === null || (!next && !d.pending)) return null;
  if (next) { const dl = assignDeadline(next); const dd = dDayLabel(dl, now); title = dd ? `${next.title} ${dd}` : `${next.title} 기한 지남`; sub = `${fmtDateTime(dl)} 마감 · 눌러서 바로 풀기`; go = () => onOpen(next.code); }
  else if (d.pending) { title = `확인 질문 ${d.pending}개가 기다려요`; sub = "오답노트에서 답해 주면 다음 처리 때 반영됩니다."; go = onStudy; }
  return (
    <button className="em-btn em-hero" onClick={go || undefined} disabled={!go} aria-label={`${title}. ${sub}`}
      style={{ position: "relative", overflow: "hidden", width: "100%", textAlign: "left", border: "none", borderRadius: 20, padding: "18px 22px", margin: "0 0 18px", color: "#fff", background: "linear-gradient(120deg,#0066CC,#4A9EFF)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, cursor: go ? "pointer" : "default", fontFamily: FONT, boxShadow: "0 8px 24px rgba(0,102,204,.18)" }}>
      <span aria-hidden="true" style={{ position: "absolute", width: 180, height: 180, borderRadius: 999, background: "rgba(255,255,255,.12)", right: -40, top: -70 }} />
      <span aria-hidden="true" style={{ position: "absolute", width: 90, height: 90, borderRadius: 999, background: "rgba(255,255,255,.10)", left: "38%", bottom: -50 }} />
      <span style={{ position: "relative", minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 19, fontWeight: 800, lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
        <span style={{ display: "block", fontSize: 13.5, opacity: .9, marginTop: 5, fontWeight: 500, lineHeight: 1.4 }}>{sub}</span>
      </span>
      <span style={{ position: "relative" }}><AppMark size={72} bare /></span>
    </button>
  );
}

/* ── 홈 요약 카드 ─────────────────────────────── */
function StatCard({ label, value, sub, pct, tone = "accent", onClick }) {
  const col = { accent: C.accent, good: C.good, warn: C.warn, bad: C.bad }[tone] || C.accent;
  return (
    <button className="em-btn em-row em-stat" onClick={onClick} aria-label={`${label} ${value}${sub ? ", " + sub : ""}`}
      style={{ display: "block", width: "100%", textAlign: "left", background: C.card, border: `1px solid ${C.cardLine}`, borderRadius: 18, padding: "14px 16px", cursor: "pointer", fontFamily: FONT, boxShadow: C.shadow }}>
      <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.06em", color: C.sub }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: tone === "warn" ? C.warn : C.ink, margin: "4px 0 2px", letterSpacing: "-0.02em", lineHeight: 1.15 }}>{value}</div>
      <div style={{ fontSize: 12.5, color: C.sub, minHeight: 18, lineHeight: 1.4 }}>{sub || ""}</div>
      <div aria-hidden="true" style={{ height: 5, background: C.lineSoft, borderRadius: 999, overflow: "hidden", marginTop: 8 }}>
        <div style={{ width: `${pct == null ? 0 : pct}%`, height: "100%", background: col, transition: "width .6s ease" }} />
      </div>
    </button>
  );
}

let homeCache = null;   // 홈에 다시 올 때 깜빡임 없이 이전 값을 먼저 보여 준다
function useHomeData(user, mode) {
  const [d, setD] = useState(homeCache && user && homeCache.uid === user.id ? homeCache : null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (mode !== "server" || !user) return;
    let alive = true;
    (async () => {
      const shOn = user.role === "admin" || !!user.shOn;
      const [res, sh, asg] = await Promise.all([remote().studentResults(user.id), shOn ? remote().shList() : Promise.resolve(null), remote().assignList()]);
      if (!alive) return;
      const items = res.ok ? res.items : [];
      const rv = res.ok ? repView(res) : null;   // 분석 리포트에서 뺀 기록은 평균에서도 뺀다(분석 리포트 화면과 같은 숫자)
      const ov = rv ? aggregateResults(rv.items, rv.quizzes, rv.notes).overall : null;   // 과목별 정답률과 같은 계산(사이트 기록 + 시험지 전체 오답노트)
      const avg = ov ? ov.pct : null;
      const ws = sh && sh.ok ? sh.worksheets : null;
      const mine = asg && asg.ok ? asg.mine : [];   // 휴지통 시험지는 홈·풀기 목록과 개수·완료율에서 뺀다(배정 행은 그대로, 2026-12-10 시험지UI 1-2)
      homeCache = {
        uid: user.id, err: !res.ok, latest: items[0] || null, avg, count: rv ? rv.items.length : 0,
        shOn, repOn: user.role === "admin" || !!user.repOn, pending: ws ? ws.reduce((s, w) => s + (w.pending || 0), 0) : 0, shErr: sh && !sh.ok ? sh.error : null,
        processing: ws ? ws.filter((w) => w.status !== "done" && w.status !== "needs_confirm").length : 0,
        rep: res.ok ? res.report : null,
        items, quizzes: rv ? rv.quizzes : null,   // 오답만 다시 풀기(WrongDrill): 뺀 기록도 넣는다(리포트에서 뺀 것과 복습은 따로)
        assigns: mine, asgTotal: mine.length, asgDone: mine.filter((a) => a.done).length,
      };
      setD(homeCache);
    })();
    return () => { alive = false; };
  }, [user && user.id, mode, tick]);
  return [d, () => setTick((t) => t + 1)];
}
/* 홈 요약(2026-12-13 B안): 큰 주인공 카드 하나 + 작은 카드 셋. 주인공은 들어올 때 상황으로 한 번 고른다(저절로 돌지 않음).
   ① 아직 안 열어 본 새 분석 리포트(7일 안)와 24시간 안에 푼 시험 중 더 최근 것
   ② 밀린 시험(마감 지났는데 아직 풀 수 있는 것 1개+) → 완료율. 마감 안 지난 남은 시험은 위 파란 띠(HomeHero)·'풀어야 할 시험' 목록이 맡는다
   ③ 그 외 최근 점수(응시 기록이 없고 배정만 있으면 완료율)
   리포트는 카드를 눌러 열면 '본 것'(기기 localStorage)이 되어 다음부터 주인공에서 빠진다. 확인 질문 칸이 떠 있으면 리포트 칸은 원래처럼 숨는다 */
const REP_SEEN = (uid) => "exam-maker:repSeen:" + uid;
const repSeenAt = (uid) => { try { return Number(localStorage.getItem(REP_SEEN(uid))) || 0; } catch (e) { return 0; } };
function homeHeroKind(d, qOn, now) {
  const rep = !qOn && d.repOn && d.rep && d.rep.updatedAt > repSeenAt(d.uid) && now - d.rep.updatedAt < 7 * 86400000 ? d.rep.updatedAt : 0;
  const ex = d.latest && d.latest.at && now - d.latest.at < 86400000 ? d.latest.at : 0;
  if (rep || ex) return rep > ex ? "rep" : "score";
  const open = (d.assigns || []).filter((a) => !a.done && (!a.openAt || now >= a.openAt) && !(a.closeAt && now > a.closeAt));
  if (open.some((a) => a.dueAt && now > a.dueAt)) return "asg";
  return d.latest || !open.length ? "score" : "asg";
}
const TONE_COL = { accent: C.accent, good: C.good, warn: C.warn, bad: C.bad };
const TONE_SOFT = { accent: C.accentSoft, good: C.goodSoft, warn: C.warnSoft, bad: C.badSoft };
/* 둘레 막대 고리. 크기는 CSS(.em-ring: 폰 84px·PC 112px) */
function StatRing({ pct, tone, icon }) {
  const r = 34, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct || 0));
  return (
    <span aria-hidden="true" className="em-ring">
      <svg viewBox="0 0 80 80" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" style={{ stroke: C.lineSoft }} />
        {!icon && <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} style={{ stroke: TONE_COL[tone] || C.accent, transition: "stroke-dashoffset .6s ease" }} />}
      </svg>
      {icon
        ? <span className="em-ring-ico" style={{ color: TONE_COL[tone] || C.accent }}><NavIcon name={icon} /></span>
        : <span className="em-ring-num">{p}%</span>}
    </span>
  );
}
/* 날짜를 짧게: 오늘·어제·N일 전(7일 안), 그 뒤는 12/4 */
const shortDay = (t, now) => {
  const a = new Date(t); a.setHours(0, 0, 0, 0); const b = new Date(now); b.setHours(0, 0, 0, 0);
  const n = Math.round((b - a) / 86400000);
  return n <= 0 ? "오늘" : n === 1 ? "어제" : n < 7 ? `${n}일 전` : `${new Date(t).getMonth() + 1}/${new Date(t).getDate()}`;
};
function HeroStat({ chip, value, unit, title, sub, pct, tone = "accent", icon, onClick, busy }) {
  return (
    <button className="em-btn em-row em-stat em-hstat" onClick={onClick} disabled={busy} aria-label={`${chip} ${value}${unit ? " " + unit : ""}. ${title || ""} ${sub || ""}`}
      style={{ background: `linear-gradient(135deg, ${TONE_SOFT[tone] || C.accentSoft}, ${C.card} 70%)` }}>
      <span style={{ minWidth: 0, flex: 1 }}>
        <span className="em-hstat-chip" style={{ color: TONE_COL[tone] || C.accent, background: C.card }}>{chip}</span>
        <span style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "8px 0 4px" }}>
          <span className="em-hstat-val">{value}</span>{unit && <span style={{ fontSize: 15, fontWeight: 700, color: C.sub }}>{unit}</span>}
        </span>
        {title && <span className="em-clamp2" style={{ fontSize: 15, fontWeight: 600, color: C.inkMid, lineHeight: 1.45 }}>{title}</span>}
        {sub && <span style={{ display: "block", fontSize: 13, color: C.sub, marginTop: 6 }}>{sub}</span>}
      </span>
      {!busy && <StatRing pct={pct} tone={tone} icon={icon} />}
    </button>
  );
}
function MiniStat({ label, value, sub, pct, tone = "accent", onClick }) {
  return (
    <button className="em-btn em-row em-stat em-mstat" onClick={onClick} disabled={!onClick} aria-label={`${label} ${value}${sub ? ", " + sub : ""}`}
      style={{ background: C.card }}>   {/* 배경을 인라인으로: THISISJUSTHIS 테마가 [style*=var(--em-card)] 로 밝은 카드 글씨를 남색으로 바꾼다 */}
      <span style={{ display: "block", fontSize: 12, fontWeight: 700, color: C.sub, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span>
      <span className="em-mstat-val" style={{ color: tone === "warn" ? C.warn : C.ink }}>{value}</span>
      <span style={{ display: "block", fontSize: 12, color: C.sub, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minHeight: 17 }}>{sub || ""}</span>
      <span aria-hidden="true" style={{ display: "block", height: 4, background: C.lineSoft, borderRadius: 999, overflow: "hidden", marginTop: 8 }}>
        <span style={{ display: "block", width: `${pct == null ? 0 : pct}%`, height: "100%", background: TONE_COL[tone] || C.accent, transition: "width .6s ease" }} />
      </span>
    </button>
  );
}
function HomeStats({ d, onMyResults, onStudy, onAssign, onRefresh }) {
  const L = d === null;
  if (L) return (
    <div className="em-stats" aria-busy="true">
      <HeroStat busy chip="불러오는 중" value="…" />   {/* 로딩 중 카드는 disabled(눌러도 반응 없는 버튼이 탭 이동에 잡히지 않게) */}
      <div className="em-mini-row">{["최근 점수", "평균 정답률", "완료율"].map((k) => <MiniStat key={k} label={k} value="…" />)}</div>
    </div>
  );
  const now = Date.now();
  const latest = d.latest;
  const pctOf = (r) => (r && r.total ? Math.round((r.score / r.total) * 100) : 0);
  const sp = latest ? pctOf(latest) : null;
  const scoreTone = latest ? (sp < 60 ? "bad" : sp >= 85 ? "good" : "accent") : "accent";
  const asgPct = d.asgTotal ? Math.round((d.asgDone / d.asgTotal) * 100) : 0;
  const open = (d.assigns || []).filter((a) => !a.done && (!a.openAt || now >= a.openAt) && !(a.closeAt && now > a.closeAt));
  const late = open.filter((a) => a.dueAt && now > a.dueAt).length;
  const qOn = !!(d.shOn && (d.pending || d.processing || d.shErr));   // 확인 질문 0개·처리 중 0개면 그 칸은 숨기고 분석 리포트 칸(시험지UI 5-1)
  const repNew = d.rep && d.rep.updatedAt > repSeenAt(d.uid) && now - d.rep.updatedAt < 7 * 86400000;
  const openRep = () => { if (d.rep) { try { localStorage.setItem(REP_SEEN(d.uid), String(d.rep.updatedAt)); } catch (e) {} } onMyResults(); };
  const repHead = d.rep && d.rep.summary ? (typeof d.rep.summary === "string" ? d.rep.summary : d.rep.summary.headline) : "";   // 리포트 요약은 {headline, weak, …}
  const repSummary = typeof repHead === "string" ? repHead.replace(/\s+/g, " ").trim() : "";
  const hero = homeHeroKind(d, qOn, now);
  const fresh = latest && latest.at && now - latest.at < 86400000;
  const heroEl = hero === "rep"
    ? <HeroStat chip="새 분석 리포트" value={shortDay(d.rep.updatedAt, now)} unit="도착" title={repSummary || `기록 ${d.rep.basis}회로 만든 리포트가 도착했어요`} sub={`기록 ${d.rep.basis}회 기준 · 눌러서 보기`} icon="chart" onClick={openRep} />
    : hero === "asg"
      ? <HeroStat chip={late ? "밀린 시험" : "풀어야 할 시험"} value={`${d.asgDone}/${d.asgTotal}`} unit="완료" title={late ? `마감 지난 시험 ${late}개가 남았어요` : `풀 수 있는 시험 ${open.length}개가 남았어요`} sub={late ? "아직 풀 수 있어요 · 눌러서 목록 보기" : "눌러서 목록 보기"} pct={asgPct} tone={late ? "warn" : "accent"} onClick={onAssign} />
      : <HeroStat chip={fresh ? "방금 푼 시험" : "최근 점수"} tone={scoreTone} value={latest ? `${latest.score}/${latest.total}` : "—"} title={latest ? latest.title || latest.code : "아직 응시 기록이 없어요"} sub={latest ? `${shortDay(latest.at, now)} · 눌러서 결과 보기` : "코드로 시험을 풀면 여기에 점수가 나와요"} pct={sp || 0} onClick={onMyResults} />;
  const minis = [];
  if (hero !== "score") minis.push(<MiniStat key="s" label="최근 점수" value={latest ? `${latest.score}/${latest.total}` : "—"} sub={latest ? latest.title || latest.code : "응시 기록 없음"} pct={sp} tone={scoreTone === "bad" ? "bad" : "accent"} onClick={onMyResults} />);
  minis.push(<MiniStat key="a" label="평균 정답률" value={d.avg == null ? "—" : `${d.avg}%`} sub={`${d.count}회 응시`} pct={d.avg} tone="good" onClick={onMyResults} />);
  if (hero !== "asg") minis.push(<MiniStat key="c" label="완료율" value={d.asgTotal ? `${asgPct}%` : "—"} sub={d.asgTotal ? `${d.asgDone}/${d.asgTotal} 완료` : "배정 없음"} pct={asgPct} tone={late ? "warn" : "accent"} onClick={onAssign} />);
  if (qOn) minis.push(<MiniStat key="q" label="확인 질문" value={`${d.pending || 0}개`} sub={d.shErr ? "불러오지 못함" : d.processing ? `처리 중 ${d.processing}개` : d.pending ? "답을 기다려요" : "기다리는 질문 없음"} pct={d.pending ? 100 : 0} tone={d.pending ? "warn" : "accent"} onClick={onStudy} />);
  else if (hero !== "rep") minis.push(<MiniStat key="r" label="분석 리포트" value={!d.repOn ? "—" : d.rep ? (repNew ? "새 리포트" : shortDay(d.rep.updatedAt, now)) : "없음"} sub={!d.repOn ? "권한 없음" : d.rep ? `기록 ${d.rep.basis}회 기준` : "리포트 화면에서 요청"} pct={d.rep ? 100 : 0} onClick={openRep} />);
  return (
    <div className="em-stats">
      {heroEl}
      <div className="em-mini-row">{minis.slice(0, 3)}</div>
      {d.err && <p style={{ gridColumn: "1 / -1", fontSize: 13.5, color: C.bad, margin: 0, display: "flex", alignItems: "center", gap: 4 }}>기록을 불러오지 못했습니다. {onRefresh && <TextBtn onClick={onRefresh} style={{ fontSize: 13.5 }}>다시 시도</TextBtn>}</p>}
    </div>
  );
}

/* ── 하단 탭(휴대폰) / 왼쪽 사이드바(PC) ─────────── */
const NAV_ICON = {
  home: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  play: <><circle cx="12" cy="12" r="9" /><path d="M10 8l6 4-6 4z" /></>,
  chart: <path d="M4 20h16M7 16v-5M12 16V6M17 16v-8" />,
  note: <path d="M6 3h9l4 4v14H6zM15 3v4h4M9 13h6M9 17h6" />,
  people: <><circle cx="9" cy="8" r="3" /><path d="M3 19a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M21 19a6 6 0 0 0-5-5.9" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  doc: <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
};
function NavIcon({ name }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{NAV_ICON[name]}</svg>;
}
function NavBar({ screen, role, go, onAccount, user, badge, trashBadge }) {
  const items = [
    { k: "home", t: "홈", i: "home" },
    { k: "list", t: "시험지", i: "doc" },
    { k: "myresults", t: "분석 리포트", i: "chart" },
    ...(user && remote().kind === "server" && !can(user, "solve") ? [] : [{ k: "code", t: "풀기", i: "play" }]),
    { k: "study", t: "오답노트", i: "note", more: true },   // 휴대폰 하단바: 홈·시험지·분석 리포트·풀기·계정(나머지는 홈 메뉴·PC 옆 메뉴)
  ];
  if (role !== "student") items.push({ k: "students", t: "내 학생", i: "people", more: true });
  if (role === "admin" || (user && isLite(user))) items.push({ k: "admin", t: "관리자", i: "gear", more: true });
  items.push({ k: "account", t: "계정", i: "user", acct: true });
  return (
    <nav className="em-nav" aria-label="주요 메뉴">
      <div className="em-nav-logo"><span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}><AppMark size={30} />시험지</span></div>
      {items.map((it) => (
        <button key={it.k} className={"em-nav-item" + (it.more ? " em-nav-more" : "") + (it.acct ? " em-nav-acct" : "")} aria-current={screen === it.k ? "page" : undefined}
          onClick={() => (it.k === "account" ? onAccount() : go(it.k))}>
          <span style={{ position: "relative", display: "inline-flex" }}>
            <NavIcon name={it.i} />
            {it.k === "home" && badge > 0 && <span className="em-nav-dot" aria-label={`새 알림 ${badge}개`}>{badge > 9 ? "9+" : badge}</span>}
            {it.k === "list" && trashBadge > 0 && <span className="em-nav-dot warn" role="img" aria-label={`7일 안에 영구 삭제될 시험지 ${trashBadge}개`} title={`7일 안에 영구 삭제될 시험지 ${trashBadge}개(휴지통)`}>{trashBadge > 9 ? "9+" : trashBadge}</span>}
          </span>
          <span>{it.t}</span>
        </button>
      ))}
      {user && (
        <button className="em-btn em-nav-profile" onClick={onAccount} aria-label="내 계정">
          <Avatar size={38} />
          <span style={{ minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name}</span>
            <span style={{ display: "block", fontSize: 12.5, color: C.sub }}>{ROLE_KO[user.role] || user.role}</span>
          </span>
        </button>
      )}
    </nav>
  );
}

/* ── 주간 정답률 차트 (인라인 SVG, 최근 8주) ─────── */
function TrendChart({ items, notes }) {
  const monday = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const weeks = [];
  const start = monday(new Date());
  for (let i = 7; i >= 0; i--) { const s = new Date(start); s.setDate(s.getDate() - i * 7); weeks.push({ s: s.getTime(), e: s.getTime() + 7 * 86400000, c: 0, t: 0, n: 0 }); }
  (items || []).forEach((it) => { const w = weeks.find((x) => it.at >= x.s && it.at < x.e); if (w && it.total) { w.c += it.score; w.t += it.total; w.n++; } });
  (notes || []).forEach((n) => { if (!n.full) return; const w = weeks.find((x) => n.at >= x.s && n.at < x.e); if (w && n.total) { w.c += n.total - n.wrong; w.t += n.total; w.n++; } });   // 시험지 전체 오답노트만, 올린 주에
  if (!weeks.some((w) => w.n)) return null;
  const W = 320, H = 120, bw = W / 8, gap = 14;
  const desc = weeks.filter((w) => w.n).map((w) => `${new Date(w.s).getMonth() + 1}/${new Date(w.s).getDate()}주 ${Math.round((w.c / w.t) * 100)}%`).join(", ");
  return (
    <Card style={{ padding: "14px 16px 6px", marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "2px 10px", marginBottom: 2 }}>
        <span style={{ fontSize: 14.5, fontWeight: 700 }}>주간 정답률</span><span style={{ fontSize: 12.5, color: C.sub }}>최근 8주 · 진한 막대가 이번 주 · 빈 칸은 기록 없음</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`주간 정답률: ${desc}`} style={{ display: "block", maxWidth: 480, margin: "0 auto" }}>
        {weeks.map((w, i) => {
          const pct = w.t ? Math.round((w.c / w.t) * 100) : null;
          const h = pct == null ? 0 : Math.max(2, (pct / 100) * (H - 44));
          const x = i * bw + gap / 2, bwid = bw - gap;
          return (
            <g key={i}>
              {pct == null && <rect x={x} y={H - 25} width={bwid} height={3} rx={1.5} fill={C.line} />}
              {pct != null && <rect x={x} y={H - 22 - h} width={bwid} height={h} rx={4} fill={C.accent} opacity={i === 7 ? 1 : 0.55} style={{ transition: "height .6s ease" }} />}
              {pct != null && <text x={x + bwid / 2} y={H - 26 - h} textAnchor="middle" fontSize="10" fontWeight="700" fill={C.ink}>{pct}</text>}
              <text x={x + bwid / 2} y={H - 7} textAnchor="middle" fontSize="9" fill={C.sub}>{`${new Date(w.s).getMonth() + 1}/${new Date(w.s).getDate()}`}</text>
            </g>
          );
        })}
      </svg>
    </Card>
  );
}

/* ── 과목별 정답률 · 취약 태그 ─────────────────── */
function BreakdownChart({ items, quizzes, notes, group, title }) {   // group: 과목 칸 묶기(분석 리포트: 전체=계열, 계열 안=세부 과목)
  const agg = aggregateResults(items, quizzes, notes, group);
  if (!agg.subs.length && !agg.noteTopics.length) return null;
  const Bar = ({ label, pct, n }) => (
    <div style={{ marginBottom: 9 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, gap: 8 }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
        <span style={{ fontWeight: 700, color: pct < 60 ? C.bad : C.ink, flex: "0 0 auto" }}>{pct}% <span style={{ color: C.sub, fontWeight: 400, fontSize: 12 }}>· {n}문항</span></span>
      </div>
      <div aria-hidden="true" style={{ height: 6, background: C.lineSoft, borderRadius: 999, overflow: "hidden", marginTop: 4 }}><div style={{ width: `${pct}%`, height: "100%", background: pct < 60 ? C.bad : C.accent, transition: "width .6s ease" }} /></div>
    </div>
  );
  const onlyNone = agg.subs.length === 1 && agg.subs[0].k === "(과목 없음)";
  return (
    <Card style={{ marginBottom: 14 }}>
      {agg.subs.length > 0 && <div style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 8 }}>{title || "과목별 정답률"}</div>}
      {agg.subs.map((s) => <Bar key={s.k} label={s.k} pct={s.pct} n={s.n} />)}
      {agg.tags.length > 0 && (
        <>
          <div style={{ fontSize: 14.5, fontWeight: 700, margin: "14px 0 8px" }}>취약 태그 <span style={{ fontSize: 12.5, color: C.sub, fontWeight: 400 }}>정답률 낮은 순</span></div>
          {agg.tags.slice(0, 6).map((s) => <Bar key={s.k} label={s.k} pct={s.pct} n={s.n} />)}
        </>
      )}
      {agg.subs.length > 0 && (onlyNone || !agg.tags.length) && <p style={{ fontSize: 12.5, color: C.sub, margin: "6px 0 0", lineHeight: 1.5 }}>시험지에 과목과 문항 태그를 적어 두면 과목·태그별로 나눠 보여 줍니다.</p>}
      {agg.noteTopics.length > 0 && (
        <>
          <div style={{ fontSize: 14.5, fontWeight: 700, margin: "14px 0 8px" }}>오답노트에서 틀린 단원 <span style={{ fontSize: 12.5, color: C.sub, fontWeight: 400 }}>틀린 문제만 찍은 노트</span></div>
          {agg.noteTopics.slice(0, 6).map((t) => <div key={t.k} style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, padding: "3px 0" }}><span>{t.k}</span><span style={{ color: C.bad, fontWeight: 700 }}>{t.n}문항</span></div>)}
        </>
      )}
      {(notes || []).length > 0 && <p style={{ fontSize: 12, color: C.sub, margin: "8px 0 0", lineHeight: 1.5 }}>정답률 = 사이트에서 푼 기록{(notes || []).some((n) => n.full) ? " + 시험지 전체를 찍은 오답노트(맞은 수 = 문항 수 − 틀린 수)" : ""} · 틀린 문제만 찍은 오답노트는 정답률에 넣지 않고 '틀린 단원'에만 셉니다</p>}
    </Card>
  );
}

/* ── 배정 창: 공유 코드를 학생에게 배정 + 마감·안내문·진행 현황·미완료 독촉 ─────────── */
function AssignModal({ exam, onClose, flash }) {
  const [students, setStudents] = useState(null);
  const [cur, setCur] = useState(null);
  const [sel, setSel] = useState({});
  const [busy, setBusy] = useState(false);
  const [dueAt, setDueAt] = useState(0);
  const [memo, setMemo] = useState("");
  const [remindAt, setRemindAt] = useState(0);
  const [purgeDays, setPurgeDays] = useState(30);   // 마감 뒤 이 날짜가 지나면 시험지를 휴지통으로(기본 30일)
  const load = async () => {
    const [u, a] = await Promise.all([remote().userList(), remote().assignList(exam.code)]);
    // 관리자(배정 권한이 있는 제한 관리자 포함)는 선생님 계정에도 배정할 수 있다(2026-10-22). 선생님 기록은 학생 통계에서 따로 보임
    const me0 = (authGet() || {}).user || null, staffOk = !!me0 && (me0.role === "admin" || (isLite(me0) && (me0.perms || {}).liteAssign));
    if (u.ok) setStudents(u.users.filter((x) => (x.role === "student" || (staffOk && x.role === "teacher")) && x.active !== false).sort((a, b) => (a.role === "teacher") - (b.role === "teacher"))); else { setStudents([]); flash(errMsg(u)); }
    const rows = a.ok ? a.forCode || [] : [];
    setCur(rows);
    if (rows.length) { setDueAt(rows[0].dueAt || 0); setMemo(rows[0].memo || ""); setPurgeDays(rows[0].purgeDays != null ? rows[0].purgeDays : 30); setRemindAt(Math.max(0, ...rows.map((x) => x.remindAt || 0))); }
  };
  useEffect(() => { load(); }, []);
  const assigned = new Set((cur || []).map((x) => x.studentId));
  const meUser = (authGet() || {}).user || null;   // 본인이 만든 시험지는 본인에게도 배정할 수 있다(코드를 만들 때 자동 배정되지만 해제했다면 다시)
  const rest = [...(meUser && !assigned.has(meUser.id) ? [{ id: meUser.id, name: `${meUser.name} (나)`, me: true }] : []), ...(students || []).filter((s) => !assigned.has(s.id) && !(meUser && s.id === meUser.id))];
  const add = async () => {
    const ids = rest.filter((s) => sel[s.id]).map((s) => s.id);
    if (!ids.length) return flash("배정할 학생을 고르세요.");
    if (dueAt && dueAt < Date.now()) return flash("마감이 이미 지난 시각입니다. 마감을 고치거나 비워 주세요.");
    setBusy(true);
    const r = await remote().assignSet(exam.code, ids, dueAt, memo.trim(), purgeDays);
    setBusy(false);
    if (!r.ok) return flash(errMsg(r));
    flash(`${r.added}명에게 배정하고 알림을 보냈습니다.`); setSel({}); load();
  };
  const saveCond = async () => {
    setBusy(true);
    const r = await remote().assignUpdate(exam.code, dueAt, memo.trim(), purgeDays);
    setBusy(false);
    if (!r.ok) return flash(errMsg(r));
    flash(r.notified ? `조건을 저장하고 아직 안 푼 ${r.notified}명에게 알렸습니다.` : "배정 조건을 저장했습니다."); load();
  };
  const remind = async () => {
    setBusy(true);
    const r = await remote().assignRemind(exam.code);
    setBusy(false);
    if (!r.ok) return flash(errMsg(r));
    flash(r.sent ? `${r.sent}명에게 알림을 보냈습니다.${r.skipped ? ` (${r.skipped}명은 6시간 안에 이미 보냄)` : ""}` : r.skipped ? "6시간 안에 이미 알림을 보낸 학생뿐입니다." : "아직 안 푼 학생이 없습니다."); load();
  };
  const removeOne = async (sid) => { const r = await remote().assignRemove(exam.code, sid); if (!r.ok) return flash(errMsg(r)); load(); };
  const doneN = (cur || []).filter((x) => x.done).length, todoN = (cur || []).length - doneN;
  const now = Date.now(), late = dueAt && now > dueAt;
  const condChanged = cur && cur.length > 0 && ((cur[0].dueAt || 0) !== dueAt || (cur[0].memo || "") !== memo.trim() || (cur[0].purgeDays != null ? cur[0].purgeDays : 30) !== purgeDays);
  const labStyle = { display: "block", fontSize: 13, color: C.sub, marginBottom: 4 };
  return (
    <Modal title={`배정 · ${exam.title || "제목 없음"}`} onClose={onClose}>
      <p style={{ fontSize: 13.5, color: C.sub, margin: "0 0 12px", lineHeight: 1.5 }}>코드 <b>{exam.code}</b>. 배정한 학생에게 알림이 가고, 홈 "풀어야 할 시험"에 마감·안내문과 함께 나타나며 완료율에 들어갑니다.</p>
      <div style={{ background: C.field, border: `1px solid ${C.line}`, borderRadius: 14, padding: "12px 14px", marginBottom: 14 }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>배정 조건 <span style={{ color: C.sub, fontWeight: 400, fontSize: 13 }}>(선택)</span></div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
          <label style={labStyle}>마감<input type="datetime-local" className="em-in" style={{ width: "100%", boxSizing: "border-box", marginTop: 4 }} value={toLocalInput(dueAt)} onChange={(e) => setDueAt(fromLocalInput(e.target.value))} /></label>
          <label style={labStyle}>안내문<input className="em-in" style={{ width: "100%", boxSizing: "border-box", marginTop: 4 }} maxLength={200} placeholder="예: 2단원 복습, 금요일까지" value={memo} onChange={(e) => setMemo(e.target.value)} /></label>
          <label style={labStyle}>마감 뒤 자동 정리(일)<input type="number" min="0" max="365" className="em-in" style={{ width: "100%", boxSizing: "border-box", marginTop: 4 }} value={purgeDays} onChange={(e) => setPurgeDays(Math.max(0, Math.min(365, parseInt(e.target.value, 10) || 0)))} aria-describedby="purge-help" /></label>
        </div>
        <div id="purge-help" style={{ fontSize: 12.5, color: C.sub, marginTop: 6, lineHeight: 1.45 }}>마감이 지나면 학생과 선생님께 알림이 가고, 마감 {purgeDays}일 뒤 시험지가 휴지통으로 옮겨집니다(휴지통에서 30일 안에 되살릴 수 있음, 응시 기록은 남음).</div>
        <div style={{ fontSize: 12.5, color: late ? C.bad : C.sub, marginTop: 6, lineHeight: 1.45 }}>{dueAt ? `${fmtDateTime(dueAt)} 마감${late ? " · 이미 지난 시각입니다" : ""}. 지나도 풀 수는 있고 "기한 지남"으로 표시됩니다.` : "마감을 비우면 기한 없이 배정됩니다."}{exam.closeAt ? ` 응시 마감(${fmtDateTime(exam.closeAt)})이 지나면 열 수 없습니다.` : ""}</div>
        {condChanged && <div style={{ marginTop: 8 }}><Btn kind="ghost" onClick={saveCond} disabled={busy}>배정된 {cur.length}명에게 조건 저장</Btn></div>}
      </div>
      {cur && cur.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>배정됨 {cur.length}명 <span style={{ color: C.sub, fontWeight: 400, fontSize: 13 }}>· 완료 {doneN}명 · 미완료 {todoN}명</span></span>
            <span style={{ flex: 1 }} />
            {todoN > 0 && <TextBtn onClick={remind} disabled={busy} style={{ fontSize: 13 }}>미완료 {todoN}명에게 알림</TextBtn>}
          </div>
          {remindAt > 0 && <div style={{ fontSize: 12.5, color: C.sub, marginBottom: 6 }}>마지막 알림 {fmtDateTime(remindAt)}</div>}
          {cur.map((x) => (
            <div key={x.studentId} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderTop: `1px solid ${C.line}`, fontSize: 14 }}>
              <span style={{ flex: 1, minWidth: 0 }}>{x.name} <span style={{ color: C.sub, fontSize: 12.5 }}>{x.studentId}</span>{x.staff && <> <Badge tone="neutral">{x.staff === "admin" ? "관리자" : "선생님"}</Badge></>}{x.done && x.doneAt && <span style={{ display: "block", color: C.sub, fontSize: 12 }}>{fmtDateTime(x.doneAt)} 제출{x.dueAt && x.doneAt > x.dueAt ? " · 늦음" : ""}</span>}</span>
              <Badge tone={x.done ? "good" : x.dueAt && now > x.dueAt ? "bad" : "neutral"}>{x.done ? `완료 ${x.score}/${x.total}` : x.dueAt && now > x.dueAt ? "기한 지남" : "아직"}</Badge>
              <TextBtn tone="sub" onClick={() => removeOne(x.studentId)} style={{ fontSize: 13 }}>해제</TextBtn>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>{(students || []).some((s) => s.role === "teacher") ? "학생·선생님 고르기" : "학생 고르기"}</span>
        {rest.length > 1 && <TextBtn onClick={() => setSel(Object.fromEntries(rest.map((s) => [s.id, true])))} style={{ fontSize: 13 }}>모두 선택</TextBtn>}
      </div>
      {students === null && <p style={{ color: C.sub, fontSize: 14 }}>불러오는 중…</p>}
      {students && rest.length === 0 && <p style={{ color: C.sub, fontSize: 14 }}>{students.length ? "모든 학생에게 배정했습니다." : "더 배정할 사람이 없습니다. 담당 학생이 등록되면 여기에 나타납니다."}</p>}
      <div style={{ display: "grid", gap: 6, maxHeight: "34vh", overflowY: "auto" }}>
        {rest.map((s) => (
          <CheckRow key={s.id} on={!!sel[s.id]} onToggle={() => setSel({ ...sel, [s.id]: !sel[s.id] })} padding="9px 11px">
            <Check on={!!sel[s.id]} size={20} /><span style={{ fontSize: 14.5 }}>{s.name}</span><span style={{ color: C.sub, fontSize: 12.5 }}>{s.id}</span>{s.role === "teacher" && <Badge tone="neutral">선생님</Badge>}
          </CheckRow>
        ))}
      </div>
      {rest.length > 0 && <div style={{ marginTop: 12 }}><Btn onClick={add} disabled={busy}>{rest.some((s) => s.role === "teacher") ? "선택한 사람에게 배정" : "선택한 학생에게 배정"}</Btn></div>}
    </Modal>
  );
}

/* ── 홈: 알림(워커가 끝낸 일) ───────────────────── */
const NOTE_ICON = { gen: "ai", note: "book", report: "book", perm: "book", admin: "book", assign: "book", repsel: "book" };
/* 알림 본문 다듬기: PC 가 보낸 오류 원문(터미널 색 코드 "[0m"·Cloudflare 주소)은 사람이 읽을 한 줄로 바꾸고 원문은 '원문 보기'로 펼친다 */
const ANSI_RE = /\x1b\[[0-9;]*m|\x1b\[[0-9;]*$|\[[0-9;]+m/g;   // 색 코드(ESC 가 빠진 "[0m"·끝에서 잘린 것 포함), "[m]" 같은 대괄호 낱말은 그대로
function noteBrief(body) {
  const raw = String(body || "").trim();
  let t = raw.replace(ANSI_RE, "").replace(/https?:\/\/\S+/g, "(주소)").replace(/\(?\/?accounts\/[0-9a-f]{16,}[^\s)]*\)?/g, "(주소)").replace(/\s+/g, " ").trim();
  const m = /^(\d{4}-\d{2}-\d{2}) D1 백업 실패 (\d+)개/.exec(t);
  if (m) {
    const dbs = [...new Set(t.match(/\b[a-z]+-db(?=:)/g) || [])].join("·");
    const why = /authen|\b10000\b/i.test(t) ? "Cloudflare 로그인(인증) 오류" : /time ?out|timed out/i.test(t) ? "시간 초과" : /ENOTFOUND|ECONN|network|fetch failed/i.test(t) ? "인터넷 연결 오류" : "";
    t = `${m[1]} 서버 자료 백업 ${m[2]}개 실패${dbs ? `(${dbs})` : ""}${why ? ` — ${why}` : ""}. 다음 백업 때 다시 시도합니다.`;
  } else if ([...t].length > 160) t = [...t].slice(0, 159).join("") + "…";   // 이모지가 반으로 잘리지 않게 글자 단위로
  return { text: t, more: t !== raw };
}
function NoteRow({ n, onOpen }) {
  const [raw, setRaw] = useState(false);
  const b = noteBrief(n.body);
  return (
    <div className="em-row" style={{ minWidth: 0, background: n.seen ? C.card : C.accentSoft, border: `1px solid ${n.seen ? C.line : C.accent}`, borderRadius: 14, padding: "11px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button className="em-btn" onClick={() => onOpen(n)}
          style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12, textAlign: "left", background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: FONT }}>
          <SubjThumb kind={NOTE_ICON[n.kind] || "book"} size={40} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: C.ink, overflowWrap: "anywhere" }}>{n.title}</span>
            <span style={{ display: "block", fontSize: 13, color: C.sub, marginTop: 2, lineHeight: 1.45, overflowWrap: "anywhere" }}>{b.text} <span style={{ opacity: .8 }}>· {fmtDateTime(n.at)}</span></span>
          </span>
        </button>
        {!n.seen && <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 999, background: C.accent, flex: "0 0 8px" }} />}
      </div>
      {b.more && (
        <div style={{ marginLeft: 52 }}>
          <TextBtn tone="sub" onClick={() => setRaw((v) => !v)} style={{ fontSize: 12.5, padding: "4px 0" }}>{raw ? "원문 접기" : "원문 보기"}</TextBtn>
          {raw && <div style={{ fontSize: 12, color: C.sub, lineHeight: 1.45, whiteSpace: "pre-wrap", overflowWrap: "anywhere", background: C.lineSoft, borderRadius: 8, padding: "6px 8px", marginTop: 2 }}>{String(n.body || "").replace(ANSI_RE, "")}</div>}
        </div>
      )}
    </div>
  );
}
function NoteList({ notes, onOpen, onSeenAll }) {
  const [showAll, setShowAll] = useState(false);
  const unseen = notes.filter((n) => !n.seen);
  const rows = showAll ? notes.slice(0, 10) : unseen;
  if (!rows.length && !notes.length) return null;
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: C.inkMid }}>알림{unseen.length ? ` ${unseen.length}` : ""}</h3>
        <div style={{ display: "flex", gap: 2 }}>
          {unseen.length > 0 && <TextBtn tone="sub" onClick={onSeenAll} style={{ fontSize: 13 }}>모두 읽음</TextBtn>}
          {notes.length > unseen.length && <TextBtn tone="sub" onClick={() => setShowAll((v) => !v)} style={{ fontSize: 13 }}>{showAll ? "새 알림만" : "지난 알림"}</TextBtn>}
        </div>
      </div>
      {rows.length === 0 && <p style={{ color: C.sub, fontSize: 14, margin: 0 }}>새 알림이 없습니다.</p>}
      {/* minmax(0,1fr): 긴 글자가 칸을 밀어 화면보다 넓어지지 않게(휴대폰에서 화면 전체가 축소돼 보이던 원인) */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 8 }}>
        {rows.map((n) => <NoteRow key={n.id} n={n} onOpen={onOpen} />)}
      </div>
    </div>
  );
}

/* ── 홈: 풀어야 할 시험(배정) ─────────────────── */
/* limit 을 주면(홈) 풀기 화면과 같은 데이터·순서의 앞 limit 개만 + "더 보기"(onMore = 풀기 화면). 완료한 것 보기는 풀기 화면에서 */
function AssignList({ d, onOpen, limit, onMore }) {
  const [showDone, setShowDone] = useState(false);
  const all = (d && d.assigns) || [];
  const todo = all.filter((a) => !a.done), done = all.filter((a) => a.done);
  const full = showDone ? all : todo;
  const rows = limit ? todo.slice(0, limit) : full;
  return (
    <div className="em-assign" style={{ marginBottom: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: C.inkMid }}>풀어야 할 시험{d && todo.length ? ` ${todo.length}개` : ""}</h3>
        {!limit && done.length > 0 && <TextBtn tone="sub" onClick={() => setShowDone((v) => !v)} style={{ fontSize: 13 }}>{showDone ? "완료한 것 숨기기" : `완료 ${done.length}개 보기`}</TextBtn>}
      </div>
      {d === null && <p style={{ color: C.sub, fontSize: 14, margin: 0 }}>불러오는 중…</p>}
      {d && rows.length === 0 && <p style={{ color: C.sub, fontSize: 14, margin: 0, lineHeight: 1.5 }}>{all.length ? "배정된 시험을 모두 풀었습니다." : "배정된 시험이 없습니다. 선생님이 배정하면 여기에 나타납니다."}</p>}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 8 }}>
        {rows.map((a) => {
          const st = assignStatus(a);
          return (
            <button key={a.id} className="em-btn em-row" onClick={() => st.open && !a.done ? onOpen(a.code) : a.done ? onOpen(a.code) : null} disabled={!st.open && !a.done}
              style={{ textAlign: "left", background: C.card, border: `1px solid ${C.cardLine}`, borderRadius: 14, padding: "12px 14px", cursor: st.open || a.done ? "pointer" : "default", fontFamily: FONT, boxShadow: C.shadow, opacity: st.open || a.done ? 1 : 0.7 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <SubjThumb subject={a.subject} size={46} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15.5, fontWeight: 700, color: C.ink, overflowWrap: "anywhere" }}>{a.title || a.code}</div>
                  {st.t && <div style={{ marginTop: 4 }}><Badge tone={st.tone}>{st.t}</Badge></div>}
                  <div style={{ fontSize: 13, color: C.sub, marginTop: 3 }}>
                    {a.owner ? `${a.owner} 출제 · ` : ""}{a.subject ? `${a.subject} · ` : ""}문제 {a.questions || 0}개{a.timeLimit ? ` · ${a.timeLimit}분` : ""} · 코드 {a.code}
                  </div>
                  {a.memo && <div style={{ fontSize: 13, color: C.inkMid, marginTop: 4, lineHeight: 1.45, overflowWrap: "anywhere" }}>안내: {a.memo}</div>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      {limit && onMore && todo.length > limit && <div style={{ marginTop: 8 }}><TextBtn onClick={onMore} style={{ fontSize: 14 }}>{`더 보기 (${todo.length - limit}개 더)`}</TextBtn></div>}
    </div>
  );
}

/* 홈: 7일 안 자동 정리(휴지통으로 옮김) 예고 한 줄(펼치면 제목·예정일). 대상이 없으면 아무것도 안 보인다 */
function CleanupNotice({ soon, onList }) {
  const [open, setOpen] = useState(false);
  const a = soon.trash.length;   // 휴지통 안의 영구 삭제 예고는 TrashSoonBanner(삭제 예정 알림 1단계)가 맡는다
  if (!a) return null;
  const now = Date.now();
  return (
    <div className="em-cleanup" style={{ margin: "0 0 16px", border: `1px solid ${C.warnLine}`, background: C.warnSoft, borderRadius: 14 }}>
      <button type="button" className="em-btn" aria-expanded={open} onClick={() => setOpen((v) => !v)}
        style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 44, textAlign: "left", padding: "10px 14px", background: "none", border: "none", color: C.warn, fontFamily: FONT, fontSize: 14.5, fontWeight: 700, cursor: "pointer" }}>
        <span aria-hidden="true">⚠</span><span style={{ flex: 1, minWidth: 0 }}>7일 안에 휴지통으로 갈 시험지 {a}개</span><span style={{ fontSize: 13, fontWeight: 600 }}>{open ? "접기" : "자세히"}</span>
      </button>
      {open && (
        <div style={{ padding: "0 14px 12px", fontSize: 14, color: C.inkMid, lineHeight: 1.6 }}>
          {soon.trash.map((x) => <div key={"t" + x.id} style={{ overflowWrap: "anywhere" }}>{x.title} · <span style={{ color: C.warn }}>{cleanWhen(x.at, now, "휴지통으로")}</span></div>)}
          <div style={{ fontSize: 13, color: C.sub, marginTop: 6 }}>고쳐서 저장하거나 공유 코드로 한 번 열면 30일이 다시 늘어나요. 휴지통에 간 것은 시험지 목록의 '휴지통'에서 되살릴 수 있어요.</div>
          {onList && <TextBtn onClick={onList} style={{ fontSize: 14, marginTop: 4 }}>시험지 목록 열기</TextBtn>}
        </div>
      )}
    </div>
  );
}

/* 홈: 시험 D-day 띠(2026-12-14). 시험 일정(날짜·과목·범위)은 이 기기에만 저장(계정별 localStorage — 서버에 일정 칸이 없어 다른 기기와는 안 맞춰짐).
   지난 날은 빼고 과목별 D-day 칩, 가장 가까운 다음 시험 날(오늘 시험이 끝난 뒤 볼 것 = 내일 이후 첫 날, 없으면 오늘)의 과목·범위를 '오늘 볼 범위'로.
   그 과목에 틀린 문제가 남아 있으면 '오답 N' 으로 바로 오답만 다시 풀기. 일정이 없으면 넣기 한 줄(숨기면 30일 동안 안 보임), 시험이 다 지나면 띠는 사라진다 */
const EXAM_DAYS = (uid) => "exam-maker:examDays:" + uid;
const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;
/* 진짜 있는 날짜만(2026-13-45·연도 0026 같은 값은 빼기: 날짜 칸에 연도를 두 자리만 치면 0026 이 들어옴) */
const okYmd = (v) => { const t = String(v || ""); if (!YMD_RE.test(t)) return false; const [y, m, d] = t.split("-").map(Number); if (y < 2000 || y > 2100) return false; const x = new Date(y, m - 1, d); return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d; };
function examDaysGet(uid) {
  try {
    const o = JSON.parse(localStorage.getItem(EXAM_DAYS(uid)) || "null");
    const rows = Array.isArray(o && o.rows) ? o.rows.filter((r) => r && okYmd(r.d)).map((r) => ({ d: String(r.d), s: String(r.s || "").slice(0, 20), r: String(r.r || "").slice(0, 120) })).slice(0, 30) : [];
    return { rows, hideAt: Number(o && o.hideAt) || 0 };
  } catch (e) { return { rows: [], hideAt: 0 }; }
}
function examDaysSet(uid, v) { try { localStorage.setItem(EXAM_DAYS(uid), JSON.stringify(v)); } catch (e) {} }
const ymdOf = (t) => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const daysTo = (ymd, now) => { const [y, m, d] = ymd.split("-").map(Number); const b = new Date(now); b.setHours(0, 0, 0, 0); return Math.round((new Date(y, m - 1, d) - b) / 86400000); };
const dLabel = (n) => (n === 0 ? "D-day" : `D-${n}`);
const mdOf = (ymd) => { const [, m, d] = ymd.split("-").map(Number); return `${m}/${d}`; };
const WEEK_KO = "일월화수목금토";
const wdOf = (ymd) => { const [y, m, d] = ymd.split("-").map(Number); return WEEK_KO[new Date(y, m - 1, d).getDay()]; };

function ExamDays({ d, user, onWrong }) {
  const uidK = (user && user.id) || "";
  const [v, setV] = useState(() => examDaysGet(uidK));
  const [edit, setEdit] = useState(false);
  const [overNow, setOverNow] = useState("");   // 시험 끝 카드를 이번에 띄운 마지막 시험 날짜(본 기록은 띄우자마자 남기므로 화면에 있는 동안은 이 값으로 유지)
  useEffect(() => { setV(examDaysGet(uidK)); }, [uidK]);
  const save = (nv) => { examDaysSet(uidK, nv); setV(nv); };
  const pool = useMemo(() => (d && d.items && onWrong ? wrongPool(d.items, d.quizzes, d.uid) : []), [d, onWrong]);
  const now = Date.now();
  const up = v.rows.map((r) => ({ ...r, n: daysTo(r.d, now) })).filter((r) => r.n >= 0).sort((a, b) => a.n - b.n || a.s.localeCompare(b.s));
  const editor = edit && <ExamDaysEditor rows={v.rows} user={user} onClose={() => setEdit(false)} onSave={(rows) => { save({ rows, hideAt: 0 }); setEdit(false); }} />;
  if (!v.rows.length) {
    if (v.hideAt && now - v.hideAt < 30 * 86400000) return editor || null;
    return (
      <>
        <div className="em-examdays" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: "0 0 18px", padding: "10px 14px", borderRadius: 16, border: `1px dashed ${C.line}`, background: C.bg }}>
          <span style={{ flex: 1, minWidth: 190, fontSize: 14, color: C.sub, lineHeight: 1.45 }}>시험 일정을 넣으면 과목별 D-day와 오늘 볼 범위를 보여 줘요</span>
          <TextBtn onClick={() => setEdit(true)} style={{ fontSize: 14 }}>일정 넣기</TextBtn>
          <TextBtn tone="sub" onClick={() => save({ rows: [], hideAt: now })} style={{ fontSize: 14 }} ariaLabel="시험 일정 안내 30일 동안 숨기기">숨기기</TextBtn>
        </div>
        {editor}
      </>
    );
  }
  if (!up.length) {   // 시험이 다 지났다: 마지막 시험 다음 날부터 7일 안에 처음 열면 시험 끝 카드(이스터에그) 한 번
    const last = v.rows.reduce((m, r) => (r.d > m ? r.d : m), "");
    const since = -daysTo(last, now);
    if (overNow === last || (since >= 1 && since <= 7 && examOverSeen(uidK) !== last)) return <><ExamOver rows={v.rows} last={last} uid={uidK} onOpen={() => setOverNow(last)} onClose={() => setOverNow("")} onEdit={() => setEdit(true)} />{editor}</>;
    return editor || null;
  }
  const focusN = (up.find((r) => r.n >= 1) || up[0]).n;
  const focus = up.filter((r) => r.n === focusN);
  const todayN = up.filter((r) => r.n === 0).length;
  const wrongOf = (s) => { const fam = subjFamily(s); return fam === "기타" ? 0 : pool.filter((g) => g.subj === fam && g.ids.length).slice(0, WRONG_MAX_EX).reduce((t, g) => t + g.ids.length, 0); };   // wrongBank 가 가져오는 만큼만
  const head = focusN === 0 ? "오늘 시험" : focusN === 1 ? `내일(${mdOf(focus[0].d)} ${wdOf(focus[0].d)}) 시험 · 오늘 볼 범위` : `${mdOf(focus[0].d)}(${wdOf(focus[0].d)}) 시험 · 오늘 볼 범위`;
  return (
    <>
      <div className="em-examdays" style={{ margin: "0 0 18px", padding: "14px 16px", borderRadius: 18, border: `1px solid ${C.cardLine}`, background: C.card, boxShadow: C.shadow }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 15, fontWeight: 800, color: C.ink, flex: 1 }}>시험 D-day{todayN && focusN > 0 ? <span style={{ fontSize: 13, fontWeight: 600, color: C.bad }}> · 오늘 시험 {todayN}과목</span> : null}</span>
          <TextBtn onClick={() => setEdit(true)} style={{ fontSize: 14 }}>일정 고치기</TextBtn>
        </div>
        <div style={{ display: "flex", gap: 6, overflowX: "auto", margin: "8px -4px 0", padding: "2px 4px 4px" }} role="list" aria-label="과목별 남은 날">
          {up.map((r, i) => (
            <span key={i} role="listitem" title={`${mdOf(r.d)}(${wdOf(r.d)}) ${r.s}`} style={{ flex: "0 0 auto", fontSize: 13.5, fontWeight: 700, padding: "5px 11px", borderRadius: 999, background: r.n === focusN ? C.accentSoft : C.bg, color: r.n === 0 ? C.bad : r.n === focusN ? C.accent : C.inkMid, border: `1px solid ${r.n === focusN ? C.accent : C.line}` }}>
              {r.s || "시험"} {dLabel(r.n)}
            </span>
          ))}
        </div>
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.lineSoft}` }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.sub, marginBottom: 6 }}>{head}</div>
          <div style={{ display: "grid", gap: 6 }}>
            {focus.map((r, i) => {
              const w = wrongOf(r.s);
              return (
                <div key={i} style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap", fontSize: 14.5, lineHeight: 1.5 }}>
                  <b style={{ color: C.ink, flex: "0 0 auto" }}>{r.s || "시험"}</b>
                  <span style={{ flex: 1, minWidth: 120, color: r.r ? C.inkMid : C.sub, overflowWrap: "anywhere" }}>{r.r || "범위를 안 적었어요"}</span>
                  {w > 0 && <TextBtn onClick={() => onWrong(d.items, { quizzes: d.quizzes, subj: subjFamily(r.s) })} style={{ fontSize: 13.5, minHeight: 40, margin: "-8px 0" }} ariaLabel={`${r.s} 틀린 문제 ${w}개 다시 풀기`}>오답 {w}개 풀기</TextBtn>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {editor}
    </>
  );
}

/* 이스터에그: 시험 끝난 날(2026-12-14 사용자 A안). D-day 띠에 넣은 마지막 시험 다음 날부터 7일 안에 홈을 처음 열면 한 번만,
   띠 자리에서 과목 칩이 하나씩 뒤집혀 지워지고 빨간 '종료' 도장 → OMR 동그라미가 떨어짐 → 한 줄 + 숨은 테마 '방학'(새벽 남색) 열림.
   본 기록은 계정별 localStorage(마지막 시험 날짜), 서버 요청 없음. 움직임 줄이기면 끝난 모습만(CSS 기본값이 끝 화면) */
const EXAM_OVER = (uid) => "exam-maker:examOver:" + uid;
const examOverSeen = (uid) => { try { return localStorage.getItem(EXAM_OVER(uid)) || ""; } catch (e) { return ""; } };
function ExamOver({ rows, last, uid, onOpen, onClose, onEdit }) {
  const subs = [];
  rows.slice().sort((a, b) => a.d.localeCompare(b.d)).forEach((r) => { const s = r.s || "시험"; if (!subs.includes(s)) subs.push(s); });
  const chips = subs.slice(0, 10);
  const stampAt = chips.length * 0.25 + 0.35;
  const [dots] = useState(() => Array.from({ length: 16 }, () => ({ x: 3 + Math.random() * 92, t: stampAt + 0.3 + Math.random() * 1.4, r: -20 + Math.random() * 40 })));
  const [prev, setPrev] = useState(null);   // '방학 테마 써 보기' 전 테마(되돌리기용)
  useEffect(() => {
    try { localStorage.setItem(EXAM_OVER(uid), last); } catch (e) {}
    eggThemeUnlockId("banghak");
    onOpen();
  }, []);
  const using = themeGet() === "banghak";
  return (
    <div className="em-examdays em-over" role="status" style={{ margin: "0 0 18px", padding: "14px 16px", borderRadius: 18, border: `1px solid ${C.cardLine}`, background: C.card, boxShadow: C.shadow }}>
      {dots.map((o, i) => <span key={i} className="em-over-dot" aria-hidden="true" style={{ left: o.x + "%", animationDelay: o.t + "s", rotate: o.r + "deg" }} />)}
      <span className="em-over-stamp" aria-hidden="true" style={{ animationDelay: stampAt + "s" }}>종료</span>
      <div style={{ fontSize: 15, fontWeight: 800, color: C.ink, paddingRight: 96 }}>시험 끝<span style={{ fontSize: 13, fontWeight: 600, color: C.sub }}> · {mdOf(last)}({wdOf(last)})까지 다 봤어요</span></div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "10px 0 0", paddingRight: 80 }} role="list" aria-label="끝난 과목">
        {chips.map((s, i) => (
          <span key={i} role="listitem" className="em-over-chip" style={{ animationDelay: i * 0.25 + "s", fontSize: 13.5, fontWeight: 700, padding: "5px 11px", borderRadius: 999, background: C.bg, color: C.inkMid, border: `1px solid ${C.line}` }}>{s}</span>
        ))}
        {subs.length > chips.length && <span style={{ fontSize: 13, color: C.sub, alignSelf: "center" }}>외 {subs.length - chips.length}과목</span>}
      </div>
      <div className="em-over-msg" style={{ animationDelay: stampAt + 0.6 + "s", marginTop: 12, paddingTop: 10, borderTop: `1px solid ${C.lineSoft}` }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.ink, lineHeight: 1.5 }}>수고했어요. 오늘은 아무것도 안 풀어도 돼요</div>
        <div style={{ fontSize: 13.5, color: C.sub, margin: "4px 0 10px", lineHeight: 1.5 }}>숨은 테마 '방학'을 찾았어요. 계정 화면의 화면 색에서도 고를 수 있어요</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {using && prev != null
            ? <Btn kind="soft" onClick={() => { themeSet(prev); setPrev(null); }} style={{ width: "auto", padding: "10px 18px", fontSize: 15 }}>원래 색으로</Btn>
            : !using && <Btn onClick={() => { setPrev(themeGet()); themeSet("banghak"); }} style={{ width: "auto", padding: "10px 18px", fontSize: 15 }}>방학 테마 써 보기</Btn>}
          <TextBtn onClick={onEdit} style={{ fontSize: 14 }}>다음 시험 일정 넣기</TextBtn>
          <TextBtn tone="sub" onClick={onClose} style={{ fontSize: 14 }} ariaLabel="시험 끝 카드 닫기">닫기</TextBtn>
        </div>
      </div>
    </div>
  );
}

const SUBJ_SUGGEST = ["국어", "수학", "영어", "한국사", "통합과학", "통합사회", "과학", "사회", "정보", "기술가정"];
function ExamDaysEditor({ rows, user, onClose, onSave }) {
  const tomorrow = ymdOf(Date.now() + 86400000);
  const [list, setList] = useState(() => (rows.length ? rows.map((r) => ({ ...r })) : [{ d: tomorrow, s: "", r: "" }]));
  const set = (i, k, val) => setList((l) => l.map((r, j) => (j === i ? { ...r, [k]: val } : r)));
  const add = () => setList((l) => (l.length >= 30 ? l : [{ d: l.length ? l[0].d : tomorrow, s: "", r: "" }, ...l]));   // 새 줄은 맨 위(같은 날 과목이 여럿이라 날짜는 맨 위 줄을 따름)
  const ok = list.filter((r) => okYmd(r.d) && r.s.trim());
  const badN = list.filter((r) => (r.s.trim() || r.r.trim()) && !(okYmd(r.d) && r.s.trim())).length;   // 적다 만 줄(날짜가 이상하거나 과목이 빔)은 저장 안 됨
  const sugg = [...new Set([...((user && user.subjects) || []), ...SUBJ_SUGGEST])].slice(0, 20);
  const doSave = () => onSave(ok.map((r) => ({ d: r.d, s: r.s.trim().slice(0, 20), r: r.r.trim().slice(0, 120) })).sort((a, b) => a.d.localeCompare(b.d)));
  return (
    <Modal title="시험 일정" onClose={onClose} closeOnBackdrop={false}>
      <p style={{ fontSize: 13.5, color: C.sub, margin: "0 0 12px", lineHeight: 1.5 }}>날짜·과목은 꼭, 범위는 적으면 홈에 '오늘 볼 범위'로 떠요. 이 기기에만 저장돼요.</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, margin: "0 0 12px" }}>
        <Btn kind="soft" onClick={add} disabled={list.length >= 30}>+ 과목 추가</Btn>
        <Btn onClick={doSave}>저장 ({ok.length}과목)</Btn>
      </div>
      {badN > 0 && <p role="status" style={{ fontSize: 13.5, color: C.warn, margin: "0 0 10px", lineHeight: 1.5 }}>날짜가 이상하거나 과목이 빈 줄 {badN}개는 저장되지 않아요.</p>}
      <datalist id="em-examdays-subj">{sugg.map((s) => <option key={s} value={s} />)}</datalist>
      <div style={{ display: "grid", gap: 10, maxHeight: "55vh", overflowY: "auto", paddingRight: 2 }}>
        {list.map((r, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 136px", gap: 6, alignItems: "center", padding: 10, borderRadius: 12, border: `1px solid ${C.line}`, background: C.card }}>   {/* 360px 에서도 과목·날짜가 안 잘리게: 과목 | 날짜 / 범위 | × */}
            <Field value={r.s} onChange={(val) => set(i, "s", val)} placeholder="과목" maxLength={20} list="em-examdays-subj" ariaLabel={`${i + 1}번째 과목`} style={{ padding: "9px 10px", fontSize: 15 }} />
            <input type="date" className="em-in" value={r.d} onChange={(e) => set(i, "d", e.target.value)} aria-label={`${i + 1}번째 시험 날짜`}
              style={{ fontFamily: FONT, fontSize: 14.5, color: C.ink, background: C.field, border: `1px solid ${C.line}`, borderRadius: 10, padding: "9px 2px", minWidth: 0, width: "100%", boxSizing: "border-box" }} />
            <div style={{ gridColumn: "1 / -1", display: "flex", gap: 4, alignItems: "center" }}>
              <Field value={r.r} onChange={(val) => set(i, "r", val)} placeholder="범위 (예: 이차함수 ~ 원의 방정식)" maxLength={120} ariaLabel={`${i + 1}번째 범위`} style={{ padding: "9px 10px", fontSize: 15 }} />
              <button type="button" className="em-btn" onClick={() => setList((l) => l.filter((_, j) => j !== i))} aria-label={`${i + 1}번째 줄 지우기`}
                style={{ width: 40, height: 44, border: "none", background: "none", color: C.sub, fontSize: 20, cursor: "pointer", borderRadius: 10 }}>×</button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

/* 홈: 오답만 다시 풀기(2026-12-14). 시험지마다 마지막 응시에서 틀린 문제를 모아 바로 다시 푼다. 다시 풀어 맞힌 것은 빠지고(기기 기록),
   과목이 둘 이상이면 과목 칩으로 그 과목만. 틀린 문제가 없으면 안 보이고, 다 맞혀서 비었으면 한 줄만 */
function WrongDrill({ d, onGo }) {
  const pool = useMemo(() => (d && d.items ? wrongPool(d.items, d.quizzes, d.uid) : []), [d]);
  const [, bump] = useState(0);
  const hideKey = "exam-maker:wrongDoneHide:" + ((d && d.uid) || "");
  let hid = ""; try { hid = localStorage.getItem(hideKey) || ""; } catch (e) {}
  const live = pool.filter((g) => g.ids.length).slice(0, WRONG_MAX_EX);   // wrongBank 가 가져오는 만큼만 센다
  const n = live.reduce((s, g) => s + g.ids.length, 0), done = pool.reduce((s, g) => s + g.done, 0);
  if (!n && (!done || hid === String(done))) return null;
  const go = (o) => onGo(d.items, { quizzes: d.quizzes, ...o });
  const bySub = [];
  live.forEach((g) => { const x = bySub.find((b) => b.k === g.subj); if (x) x.n += g.ids.length; else bySub.push({ k: g.subj, n: g.ids.length }); });
  bySub.sort((a, b) => b.n - a.n);
  const exN = live.length;
  if (!n) return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", margin: "0 0 18px", padding: "12px 16px", borderRadius: 16, border: `1px solid ${C.line}`, background: C.goodSoft }}>
      <span style={{ flex: 1, minWidth: 180, fontSize: 14.5, fontWeight: 600, color: C.good }}>틀렸던 문제 {done}개를 다시 풀어서 다 맞혔어요</span>
      <TextBtn onClick={() => go({ all: true })} style={{ fontSize: 14 }}>처음부터 다시 풀기</TextBtn>
      <TextBtn tone="sub" onClick={() => { try { localStorage.setItem(hideKey, String(done)); } catch (e) {} bump((x) => x + 1); }} style={{ fontSize: 14 }} ariaLabel="다 맞혔어요 줄 닫기">닫기</TextBtn>
    </div>
  );
  const chip = { fontFamily: FONT, fontSize: 14, fontWeight: 600, minHeight: 40, padding: "8px 14px", borderRadius: 999, border: `1px solid ${C.line}`, background: C.bg, color: C.ink, cursor: "pointer" };
  return (
    <div className="em-wrongdrill" style={{ margin: "0 0 18px", padding: "16px", borderRadius: 18, border: `1px solid ${C.cardLine}`, background: C.card, boxShadow: C.shadow }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 170 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: C.ink }}>오답만 다시 풀기</div>
          <div style={{ fontSize: 13.5, color: C.sub, marginTop: 3, lineHeight: 1.45 }}>시험지 {exN}개에서 틀린 문제 {n}개{done ? ` · 다시 맞힌 ${done}개는 뺐어요` : ""}</div>
        </div>
        <Btn onClick={() => go({})} style={{ width: "auto", padding: "11px 20px" }} ariaLabel={`틀린 문제 ${n}개 모두 다시 풀기`}>{n}문제 풀기</Btn>
      </div>
      {bySub.length > 1 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }} role="group" aria-label="과목만 골라 풀기">
          {bySub.map((b) => <button key={b.k} type="button" className="em-btn" style={chip} onClick={() => go({ subj: b.k })}>{b.k} <span style={{ color: C.accent }}>{b.n}</span></button>)}
        </div>
      )}
    </div>
  );
}

/* ── 화면: 홈 ────────────────────────────────── */
function HomeScreen({ exams, recent, onNew, onList, onCode, onStudy, onOpenRecent, onSettings, mode, toast, user, onAdmin, onStudents, onMyResults, onAccount, notes, onOpenNote, onSeenAll, cleanup, trashSoon, onTrash, onWrongBank }) {
  const role = (user && user.role) || "admin";
  const [d, refreshHome] = useHomeData(user, mode);
  const items = [];
  const server = mode === "server" && !!user;
  const allow = (k) => !server || can(user, k);
  /* 메뉴(하단 탭·옆 메뉴)에 이미 있는 화면은 다시 보여 주지 않는다: 새 시험지는 항상, 오답노트·내 학생·관리자는 휴대폰(하단 탭에 없음)에서만 */
  const hasNav = !!user;   // 로그인하면 메뉴가 보인다(App 의 navOn)
  const canNew = allow("gen");   // 새 시험지 만들기는 맨 위 주요 버튼(시험지UI 5-1)
  if (!hasNav) {
    items.push({ t: "시험지", d: exams.length ? `저장된 시험지 ${exams.length}개` : "아직 저장된 시험지가 없습니다.", go: onList });
    items.push({ t: "풀기", d: "받은 코드로 문제 풀기", go: onCode });
    items.push({ t: "분석 리포트", d: "내 점수·기록 보기", go: onMyResults });
  }
  items.push({ t: "오답노트", d: "사진으로 정답·해설 받기", go: onStudy, mOnly: hasNav });
  if (role !== "student") items.push({ t: "내 학생", d: "결과·리포트 보기", go: onStudents, mOnly: hasNav });
  if (role === "admin" || (server && isLite(user))) items.push({ t: "관리자", d: role === "admin" ? "계정·기록·알림" : "계정·기록 열람", go: onAdmin, mOnly: hasNav });
  const scrollAssign = () => { const el = [...document.querySelectorAll(".em-assign")].find((x) => x.offsetParent !== null); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const assignEl = server ? <AssignList d={d} onOpen={onOpenRecent} limit={3} onMore={onCode} /> : null;
  const recentEl = recent.length > 0 ? (
    <>
      <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 10px", color: C.inkMid }}>최근 푼 시험지</h3>
      <Card style={{ padding: 6, marginBottom: 22 }}>
        {recent.map((r) => (
          <button key={r.code} className="em-btn" onClick={() => onOpenRecent(r.code)}
            style={{ display: "flex", width: "100%", alignItems: "center", gap: 12, textAlign: "left", background: "none", border: "none", borderRadius: 10, padding: "10px 12px", cursor: "pointer", fontFamily: FONT }}>
            <SubjThumb subject={r.subject} size={34} />
            <span style={{ fontWeight: 800, letterSpacing: "0.08em", color: C.accent, fontSize: 14, flex: "0 0 auto" }}>{r.code}</span>
            <span style={{ flex: 1, minWidth: 0, fontSize: 15, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title}{r.owner ? <span style={{ color: C.sub, fontSize: 12.5 }}> · {r.owner}</span> : null}</span>
            <span style={{ fontSize: 13.5, color: C.sub, flex: "0 0 auto" }}>{r.score}/{r.total}</span>
          </button>
        ))}
      </Card>
    </>
  ) : null;
  return (
    <Shell toast={toast} wide>
      <div className="em-home">
        <div className="em-home-main">
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "16px 0 10px" }}>
            <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.02em", margin: 0 }}>시험지</h1>
            {user && (
              <div className="em-only-m">   {/* PC 는 옆 메뉴 아래에 같은 계정 버튼이 있다 */}
                <button className="em-btn" onClick={onAccount} aria-label="내 계정" style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", padding: 4, cursor: "pointer", fontFamily: FONT, color: C.accent, fontSize: 14.5, fontWeight: 600 }}>
                  <span>{user.name} · {ROLE_KO[user.role] || user.role}</span><Avatar size={34} />
                </button>
              </div>
            )}
          </div>
          {canNew && <button className="em-btn em-new-top" onClick={onNew}>+ 새 시험지 만들기</button>}
          <div style={{ height: 1, background: C.line, margin: "18px 0 20px" }} />
          {server && <TrashSoonBanner soon={trashSoon} onOpen={onTrash} />}
          {server && cleanup && <CleanupNotice soon={cleanupSoon(cleanup, exams, user && user.id, Date.now())} onList={onList} />}
          {server && <HomeHero d={d} user={user} onOpen={onOpenRecent} onAssign={scrollAssign} onStudy={onStudy} onCode={onCode} />}
          {server && <ExamDays d={d} user={user} onWrong={onWrongBank} />}
          {server && onWrongBank && <WrongDrill d={d} onGo={onWrongBank} />}
          {server && <NoteList notes={notes || []} onOpen={onOpenNote} onSeenAll={onSeenAll} />}
          {server && <HomeStats d={d} onMyResults={onMyResults} onStudy={onStudy} onAssign={scrollAssign} onRefresh={refreshHome} />}
          {server && <div className="em-only-m">{assignEl}</div>}
          {items.length > 0 && <div className="em-quick">
            {items.map((it) => (
              <button key={it.t} className={"em-btn em-row" + (it.wide ? " em-quick-wide" : "") + (it.mOnly ? " em-only-m" : "")} onClick={it.go}
                style={{ textAlign: "left", background: it.wide ? C.accentSoft : C.card, border: `1px solid ${it.wide ? C.accent : C.cardLine}`, borderRadius: 16, padding: "14px 16px", cursor: "pointer", fontFamily: FONT, boxShadow: C.shadow }}>
                <div style={{ fontSize: 16.5, fontWeight: 700, color: it.wide ? C.accent : C.ink, marginBottom: 3 }}>{it.wide ? "+ " : ""}{it.t}</div>
                <div style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.45 }}>{it.d}</div>
              </button>
            ))}
          </div>}
          {recentEl && <div className="em-only-m" style={{ marginTop: 28 }}>{recentEl}</div>}
          <p style={{ fontSize: 12.5, color: C.sub, textAlign: "center", marginTop: 34, lineHeight: 1.6 }}>
            <a href="help.html" target="_blank" rel="noopener" style={{ color: C.sub }}>사용 설명서</a>
          </p>
        </div>
        {(server || recentEl) && (
          <aside className="em-home-side em-only-d" style={{ paddingTop: 24 }}>
            {assignEl}
            {recentEl}
          </aside>
        )}
      </div>
    </Shell>
  );
}

/* ── 화면: 내 시험지 목록 ────────────────────── */
/* 휴지통: 1달 동안 쓰지 않았거나 배정 마감 뒤 정리 기한이 지난 시험지. 30일 안에 되살릴 수 있다.
   2026-12-10 삭제 예정 알림 1단계: 줄마다 영구 삭제 날짜(KST)·남은 일수(글자+색), 삭제 빠른 순, 여러 개 골라 되살리기.
   목록(items)·다시 불러오기는 App 이 가진다(메뉴 배지·홈 안내와 같은 값) */
/* 영구 삭제 경고(2026-12-13). 공유 문제가 지워지면 점수(results)는 남아 리포트 집계엔 들어가지만, 문제·해설 다시 보기(quizReview)와 코드별 결과 화면(results)은 공유 문제를 먼저 찾으므로 못 연다(교차 검토) */
function trashWarn(usedN, subsN, asgN) {
  const what = subsN && asgN ? "학생이 푼 기록이나 배정" : subsN ? "학생이 푼 기록" : "배정한 숙제";
  return `그중 ${usedN}개는 ${what}이 있어요.` + (subsN ? " 점수는 리포트에 남지만, 그 시험지의 문제·해설 다시 보기와 응시 기록 화면은 더 열 수 없어요." : "") + (asgN ? " 배정한 숙제도 사라져요." : "");
}
function TrashModal({ items, failed, onRetry, onClose, onRestore, onPurge, busy }) {   // onRestore(목록, 보관?) → 실패한 id
  const now = Date.now();
  const list = useMemo(() => (items || []).slice().sort((a, b) => (a.purgeAt || 9e15) - (b.purgeAt || 9e15) || (a.title || "").localeCompare(b.title || "")), [items]);
  const [sel, setSel] = useState(() => new Set());
  const picked = list.filter((it) => sel.has(it.id));
  const allOn = list.length > 0 && picked.length === list.length;
  const toggle = (id) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  // 시도한 것만 고른 목록에서 빼고 실패한 것은 다시 넣는다(한 줄 '되살리기'가 다른 줄의 체크를 풀지 않게)
  const go = async (arr, keep) => { if (busy || !arr.length) return; const left = new Set((await onRestore(arr, keep)) || []); const tried = new Set(arr.map((x) => x.id)); setSel((s) => new Set([...s].filter((id) => !tried.has(id) || left.has(id)))); };
  const [purgeAsk, setPurgeAsk] = useState(false);
  const usedN = picked.filter((it) => it.subs > 0 || it.asg > 0).length, subsN = picked.filter((it) => it.subs > 0).length, asgN = picked.filter((it) => it.asg > 0).length;   // 영구 삭제 경고: 응시 기록·배정이 있는 시험지(2026-12-13)
  const purge = async () => { if (busy || !picked.length || !onPurge) return; setPurgeAsk(false); const arr = picked; const left = new Set((await onPurge(arr)) || []); const tried = new Set(arr.map((x) => x.id)); setSel((s) => new Set([...s].filter((id) => !tried.has(id) || left.has(id)))); };
  const boxStyle = { width: 22, height: 22, margin: 0, accentColor: "var(--em-accent)", cursor: "pointer", flex: "0 0 auto" };
  return (
    <Modal title="휴지통" onClose={onClose} wide>
      <p style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.55, margin: "0 0 12px" }}>지운 시험지와 오래 쓰지 않은 시험지가 여기로 옵니다. 휴지통에 있는 동안은 공유 코드로 풀 수 없어요. 30일이 지나고 삭제 예정 알림을 본 날부터 7일이 지나면 영구 삭제되며, 그 전에는 되살릴 수 있어요. "되살리고 보관"하면 자동 정리에서 빠지고, 응시 기록은 남습니다.</p>
      {items === null && !failed && <p style={{ color: C.sub }}>불러오는 중…</p>}
      {failed && <p style={{ color: C.bad, fontSize: 14.5, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>휴지통 목록을 불러오지 못했습니다. <TextBtn onClick={onRetry} style={{ fontSize: 14.5, minHeight: 44 }}>다시 시도</TextBtn></p>}
      {items && items.length === 0 && <p style={{ color: C.sub, fontSize: 14.5 }}>휴지통이 비어 있습니다.</p>}
      {list.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", margin: "0 0 10px" }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44, fontSize: 14, fontWeight: 600, cursor: "pointer", padding: "0 4px" }}>
            <input type="checkbox" checked={allOn} disabled={busy} onChange={() => setSel(allOn ? new Set() : new Set(list.map((x) => x.id)))} style={boxStyle} />
            전체 선택
          </label>
          <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", marginLeft: "auto" }}>
            <Btn kind="soft" disabled={busy || !picked.length} onClick={() => go(picked, true)} ariaLabel={picked.length ? `선택한 ${picked.length}개 되살리고 보관` : "골라서 되살리고 보관"} style={{ width: "auto", padding: "9px 14px", fontSize: 14, minHeight: 44 }}>되살리고 보관</Btn>
            <Btn kind="primary" disabled={busy || !picked.length} onClick={() => go(picked)} style={{ width: "auto", padding: "9px 16px", fontSize: 14, minHeight: 44 }}>
              {busy ? "되살리는 중…" : picked.length ? `선택한 ${picked.length}개 되살리기` : "골라서 되살리기"}
            </Btn>
          </span>
        </div>
      )}
      {list.length > 0 && onPurge && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end", margin: "-2px 0 10px" }}>
          {purgeAsk ? (
            <>
              <span role="alert" style={{ fontSize: 13.5, color: C.bad, flex: "1 1 220px", lineHeight: 1.5 }}>{`선택한 ${picked.length}개를 지금 영구 삭제할까요? 되살릴 수 없어요.`}{usedN ? <strong style={{ display: "block", marginTop: 4 }}>{trashWarn(usedN, subsN, asgN)}</strong> : null}</span>
              <Btn kind="danger" disabled={busy || !picked.length} onClick={purge} style={{ width: "auto", padding: "9px 14px", fontSize: 14, minHeight: 44 }}>영구 삭제</Btn>
              <Btn kind="ghost" onClick={() => setPurgeAsk(false)} style={{ width: "auto", padding: "9px 14px", fontSize: 14, minHeight: 44 }}>취소</Btn>
            </>
          ) : (
            <TextBtn tone="bad" disabled={busy || !picked.length} onClick={() => setPurgeAsk(true)} style={{ fontSize: 13.5, minHeight: 44 }}>{picked.length ? `선택한 ${picked.length}개 영구 삭제` : "골라서 영구 삭제"}</TextBtn>
          )}
        </div>
      )}
      <div className="em-trash-list" style={{ display: "grid", gap: 6, marginBottom: 14 }}>
        {list.map((it) => {
          const tag = it.purgeAt ? purgeTag(it.purgeAt, now) : null;
          const blank = isBlankDraft(it);
          const on = sel.has(it.id);
          return (
            <div key={it.id} className="em-trash-row" style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 8px 8px 4px", background: on ? C.accentSoft : C.lineSoft, borderRadius: 12, border: `1px solid ${on ? C.accent : "transparent"}` }}>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, minHeight: 44, cursor: "pointer", flex: "0 0 auto" }}>
                <input type="checkbox" checked={on} disabled={busy} onChange={() => toggle(it.id)} aria-label={`${it.title || "제목 없음"} 고르기`} style={boxStyle} />
              </label>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: 700, overflowWrap: "anywhere", lineHeight: 1.35 }}>{it.title || "제목 없음"}</span>
                <span style={{ display: "flex", alignItems: "center", gap: "3px 6px", flexWrap: "wrap", marginTop: 3, fontSize: 12.5, color: C.sub }}>
                  {tag && <span className={"em-chip " + tag.tone}>{tag.t}</span>}
                  {it.purgeAt ? <span style={{ whiteSpace: "nowrap" }} title={it.seen === false ? "삭제 예정 알림을 본 날부터 7일은 지우지 않아 더 늦어질 수 있어요" : undefined}>{purgeWhen(it)} 영구 삭제</span> : null}
                  {it.code ? <span style={{ whiteSpace: "nowrap" }}>코드 {it.code}</span> : null}
                  {it.subs > 0 && <span className="em-chip warn" title="영구 삭제하면 점수만 남고 문제 다시 보기·응시 기록 화면은 못 열어요">{`응시 ${it.subs}`}</span>}
                  {it.asg > 0 && <span className="em-chip warn" title="영구 삭제하면 배정한 숙제도 사라져요">{`배정 ${it.asg}`}</span>}
                  {blank && <span className="em-chip neutral" title="제목이 없고 문항이 1개 이하라 알림 개수에서 뺍니다">빈 초안</span>}
                </span>
              </span>
              <Btn kind="soft" disabled={busy} onClick={() => go([it])} ariaLabel={`${it.title || "제목 없음"} 되살리기`} style={{ width: "auto", padding: "8px 11px", fontSize: 14, flex: "0 0 auto", minHeight: 44 }}>되살리기</Btn>
            </div>
          );
        })}
      </div>
      <Btn kind="ghost" onClick={onClose}>닫기</Btn>
    </Modal>
  );
}

/* 홈 안내 한 줄: 내 시험지 중 7일 안에 영구 삭제될 것(빈 초안 제외) */
function TrashSoonBanner({ soon, onOpen }) {
  if (!soon || !soon.length) return null;
  const first = Math.min(...soon.map((x) => x.purgeAt));
  const d = purgeDaysLeft(first);
  const when = d <= 0 ? "오늘" : d === 1 ? `내일(${fmtKDay(first)})` : fmtKDay(first);
  return (
    <div role="status" className="em-trash-banner" style={{ display: "flex", alignItems: "center", gap: "4px 10px", flexWrap: "wrap", padding: "10px 14px", margin: "0 0 16px", borderRadius: 14, background: C.warnSoft, border: `1px solid ${C.warnLine}`, fontSize: 14.5, lineHeight: 1.5, color: C.ink }}>
      <span className={"em-chip " + (d <= 1 ? "bad" : "warn")} aria-hidden="true">삭제 예정</span>
      <span style={{ flex: "1 1 200px", minWidth: 0 }}>휴지통의 시험지 <b>{soon.length}개</b>가 7일 안에 영구 삭제돼요. 가장 빠른 건 <b>{when}</b>.</span>
      <TextBtn onClick={onOpen} style={{ fontSize: 14.5, minHeight: 44 }}>휴지통 보기</TextBtn>
    </div>
  );
}
function ListScreen({ exams, onOpen, onNew, onDelete, onDuplicate, onImport, onExportAll, onBack, toast, user, flash, onReload, genOf, onGenCancel, onGenRetry, onGenDismiss, onTrash, trashSoonN, cleanup, onKeep }) {
  const autoSoon = useMemo(() => Object.fromEntries(cleanupSoon(cleanup, exams, user && user.id, Date.now()).trash.map((x) => [x.id, x.at])), [cleanup, exams, user]);   // 7일 안 휴지통으로 옮겨질 예정(시험지UI 1-1)
  const [confirmId, setConfirmId] = useState(null);
  const [cancelId, setCancelId] = useState(null);   // '발주 취소' 확인
  /* '⚠ n일 뒤 휴지통으로' 경고 닫기(2026-12-12 사용자 요청): 이 기기에만 {시험지 id: 그때 예정 시각}. 예정 시각이 바뀌면 다시 보임. 보관과 달리 자동 정리는 그대로 */
  const hideKey = LS_PREFIX + "hideSoon:" + ((user && user.id) || "");
  const [hideSoon, setHideSoon] = useState(() => { try { return JSON.parse(localStorage.getItem(hideKey) || "{}") || {}; } catch (e) { return {}; } });
  const closeSoon = (id, at) => { const n = { ...hideSoon, [id]: at }; const ks = Object.keys(n); ks.slice(0, Math.max(0, ks.length - 300)).forEach((k) => delete n[k]); setHideSoon(n); try { localStorage.setItem(hideKey, JSON.stringify(n)); } catch (e) {} };
  const gens = useMemo(() => Object.fromEntries(exams.map((e) => [e.id, genOf ? genOf(e) : null])), [exams, genOf]);
  const anyBusy = Object.values(gens).some((g) => g && g.st === "busy");
  const [, setTick] = useState(0);   // 생성 중 '지난 시간'을 30초마다 다시 그림
  useEffect(() => { if (!anyBusy) return; const id = setInterval(() => setTick((t) => t + 1), 30000); return () => clearInterval(id); }, [anyBusy]);
  const [assign, setAssign] = useState(null);
  const canAssign = remote().kind === "server" && user && user.role !== "student";
  const toTrash = remote().kind === "server" && !!user;   // 서버 계정: '삭제'는 휴지통으로(응시 기록 보존, 2026-12-11). 이 브라우저 저장(로컬)은 그대로 바로 삭제
  const staleMap = useMemo(() => Object.fromEntries(exams.map((e) => [e.id, !!(e.code && e.sharedHash !== hashOf(e))])), [exams]);   // 매 렌더마다 시험지 수만큼 직렬화하지 않게
  return (
    <Shell back="홈으로" backTo={onBack} toast={toast}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h2 style={{ fontSize: 25, fontWeight: 800, margin: 0 }}>시험지</h2>
        <div style={{ display: "flex", gap: 2 }}>
          <TextBtn onClick={onImport}>가져오기</TextBtn>
          {exams.length > 0 && <TextBtn onClick={onExportAll}>내보내기</TextBtn>}
          {remote().kind === "server" && user && onTrash && <TextBtn tone={trashSoonN ? "accent" : "sub"} onClick={onTrash} ariaLabel={trashSoonN ? `휴지통, 7일 안에 영구 삭제될 시험지 ${trashSoonN}개` : "휴지통"}>휴지통{trashSoonN ? <span className="em-chip warn" style={{ marginLeft: 6 }} aria-hidden="true">{trashSoonN > 9 ? "9+" : trashSoonN}</span> : null}</TextBtn>}
        </div>
      </div>
      <div style={{ marginBottom: 16 }}><Btn onClick={onNew}>새 시험지 만들기</Btn></div>
      {exams.length === 0 ? (
        <Card>
          <p style={{ margin: 0, color: C.sub, fontSize: 15.5, lineHeight: 1.6 }}>
            아직 만든 시험지가 없습니다. 위의 버튼으로 새로 하나 만들거나, 내보낸 파일을 가져오세요.
          </p>
        </Card>
      ) : (
        <div className="em-exam-list">
          {exams.map((e) => {
            const stale = staleMap[e.id];
            const confirming = confirmId === e.id;
            const g = gens[e.id], busy = g && g.st === "busy", lockAll = busy && !e.code;   // 공유 중인 시험지에 더 발주했으면 편집만 막음
            const job = g && g.job;
            return (
              <div key={e.id} className={"em-exam-item" + (confirming || (cancelId === e.id && busy) ? " em-exam-ask" : "")}>
                <button className="em-btn em-exam-main" onClick={() => onOpen(e.id)} style={{ background: "none", border: "none", padding: 0, textAlign: "left", cursor: "pointer", fontFamily: FONT, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <SubjThumb subject={e.subject} size={40} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="em-exam-title" style={{ fontSize: 17, fontWeight: 700, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.title || "제목 없음"}</div>
                      <div className="em-exam-meta" style={{ fontSize: 13, color: C.sub, display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", marginTop: 3 }}>
                        <span>{e.subject ? `${e.subject} · ` : ""}문제 {e.questions.length}개 · {fmtDate(e.updatedAt)} 수정{e.level && e.level !== "기본" ? ` · ${e.level}` : ""}</span>
                        {e.code && <Badge tone={stale ? "warn" : "good"}>{stale ? `코드 ${e.code} · 다시 공유 필요` : `코드 ${e.code}`}</Badge>}
                        {busy && <Badge tone="accent"><span className="em-gen-dot" aria-hidden="true" />생성 중 · {genSince(job.createdAt)}</Badge>}
                        {g && g.st === "fail" && <Badge tone="bad">생성 실패</Badge>}
                        {e.keep && <Badge tone="accent">보관 중</Badge>}
                        {!e.keep && autoSoon[e.id] && hideSoon[e.id] !== autoSoon[e.id] && <Badge tone="warn">{`⚠ ${cleanWhen(autoSoon[e.id], Date.now(), "휴지통으로")}`}</Badge>}
                        {g && g.st === "new" && <Badge tone="good">새로 만들어짐{e.gen && e.gen.n ? ` · ${e.gen.n}문항` : ""}</Badge>}
                      </div>
                      {busy && (() => { const p = genProg(job); return (
                        <div className="em-genline" style={{ marginTop: 8, maxWidth: 420 }}>
                          <GenBar pct={p.pct} />
                          <div style={{ fontSize: 13, color: C.inkMid, marginTop: 5, lineHeight: 1.45 }}><b style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{p.pct}%</b> · {p.say}</div>
                        </div>); })()}
                      {g && g.st === "fail" && job && job.error && <div style={{ fontSize: 12.5, color: C.bad, marginTop: 3, lineHeight: 1.45 }}>{job.error}</div>}
                    </div>
                  </div>
                </button>
                <div className="em-exam-act" style={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
                  {cancelId === e.id && busy ? (
                    <>
                      <span style={{ fontSize: 13.5, color: C.bad, marginRight: 4 }}>발주를 취소할까요?{job.status === "running" ? " 이미 만드는 중이라 오늘 횟수는 돌아오지 않아요." : ""}</span>
                      <TextBtn tone="bad" onClick={() => { setCancelId(null); onGenCancel(job); }}>발주 취소</TextBtn>
                      <TextBtn tone="sub" onClick={() => setCancelId(null)}>그대로 두기</TextBtn>
                    </>
                  ) : confirming ? (
                    <>
                      <span style={{ fontSize: 13.5, color: C.bad, marginRight: 4 }}>{toTrash ? `휴지통으로 옮길까요? 30일 안에는 되살릴 수 있고 응시 기록은 남습니다.${e.keep ? " 보관은 풀립니다." : ""}${e.code ? " 휴지통에 있는 동안 공유 코드로는 풀 수 없습니다." : ""}` : `정말 삭제할까요?${e.code ? " 공유 코드도 사라집니다." : ""}`}</span>
                      <TextBtn tone="bad" onClick={() => { setConfirmId(null); onDelete(e.id); }}>{toTrash ? "휴지통으로" : "삭제"}</TextBtn>
                      <TextBtn tone="sub" onClick={() => setConfirmId(null)}>취소</TextBtn>
                    </>
                  ) : (
                    <>
                      {busy && <TextBtn tone="bad" onClick={() => setCancelId(e.id)}>발주 취소</TextBtn>}
                      {g && g.st === "fail" && <TextBtn onClick={() => onGenRetry(job)}>다시 발주</TextBtn>}
                      {g && g.st === "fail" && <TextBtn tone="sub" onClick={() => onGenDismiss(job)}>실패 표시 닫기</TextBtn>}
                      {!e.keep && autoSoon[e.id] && hideSoon[e.id] !== autoSoon[e.id] && <TextBtn tone="sub" onClick={() => closeSoon(e.id, autoSoon[e.id])} ariaLabel={`${e.title || "제목 없음"} 휴지통 예고 경고 닫기`}>경고 닫기</TextBtn>}
                      {!busy && <TextBtn onClick={() => onOpen(e.id)}>편집</TextBtn>}
                      {!lockAll && <TextBtn onClick={() => onDuplicate(e.id)}>복제</TextBtn>}
                      {canAssign && e.code && <TextBtn onClick={() => setAssign(e)}>배정</TextBtn>}
                      {toTrash && onKeep && <TextBtn tone="sub" onClick={() => onKeep(e, !e.keep)} ariaLabel={e.keep ? `${e.title || "제목 없음"} 보관 풀기` : `${e.title || "제목 없음"} 보관(자동 정리 안 함)`}>{e.keep ? "보관 풀기" : "보관"}</TextBtn>}
                      <TextBtn tone="sub" onClick={() => setConfirmId(e.id)}>삭제</TextBtn>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {assign && <AssignModal exam={assign} onClose={() => setAssign(null)} flash={flash} />}
    </Shell>
  );
}

/* ── 응시 기록 모달 (출제자용) ───────────────── */
/* 결과 한 건의 detail 을 문항 id → 기록 Map 으로(문항 × 응시자마다 find 하지 않게) */
const detailMap = (r) => new Map((Array.isArray(r.detail) ? r.detail : []).map((d) => [String(d.q), d]));
/* 문항 분석: 문항별 정답률, 가장 많이 고른 오답, 변별도(점수 상위 27% 정답률 − 하위 27% 정답률) */
function itemStats(exam, items) {
  const qs = (exam && exam.questions) || [];
  const scored = items.filter((r) => Array.isArray(r.detail)).map((r) => ({ ...r, dm: detailMap(r) }));
  const ratio = (r) => (r.total ? r.score / r.total : 0);
  const sorted = [...scored].sort((a, b) => ratio(b) - ratio(a));
  const k = Math.max(1, Math.round(sorted.length * 0.27));
  const hi = new Set(sorted.slice(0, k).map((r) => r.id));
  const lo = new Set(sorted.slice(-k).map((r) => r.id));
  return qs.map((q, qi) => {
    let n = 0, ok = 0, hiN = 0, hiOk = 0, loN = 0, loOk = 0;
    const pick = {};
    scored.forEach((r) => {
      const d = r.dm.get(String(q.id));
      if (!d || d.p) return;   // 안 푼 문항·채점 대기(서술형)는 뺀다
      n++; if (d.ok) ok++;
      if (hi.has(r.id)) { hiN++; if (d.ok) hiOk++; }
      if (lo.has(r.id)) { loN++; if (d.ok) loOk++; }
      /* v:2 기록은 원본 보기 번호, 옛 기록은 섞기가 꺼진 시험지일 때만 믿을 수 있다 */
      if ((r.v === 2 || !exam.shuffle) && Array.isArray(d.m)) d.m.forEach((i) => (pick[i] = (pick[i] || 0) + 1));
    });
    const wrong = Object.keys(pick).map(Number).filter((i) => !(q.answers || []).includes(i)).sort((a, b) => pick[b] - pick[a])[0];
    return { qi, q, n, rate: n ? ok / n : null, disc: scored.length >= 6 && hiN && loN ? hiOk / hiN - loOk / loN : null, wrong: wrong != null ? { i: wrong, c: pick[wrong] } : null };
  });
}
function ItemAnalysis({ exam, items, reports }) {
  const rows = useMemo(() => itemStats(exam, items), [exam, items]);
  const [help, setHelp] = useState(false);
  if (!rows.length || !items.length) return null;   // 학생 응시 0명이면 "0명 응답" 줄을 늘어놓지 않는다(시험지UI 4-5)
  const nums = qNums((exam && exam.questions) || []);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, margin: "4px 0 4px" }}>
        <span style={{ fontSize: 15, fontWeight: 800 }}>문항 분석</span>
        <button type="button" className="em-btn" aria-label="문항 분석 도움말" aria-expanded={help} onClick={() => setHelp((v) => !v)}
          style={{ width: 28, height: 28, borderRadius: 999, border: `1px solid ${C.line}`, background: help ? C.accentSoft : "none", color: C.sub, fontFamily: FONT, fontSize: 14, fontWeight: 800, cursor: "pointer", padding: 0 }}>?</button>
      </div>
      {help && <p style={{ fontSize: 13, color: C.sub, lineHeight: 1.55, margin: "0 0 8px" }}>변별도는 상위·하위 27% 학생의 정답률 차이예요. 0.3 이상이면 좋고, 6명 이상 풀면 나옵니다.</p>}
      <div style={{ display: "grid", gap: 4 }}>
        {rows.map((r) => {
          const pct = r.rate == null ? null : Math.round(r.rate * 100);
          const low = pct != null && pct < 40;
          const rep = (reports || {})[String(r.q.id)];
          /* 정답 오류 의심: 정답률이 매우 낮은데 상위권이 하위권보다 더 틀리거나(변별도 음수), 많이 고른 오답이 정답 수보다 많음 */
          const suspect = pct != null && r.n >= 4 && pct < 25 && ((r.disc != null && r.disc < 0) || (r.wrong && r.wrong.c > Math.round(r.rate * r.n)));
          return (
            <div key={r.q.id} style={{ display: "grid", gridTemplateColumns: "44px 1fr auto", gap: 10, alignItems: "center", padding: "8px 12px", background: C.lineSoft, borderRadius: 10, fontSize: 14 }}>
              <span style={{ fontWeight: 800 }}>{nums[r.qi]}번</span>
              <div style={{ minWidth: 0 }}>
                <div role="img" aria-label={pct == null ? "응답 없음" : `정답률 ${pct}%`} style={{ height: 8, borderRadius: 4, background: C.line, overflow: "hidden" }}>
                  <div style={{ width: `${pct || 0}%`, height: "100%", background: low ? C.bad : C.accent }} />
                </div>
                <div style={{ fontSize: 13, color: C.sub, marginTop: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {r.wrong ? `많이 고른 오답 ${CIRCLED[r.wrong.i] || r.wrong.i + 1} (${r.wrong.c}명)` : `${r.n}명 응답`}
                  {r.disc != null && ` · 변별도 ${r.disc.toFixed(2)}${r.disc < 0.1 ? " (낮음)" : ""}`}
                </div>
                {(suspect || rep) && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                    {suspect && <Badge tone="bad">정답 오류 의심 — 정답 확인</Badge>}
                    {rep && <Badge tone="warn">{`신고 ${rep.n}건${rep.reasons && rep.reasons.answer ? ` (정답 ${rep.reasons.answer})` : ""}`}</Badge>}
                  </div>
                )}
              </div>
              <span style={{ fontWeight: 800, color: low ? C.bad : C.inkMid }}>{pct == null ? "–" : `${pct}%`}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
/* 응시 기록을 CSV(엑셀)로 내려받기: 이름·점수·시간·제출 시각 + 문항별 O/X */
function resultsCsv(exam, items) {
  const qs = (exam && exam.questions) || [];
  const cell = (v) => { let t = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;   // 엑셀이 수식으로 실행하지 않게(학생 이름 "=HYPERLINK(…)" 등)
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const head = ["이름", "점수", "만점", "걸린 시간(초)", "제출 시각", ...qNums(qs).map((n) => `${n}번`)];
  const lines = items.map((r) => {
    const dm = detailMap(r);
    return [r.name || "", r.score, r.total, r.paper ? "종이 풀이" : r.sec || "", fmtDateTime(r.at), ...qs.map((q) => { const x = dm.get(String(q.id)); return !x ? "" : x.p ? "대기" : x.ok ? "O" : "X"; })];
  });
  return "\uFEFF" + [head, ...lines].map((row) => row.map(cell).join(",")).join("\r\n");
}
function downloadFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function ResultsModal({ code, ownerKey, onClose, flash, exam }) {
  const [items, setItems] = useState(null);
  const [reports, setReports] = useState({});
  const [busy, setBusy] = useState(false);
  const [loadErr, setLoadErr] = useState(false);   // 못 불러왔을 때 '응시 없음'으로 보이지 않게

  const load = async () => {
    setBusy(true);
    const r = await remote().results(code, ownerKey);
    if (!r.ok) flash(errMsg(r));
    setLoadErr(!r.ok);
    setItems(r.ok && Array.isArray(r.items) ? r.items : []);
    setReports(r.ok && r.reports ? r.reports : {});
    setBusy(false);
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const [clearAsk, setClearAsk] = useState(false);   // 기록 비우기도 시험지 삭제처럼 두 번 눌러야
  const clear = async () => {
    if (!clearAsk) return setClearAsk(true);
    setClearAsk(false);
    const r = await remote().clearResults(code, ownerKey);
    if (!r.ok) return flash(errMsg(r));
    setItems([]);
    flash("응시 기록을 비웠습니다.");
  };

  /* 선생님·관리자가 푼 기록(staff)은 평균·문항 분석에서 빼고 목록에만 표시(2026-10-22: 선생님에게도 배정) */
  const stu = (items || []).filter((r) => !r.staff), staffN = (items || []).length - stu.length;
  const avg = stu.length ? Math.round((stu.reduce((s, r) => s + r.score / r.total, 0) / stu.length) * 100) : 0;

  return (
    <Modal title={`응시 기록 · ${code}`} onClose={onClose} wide>
      {items === null ? (
        <p style={{ color: C.sub, fontSize: 15 }}>불러오는 중…</p>
      ) : loadErr ? (
        <div style={{ margin: "0 0 14px" }}>
          <p style={{ color: C.sub, fontSize: 15, lineHeight: 1.6, margin: "0 0 10px" }}>응시 기록을 불러오지 못했어요.</p>
          <Btn kind="soft" onClick={load} disabled={busy}>다시 불러오기</Btn>
        </div>
      ) : items.length === 0 ? (
        <div style={{ margin: "0 0 14px" }}>
          <p style={{ color: C.sub, fontSize: 15, lineHeight: 1.6, margin: "0 0 10px" }}>아직 학생 응시가 없어요. 코드를 나눠 주면 제출한 결과가 여기에 쌓입니다.</p>
          <Btn kind="primary" onClick={async () => flash((await copyText(code)) ? `코드 ${code}를 복사했어요.` : "복사가 안 돼요. 코드를 직접 적어 주세요.")}>{`공유 코드 ${code} 복사`}</Btn>
        </div>
      ) : (
        <>
          <p style={{ fontSize: 14.5, color: C.sub, margin: "0 0 12px" }}>
            {stu.length ? `${stu.length}명 응시 · 평균 ${avg}점` : "아직 학생 응시가 없어요"}{staffN > 0 && ` · 선생님·관리자 ${staffN}명 응시(평균·문항 분석에서 뺌)`}
          </p>
          {exam && <ItemAnalysis exam={exam} items={stu} reports={reports} />}
          <div style={{ fontSize: 15, fontWeight: 800, margin: "4px 0 6px" }}>응시자</div>
          <div style={{ display: "grid", gap: 6, marginBottom: 14 }}>
            {items.map((r) => (
              <div key={r.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: "9px 12px", background: C.lineSoft, borderRadius: 10, fontSize: 14.5 }}>
                <span style={{ flex: 1, minWidth: 0, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name || "이름 없음"}{r.staff && <> <Badge tone="neutral">{r.staff === "admin" ? "관리자" : "선생님"}</Badge></>}</span>
                <span style={{ color: C.inkMid, fontWeight: 700 }}>
                  {r.score}/{r.total}{pendN(r) > 0 && <span style={{ color: C.warn, fontSize: 12.5, fontWeight: 600 }}> · 대기 {pendN(r)}</span>}
                </span>
                <span style={{ color: C.sub, fontSize: 13 }}>{r.sec != null || r.paper ? fmtRunTime(r) : ""}</span>
                <span style={{ color: C.sub, fontSize: 13 }}>{fmtDateTime(r.at)}</span>
              </div>
            ))}
          </div>
        </>
      )}
      <div style={{ display: "grid", gap: 8 }}>
        <Btn kind="soft" onClick={load} disabled={busy}>새로고침</Btn>
        {items && items.length > 0 && <Btn kind="soft" onClick={() => downloadFile(`응시기록_${code}.csv`, resultsCsv(exam, items), "text/csv;charset=utf-8")}>CSV 내려받기</Btn>}
        {items && items.length > 0 && <Btn kind="danger" onClick={clear}>{clearAsk ? "정말 비울까요? 되돌릴 수 없어요" : "기록 비우기"}</Btn>}
        {clearAsk && <Btn kind="ghost" onClick={() => setClearAsk(false)}>취소</Btn>}
        <Btn kind="ghost" onClick={onClose}>닫기</Btn>
      </div>
    </Modal>
  );
}

/* ── 텍스트 보기/복사 모달 (내보내기) ────────── */
function ExportModal({ title, text, onClose, flash }) {
  return (
    <Modal title={title} onClose={onClose} wide>
      <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6, margin: "0 0 10px" }}>
        아래 내용을 복사해 메모나 파일로 보관하세요. 다른 기기에서 “가져오기”에 붙여 넣으면 복원됩니다.
      </p>
      <textarea readOnly value={text} rows={8} className="em-in" aria-label="내보내기 데이터" style={{ width: "100%", boxSizing: "border-box", fontFamily: "ui-monospace, Menlo, Consolas, monospace", fontSize: 12.5, border: `1px solid ${C.line}`, borderRadius: 10, padding: 10, color: C.inkMid, resize: "vertical" }} />
      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        <Btn kind="soft" onClick={async () => flash((await copyText(text)) ? "복사했습니다." : "복사가 안 돼요. 직접 선택해서 복사해 주세요.")}>복사</Btn>
        <Btn kind="ghost" onClick={onClose}>닫기</Btn>
      </div>
    </Modal>
  );
}

function ImportModal({ onImport, onClose }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const go = () => {
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      setErr("JSON 형식이 아닙니다. 내보내기로 만든 내용을 그대로 붙여 넣어 주세요.");
      return;
    }
    const list = Array.isArray(data) ? data : Array.isArray(data?.exams) ? data.exams : [data];
    const exams = list.filter((x) => x && typeof x === "object").map((x) => normalizeExam({ ...x, id: undefined, gen: undefined, genAutoShare: undefined }));
    if (!exams.length) {
      setErr("가져올 시험지를 찾지 못했습니다.");
      return;
    }
    onImport(exams);
  };
  return (
    <Modal title="시험지 가져오기" onClose={onClose} wide>
      <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6, margin: "0 0 10px" }}>
        내보내기로 만든 내용을 붙여 넣으세요. 가져온 시험지는 새 항목으로 추가됩니다. 공유 코드와 수정 권한도 함께 옮겨집니다.
      </p>
      <Field multiline rows={7} value={text} onChange={(v) => { setText(v); setErr(""); }} placeholder='{"exams":[...]} 또는 시험지 하나' style={{ fontFamily: "ui-monospace, Menlo, Consolas, monospace", fontSize: 12.5 }} />
      {err && <p style={{ color: C.bad, fontSize: 14, margin: "10px 0 0", lineHeight: 1.5 }}>{err}</p>}
      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        <Btn onClick={go} disabled={!text.trim()}>가져오기</Btn>
        <Btn kind="ghost" onClick={onClose}>닫기</Btn>
      </div>
    </Modal>
  );
}


function SettingsModal({ onClose, flash }) {
  const [url, setUrl] = useState(() => { try { const s = localStorage.getItem(LS_PREFIX + "sync") || ""; return /^https:\/\/exam-api\.dawn-sea-4052\.workers\.dev\/?$/.test(s) ? "" : s; } catch (e) { return ""; } });   // 옛 기본 주소는 syncUrl() 이 무시하므로 빈칸(=기본 서버)으로 보여 줌
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const u = url.trim();
    if (u) {
      setBusy(true);
      const r = await fetch(u, { method: "POST", body: JSON.stringify({ action: "ping" }) }).then((x) => x.json()).catch(() => null);   // apiPost 와 같은 방식(워커는 GET 거절)
      setBusy(false);
      if (!r || !r.ok) return flash("서버에 연결하지 못했습니다. 주소를 확인해 주세요.");
    }
    try { u ? localStorage.setItem(LS_PREFIX + "sync", u) : localStorage.removeItem(LS_PREFIX + "sync"); } catch (e) {}
    flash(u ? "서버를 연결했습니다." : "기본 서버 설정으로 돌아갑니다.");
    onClose();
  };
  return (
    <Modal title="서버 설정" onClose={onClose}>
      <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6, margin: "0 0 10px" }}>
        {SYNC_URL ? "기본 서버가 이미 설정되어 있습니다. 다른 서버를 쓰려면 주소를 넣으세요." : "서버(Worker) 주소를 넣으면 코드 공유가 켜집니다."}
      </p>
      <Field value={url} onChange={setUrl} placeholder="https://exam-api.….workers.dev" style={{ fontSize: 13 }} />
      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        <Btn onClick={save} disabled={busy}>{busy ? "확인 중…" : "저장"}</Btn>
        <Btn kind="ghost" onClick={onClose}>닫기</Btn>
      </div>
    </Modal>
  );
}


/* ── 인쇄·PDF: A4 2단 문제지 + 해설지. 브라우저 인쇄 창에서 "PDF로 저장" ── */
/* 풀이 칸: 수학은 문제마다 같은 크기의 풀이 자리(고정 fix), 그 밖의 과목은 내용만큼(가변 flex). 인쇄 창에서 시험지마다 바꿀 수 있음(2026-12-13) */
const printSlotDefault = (subject) => /수학|미적분|확률과 ?통계|기하|대수/.test(String(subject || "")) ? "fix" : "flex";
function printableItems(src) {
  const shared = src.options || [];
  const strip = (t) => String(t || "").replace(/\s*[\(（]\s*정답\s*\d+\s*개\s*[\)）]\s*$/, "");   // 본문 끝의 "(정답 N개)"는 지우고 양식이 한 번만 붙인다
  const nums = qNums(src.questions || []);
  return (src.questions || []).map((q, i, arr) => ({ no: nums[i], type: q.type || "mc", answerText: q.answerText || "", svg: sanitizeSvg(q.svg), passage: q.passage && (i === 0 || (arr[i - 1].passage || "") !== q.passage) ? q.passage : "", text: strip(branchText(q.text, nums[i])), options: (q.type && q.type !== "mc") ? [] : (Array.isArray(q.options) && q.options.length >= 2 ? q.options : Array.isArray(shared) ? shared : []), answers: ansIdx(q.answers), explain: q.explain || "", src: q.src || "" }));   // 정답은 정수만(서버에서 받은 그대로의 시험지도 인쇄 HTML 에 들어감)
}
function quizKindLabel(items) {
  const mc = items.filter((q) => q.type === "mc");
  const kinds = [];
  if (mc.length && mc.every((q) => q.options.length === 2 && /^(참|거짓|O|X|맞다|틀리다)$/i.test(String(q.options[0]).trim()))) kinds.push("참·거짓");
  else if (mc.length) kinds.push(mc.some((q) => q.answers.length > 1) ? "객관식 · 복수 정답" : "객관식");
  if (items.some((q) => q.type === "short")) kinds.push("주관식");
  if (items.some((q) => q.type === "essay")) kinds.push("서술형");
  return kinds.join(" · ") || "객관식";
}
/* 인쇄 양식: 헤더 띠(과목·난이도 태그, 제목, 문제 유형) → 이름 칸 → 개념 상자(안내문) → 2단 문항을 왼쪽 단부터 세로로 채움(1 4 / 2 5 / 3), 한 장에 들어가는 만큼 → 마지막에 정답표 + 해설(해설도 장을 나눔).
   페이지 나눔은 새 창에서 글꼴이 로드된 뒤 실제 높이를 재서 한다. 색은 난이도(기초 초록·기본 파랑·발전 노랑·심화 빨강). */
const EQ_FONT_CSS = "@font-face{font-family:'EQ';src:url(data:font/woff2;base64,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) format('woff2');font-weight:100 900;unicode-range:U+20-7E,U+A0-FF,U+102,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+300-301,U+303-304,U+308-309,U+323,U+2009,U+200B,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2032-2033,U+2039-203A,U+2044,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215}\n@font-face{font-family:'EQ';src:url(data:font/woff2;base64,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) format('woff2');font-weight:100 900;unicode-range:U+370-377,U+37A-37F,U+384-38A,U+38C,U+38E-3A1,U+3A3-3E1,U+3F0-3FF}\n@font-face{font-family:'EQ';src:url(data:font/woff2;base64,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) format('woff2');font-weight:100 900;unicode-range:U+2190,U+2192,U+2194-2199,U+21A6,U+21A9-21AA,U+21BC-21BD,U+21C0-21C1,U+21CC,U+21D0-21D5,U+2200,U+2202-2203,U+2205,U+2207-2208,U+220B,U+2213,U+2216-221A,U+221D-221E,U+2220,U+2223,U+2225,U+2227-222B,U+223C,U+2240,U+2243,U+2245,U+2248,U+224D,U+2250,U+2261,U+2264-2265,U+226A-226B,U+227A-227B,U+2282-2283,U+2286-2287,U+228E,U+2291-2299,U+22A2-22A5,U+22A8,U+22C4-22C6,U+22C8,U+22EE-22EF,U+22F1,U+2308-230B,U+2322-2323,U+23B0-23B1,U+25B3,U+25B9,U+25BD,U+25C3,U+25EF,U+2660-2663,U+266D-266F,U+27E8-27E9,U+27EE-27EF,U+27F5-27FA,U+27FC,U+2A3F,U+2AAF-2AB0,U+E020}\n@font-face{font-family:'EQ2';src:local('Times New Roman'),local('TimesNewRomanPSMT');font-weight:100 900}\n";
function buildPrintHtml(src, opts) {
  opts = opts || {};
  const noKey = !!opts.noKey;   // 학생 인쇄: 정답표·해설 별지 없이 문제지만
  const esc = (v) => String(v || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const items = printableItems(src);
  const level = LEVELS.indexOf(src.level) >= 0 ? src.level : "기본";
  const ac = LEVEL_COLOR[level], acSoft = LEVEL_SOFT[level];
  const fixedSlot = (opts.slot === "fix" || opts.slot === "flex" ? opts.slot : printSlotDefault(src.subject)) === "fix";   // 고정 칸이면 문제마다 최소 높이를 같게
  const title = src.title || "시험지", subject = src.subject || "", desc = src.desc || "", code = cleanCode(String(src.code || "")); /* 인쇄 창 스크립트·innerHTML 에 들어가므로 코드 글자만 */
  const head = `<header class="hd"><div class="tag"><span class="tag1">${esc(subject || "시험지")}</span><span class="tag2">${level}</span></div><div class="ttl">${esc(title)}</div><div class="logo">${quizKindLabel(items)}</div></header>`;
  let first = "";
  const pillH = `<div class="pill">확인 문제</div>`;
  if (opts.nameLine) first += `<div class="name"><span>이름 <span class="blank"></span> 날짜 <span class="blank"></span> 점수 <span class="blank sm"></span> / ${items.length}</span>${desc ? "" : `<span class="pill">확인 문제</span>`}</div>`;
  if (desc) first += `<div class="sec">안내 · 개념 정리</div><div class="box"><div class="boxh">읽고 시작하기</div><p>${esc(desc)}</p></div>`;
  if (desc || !opts.nameLine) first += pillH;
  /* 선지 길이: 한글·기호는 1.6, 영문·숫자 1, 띄어쓰기 .5 로 센다. 가장 긴 선지가 16 이하면 2열(족보닷컴 문제지처럼), 넘으면 세로 1열 */
  const wlen = (h) => { let u = 0; for (const ch of String(h).replace(/<[^>]*>/g, "").replace(/\u200b/g, "").replace(/&(amp|lt|gt|quot);/g, "&")) u += ch === " " ? 0.5 : ch.charCodeAt(0) > 0x2000 ? 1.6 : 1; return u; };
  const optHtml = (o) => { const hs = o.map((x) => mathHtml(x)); return `<div class="opts ${Math.max(0, ...hs.map(wlen)) <= 16 ? "g2" : "g1"}">${hs.map((h, i) => `<div class="o"><span class="m">${mark(i)}</span><span>${h}</span></div>`).join("")}</div>`; };
  const bodyHtml = (q) => q.type === "short" ? `<div class="short">답: <span class="line"></span></div>` : q.type === "essay" ? `<div class="essay"><i></i><i></i><i></i><i></i><i></i></div>` : optHtml(q.options) + `<div class="space"></div>`;
  /* 발문(굵게) → 그림 → [자료]·<보기> 상자(보통 굵기) → 보기. 화면의 splitQ 와 같은 규칙 */
  const restHtml = (rest) => rest.map((g) => g.box ? `<div class="qbox${qboxBogi(g.box) ? " bogi" : ""}"><span class="qbl">${esc(qboxLabel(g.box))}</span>${String(g.t).split("\n").filter((l) => l.trim()).map((l) => `<div class="bl">${mathHtml(l)}</div>`).join("")}</div>` : `<div class="qt qt2">${mathHtml(g.t)}</div>`).join("");
  const qHtml = (q) => { const sp = splitQ(q.text); return `<div class="q">${q.passage ? `<div class="pas">${mathHtml(q.passage)}</div>` : ""}<div class="qh"><span class="qn">${q.no}.</span><span class="qt">${mathHtml(sp.lead)}${q.type === "short" ? ` <span class="sub">(주관식)</span>` : q.type === "essay" ? ` <span class="sub">(서술형)</span>` : q.answers.length > 1 ? ` <span class="sub">(정답 ${q.answers.length}개)</span>` : ""}</span></div>${q.svg ? `<div class="fig">${q.svg}</div>` : ""}${restHtml(sp.rest)}${bodyHtml(q)}${q.src ? `<span class="srcp">원본 ${esc(q.src)}</span>` : ""}</div>`; };
  let tbl = "";
  for (let i = 0; i < items.length; i += 10) {
    const ch = items.slice(i, i + 10);
    tbl += `<table class="anst"><tr>${ch.map((q) => `<th>${q.no}</th>`).join("")}</tr><tr>${ch.map((q) => `<td>${q.type === "short" ? "주" : q.type === "essay" ? "서" : q.answers.map(mark).join("")}</td>`).join("")}</tr></table>`;
  }
  const keyFirst = noKey ? "" : `<div class="pill">정답 및 해설</div><div class="tbls">${tbl}</div>`;
  const ansOf = (q) => q.type === "short" ? esc(String(q.answerText || "").split("|").join(" / ")) : q.type === "essay" ? "모범 답안" : q.answers.map(mark).join("");
  // 객관식: 배지·정답·해설을 한 줄에. 주관식·서술형: 정답(모범 답안)은 첫 줄, 해설은 줄을 바꿔 아래에
  const kxHtml = noKey ? "" : items.filter((q) => q.explain || q.type !== "mc").map((q) => q.type === "mc"
    ? `<div class="kx"><span class="badge">${q.no}</span><span class="av">${ansOf(q)}</span><span class="ex">${mathHtml(q.explain)}</span></div>`
    : `<div class="kx kx-txt"><div class="kh"><span class="badge">${q.no}</span><span class="av">${ansOf(q)}</span></div>${q.type === "essay" && q.answerText ? `<div class="ex">${mathHtml(q.answerText)}</div>` : ""}${q.explain ? `<div class="ex"><span class="exl">해설</span>${mathHtml(q.explain)}</div>` : ""}</div>`).join("");
  const css = `
@page{size:A4;margin:0}
/* 한 장 높이는 A4(297mm)보다 조금 작게: 아이폰 사파리는 margin:0 을 무시하고 여백·주소 줄을 넣어 297mm 면 매 장 바닥글이 다음 장으로 넘어가 빈 장이 생김 */
:root{--ac:${ac};--acSoft:${acSoft};--ink:#111;--sub:#6E6E73;--line:#D5D5DA}
/* 수식 글꼴 'EQ' = Hahmlet(숫자·영문)+Noto Serif(그리스)+KaTeX Main(√ ≤ ∠ 같은 기호), 둘 다 파일 안에 넣어서 인터넷 없이 나옴. 한글은 Pretendard. 굵기 범위 100~900 선언 → 발문이 굵어도 수식은 보통 굵기. 'EQ2' = 위 글꼴에 없는 글자를 이 PC 의 Times(보통 굵기)로 */
@@EQFONT@@
html,body{margin:0;background:#fff;color:var(--ink);font-family:'Pretendard','Apple SD Gothic Neo','Malgun Gothic',sans-serif;font-size:11pt;line-height:1.55}
/* 양식은 족보닷컴 수능 대비 문제지 실측(번호 13.7pt, 발문 9.1~9.3pt, 선지 2열)에 맞추되, 좌우 여백은 프린터가 안 잘리는 10mm 로 좁혀 문제를 좌우 끝 가까이 붙임(2026-12-13) */
.page{position:relative;width:210mm;height:294mm;box-sizing:border-box;padding:15mm 10mm 18mm;page-break-after:always;break-after:page;overflow:hidden}
.page:last-child{page-break-after:auto;break-after:auto}
.wk .page{height:262mm}
.page.tall{height:auto;min-height:262mm;overflow:visible}
.hd{display:grid;grid-template-columns:auto 1fr auto;align-items:center;border:2px solid var(--ac);border-radius:14px;padding:5mm 6mm;margin:0 0 6mm}
.tag{display:flex;flex-direction:column;gap:1mm;font-size:8.5pt;font-weight:800} .tag1{background:var(--acSoft);color:var(--ac);border-radius:6px;padding:1mm 3mm} .tag2{background:var(--ac);color:#fff;border-radius:6px;padding:1mm 3mm}
.ttl{text-align:center;font-size:15pt;font-weight:800;letter-spacing:-.01em} .logo{font-size:9pt;font-weight:800;color:var(--ac);border:1.5px solid var(--ac);border-radius:999px;padding:1mm 3mm;white-space:nowrap}
/* 둘째 장부터는 머리 띠를 낮게(배경 그래픽을 끄고 인쇄해도 보이게 색 칸 대신 테두리) */
.page:not(.p1) .hd{padding:0 5mm;min-height:17mm;margin:0 0 6mm;border-width:1.5px;border-radius:12px}
.page:not(.p1) .tag{flex-direction:row;gap:1.4mm} .page:not(.p1) .tag1,.page:not(.p1) .tag2{padding:.7mm 2.6mm;background:#fff;color:var(--ac);border:.3mm solid var(--ac)}
.page:not(.p1) .ttl{font-size:14.5pt;text-align:left;padding-left:4mm} .page:not(.p1) .logo{font-size:8.6pt;padding:.7mm 3mm}
.name{font-size:10pt;margin:0 0 3.2mm;display:flex;align-items:center;justify-content:space-between} .name .pill{margin:0} .blank{display:inline-block;width:30mm;height:1.1em;border-bottom:1px solid var(--ink);margin:0 4mm 0 2mm;vertical-align:-0.25em} .blank.sm{width:14mm}
.sec{display:inline-block;background:var(--ac);color:#fff;font-weight:800;font-size:10.5pt;border-radius:999px 999px 999px 0;padding:1.5mm 6mm;margin:0 0 2mm}
.box{border:1.5px solid var(--ac);border-radius:0 10px 10px 10px;padding:3mm 5mm;margin:0 0 5mm;font-size:10pt} .boxh{font-weight:800;border-left:3px solid var(--ac);padding-left:2mm;margin-bottom:1.5mm} .box p{margin:0;white-space:pre-wrap}
.pill{display:inline-block;border:1.5px solid var(--ac);color:var(--ac);font-weight:800;font-size:10pt;border-radius:999px;padding:.8mm 5mm;margin:0 0 4mm}
.cols{display:flex;gap:0;align-items:stretch} .col{flex:1 1 0;min-width:0} .col:first-child{padding-right:6mm} .col:last-child{padding-left:6mm}
/* 문제: 번호 13.7pt 굵게(칸 왼쪽 끝), 발문 9.3pt 굵게(첫 줄 +9mm, 다음 줄 +5.8mm, 줄 5.3mm, 양쪽 맞춤) */
.q{position:relative;display:flex;flex-direction:column;padding:0 0 1.2mm;margin:0} .col .q+.q{margin-top:7mm}
.qh{display:block;position:relative;margin:0 0 .8mm}
.qn{position:absolute;left:0;top:-1.2mm;font-weight:800;font-size:13.7pt;line-height:5.3mm;white-space:nowrap}
.qt{font-weight:500;white-space:pre-wrap}
.qh .qt{display:block;padding-left:5.8mm;text-indent:3.2mm;font-weight:700;font-family:'EQ','EQ2','Pretendard','Apple SD Gothic Neo','Malgun Gothic',serif;font-size:9.5pt;line-height:5.3mm;text-align:justify;color:#000}
.qt2{display:block;padding-left:5.8mm;font-weight:700;font-family:'EQ','EQ2','Pretendard','Apple SD Gothic Neo','Malgun Gothic',serif;font-size:9.5pt;line-height:5.3mm;text-align:justify;margin:0 0 1.2mm}
.sub{color:var(--sub);font-weight:500;font-size:8.4pt}
/* 원본 표시: 문제 맨 아래 오른쪽에 작은 연회색 글씨 */
.q>.srcp{order:99;align-self:flex-end;margin:auto 0 0;border:none;padding:0;font-size:7.2pt;font-weight:500;color:#9a9a9a;white-space:nowrap}
.m-tex .katex{font-size:1.04em;white-space:nowrap} .m-tex-raw{font-family:Consolas,monospace} .m-rt{white-space:nowrap;position:relative}
/* 루트 윗줄: √ 글자와 붙게(윗줄을 √ 위쪽 높이에 그림). 분수: 분자·분모가 줄과 닿지 않게, 발문 들여쓰기·양쪽 맞춤이 분수 안으로 번지지 않게 */
.m-sq{display:inline-block;transform:scaleY(1.2);transform-origin:50% 78%} .m-rad{border-top:none;position:relative;padding:.06em .1em 0 .06em;margin-left:0} .m-rad::before{content:"";position:absolute;left:-.12em;right:0;top:0;border-top:.35mm solid currentColor}
.m-frac{display:inline-flex;flex-direction:column;vertical-align:middle;font-size:.88em;line-height:1.35;margin:0 1mm} .m-frac,.m-frac *{text-indent:0;text-align:center;white-space:nowrap}
.m-frac>span:first-child{border-bottom:0.3mm solid currentColor;padding:0 0.8mm .9mm} .m-frac>span:last-child{padding:1.3mm 0 0}
sup,sub{font-size:.72em;line-height:0}
/* 선지: 명조 9.6pt, 2열 반반(길면 1열), 번호와 글자 사이 간격, 줄 6.8mm */
.opts{display:grid;gap:0;margin:0 0 3mm 3.5mm;font-family:'EQ','EQ2','Pretendard','Apple SD Gothic Neo','Malgun Gothic',serif;font-size:10pt;line-height:6.8mm} .opts.g2{grid-template-columns:1fr 1fr} .opts.g1{grid-template-columns:1fr}
.o{display:flex;gap:1.6mm;white-space:nowrap} .opts.g1 .o{white-space:normal} .m{color:var(--ink);font-weight:400;font-family:inherit}
.space{height:5mm}
.pas{border:.17mm solid #000;padding:1.2mm 2.4mm;margin:1.2mm 0 3.4mm;font-family:'EQ','EQ2','Pretendard','Apple SD Gothic Neo','Malgun Gothic',serif;font-size:9.5pt;line-height:5.8mm;white-space:pre-wrap;background:#fff}
/* [자료]·<보기> 상자: 칸 전체 너비, 가는 검은 선, 직각, 명조 9.1pt, 줄 5.8mm, <보기> 는 상자 안 맨 위 가운데, 줄바꿈 걸이 5.3mm */
.qbox{border:.17mm solid #000;border-radius:0;padding:1.2mm 2.4mm;margin:1.2mm 0 1.8mm;font-family:'EQ','EQ2','Pretendard','Apple SD Gothic Neo','Malgun Gothic',serif;font-size:9.5pt;line-height:5.8mm;white-space:pre-wrap;background:#fff;font-weight:400;break-inside:avoid} .qbox+.qbox{margin-top:0}
.qbl{display:none;white-space:nowrap} .qbox.bogi .qbl{display:block;text-align:center;font-weight:400;color:#111}
.bl{padding-left:5.3mm;text-indent:-5.3mm}
.fig{margin:1mm 0 2mm;text-align:center} .fig svg{max-width:70mm;max-height:50mm;height:auto;display:block;margin:0 auto}
.short{margin:2mm 0 4mm 1mm;font-size:10.5pt} .short .line{display:inline-block;width:70mm;border-bottom:1px solid var(--ink);vertical-align:-1mm}
.essay{margin:2mm 0 4mm;border:1px solid var(--line);border-radius:6px;padding:2mm 3mm} .essay i{display:block;height:7mm;border-bottom:1px dashed var(--line)} .essay i:last-child{border-bottom:none}
.badge{flex:0 0 auto;background:var(--ac);color:#fff;font-size:8pt;font-weight:800;border-radius:999px;padding:.6mm 2.5mm;margin-top:.6mm} .av{font-weight:800;flex:0 0 auto} .ex{white-space:pre-wrap;color:#3A3A3C}
.tbls{margin:0 0 4mm} .anst{border-collapse:collapse;margin:0 0 3mm;font-size:10.5pt} .anst th,.anst td{border:1px solid var(--line);padding:1.2mm 2.6mm;text-align:center;min-width:6mm} .anst th{background:#F5F5F7}
.kx{display:flex;gap:2mm;align-items:flex-start;margin:0 0 2.5mm;font-size:10pt}
.kx-txt{flex-direction:column;gap:1mm} .kx-txt .kh{display:flex;gap:2mm;align-items:center} .kx-txt .ex{padding-left:1mm} .exl{display:inline-block;color:var(--sub);font-size:8.5pt;font-weight:800;margin-right:1.5mm}
.ft{position:absolute;left:10mm;right:10mm;bottom:11.5mm;display:flex;justify-content:space-between;font-size:8.5pt;color:var(--sub)} .mono{font-family:ui-monospace,Consolas,monospace;letter-spacing:.06em}
.ft .pn{position:absolute;left:0;right:0;text-align:center;font-weight:700;font-size:9.1pt;color:#000}
${fixedSlot ? "/* 풀이 칸 고정: 문제마다 같은 높이의 풀이 자리(족보닷컴 문제지 식). 칸보다 큰 문제만 칸이 늘어남 */\n.col .q{min-height:70mm} .col .q+.q{margin-top:6mm}\n" : ""}@media screen{body{background:#EEE;padding:14mm 0 10mm} .page{background:#fff;margin:0 auto 10mm;box-shadow:0 2px 12px rgba(0,0,0,.12)} .bar{position:fixed;top:0;left:0;right:0;background:#1D1D1F;color:#fff;font-size:13px;padding:8px 14px;text-align:center;z-index:9} .bar button{margin-left:10px;font:inherit;padding:4px 12px;border-radius:999px;border:none;background:${ac};color:#fff;cursor:pointer}}
@media print{.bar{display:none}}`;
  const script = `
/* 사파리(아이폰·아이패드·맥)는 자기 여백·주소 줄을 넣고 종이가 Letter 일 때도 있어 쓸 수 있는 높이가 270mm 까지 줄어든다 → 한 장을 더 낮게 */
if(/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg\\/|OPR|Android/.test(navigator.userAgent)) document.documentElement.className+=" wk";
function paginate(){
  var hd=document.getElementById('hd').innerHTML, first=document.getElementById('first').innerHTML, keyFirst=document.getElementById('keyfirst').innerHTML, code=${JSON.stringify(code)}, noKey=${noKey ? "true" : "false"};
  var pagesEl=document.getElementById('pages');
  function newPage(n, cls, top){ var s=document.createElement('section'); s.className='page'+(cls?' '+cls:'')+(n===1&&!cls?' p1':''); s.innerHTML=hd+(n===1?top:'')+'<div class="cols"><div class="col"></div><div class="col"></div></div><footer class="ft"><span class="mono">'+code+'</span><span class="pn"></span></footer>'; pagesEl.appendChild(s); return s; }
  function fits(p){ return p.scrollHeight<=p.clientHeight+1; }
  /* 왼쪽 단부터 세로로 채우고, 안 들어가면 오른쪽 단, 그것도 차면 새 장 */
  function fill(pool, cls, top){
    var n=0, page=null, col=0;
    while(pool.length){
      if(!page){ page=newPage(++n, cls, top); col=0; }
      var cols=page.querySelectorAll('.col'); var it=pool.shift(); cols[col].appendChild(it);
      if(fits(page)) continue;
      cols[col].removeChild(it); pool.unshift(it);
      if(cols[col].children.length===0){ cols[col].appendChild(pool.shift()); if(!fits(page)){ page.className+=' tall'; page=null; continue; } }   /* 항목 하나가 단보다 크면 그 장만 길게 늘려(여러 쪽으로 이어짐) 잘리지 않게 하고, 늘어난 장에는 더 넣지 않는다 */
      if(col===0) col=1; else page=null;
    }
  }
  fill(Array.prototype.slice.call(document.querySelectorAll('#pool .q')), '', first);
  if(!noKey){
    fill(Array.prototype.slice.call(document.querySelectorAll('#kpool .kx')), 'key', keyFirst);
    if(!document.querySelector('.page.key')) newPage(1, 'key', keyFirst);
  }
  var all=document.querySelectorAll('.page'); all.forEach(function(p,i){ p.querySelector('.pn').textContent='- '+(i+1)+' / '+all.length+' -'; });
  document.getElementById('pool').remove(); document.getElementById('kpool').remove();
  setTimeout(function(){ window.print(); }, 300);
}
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(paginate);`;
  const doc = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title).replace(/@/g, "&#64;")}</title>@@KATEX@@<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"><style>${css}</style></head><body><div class="bar">인쇄 창에서 대상을 "PDF로 저장"으로 고르면 파일이 됩니다.<button onclick="window.print()">인쇄 / PDF 저장</button></div><template id="hd">${head}</template><template id="first">${first}</template><template id="keyfirst">${keyFirst}</template><div id="pool" hidden>${items.map(qHtml).join("")}</div><div id="kpool" hidden>${kxHtml}</div><div id="pages"></div><script>${script}</script></body></html>`;
  return doc.replace("@@EQFONT@@", () => EQ_FONT_CSS).replace("@@KATEX@@", doc.indexOf('class="katex') >= 0 ? `<link rel="stylesheet" href="${KATEX_URL}katex.min.css">` : "");   // 수식(KaTeX)이 있으면 그 글꼴·모양
}
function PrintModal({ src, onClose, flash }) {
  const [nameLine, setNameLine] = useState(true);
  const slotKey = LS_PREFIX + "printslot:" + String(src.id || src.code || "");   // 시험지마다 기억(이 기기)
  const [slot, setSlot] = useState(() => { try { const v = src.id || src.code ? localStorage.getItem(slotKey) : ""; if (v === "fix" || v === "flex") return v; } catch (e) {} return printSlotDefault(src.subject); });
  const pickSlot = (v) => { setSlot(v); try { if (src.id || src.code) localStorage.setItem(slotKey, v); } catch (e) {} };
  const n = (src.questions || []).length;
  const level = LEVELS.indexOf(src.level) >= 0 ? src.level : "기본";
  const go = () => {
    const w = window.open("", "_blank");
    if (!w) return flash("팝업이 막혀 있습니다. 이 사이트의 팝업을 허용한 뒤 다시 눌러 주세요.");
    const write = () => { try { w.document.open(); w.document.write(buildPrintHtml(src, { nameLine, noKey: !!src.noKey, slot })); w.document.close(); } catch (e) {} };
    if (hasTex(JSON.stringify(src.questions || []))) {   // 수식이 있으면 KaTeX 를 받은 뒤 그림(처음 인쇄에서 $x^2$ 글자 그대로 나오던 것, 2026-12-12 교차 검토). 창은 클릭 때 바로 열어야 팝업이 안 막힘
      try { w.document.write('<p style="font:16px sans-serif;padding:24px">수식을 준비하는 중…</p>'); } catch (e) {}
      katexReady(4000).then(write);
    } else write();
    onClose();
  };
  const lab = (t) => <div style={{ fontSize: 13.5, color: C.sub, margin: "12px 0 6px" }}>{t}</div>;
  return (
    <Modal title="인쇄 · PDF 저장" onClose={onClose}>
      <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6, margin: 0 }}>A4 2단 시험지로 만듭니다{src.noKey ? ". 정답표·해설은 넣지 않아요" : ". 정답표와 해설은 뒤쪽에 들어가요"}. 인쇄 창에서 <b>PDF로 저장</b>을 고르면 파일로 받을 수 있어요.</p>
      <p style={{ fontSize: 13.5, margin: "10px 0 0", display: "flex", alignItems: "center", gap: 8 }}>양식 색 <span style={{ display: "inline-block", width: 14, height: 14, borderRadius: 4, background: LEVEL_COLOR[level] }} /> <b>{level}</b> <span style={{ color: C.sub }}>— 편집 화면 "응시 조건"의 난이도로 바뀝니다 (기초 초록 · 기본 파랑 · 발전 노랑 · 심화 빨강)</span></p>
      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        <CheckRow on={nameLine} onToggle={() => setNameLine((v) => !v)}><Check on={nameLine} size={20} /><span style={{ fontSize: 14.5 }}>첫 장에 이름·날짜·점수 칸</span></CheckRow>
      </div>
      <div style={{ fontSize: 13.5, color: C.sub, margin: "14px 0 6px" }}>풀이 칸</div>
      <Seg value={slot} onChange={pickSlot} items={[["fix", "넉넉하게 (문제마다 같은 크기)"], ["flex", "내용만큼"]]} />
      <p style={{ fontSize: 12.5, color: C.sub, margin: "6px 0 0", lineHeight: 1.5 }}>{slot === "fix" ? "문제 아래에 풀이를 쓸 자리가 넉넉하게 남아요. 쪽 수가 늘 수 있어요." : "문제 내용만큼만 차지해서 쪽 수가 줄어요."} 처음에는 수학이 "넉넉하게", 그 밖의 과목이 "내용만큼"이에요.</p>
      <p style={{ fontSize: 13.5, color: C.sub, margin: "12px 0 0" }}>문제 {n}개{n === 0 ? " — 문제가 없습니다" : ""}</p>
      <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
        <Btn onClick={go} disabled={n === 0}>인쇄 창 열기</Btn>
        <Btn kind="ghost" onClick={onClose}>닫기</Btn>
      </div>
    </Modal>
  );
}

function Seg({ value, onChange, items }) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {items.map(([v, label]) => {
        const on = Array.isArray(value) ? value.includes(v) : value === v;   // 배열이면 복수 선택
        return (
          <button
            key={v}
            className="em-btn"
            onClick={() => onChange(v)}
            aria-pressed={on}
            style={{ fontFamily: FONT, fontSize: 14, fontWeight: 600, padding: "7px 12px", borderRadius: 999, border: `1px solid ${on ? C.accent : C.line}`, background: on ? C.accentSoft : C.field, color: on ? C.accent : C.sub, cursor: "pointer" }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/* 파일 미리 보기용 Blob URL: 파일 목록이 바뀔 때만 만들고, 바뀌면 이전 URL 을 해제한다(메모리 누수 방지) */
function useObjectUrls(files) {
  const urls = useMemo(() => (files || []).map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) {} }), [urls]);
  return urls;
}
/* ── 자료 파일 → 글자·쪽 사진 (AI 문제 만들기) ─────────
   PDF: 글자층 + 쪽마다 JPEG(고급 방식이 사진으로 읽음) / 워드(docx)·한글(hwpx)·파워포인트(pptx): 압축 안 XML 의 글자 / txt·md·csv: 그대로.
   옛 이진 형식(hwp·doc·ppt)은 브라우저에서 못 읽어 PDF 로 저장해 달라고 안내. 라이브러리(pdf.js·JSZip)는 그 파일을 고를 때만 불러온다 */
// pdf.js 4.x 는 ES 모듈뿐이라 type=module 로 불러온다(4.10.38 legacy = 옛 아이패드·사파리용 빌드, 실행하면 window.pdfjsLib 를 만든다). 3.11.174 는 CVE-2024-4367(12-11 올림)
const LIB_PDF = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs";
const LIB_PDF_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs";
const LIB_ZIP = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
const libLoading = {};
function loadLib(src, globalName, module) {
  if (window[globalName]) return Promise.resolve(window[globalName]);
  if (!libLoading[src]) libLoading[src] = new Promise((res, rej) => {
    const el = document.createElement("script");
    el.src = src; el.async = true; el.crossOrigin = "anonymous"; if (module) el.type = "module";
    el.onload = () => (window[globalName] ? res(window[globalName]) : rej(new Error("lib")));
    el.onerror = () => { delete libLoading[src]; rej(new Error("lib")); };   // 다음에 다시 시도할 수 있게
    document.head.appendChild(el);
  });
  return libLoading[src];
}
const fileExt = (f) => (/\.([a-z0-9]+)$/i.exec(f.name || "") || [, ""])[1].toLowerCase();
const MAT_ACCEPT = "image/*,.pdf,.docx,.pptx,.hwpx,.txt,.md,.csv,.hwp,.doc,.ppt";
const PDF_MAX_PAGES = 80, MAT_FILE_MAX = 40 * 1024 * 1024;
/* 사진·스캔 PDF 글자 저장(2026-12-12): 서버 AI 가 한 번 글자로 옮기면 계정에 내용 해시로 저장 → 같은 파일은 바로 꺼내 씀. 방식을 바꾸면 MAT_VER 를 올림 */
const MAT_VER = "ai1", OCR_PAGES = 10;
async function fileSha(file) {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}   // 휴대폰에서 탭이 죽지 않게 파일 크기·쪽 수 상한
/* XML 문서에서 단락(pTag)마다 글자(tTag)를 이어 붙인다 — 네임스페이스 접두사가 붙은 이름 그대로 찾는다 */
function xmlParagraphs(xml, pTag, tTag) {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  return Array.from(doc.getElementsByTagName(pTag)).map((p) => Array.from(p.getElementsByTagName(tTag)).map((t) => t.textContent).join("")).filter((x) => x.trim()).join("\n");
}
async function zipTexts(file, re, pTag, tTag) {
  const JSZip = await loadLib(LIB_ZIP, "JSZip");
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const names = Object.keys(zip.files).filter((n) => re.test(n)).sort((a, b) => (parseInt((/(\d+)\.xml$/.exec(a) || [, 0])[1], 10) - parseInt((/(\d+)\.xml$/.exec(b) || [, 0])[1], 10)));
  const parts = [];
  for (const n of names) parts.push(xmlParagraphs(await zip.file(n).async("string"), pTag, tTag));
  return parts.filter(Boolean).join("\n\n");
}
/* PDF: 글자는 전체 쪽(최대 80쪽), 쪽 사진은 maxImages 장까지(긴 변 1600px). 글자가 없는 스캔 PDF 는 글자 읽기용으로 OCR_PAGES 쪽까지 그림 */
async function readPdf(file, maxImages) {
  const lib = await loadLib(LIB_PDF, "pdfjsLib", true);
  lib.GlobalWorkerOptions.workerSrc = LIB_PDF_WORKER;
  // 글꼴을 안 넣은 한글 PDF 는 cMap·기본 글꼴이 있어야 글자를 뽑고 그림(없으면 빈 값·빈 쪽, 2026-12-15 재현). 일꾼 안에서 받으므로 절대 주소
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, cMapUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/", cMapPacked: true, standardFontDataUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/" }).promise;   // 글꼴 경로를 eval 로 만들지 않음(CVE-2024-4367: 조작된 PDF 로 이 출처에서 스크립트 실행 → 로그인 토큰 탈취, 12-11)
  try {
    const n = Math.min(doc.numPages, PDF_MAX_PAGES), texts = [], images = [];
    for (let i = 1; i <= n; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      texts.push(tc.items.map((it) => it.str + (it.hasEOL ? "\n" : "")).join(""));
      page.cleanup();
    }
    const text = texts.join("\n").replace(/[ \t]+\n/g, "\n").trim();
    const want = Math.min(n, Math.max(maxImages, text.length < 20 ? OCR_PAGES : 0));
    for (let i = 1; i <= want; i++) {
      const page = await doc.getPage(i);
      {
        const v1 = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: Math.min(3, 1600 / Math.max(v1.width, v1.height)) });
        const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
        c.width = c.height = 0;   // 휴대폰 메모리: 쪽마다 캔버스를 바로 비운다
        if (blob) images.push(new File([blob], `${file.name.replace(/\.pdf$/i, "")}-${i}쪽.jpg`, { type: "image/jpeg" }));
      }
      page.cleanup();
    }
    return { text, images, pages: doc.numPages };
  } finally {
    doc.destroy();
  }
}
/* 파일 하나 → { text, images, info, warn } */
async function readMaterialFile(file, maxImages) {
  const ext = fileExt(file), type = file.type || "";
  if (type.startsWith("image/")) return { text: "", images: [file], info: "사진", ocr: true };
  if (file.size > MAT_FILE_MAX) return { text: "", images: [], info: "너무 큼", warn: `파일이 40MB를 넘어요. 필요한 쪽만 나눠서 올려 주세요.` };
  const empty = "읽을 글자가 없어요(그림만 있거나 암호가 걸린 파일일 수 있어요).";
  if (ext === "pdf" || type === "application/pdf") {
    const r = await readPdf(file, maxImages);
    const info = `${r.pages}쪽 · 글자 ${r.text.length.toLocaleString()}자${r.images.length ? ` · 쪽 사진 ${r.images.length}장` : ""}`;
    const warn = [r.text.length < 20 ? "글자가 없는 스캔 PDF예요. 기본 방식은 글자만 읽으니 고급 방식(쪽 사진)을 쓰세요." : "", r.pages > PDF_MAX_PAGES ? `앞 ${PDF_MAX_PAGES}쪽까지만 읽었어요.` : ""].filter(Boolean).join(" ");
    return { text: r.text, images: r.images, info, warn, pages: r.pages, ocr: r.text.length < 20 && r.images.length > 0 };
  }
  const zipped = { docx: [/^word\/document\.xml$/, "w:p", "w:t", "워드"], pptx: [/^ppt\/slides\/slide\d+\.xml$/, "a:p", "a:t", "파워포인트"], hwpx: [/^Contents\/section\d+\.xml$/, "hp:p", "hp:t", "한글(hwpx)"] }[ext];
  if (zipped) {
    const text = await zipTexts(file, zipped[0], zipped[1], zipped[2]);
    return { text, images: [], info: `${zipped[3]} · 글자 ${text.length.toLocaleString()}자`, warn: text ? "" : empty };
  }
  if (["txt", "md", "csv"].includes(ext) || type.startsWith("text/")) { const text = (await file.text()).trim(); return { text, images: [], info: `텍스트 · 글자 ${text.length.toLocaleString()}자`, warn: text ? "" : empty }; }
  if (["hwp", "doc", "ppt"].includes(ext)) return { text: "", images: [], info: "읽을 수 없음", warn: `옛 ${ext.toUpperCase()} 형식은 브라우저에서 못 읽어요. 그 프로그램에서 PDF로 저장한 뒤 올려 주세요.` };
  return { text: "", images: [], info: "읽을 수 없음", warn: "지원하지 않는 형식이에요(사진·PDF·docx·pptx·hwpx·txt)." };
}
/* 서버가 준 HTML(리포트·오답노트)은 새 창 문서에 직접 쓰지 않는다: 우리가 만든 껍데기(맨 앞에 스크립트 금지 CSP) 안의 sandbox iframe 에 담는다.
   (예전처럼 <head> 뒤에 CSP 를 끼우면 <header>·주석 속 <head>·head 앞 script 에서 무효였음.) 원래 HTML 안 스크립트는 예전에도 막혀 있어 기능이 기대지 않음.
   allow-same-origin 은 바깥에서 iframe 만 인쇄(여러 쪽)하려고 — allow-scripts 와 같이 쓰면 안 됨(스크립트가 이 사이트 토큰을 읽게 됨) */
/* print=true 면 열고 바로 인쇄 창(PDF 로 저장도 여기서) */
function openHtmlWindow(html, flash, print) {
  const w = window.open("", "_blank");
  if (!w) { flash && flash("팝업이 막혀 있습니다. 이 사이트의 팝업을 허용한 뒤 다시 눌러 주세요."); return; }
  const h = String(html || "");
  w.document.write(`<!doctype html><html lang="ko"><head><meta http-equiv="Content-Security-Policy" content="script-src 'none'"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>보기</title><style>html,body{margin:0;height:100%;background:#fff}iframe{display:block;border:0;width:100%;height:100%}</style></head><body><iframe sandbox="allow-same-origin allow-popups allow-modals"></iframe></body></html>`);
  w.document.close();
  try { const t = new DOMParser().parseFromString(h, "text/html").title; if (t) w.document.title = t; } catch (e) {}   // DOMParser 는 스크립트를 실행하지 않음. PDF 파일 이름이 원래 제목으로
  const fr = w.document.querySelector("iframe");
  if (print) fr.addEventListener("load", () => setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { try { w.print(); } catch (e2) {} } }, 600), { once: true });   // 글꼴·그림이 그려질 시간
  fr.srcdoc = h;   // 속성으로 넣어 따옴표 이스케이프 걱정 없이
}

/* ── AI 문제 생성 모달 ───────────────────────── */
function GenerateModal({ onClose, onAdd, initScope, initFiles, genAvail, subject, onQueue, manual, initWeak, onPrepare, level }) {
  const me = (authGet() || {}).user;
  const lim = genLimitsOf(me);   // 기본 사진 10장·문제 50개, 확장 생성 권한이면 30장·100개
  const server = remote().kind === "server";
  const [mode, setModeRaw] = useState(genAvail ? "fast" : "pro");   // fast = Gemini 즉시, pro = Claude 워커(고급)
  const modeTouched = useRef(false);
  const setMode = (v) => { modeTouched.current = true; setModeRaw(v); };
  useEffect(() => { if (genAvail && !modeTouched.current) setModeRaw("fast"); }, [genAvail]);   // ping 이 늦게 와도 사용자가 고르기 전이면 기본(빠른) 방식으로
  const [photos, setPhotos] = useState([]);   // 고급: 사진으로 만들기(사진 + PDF 쪽 사진)
  const [files, setFiles] = useState([]);     // 올린 자료 파일 목록 { name, info, warn }
  const [reading, setReading] = useState("");  // 파일 읽는 중 표시
  const MAT_MAX = 20000;
  /* 자료 파일 넣기: 글자는 '자료'에 이어 붙이고(이름 머리표), 사진·PDF 쪽은 사진 목록으로.
     읽는 동안 사용자가 고친 '자료'를 덮어쓰지 않도록 함수형으로 덧붙이고, 파일마다 넣은 글자·사진을 기억해 빼기 버튼이 함께 지운다 */
  const addFiles = async (fs, opt) => {   // opt.noOcr: 스캐너 '그대로 옮기기'로 온 사진 — 고급이 사진을 그대로 읽으니 글자 읽기 몫을 쓰지 않음(2026-12-14)
    let room = lim.photos - photos.length, cut = false, estLen = material.length;   // estLen: 한도 넘김 알림용 어림값(실제 자르기는 setMaterial 안에서)
    for (let i = 0; i < fs.length; i++) {
      const f = fs[i];
      setReading(`파일 읽는 중 ${i + 1}/${fs.length} · ${f.name}`);
      let r;
      try { r = await readMaterialFile(f, Math.max(0, room)); }
      catch (e) {
        const pw = e && /Password/i.test(e.name || "");
        r = { text: "", images: [], info: "읽기 실패", warn: pw ? "암호가 걸린 PDF예요. 암호를 푼 뒤 올려 주세요." : "파일을 읽지 못했어요. 깨진 파일이거나 인터넷 연결 문제일 수 있어요. PDF로 바꿔 다시 올려 보세요." };
      }
      const imgs = r.images.slice(0, Math.max(0, room));
      if (r.images.length > imgs.length && !(r.ocr && !(f.type || "").startsWith("image/"))) cut = true;   // 스캔 PDF 의 글자 읽기용 쪽은 사진 한도와 따로
      room -= imgs.length;
      // 사진·스캔 PDF: 계정에 저장된 글자가 있으면 꺼내고, 없으면 서버 AI 로 읽어 저장(서버 방식에서만)
      let ocr = null;
      if (r.ocr && server && estLen < MAT_MAX - 50 && !(opt && opt.noOcr)) {   // 자료 칸이 이미 차 있으면 읽어도 못 넣으니 몫을 안 씀(교차 검토)
        ocr = { sha: "", from: "", pages: r.images.slice(0, OCR_PAGES) };
        try { ocr.sha = await fileSha(f); } catch (e) { ocr.sha = ""; }
        const got = ocr.sha ? await remote().matGet([ocr.sha], MAT_VER).catch(() => null) : null;
        const hit = got && got.ok && Array.isArray(got.items) ? got.items.find((x) => x.sha === ocr.sha) : null;
        if (hit && hit.text) { ocr.text = hit.text; ocr.from = "saved"; }
        else Object.assign(ocr, await ocrRead(f.name, ocr.pages, ocr.sha, r.info, (r.pages || 0) > OCR_PAGES));
        if (ocr.text) { r.info += ocr.from === "saved" ? " · 저장해 둔 글자" : " · AI 가 읽은 글자"; r.warn = ""; }   // 읽었으면 '글자가 없는 스캔 PDF' 안내는 지움
        if (ocr.warn) r.warn = ocr.warn;
      }
      const text = r.text || (ocr && ocr.text) || "";
      let block = text ? `【${f.name}】\n${text}` : "";
      if (block) {
        const sep = estLen ? 2 : 0, avail = MAT_MAX - estLen - sep;   // 한도를 넘는 부분은 미리 잘라, 넣은 글자 = 기억하는 글자
        if (block.length > avail) { cut = true; block = avail > 0 ? block.slice(0, avail) : ""; }
        if (block) { estLen += block.length + sep; const add = block; setMaterial((m) => (m + (m ? "\n\n" : "") + add).slice(0, MAT_MAX)); }
      }
      if (imgs.length) setPhotos((p) => [...p, ...imgs]);
      const id = uid();
      setFiles((x) => [...x, { id, name: f.name, info: r.info, warn: r.warn || "", block, imgs, bad: !block && !imgs.length, ocr: ocr && ocr.sha && ocr.text ? { sha: ocr.sha, pages: ocr.pages, more: (r.pages || 0) > OCR_PAGES, info0: r.info.replace(/ · (저장해 둔|AI 가 읽은) 글자$/, "") } : null }]);
    }
    setReading("");
    setErr(cut ? `한도를 넘는 부분은 뺐어요(사진·쪽 ${lim.photos}장, 자료 글자 ${MAT_MAX.toLocaleString()}자까지).` : "");
  };
  /* 사진·쪽 → 서버 AI 글자 읽기(쪽마다 하루 몫 1). 모든 쪽을 읽었을 때만 계정에 저장(일부만 읽은 글자가 굳지 않게) */
  const ocrRead = async (name, pages, sha, info, more) => {   // more = 파일에 OCR_PAGES 보다 쪽이 더 있음(일부만 읽음 → 저장 안 함)
    const out = [];
    let warn = "";
    for (let k = 0; k < pages.length; k++) {
      setReading(`글자 읽는 중 ${k + 1}/${pages.length} · ${name}`);
      let b64 = "";
      try { b64 = await shrinkImage(pages[k]); if (b64.length > 880000) b64 = await shrinkImage(pages[k], 1200); } catch (e) { b64 = ""; }   // 서버 상한 90만 자
      const r = b64 ? await remote().matOcr(b64).catch(() => null) : null;
      if (r && r.ok) { if (r.text.trim()) out.push(pages.length > 1 ? `[${k + 1}쪽]\n${r.text.trim()}` : r.text.trim()); continue; }
      warn = r && r.error === "ai_user_limit" ? "오늘 사진 글자 읽기 횟수를 다 써서 일부만 읽었어요." : r && (r.error === "ai_off" || r.error === "ai_limit") ? "지금은 사진 글자 읽기를 쓸 수 없어 일부만 읽었어요." : "글자를 못 읽은 쪽이 있어요.";
      if (!out.length) warn = warn.replace(" 일부만 읽었어요.", " 사진은 고급 방식에서 그대로 읽어요.").replace("글자를 못 읽은 쪽이 있어요.", "글자를 읽지 못했어요. 사진은 고급 방식에서 그대로 읽어요.");
      break;
    }
    const all = out.join("\n\n"), text = all.slice(0, MAT_MAX);
    if (!warn && text && more) warn = `앞 ${OCR_PAGES}쪽만 글자를 읽었어요.`;
    if (!warn && text && all.length > MAT_MAX) warn = `글자가 많아 앞 ${MAT_MAX.toLocaleString()}자만 넣었어요.`;
    if (text && !warn && sha) remote().matPut({ sha, ver: MAT_VER, name, info, text }).catch(() => {});
    return { text, from: text ? "ai" : "", warn };
  };
  /* 저장해 둔 글자가 틀렸을 때: 다시 읽어 '자료'의 그 부분을 바꾼다(다 읽으면 matPut 이 저장본을 덮어씀, 실패하면 옛 저장본 그대로) */
  const reread = async (f) => {
    if (!f.ocr || reading) return;
    const o = await ocrRead(f.name, f.ocr.pages, f.ocr.sha, f.ocr.info0, f.ocr.more);
    setReading("");
    if (!o.text) { setFiles((x) => x.map((y) => (y.id === f.id ? { ...y, warn: o.warn || "글자를 읽지 못했어요." } : y))); return; }
    let block = `【${f.name}】\n${o.text}`;
    // 그 파일 블록 자리(뒤에서부터 찾음: 사용자가 앞에 붙인 사본보다 파일이 넣은 블록이 뒤)에 넣고, 넘치면 새 블록 쪽을 잘라 다른 글은 안 건드림(기억 없는 Opus)
    setMaterial((m) => {
      const at = f.block ? m.lastIndexOf(f.block) : -1, rest = at >= 0 ? m.length - f.block.length : m.length + (m ? 2 : 0);
      const b = block.slice(0, Math.max(0, MAT_MAX - rest));
      if (!b) return m;
      return at >= 0 ? m.slice(0, at) + b + m.slice(at + f.block.length) : m + (m ? "\n\n" : "") + b;
    });
    setFiles((x) => x.map((y) => (y.id === f.id ? { ...y, block, info: f.ocr.info0 + " · AI 가 읽은 글자", warn: o.warn || "" } : y)));
  };
  /* 스캐너에서 보낸 사진·글자: 처음 열 때 한 번 파일 칸에 넣는다. 글자 없이 사진만이면 사진을 읽는 고급 방식으로 */
  useEffect(() => {
    if (!initFiles) return;
    const fs = [...(initFiles.files || [])];
    if (initFiles.text) fs.push(new File([initFiles.text], "스캐너에서_뽑은_글자.txt", { type: "text/plain" }));
    if ((initFiles.copy || !initFiles.text) && fs.length && server) setMode("pro");
    if (fs.length) addFiles(fs, { noOcr: !!initFiles.copy });
  }, []);
  const removeFile = (f) => {
    if (f.block) setMaterial((m) => m.replace("\n\n" + f.block, "").replace(f.block, "").trim());
    if (f.imgs.length) setPhotos((p) => p.filter((x) => !f.imgs.includes(x)));
    setFiles((x) => x.filter((y) => y.id !== f.id));
  };
  /* 범위를 비우고 파일만 올렸으면 파일 이름으로 범위를 채운다(서버는 범위가 꼭 있어야 함).
     기본(Gemini) 방식은 글자만 읽으므로 뽑은 글자('자료')가 있어야만, 고급은 사진도 근거가 된다 */
  const scopeOrFiles = () => {
    if (scope.trim()) return scope.trim();
    const ok = files.filter((f) => (f.block && material.includes(f.block)) || (mode === "pro" && f.imgs.some((x) => photos.includes(x))));
    if (!ok.length) return "";
    const base = ok[0].name.replace(/\.[^.]+$/, "");
    return `${base}${ok.length > 1 ? ` 외 ${ok.length - 1}개` : ""} 자료의 내용`.slice(0, 200);
  };
  const [explainLen, setExplainLen] = useState("normal");
  const [tbs, setTbs] = useState([]);          // 학교 교과서 목록
  const [tbSel, setTbSel] = useState("auto");   // auto | 번호 | none
  const sc = schoolGet();
  useEffect(() => { if (!server) return; let alive = true; remote().textbookGet(sc.school, sc.year).then((r) => { if (alive && r.ok) setTbs(r.items || []); }); return () => { alive = false; }; }, []);
  const [prog, setProg] = useState("");
  const [scope, setScope] = useState(initScope || "");
  const [material, setMaterial] = useState("");
  const [count, setCount] = useState(10);
  const [countStr, setCountStr] = useState("10");   // 직접 입력 중 문자열(비워도 바로 1 로 바뀌지 않게)
  const [custom, setCustom] = useState(false);
  const [difficulty, setDifficulty] = useState(() => (LEVELS.indexOf(level) >= 0 ? level : "기본"));   // 시험지 난이도로 시작
  const [kinds, setKinds] = useState(["single"]);   // 유형 복수 선택(최소 1개). 문제 수는 유형마다 고르게 나눈다
  const kind = kinds[0];
  const KIND_ORDER = ["single", "multi", "tf", "real", "short", "essay"];
  const toggleKind = (v) => setKinds((ks) => (ks.includes(v) ? (ks.length > 1 ? ks.filter((x) => x !== v) : ks) : KIND_ORDER.filter((x) => x === v || ks.includes(x))));
  /* 문제 수를 유형마다 나눔: 10개·3유형 → 4·3·3 */
  const kindPlan = (n) => kinds.map((k, i) => ({ kind: k, count: Math.floor(n / kinds.length) + (i < n % kinds.length ? 1 : 0) })).filter((x) => x.count > 0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [aiLeft, setAiLeft] = useState(null);   // 오늘 남은 AI 횟수 { gen, job, photo } (관리자는 값이 null → 표시 안 함)
  useEffect(() => { if (remote().kind !== "server") return; remote().aiUsage().then((u) => { if (u && u.ok) setAiLeft(Object.fromEntries(u.items.map((x) => [x.f, x.left]))); }).catch(() => {}); }, []);
  /* 내 분석 리포트 반영(2026-12-05): 내 기록의 약점(weakPoints — 분석 리포트 '추천 학습'과 같은 계산) 중 과목·범위와 겹치는 것을 보여 주고, 켠 것만 출제에 넘긴다 */
  const [weakOn, setWeakOn] = useState(!!initWeak && server);
  /* 그대로 옮기기(2026-12-14): 사진 속 인쇄된 문제를 새로 만들지 않고 문구·보기 순서 그대로 시험지로(고급 사진 방식만). 스캐너 '문제 그대로 옮기기'로 오면 켜진 채 */
  const [copyOn, setCopyOn] = useState(!!(initFiles && initFiles.copy));
  const copy = copyOn && mode === "pro" && photos.length > 0;
  const [weakSrc, setWeakSrc] = useState(null);   // studentResults 응답(한 번만 받음) | "err"
  const [weakOff, setWeakOff] = useState({});
  useEffect(() => {
    if (!weakOn || weakSrc || !server || !me) return;
    let alive = true;
    remote().studentResults(me.id).then((r) => { if (alive) setWeakSrc(r && r.ok ? r : "err"); }).catch(() => { if (alive) setWeakSrc("err"); });
    return () => { alive = false; };
  }, [weakOn]);

  const sugIdx = pickTextbook(tbs, subject || scope, sc.grade);
  const tbIdx = tbSel === "auto" ? sugIdx : tbSel === "none" ? -1 : Number(tbSel);
  const textbook = tbIdx >= 0 && tbs[tbIdx] ? tbLabel(tbs[tbIdx]) : "";
  const tbSubj = !String(subject || "").trim() && tbIdx >= 0 && tbs[tbIdx] ? String(tbs[tbIdx].subject || "").trim().slice(0, 40) : "";   // 과목 칸이 비었고 교과서가 정해지면 그 과목으로(2026-12-12)
  const weakList = useMemo(() => (weakOn && weakSrc && weakSrc !== "err" ? weakPoints(repView(weakSrc), { subject: subject || "", scope: scope.trim() }) : []), [weakOn, weakSrc, subject, scope]);
  const weakPick = weakOn ? weakList.filter((x) => !ownGet(weakOff, x.k)).map((x) => x.k) : [];
  const run = async () => {
    if (busy || reading || (!scopeOrFiles() && !(mode === "pro" && photos.length))) return;
    setBusy(true);
    setErr("");
    if (mode === "pro") {
      const type = photos.length ? "photo" : "gen";
      /* 발주한 시험지에 문항이 들어가도록 먼저 저장(제목이 비면 범위로 임시 제목) → 서버 발주에 시험지 id */
      let examId = "";
      if (onPrepare) {
        setProg("시험지 저장하는 중…");
        examId = await onPrepare(scopeOrFiles(), photos.length > 0, tbSubj);
        if (!examId) { setBusy(false); setProg(""); setErr("시험지를 먼저 저장하지 못했어요. 잠시 후 다시 해 주세요."); return; }
        setProg("");
      }
      const rq = await remote().jobCreate({ scope: scopeOrFiles(), material: material.trim(), count: copy ? Math.min(lim.count, 60) : count, difficulty, kind, ...(copy ? {} : { kinds }), subject: subject || tbSubj, textbook, explainLen, ...(examId ? { examId } : {}), ...(weakPick.length && !copy ? { weak: weakPick } : {}), ...(copy ? { copy: true } : {}) }, type, photos.length);
      if (!rq.ok) { setBusy(false); setErr(errMsg(rq)); return; }
      if (rq.left != null) setAiLeft((x) => ({ ...(x || {}), job: rq.left }));
      /* 사진 업로드가 중간에 실패하면 만들어 둔 작업을 취소해 uploading 상태로 남지 않게 한다(3개 한도 소진 방지) */
      const fail = (msg) => { setBusy(false); setProg(""); setErr(msg); remote().jobCancel(rq.job.id).catch(() => {}); };
      if (type === "photo") {
        for (let i = 0; i < photos.length; i++) {
          setProg(`사진 올리는 중 ${i + 1}/${photos.length}`);
          let b64 = "";
          try { b64 = await shrinkImage(photos[i]); } catch (e) { b64 = ""; }
          if (!b64) return fail("사진을 읽지 못했습니다. 다른 사진으로 해 보세요.");
          const up = await remote().jobPhoto(rq.job.id, `p${i + 1}.jpg`, "image/jpeg", b64);
          if (!up.ok) return fail(errMsg(up, { too_big: "사진이 너무 큽니다(9MB 이하)." }));
          setAiLeft((x) => (x && x.photo != null ? { ...x, photo: Math.max(0, x.photo - 1) } : x));
        }
        const rd = await remote().jobReady(rq.job.id);
        if (!rd.ok) return fail(errMsg(rd));
      }
      setBusy(false); setProg("");
      onQueue && onQueue(rq.job);
      return;
    }
    const plan = kindPlan(count);
    const r = await genByPlan(plan);
    if (!alive.current) return;   // 만드는 중에 창을 닫았으면 늦게 온 결과는 버린다
    setBusy(false); setProg("");
    if (r.remaining != null) setAiLeft((x) => ({ ...(x || {}), gen: r.remaining }));
    if (!r.ok) {
      setErr(errMsg(r));
      return;
    }
    if (!r.questions.length) {
      setErr("만들어진 문제가 없습니다. 범위를 조금 더 구체적으로 적어 보세요.");
      return;
    }
    /* 고르는 창 없이 전부 바로 넣는다(2026-12-05). 정답 검사에서 빠진 수 = 만든 유형에서 모자란 수(아예 못 만든 유형은 따로 알림) */
    const failedKinds = (r.failed || "").split(", ").filter(Boolean);
    const dropped = (r.plan || []).filter((p) => !failedKinds.includes(KIND_KO[p.kind] || p.kind)).reduce((n, p) => n + Math.max(0, p.count - p.got), 0);
    onAdd(r.questions, r.title, { dropped, failed: r.failed || "", subject: tbSubj, level: difficulty });
  };
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const STOP_ERR = ["gen_user_limit", "gen_limit", "gen_quota", "ai_full", "bad_token", "gen_off", "forbidden"];   // 다음 유형도 같은 오류가 날 것: 한도를 헛되이 쓰지 않게 멈춤
  const KIND_KO = { single: "객관식", multi: "복수 정답", tf: "참·거짓", real: "실전형", short: "주관식", essay: "서술형" };
  /* 빠른 생성: 서버 한 번의 응답 한도(약 100초) 때문에 유형마다 따로 요청하고 합친다. plan = [{kind, count}] → 유형별로 받은 수(got)를 기억
     버튼 한 번 = AI 1회: 첫 요청에 전체 문항 수(planTotal)를 보내 받은 ticket 을 다음 유형 요청에 붙인다(서버가 다시 세지 않음) */
  const genByPlan = async (plan) => {
    const all = [], done = [], bad = []; let title = "", remaining, quality = null, lastErr = null, ticket = "";
    const planTotal = plan.reduce((s, p) => s + p.count, 0);
    for (let i = 0; i < plan.length; i++) {
      const p = plan[i];
      if (!alive.current || (lastErr && STOP_ERR.includes(lastErr.error))) { bad.push(KIND_KO[p.kind] || p.kind); done.push({ ...p, got: 0 }); continue; }
      if (plan.length > 1) setProg(`${KIND_KO[p.kind] || p.kind} ${p.count}문항 만드는 중… (${i + 1}/${plan.length})`);
      const r = await remote().generate({ scope: scopeOrFiles(), material: material.trim(), count: p.count, difficulty, kind: p.kind, textbook, explainLen, subject: subject || tbSubj, ...(weakPick.length ? { weak: weakPick } : {}), ...(ticket ? { ticket } : plan.length > 1 ? { planTotal } : {}) });
      if (r.ticket) ticket = r.ticket;   // 실패해도 서버가 센 경우 ticket 을 줌 → 다음 유형은 다시 세지 않음
      if (!r.ok) { lastErr = r; bad.push(KIND_KO[p.kind] || p.kind); done.push({ ...p, got: 0 }); continue; }
      const qs = (r.questions || []).map((q) => normalizeQuestion(q, 0)).filter((q) => q.text && (q.type === "essay" ? true : q.type === "short" ? !!q.answerText : q.options && q.answers.length));
      all.push(...qs); done.push({ ...p, got: qs.length });
      title = title || asStr(r.title); if (r.remaining != null) remaining = r.remaining;
      const qa = r.quality;
      if (qa) quality = !quality ? { ...qa } : { ...quality, verified: quality.verified === false || qa.verified === false ? false : qa.verified, verifyLevel: quality.verifyLevel === "weak" || qa.verifyLevel === "weak" ? "weak" : qa.verifyLevel,
        dropped: Object.entries(qa.dropped || {}).reduce((m, [k, n]) => ({ ...m, [k]: (m[k] || 0) + n }), { ...(quality.dropped || {}) }) };
    }
    if (!all.length && lastErr) return lastErr;
    return { ok: true, questions: all, title, remaining, quality, plan: done, failed: bad.join(", ") };
  };
  const label = (t) => <div style={{ fontSize: 13.5, color: C.sub, margin: "14px 0 6px" }}>{t}</div>;
  const photoUrls = useObjectUrls(photos);

  return (
    <Modal title="AI로 문제 만들기" onClose={onClose} wide closeOnBackdrop={!busy}>
      <>
          {label("방식")}
          <Seg value={mode} onChange={setMode} items={[["fast", "기본 · 바로"], ["pro", "고급 · 10분 안에"]]} />
          <p style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.6, margin: "8px 0 12px" }}>
            {mode === "pro"
              ? "Claude가 만들고 다른 AI가 정답을 다시 풀어 맞는 문항만 남겨요. 보통 10분 안에 끝나고, 그동안 이 시험지 편집은 잠시 막혀요. 끝나면 알림이 옵니다. 이름·학교·연락처 같은 개인정보는 넣지 마세요. 파일 이름과 내용도 AI에 보내져요."
              : genAvail
                ? "AI가 바로 만들어 이 시험지에 넣어요. 마음에 안 들면 실행 취소로 한 번에 뺄 수 있어요. 이름·학교·연락처 같은 개인정보는 넣지 마세요. 파일 이름과 내용도 AI에 보내져요."
                : "기본 방식은 지금 쓸 수 없습니다. 고급 방식을 골라 주세요."}
          </p>
          <Field multiline rows={2} value={scope} onChange={setScope} placeholder={mode === "pro" ? "범위 또는 제목 (파일을 올리면 비워도 돼요)" : "범위 (예: 중2 과학 광합성)"} maxLength={500} autoFocus />
          {label(`자료 파일·사진 (선택) — PDF·docx·hwpx·pptx·txt·사진, ${lim.photos}장까지`)}
          <FilePick label={reading ? "읽는 중…" : "파일·사진 고르기"} accept={MAT_ACCEPT} disabled={!!reading} countText={reading || (files.length ? `파일 ${files.length}개 · 사진·쪽 ${photos.length}장` : "아직 고른 파일이 없어요")} onFiles={(fs) => { if (!reading) addFiles(fs); }} />
          {files.length > 0 && (
            <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "grid", gap: 4 }}>
              {files.map((f) => (
                <li key={f.id} style={{ display: "flex", alignItems: "flex-start", gap: 6, fontSize: 13, lineHeight: 1.5, color: f.warn ? C.bad : C.inkMid }}>
                  <span style={{ flex: 1, minWidth: 0 }}><b style={{ color: C.ink }}>{f.name}</b> · {f.info}{f.warn ? ` — ${f.warn}` : ""}</span>
                  {f.ocr && <TextBtn tone="sub" onClick={() => reread(f)} disabled={!!reading} ariaLabel={`${f.name} 글자 다시 읽기`} style={{ fontSize: 12.5, padding: "0 4px", minHeight: 0 }}>다시 읽기</TextBtn>}
                  <TextBtn tone="sub" onClick={() => removeFile(f)} disabled={!!reading} ariaLabel={`${f.name} 빼기`} style={{ fontSize: 12.5, padding: "0 4px", minHeight: 0 }}>빼기</TextBtn>
                </li>
              ))}
            </ul>
          )}
          {mode === "fast" && photos.length > 0 && <p style={{ fontSize: 12.5, color: C.warn, margin: "6px 0 0", lineHeight: 1.5 }}>그림은 고급 방식에서만 읽어요. 기본 방식은 글자만 씁니다.</p>}
          {(mode === "pro" || photos.length > 0) && server && (
            <>
              {photos.length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {photos.map((f, i) => (
                    <span key={i} style={{ position: "relative", display: "inline-block" }}>
                      <img src={photoUrls[i]} alt={`사진 ${i + 1}`} style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 8, border: `1px solid ${C.line}`, display: "block" }} />
                      <button className="em-btn" aria-label={`사진 ${i + 1} 빼기`} onClick={() => setPhotos(photos.filter((_, k) => k !== i))} style={{ position: "absolute", top: -8, right: -8, width: 28, height: 28, borderRadius: 999, border: `2px solid ${C.bg}`, background: C.ink, color: C.bg, fontSize: 15, cursor: "pointer", lineHeight: 1, padding: 0 }}>×</button>
                    </span>
                  ))}
                </div>
              )}
              {mode === "pro" && photos.length > 0 && (
                <CheckRow on={copyOn} onToggle={() => setCopyOn((v) => !v)} style={{ marginTop: 10 }}>
                  <Check on={copyOn} size={20} />
                  <span style={{ fontSize: 14.5, lineHeight: 1.5 }}><b>사진 속 문제 그대로 옮기기</b> <span style={{ color: C.sub, fontSize: 13 }}>— 새 문제를 만들지 않고 인쇄된 문제·보기를 순서 그대로 옮겨요(최대 {Math.min(lim.count, 60)}문항). 정답은 사진의 정답표나 AI가 풀어서 정하고, 손글씨·채점 표시는 빼요</span></span>
                </CheckRow>
              )}
            </>
          )}
          <Field multiline rows={4} value={material} onChange={setMaterial} placeholder="자료 (선택) — 넣으면 이 내용에서만 출제해요" maxLength={MAT_MAX} style={{ marginTop: 10, fontSize: 14 }} />
          {material.length > 0 && <div style={{ fontSize: 12, color: C.sub, textAlign: "right", marginTop: 2 }}>{material.length.toLocaleString()} / {MAT_MAX.toLocaleString()}자</div>}
          {!copy && (<>
          {label("문제 수")}
          <Seg value={custom ? "custom" : count} onChange={(v) => { if (v === "custom") { setCustom(true); setCountStr(String(count)); } else { setCustom(false); setCount(v); } }} items={[[10, "10개"], [25, "25개"], ["custom", "직접 입력"]]} />
          {custom && <input type="number" min="1" max={lim.count} placeholder={`1~${lim.count}`} value={countStr} onChange={(e) => { setCountStr(e.target.value); const n = parseInt(e.target.value, 10); if (n >= 1 && n <= lim.count) setCount(n); }} onBlur={() => setCountStr(String(count))} className="em-in" aria-label="문제 수" style={{ marginTop: 8, width: "100%", boxSizing: "border-box", fontFamily: FONT, fontSize: 15, color: C.ink, background: C.field, border: `1px solid ${C.line}`, borderRadius: 12, padding: "10px 12px" }} />}
          {label("난이도")}
          <Seg value={difficulty} onChange={setDifficulty} items={[["기초", "기초"], ["기본", "기본"], ["발전", "발전"], ["심화", "심화"]]} />
          {label(`유형 (여러 개면 고르게 나눔${kinds.length > 1 ? ": " + kindPlan(count).map((p) => `${KIND_KO[p.kind]} ${p.count}`).join(" · ") : ""})`)}
          <Seg value={kinds} onChange={toggleKind} items={[["single", "객관식 (정답 1개)"], ["multi", "객관식 (복수 정답)"], ["tf", "참·거짓"], ["real", "실전형 (5지선다·ㄱㄴㄷ 조합)"], ["short", "주관식"], ["essay", "서술형"]]} />
          </>)}
          {server && me && !copy && (
            <>
              <CheckRow on={weakOn} onToggle={() => setWeakOn((v) => !v)} style={{ marginTop: 14 }}>
                <Check on={weakOn} size={20} />
                <span style={{ fontSize: 14.5, lineHeight: 1.5 }}><b>내 분석 리포트 반영</b> <span style={{ color: C.sub, fontSize: 13 }}>— 내가 자주 틀린 개념을 겨냥한 문제를 절반쯤 섞어요</span></span>
              </CheckRow>
              {weakOn && (
                <div style={{ fontSize: 13.5, lineHeight: 1.55, margin: "8px 0 0", padding: "8px 12px", background: C.lineSoft, borderRadius: 10 }}>
                  {!weakSrc ? "내 기록을 불러오는 중…" : weakSrc === "err" ? "내 기록을 불러오지 못했어요. 평소대로 만듭니다." : !weakList.length ? "이 범위엔 아직 기록이 없어요. 평소대로 만듭니다." : (
                    <>
                      <div style={{ color: C.sub, marginBottom: 6 }}>{subject ? `${subject} ` : ""}기록에서 찾은 약점 — 빼고 싶은 것은 눌러서 끄세요. 켠 약점을 겨냥한 문제가 절반쯤, 나머지는 범위 전체에서 나옵니다.</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {weakList.map((x) => {
                          const on = !ownGet(weakOff, x.k);
                          return (
                            <button key={x.k} type="button" className="em-btn" aria-pressed={on} onClick={() => setWeakOff((o) => ({ ...o, [x.k]: on }))}
                              style={{ fontFamily: FONT, fontSize: 13.5, minHeight: 36, padding: "4px 10px", borderRadius: 999, cursor: "pointer", border: `1px solid ${on ? C.accent : C.line}`, background: on ? C.card : "transparent", color: on ? C.ink : C.sub, textDecoration: on ? "none" : "line-through", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {x.k} <span style={{ color: C.sub, fontSize: 12 }}>{x.why}</span>
                            </button>
                          );
                        })}
                      </div>
                      {!weakPick.length && <div style={{ color: C.warn, marginTop: 6 }}>모두 껐어요. 평소대로 만듭니다.</div>}
                    </>
                  )}
                </div>
              )}
            </>
          )}
          {label("해설 길이")}
          <Seg value={explainLen} onChange={setExplainLen} items={[["short", "짧게 (한 문장)"], ["normal", "보통 (2~3문장)"], ["long", "자세히 (오답 이유까지)"]]} />
          {server && (
            <>
              {label(`교과서 (${sc.school} ${sc.grade}학년)`)}
              {tbs.length === 0 ? (
                <p style={{ fontSize: 13.5, color: C.sub, margin: 0 }}>이 학교의 교과서 목록이 아직 없습니다. 계정 창에서 학교를 저장하면 찾아 둡니다.</p>
              ) : (
                <select value={tbSel} onChange={(e) => setTbSel(e.target.value)} className="em-in" aria-label="교과서" style={{ width: "100%", boxSizing: "border-box", fontFamily: FONT, fontSize: 14.5, color: C.ink, background: C.field, border: `1px solid ${C.line}`, borderRadius: 12, padding: "10px 12px" }}>
                  <option value="auto">{sugIdx >= 0 ? `자동 · ${tbLabel(tbs[sugIdx])}` : "자동 (과목을 적으면 고릅니다)"}</option>
                  {tbs.map((t, i) => (!t.grade || !sc.grade || t.grade === sc.grade) && <option key={i} value={String(i)}>{tbLabel(t)}</option>)}
                  <option value="none">교과서 지정 안 함</option>
                </select>
              )}
              {tbSubj && <p style={{ fontSize: 13, color: C.sub, margin: "6px 0 0" }}>과목 칸이 비어 있어 「{tbSubj}」(으)로 채워요.</p>}
            </>
          )}

          {err && <p role="alert" style={{ color: C.bad, fontSize: 14, margin: "10px 0 0", lineHeight: 1.5 }}>{err}</p>}
          {aiLeft && (mode === "pro" ? aiLeft.job != null : aiLeft.gen != null) && (
            <p style={{ fontSize: 13, color: (mode === "pro" ? aiLeft.job : aiLeft.gen) === 0 ? C.bad : C.sub, margin: "10px 0 0" }}>
              오늘 남은 횟수 {mode === "pro" ? `${aiLeft.job}번${photos.length && aiLeft.photo != null ? ` · 사진 ${aiLeft.photo}장` : ""}` : `${aiLeft.gen}번`}
              <span style={{ opacity: 0.85 }}> (0시에 다시 채워져요)</span>
            </p>
          )}
          <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
            <Btn onClick={run} disabled={busy || !!reading || (!scopeOrFiles() && !(mode === "pro" && photos.length)) || (mode === "fast" && !genAvail) || (mode === "pro" && !server)}>{busy ? (mode === "pro" ? prog || "요청하는 중…" : prog || (kinds.length > 1 ? "문제를 만드는 중…" : "문제를 만드는 중… (최대 1분)")) : reading ? "파일 읽는 중…" : mode === "pro" ? (copy ? `사진·쪽 ${photos.length}장의 문제 옮기기 요청` : photos.length ? `사진·쪽 ${photos.length}장으로 Claude에게 요청하기` : "Claude에게 요청하기") : "문제 만들기"}</Btn>
            <Btn kind={manual ? "soft" : "ghost"} onClick={onClose}>{manual ? "직접 문제 만들기" : "닫기"}</Btn>
          </div>
      </>
    </Modal>
  );
}

/* ── 화면: 편집 ──────────────────────────────── */
/* ── 문제지 편집(종이 모양) ── 문항을 누르면 하늘색 테두리 + ⋮, 고른 문항의 글·보기를 누르면 그 자리에서 고친다 */
const PP_ICONS = {
  undo: <><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  redo: <><path d="m15 14 5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  caret: <path d="m7 10 5 5 5-5" />,
  dots: <><circle cx="12" cy="5" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="12" cy="19" r="1.6" fill="currentColor" /></>,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  grip: <><circle cx="9" cy="6" r="1.5" fill="currentColor" /><circle cx="15" cy="6" r="1.5" fill="currentColor" /><circle cx="9" cy="12" r="1.5" fill="currentColor" /><circle cx="15" cy="12" r="1.5" fill="currentColor" /><circle cx="9" cy="18" r="1.5" fill="currentColor" /><circle cx="15" cy="18" r="1.5" fill="currentColor" /></>,
};
/* 문항 끌어서 순서 바꾸기: 손잡이(⠿)를 누른 채 끌어 놓으면(마우스·터치 모두 — pointer 이벤트) 그 자리로 옮긴다.
   대상은 data-dragid 가 붙은 문항. 2단(columns) 문제지에서도 가장 가까운 문항을 찾고, 그 문항의 위/아래 절반으로 앞·뒤를 정한다.
   키보드: 손잡이에 초점을 두고 위/아래 화살표로 한 칸씩. onMove(id, overId, after) 는 순서만 바꾼다(문항 내용은 그대로) */
function useDragSort(onMove, onKeyMove) {
  const [drag, setDrag] = useState(null);   // { id, over, after }
  const cur = useRef(null);
  useEffect(() => () => { if (cur.current) cur.current.stop(); }, []);
  const start = (e, id) => {
    if (e.button || cur.current) return;   // 왼쪽 버튼(또는 터치)만, 이미 끄는 중이면 무시
    e.preventDefault(); e.stopPropagation();
    const pid = e.pointerId;
    let st = { id, over: null, after: false };
    const move = (ev) => {
      if (ev.pointerId !== pid) return;   // 다른 손가락·포인터는 무시
      let best = null, bd = Infinity;
      document.querySelectorAll("[data-dragid]").forEach((el) => {
        const r = el.getBoundingClientRect();
        const dx = ev.clientX < r.left ? r.left - ev.clientX : ev.clientX > r.right ? ev.clientX - r.right : 0;
        const dy = ev.clientY < r.top ? r.top - ev.clientY : ev.clientY > r.bottom ? ev.clientY - r.bottom : 0;
        const d = dx * 3 + dy;   // 같은 단(열)을 우선
        if (d < bd) { bd = d; best = { id: el.getAttribute("data-dragid"), after: ev.clientY > r.top + r.height / 2 }; }
      });
      if (ev.clientY < 70) window.scrollBy(0, -14); else if (ev.clientY > window.innerHeight - 70) window.scrollBy(0, 14);   // 화면 끝에서 자동 스크롤
      st = { id, over: best && best.id !== id ? best.id : null, after: !!(best && best.after) };
      setDrag(st);
    };
    const stop = (ok) => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cancel);
      cur.current = null; setDrag(null);
      if (ok && st.over) {
        /* 누른 곳과 놓은 곳이 다르면 브라우저가 공통 조상에 click 을 보내 문항 선택을 풀어 버림 → 바로 다음 click 한 번만 삼킨다 */
        const eat = (ce) => { ce.stopPropagation(); ce.preventDefault(); };
        window.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", eat, { capture: true }), 50);
        onMove(st.id, st.over, st.after);
      }
    };
    const up = (ev) => { if (ev.pointerId === pid) stop(true); }, cancel = (ev) => { if (ev.pointerId === pid) stop(false); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", cancel);
    cur.current = { stop: () => stop(false) };
    setDrag(st);
  };
  /* 손잡이 버튼 속성 + 문항(놓을 자리) 속성 */
  const grip = (id, label) => ({
    onPointerDown: (e) => start(e, id), onClick: (e) => e.stopPropagation(), "aria-label": label, title: "끌어서 순서 바꾸기 (위/아래 화살표 키로도 이동)",
    onKeyDown: (e) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault(); e.stopPropagation();
      onKeyMove(id, e.key === "ArrowUp" ? -1 : 1);
      /* 자리를 옮긴 DOM 노드는 초점을 잃으므로 같은 문항의 손잡이에 다시 초점(연속으로 누를 수 있게) */
      requestAnimationFrame(() => { const el = document.querySelector(`[data-dragid="${CSS.escape(id)}"] .pq-grip, [data-dragid="${CSS.escape(id)}"] .em-grip`); if (el) el.focus(); });
    },
  });
  const item = (id) => ({ "data-dragid": id, "data-dragging": drag && drag.id === id ? "" : undefined, "data-drop": drag && drag.over === id ? (drag.after ? "after" : "before") : undefined });
  return { grip, item };
}
/* 순서 바꾸기 계산: id 문항을 overId 문항의 앞(after=false)·뒤로. 나머지 순서는 그대로 */
function moveById(list, id, overId, after) {
  const from = list.findIndex((x) => x.id === id);
  if (from < 0 || id === overId) return list;
  const rest = list.filter((x) => x.id !== id);
  let to = rest.findIndex((x) => x.id === overId);
  if (to < 0) return list;
  if (after) to += 1;
  rest.splice(to, 0, list[from]);
  return rest;
}
const PpIco = ({ n }) => <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{PP_ICONS[n]}</svg>;
const blankQ = (kind) => ({ id: uid(), text: "", explain: "", options: kind === "tf" ? ["참", "거짓"] : kind === "essay" ? null : DEFAULT_OPTS(), answers: [], type: kind === "essay" ? "essay" : "mc", answerText: "", tags: [], svg: "", passage: "", src: "" });
/* 가지형: 마지막 문장(구하는 것)은 "(1) …" 문제로, 그 앞의 조건은 지문(단락)으로. 소수점(1.5)에서 끊기지 않게 문장부호 뒤 공백에서만 나눈다.
   한 문장이면 마지막 쉼표("…일 때, …")에서 나눈다. 나눌 곳이 없으면 null. (lookbehind 정규식은 옛 iOS 사파리에서 번들 전체가 깨져 쓰지 않음) */
function branchOf(q) {
  const t = String(q.text || "").trim();
  const parts = []; let cur = "";
  for (let i = 0; i < t.length; i++) { cur += t[i]; if (/[.?!。]/.test(t[i]) && (i === t.length - 1 || /\s/.test(t[i + 1]))) { parts.push(cur.trim()); cur = ""; } }
  if (cur.trim()) parts.push(cur.trim());
  let cond = "", ask = "";
  if (parts.length >= 2) { ask = parts.pop(); cond = parts.join(" "); }
  else { const k = t.lastIndexOf(","); if (k > 0 && k < t.length - 1) { cond = t.slice(0, k + 1).trim(); ask = t.slice(k + 1).trim(); } }
  if (!cond || !ask) return null;
  return { passage: [q.passage, cond].filter((x) => String(x || "").trim()).join("\n"), text: "(1) " + ask };
}
function PaperText({ value, editing, onStart, onChange, onDone, placeholder, oneLine, maxLength = 3000 }) {
  const ref = useRef(null);
  const fit = () => { const el = ref.current; if (el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; } };
  useEffect(() => { const el = ref.current; if (editing && el) { fit(); el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, [editing]);
  if (editing) return <textarea ref={ref} className="pq-in" value={value || ""} rows={1} maxLength={maxLength} placeholder={placeholder} aria-label={placeholder}
    onClick={(e) => e.stopPropagation()} onChange={(e) => { onChange(e.target.value); fit(); }} onBlur={onDone}
    onKeyDown={(e) => { if (e.key === "Escape" || (oneLine && e.key === "Enter" && !e.nativeEvent.isComposing)) { e.preventDefault(); onDone(); } }} />;
  return <span className="pq-ed" onClick={onStart ? (e) => { e.stopPropagation(); onStart(); } : undefined}>{String(value || "").trim() ? <M t={value} /> : <span className="pq-ph">{placeholder}</span>}</span>;
}
function PaperAnswerModal({ q, opts, patch, onClose, flash }) {
  const type = q.type || "mc";
  const toggle = (oi) => {
    const on = q.answers.includes(oi);
    if (!on && q.answers.length >= maxMulti(opts.length)) return flash(`복수 정답은 보기 ${opts.length}개 중 ${maxMulti(opts.length)}개까지입니다. 다른 정답을 먼저 해제하세요.`);
    patch({ answers: on ? q.answers.filter((a) => a !== oi) : [...q.answers, oi].sort((a, b) => a - b) });
  };
  return (
    <Modal title="정답 수정" onClose={onClose}>
      {type === "mc" && <div style={{ display: "grid", gap: 7 }}>
        {opts.map((o, oi) => { const on = q.answers.includes(oi); return (
          <CheckRow key={oi} on={on} onToggle={() => toggle(oi)}><Check on={on} size={20} /><span style={{ color: C.accent, fontSize: 16 }}>{mark(oi)}</span><span style={{ fontSize: 15.5, color: o.trim() ? C.ink : C.sub }}>{o.trim() || "(보기가 비어 있음)"}</span></CheckRow>
        ); })}
      </div>}
      {type === "short" && <Field value={q.answerText || ""} onChange={(v) => patch({ answerText: v })} placeholder="정답 (여러 개를 인정하면 | 로 구분)" maxLength={300} ariaLabel="정답" autoFocus />}
      {type === "essay" && <Field value={q.answerText || ""} onChange={(v) => patch({ answerText: v })} placeholder="모범 답안·채점 기준 (선택) — 학생은 채점 뒤에 봐요" multiline rows={3} maxLength={1000} ariaLabel="모범 답안" />}
      <Field value={q.explain || ""} onChange={(v) => patch({ explain: v })} placeholder="해설 (선택)" multiline rows={2} maxLength={500} style={{ marginTop: 10, fontSize: 14.5 }} ariaLabel="해설" />
      <div style={{ display: "grid", marginTop: 14 }}><Btn onClick={onClose}>완료</Btn></div>
    </Modal>
  );
}
function PaperAiModal({ q, onClose, onApply }) {
  const [mode, setMode] = useState(q.svg ? "edit" : "figure");
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const go = async () => {
    if (!prompt.trim()) return setErr(mode === "figure" ? "어떤 그림을 그릴지 적어 주세요." : "어떻게 고칠지 적어 주세요.");
    setBusy(true); setErr("");
    const r = await remote().aiEdit({ mode, prompt: prompt.trim(), question: { type: q.type || "mc", text: q.text, passage: q.passage || "", options: q.options || [], answers: q.answers || [], answerText: q.answerText || "", explain: q.explain || "", svg: q.svg || "" } });
    setBusy(false);
    if (!r || !r.ok) return setErr(errMsg(r));
    const e = onApply(mode, r);
    if (e) setErr(e);
  };
  return (
    <Modal title="AI 사용" onClose={busy ? () => {} : onClose}>
      <Seg value={mode} onChange={(v) => { setMode(v); setErr(""); }} items={[["figure", q.svg ? "그림 다시 그리기" : "그림 생성"], ["edit", "문제 수정"]]} />
      <Field value={prompt} onChange={setPrompt} multiline rows={3} maxLength={1000} autoFocus ariaLabel="AI 에게 시킬 일" style={{ marginTop: 12, fontSize: 15 }}
        placeholder={mode === "figure" ? "예: 빗변이 5, 밑변이 3인 직각삼각형. 각 변에 길이 표시" : "예: 숫자를 바꿔 난이도를 조금 올려 줘 / 보기를 4개로 줄여 줘"} />
      <p style={{ fontSize: 13, color: C.sub, lineHeight: 1.55, margin: "8px 0 0" }}>AI가 이 문항을 고쳐 바로 반영해요. 마음에 안 들면 ↶ 로 되돌리세요. 개인정보는 넣지 마세요.</p>
      {err && <p role="alert" style={{ fontSize: 14, color: C.bad, margin: "10px 0 0" }}>{err}</p>}
      <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
        <Btn onClick={go} disabled={busy}>{busy ? "AI가 작업하는 중…" : "실행"}</Btn>
        <Btn kind="ghost" onClick={onClose} disabled={busy}>닫기</Btn>
      </div>
    </Modal>
  );
}
function PaperEditor({ draft, setDraft, flash, aiOk, hist, freshIds }) {
  const [sel, setSel] = useState(null);         // 고른 문항 id
  const [edit, setEdit] = useState(null);       // 고치는 칸: "title" | "desc" | "<id>:text" | "<id>:passage" | "<id>:o2"
  const [figOn, setFigOn] = useState(false);    // 고른 문항의 그림을 눌렀는지(휴지통 표시)
  const [menu, setMenu] = useState(false);      // ⋮ 메뉴
  const [typesOpen, setTypesOpen] = useState(false);
  const [ansId, setAnsId] = useState(null);
  const [aiId, setAiId] = useState(null);
  const [figWant, setFigWant] = useState({});   // 자료형으로 만든 문항: 그림이 없으면 그림 자리 표시
  const qs = draft.questions;
  const nums = qNums(qs);
  const level = LEVELS.indexOf(draft.level) >= 0 ? draft.level : "기본";
  const kindLabel = useMemo(() => quizKindLabel(printableItems(draft)), [draft]);
  /* id 로 고친다(AI 응답을 기다리는 동안 순서가 바뀌어도 맞는 문항에 들어가게) */
  const patchQ = (id, patch) => setDraft((d) => ({ ...d, questions: d.questions.map((x) => (x.id === id ? { ...x, ...(typeof patch === "function" ? patch(x) : patch) } : x)) }));
  const pick = (id) => { setSel(id); setEdit(null); setFigOn(false); setMenu(false); setTypesOpen(false); };
  const clear = () => pick(null);
  useEffect(() => {
    if (!menu && !typesOpen) return;
    const h = () => { setMenu(false); setTypesOpen(false); };
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, [menu, typesOpen]);
  const scrollTo = (id) => setTimeout(() => { const el = document.getElementById("pq-" + id); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 60);
  const addQ = (kind) => {
    const q = blankQ(kind);
    setDraft((d) => ({ ...d, questions: [...d.questions, q] }));
    if (kind === "fig") setFigWant((w) => ({ ...w, [q.id]: true }));
    pick(q.id); scrollTo(q.id);
  };
  /* 지문은 같은 지문으로 이어진 문항 묶음 전체를 함께 고친다(묶음이 갈라지지 않게) */
  const setPassage = (id, v) => setDraft((d) => {
    const i = d.questions.findIndex((x) => x.id === id); if (i < 0) return d;
    const old = d.questions[i].passage || "";
    let a = i, b = i;
    if (old) { while (a > 0 && d.questions[a - 1].passage === old) a--; while (b < d.questions.length - 1 && d.questions[b + 1].passage === old) b++; }
    return { ...d, questions: d.questions.map((x, k) => (k >= a && k <= b ? { ...x, passage: v } : x)) };
  });
  const toBranch = (id) => {
    const q = qs.find((x) => x.id === id); if (!q) return;
    if (/^\(1\)/.test(q.text.trim())) return flash("이미 가지형 문제입니다. 복제하면 (2) 문제가 아래에 생깁니다.");
    const b = branchOf(q); setMenu(false);
    if (!b) return flash("조건과 구하는 것을 나눌 곳(문장 끝이나 쉼표)이 없습니다. 조건 문장과 묻는 문장을 나눠 쓴 뒤 다시 눌러 주세요.");
    patchQ(id, b);
    flash("조건은 단락으로, 구하는 것은 (1) 문제로 바꿨습니다. 복제로 (2)를 만들 수 있습니다.");
  };
  const dup = (id) => {
    const nid = uid();
    setDraft((d) => {
      const i = d.questions.findIndex((x) => x.id === id); if (i < 0) return d;
      const s = d.questions[i], m = /^\((\d{1,2})\)\s*/.exec(s.text);
      const copy = { ...JSON.parse(JSON.stringify(s)), id: nid, text: m ? `(${Number(m[1]) + 1}) ` + s.text.slice(m[0].length) : s.text };
      const next = [...d.questions]; next.splice(i + 1, 0, copy);
      return { ...d, questions: next };
    });
    pick(nid); scrollTo(nid); flash("아래에 복제했습니다.");
  };
  const del = (id) => {
    if (qs.length <= 1) return flash("문항이 하나뿐이라 지울 수 없습니다.");
    setDraft((d) => ({ ...d, questions: d.questions.filter((x) => x.id !== id) }));
    clear(); flash("문항을 지웠습니다. ↶ 로 되돌릴 수 있어요.");
  };
  const applyAi = (id, mode, r) => {
    if (mode === "figure") {
      const svg = sanitizeSvg(r.svg);
      if (!svg) return "그림을 만들지 못했습니다. 설명을 조금 바꿔 다시 시도해 주세요.";
      patchQ(id, { svg });
    } else {
      const n = normalizeQuestion(r.question, draft.options.length);
      if (!n.text.trim()) return "AI가 문제를 돌려주지 않았습니다. 다시 시도해 주세요.";
      patchQ(id, { text: n.text, passage: n.passage || (qs.find((x) => x.id === id) || {}).passage || "", explain: n.explain, type: n.type, options: n.type === "mc" ? n.options || DEFAULT_OPTS() : null, answers: n.answers, answerText: n.answerText });
    }
    setAiId(null);
    flash("AI 결과를 반영했습니다. ↶ 로 되돌릴 수 있어요.");
    return "";
  };
  /* 끌어서 옮기기 — 옮긴 뒤 몇 번이 됐는지 알려 주고 그 문항을 고른 상태로 */
  const placedMsg = (list, id) => { const n = list.findIndex((x) => x.id === id); if (n >= 0) flash(`${n + 1}번 자리로 옮겼습니다. ↶ 로 되돌릴 수 있어요.`); };
  const ds = useDragSort(
    (id, over, after) => { const next = moveById(qs, id, over, after); setDraft((d) => ({ ...d, questions: moveById(d.questions, id, over, after) })); pick(id); placedMsg(next, id); },
    (id, dir) => { const i = qs.findIndex((x) => x.id === id), j = i + dir; if (i < 0 || j < 0 || j >= qs.length) return; const next = moveById(qs, id, qs[j].id, dir > 0); setDraft((d) => ({ ...d, questions: moveById(d.questions, id, qs[j].id, dir > 0) })); placedMsg(next, id); });
  const ansQ = ansId && qs.find((x) => x.id === ansId);
  const aiQ = aiId && qs.find((x) => x.id === aiId);
  return (
    <>
      <div className="em-ebar" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="eb" onClick={hist.undo} disabled={!hist.canUndo} aria-label="실행 취소" title="실행 취소 (Ctrl+Z)"><PpIco n="undo" /></button>
        <button type="button" className="eb" onClick={hist.redo} disabled={!hist.canRedo} aria-label="다시 실행" title="다시 실행 (Ctrl+Y)"><PpIco n="redo" /></button>
        <span style={{ flex: 1, fontSize: 12.5, color: C.sub, padding: "0 6px", lineHeight: 1.4 }}>문항을 누르면 고칠 수 있어요. ⠿ 를 끌면 순서가 바뀝니다</span>
        <div className="eb-add">
          <button type="button" className="eb main" onClick={() => addQ("mc")} aria-label="문제 추가" title="문제 추가 (객관식)"><PpIco n="plus" /></button>
          <button type="button" className="eb caret" onClick={() => { setMenu(false); setTypesOpen((v) => !v); }} aria-label="문제 유형 골라 추가" aria-expanded={typesOpen} title="문제 유형 골라 추가"><PpIco n="caret" /></button>
          {typesOpen && <div className="pq-menu eb-types" role="menu">
            {[["tf", "참·거짓"], ["mc", "객관식"], ["essay", "서술형"], ["fig", "자료형 (그림 있는 문제)"]].map(([k, l]) => <button key={k} type="button" role="menuitem" onClick={() => addQ(k)}>{l}</button>)}
          </div>}
        </div>
      </div>
      <div className="em-paper" style={{ "--pac": LEVEL_COLOR[level], "--pacs": LEVEL_SOFT[level] }} onClick={clear}>
        <div className="pp-hd">
          <div className="pp-tag"><span>{draft.subject || "시험지"}</span><span>{level}</span></div>
          <div className="pp-ttl"><PaperText value={draft.title} editing={edit === "title"} onStart={() => { pick(null); setEdit("title"); }} onChange={(v) => setDraft((d) => ({ ...d, title: v }))} onDone={() => setEdit(null)} placeholder="시험지 제목" oneLine maxLength={80} /></div>
          <div className="pp-kind">{kindLabel}</div>
        </div>
        {(draft.desc || edit === "desc") && <div className="pp-box"><PaperText value={draft.desc} editing={edit === "desc"} onStart={() => { pick(null); setEdit("desc"); }} onChange={(v) => setDraft((d) => ({ ...d, desc: v }))} onDone={() => setEdit(null)} placeholder="안내문" maxLength={300} /></div>}
        <div className="pp-pill">확인 문제</div>
        <div className="pp-cols">
          {qs.map((q, i) => {
            const on = sel === q.id, type = q.type || "mc", opts = type === "mc" ? (q.options || draft.options) : [];
            const key = (f) => q.id + ":" + f;
            const ed = (f) => on && edit === key(f);
            const start = (f) => (on ? () => { setEdit(key(f)); setFigOn(false); setMenu(false); } : undefined);
            const done = () => setEdit(null);
            const showPas = ed("passage") || (!!q.passage && (i === 0 || qs[i - 1].passage !== q.passage));
            const sp = splitQ(q.text);   // 보여 줄 때만 발문·상자로 나눔. 고칠 때는 글 전체를 그대로
            return (
              <div key={q.id} id={"pq-" + q.id} {...ds.item(q.id)} className={"em-pq" + (on ? " on" : "")} onClick={(e) => { e.stopPropagation(); if (!on) pick(q.id); else { setFigOn(false); setMenu(false); } }}>
                {qs.length > 1 && <button type="button" className="pq-grip" {...ds.grip(q.id, `${nums[i]}번 문항 끌어서 옮기기`)}><PpIco n="grip" /></button>}
                {on && <button type="button" className="pq-dots" aria-label={`${nums[i]}번 문항 메뉴`} aria-expanded={menu} onClick={(e) => { e.stopPropagation(); setEdit(null); setTypesOpen(false); setMenu((v) => !v); }}><PpIco n="dots" /></button>}
                {on && menu && <div className="pq-menu" role="menu" onClick={(e) => e.stopPropagation()}>
                  <button type="button" role="menuitem" onClick={() => toBranch(q.id)}>가지형 문제로 전환</button>
                  <button type="button" role="menuitem" onClick={() => { setMenu(false); dup(q.id); }}>복제</button>
                  <button type="button" role="menuitem" onClick={() => { setMenu(false); setAnsId(q.id); }}>정답 수정</button>
                  {aiOk && <button type="button" role="menuitem" onClick={() => { setMenu(false); setAiId(q.id); }}>AI 사용</button>}
                  <button type="button" role="menuitem" className="danger" onClick={() => { setMenu(false); del(q.id); }}>삭제</button>
                </div>}
                {showPas && <div className="pq-pas"><PaperText value={q.passage} editing={ed("passage")} onStart={start("passage")} onChange={(v) => setPassage(q.id, v)} onDone={done} placeholder="지문" maxLength={4000} /></div>}
                <div className="pq-h">
                  <span className="pq-n">{nums[i]}.</span>
                  <span className="pq-t"><PaperText value={ed("text") ? q.text : sp.lead} editing={ed("text")} onStart={start("text")} onChange={(v) => patchQ(q.id, { text: v })} onDone={done} placeholder={sp.rest.length ? "" : "문제를 입력하세요"} />{!ed("text") && (type === "short" ? <span className="pq-sub"> (주관식)</span> : type === "essay" ? <span className="pq-sub"> (서술형)</span> : q.answers.length > 1 ? <span className="pq-sub"> (정답 {q.answers.length}개)</span> : null)}</span>
                  {q.src && <span className="pq-src">원본 {q.src}</span>}
                  {q.weak && <span className="pq-src pq-weak" title="분석 리포트의 약점을 겨냥한 문항">약점 · {q.weak}</span>}
                  {freshIds && freshIds.has(q.id) && <span className="pq-src pq-new">새로 만든 문항</span>}
                </div>
                {q.svg ? (
                  <div className={"pq-fig" + (on && figOn ? " on" : "")} onClick={on ? (e) => { e.stopPropagation(); setFigOn(true); setEdit(null); setMenu(false); } : undefined}>
                    <Figure svg={q.svg} style={{ margin: 0 }} />
                    {on && figOn && <button type="button" className="pq-trash" aria-label="그림 지우기" title="그림 지우기" onClick={(e) => { e.stopPropagation(); patchQ(q.id, { svg: "" }); setFigOn(false); flash("그림을 지웠습니다. ↶ 로 되돌릴 수 있어요."); }}><PpIco n="trash" /></button>}
                  </div>
                ) : ownGet(figWant, q.id) ? <div className="pq-figph">그림 자리 — {aiOk ? "⋮ › AI 사용 › 그림 생성" : "'자세히 편집'에서 그림(SVG) 넣기"}</div> : null}
                {!ed("text") && sp.rest.length > 0 && <div className={on ? "pq-ed" : undefined} style={{ display: "block" }} onClick={on ? (e) => { e.stopPropagation(); start("text")(); } : undefined}><QRest rest={sp.rest} /></div>}
                {type === "mc" && <div className={"pq-opts " + (opts.every((o) => String(o).length <= 14) ? "two" : "one")}>
                  {opts.map((o, oi) => (
                    <div key={oi} className={"pq-o" + (q.answers.includes(oi) ? " ans" : "")}>
                      <span className="pq-m">{mark(oi)}</span>
                      <span className="pq-ot"><PaperText value={o} editing={ed("o" + oi)} onStart={start("o" + oi)} onChange={(v) => patchQ(q.id, (x) => ({ options: (x.options || draft.options).map((y, k) => (k === oi ? v : y)) }))} onDone={done} placeholder={`보기 ${oi + 1}`} oneLine maxLength={200} /></span>
                    </div>
                  ))}
                </div>}
                {type === "short" && <div className="pq-short">답: <i /></div>}
                {type === "essay" && <div className="pq-essay" />}
              </div>
            );
          })}
        </div>
      </div>
      {ansQ && <PaperAnswerModal q={ansQ} opts={(ansQ.type || "mc") === "mc" ? (ansQ.options || draft.options) : []} patch={(p) => patchQ(ansQ.id, p)} onClose={() => setAnsId(null)} flash={flash} />}
      {aiQ && <PaperAiModal q={aiQ} onClose={() => setAiId(null)} onApply={(mode, r) => applyAi(aiQ.id, mode, r)} />}
    </>
  );
}

function EditorScreen({ draft, setDraft, dirty, busy, onSave, onShare, onBack, onExport, flash, toast, genInit, genAuto, genFiles, onGenInitUsed, onPrint, genFresh, genWeak, onGenPrepare, onGenQueued, keepOn, onKeep, priorTitles }) {   // keepOn: null = 아직 서버에 없는 시험지(보관 칸 숨김)
  /* 방금 AI 가 넣은 문항 묶음(2026-12-05): 기본 생성은 이 화면에서, 고급 발주는 서버가 넣은 것(genFresh = exam.gen). 표시 + 실행 취소 한 번으로 통째로 빼기 */
  const [fresh, setFresh] = useState(() => (genFresh && genFresh.ids && genFresh.ids.length ? { ids: new Set(genFresh.ids), n: genFresh.n || genFresh.ids.length, dropped: genFresh.dropped || 0, server: true } : null));
  const [weakInit] = useState(!!genWeak);
  const [genFilesInit, setGenFilesInit] = useState(genFiles || null);   // 스캐너에서 보낸 것(부모가 곧 지우므로 처음 값을 잡아 둠)
  const [shareCode, setShareCode] = useState(null);
  const [showProblems, setShowProblems] = useState(false);
  const [leaveAsk, setLeaveAsk] = useState(false);
  /* 위쪽 고정 저장 바 + Ctrl+S·Cmd+S(2026-12-10 시험지UI 3-1). 저장은 지금 저장 함수(onSave) 그대로, 두 번 눌러도 한 번만(부모 savingRef) */
  const [saveSt, setSaveSt] = useState("");   // "" | "saving" | "fail"
  const savingNow = useRef(false);
  const doSave = async () => {
    if (savingNow.current) return false;   // 저장 중 다시 누르기·Ctrl+S 반복은 받지 않는다(새 시험지가 둘 생기지 않게)
    savingNow.current = true; setSaveSt("saving");
    let ok = false;
    try { ok = await onSave(); } catch (e) { ok = false; }
    savingNow.current = false; setSaveSt(ok ? "" : "fail");
    return ok;
  };
  const keyRef = useRef(null);
  keyRef.current = { busy, doSave };   // 리스너는 한 번만 달고 늘 최신 값(방금 친 글자까지)을 읽는다
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      if (!(e.code === "KeyS" || String(e.key).toLowerCase() === "s")) return;   // 한글 입력 중엔 e.key 가 'ㄴ' 일 수 있어 e.code 로도
      e.preventDefault();   // 브라우저 '페이지 저장' 창을 막는다(입력칸 안에서도)
      if (e.repeat) return;
      const k = keyRef.current;
      if (!k || k.busy) return;
      k.doSave();   // 변경이 없어 보여도 저장(변경 감지가 틀려도 저장되게, 버튼과 같음)
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [genOpen, setGenOpen] = useState(!!genInit || !!genAuto);
  /* 2026-12-14: 창을 한 번 닫으면 비운다 — 다시 열 때 같은 사진이 두 번 들어가고 '그대로 옮기기'가 다시 켜지던 것 */
  const genWasOpen = useRef(false);
  useEffect(() => { if (genOpen) genWasOpen.current = true; else if (genWasOpen.current && genFilesInit) setGenFilesInit(null); }, [genOpen]);
  const [manualMode] = useState(!!genAuto && !genInit);   // 새 시험지: 닫기 대신 "직접 문제 만들기"
  useEffect(() => { if ((genInit || genAuto) && onGenInitUsed) onGenInitUsed(); }, []);
  const [tagsRaw, setTagsRaw] = useState({});   // 문항별 태그 입력 중 문자열(쉼표 입력 중에도 유지)
  const [figOpen, setFigOpen] = useState({});   // 문항별 그림(SVG) 입력칸 열림
  const [pasOpen, setPasOpen] = useState({});   // 문항별 지문 입력칸 열림
  const inStyle = { width: "100%", boxSizing: "border-box", fontFamily: FONT, fontSize: 15, color: C.ink, background: C.field, border: `1px solid ${C.line}`, borderRadius: 12, padding: "10px 11px", outline: "none", marginTop: 4 };
  const labStyle = { display: "block", fontSize: 12.5, color: C.sub, fontWeight: 600 };
  const [genAvail, setGenAvail] = useState(false); // 서버가 생성 기능을 켰을 때만 버튼 표시(기본 숨김 = 비용 0)
  useEffect(() => { let alive = true; remote().genAvailable().then((v) => { if (alive) setGenAvail(v); }); return () => { alive = false; }; }, []);

  const [view, setView] = useState("paper");   // paper = 문제지(인쇄 모양)에서 바로 고치기(기본) / form = 자세히 편집
  /* 실행 취소·다시 실행: 내용 칸만 기억한다(저장·공유로 바뀌는 code·ownerKey 등은 되돌리지 않음). 0.8초 안의 연속 입력은 한 단계로 묶음 */
  const HIST_KEYS = ["title", "desc", "subject", "questions", "options", "shuffle", "level", "timeLimit", "openAt", "closeAt"];
  const hist = useRef({ past: [], future: [], prev: draft, last: 0, skip: false });
  const [, setHv] = useState(0);
  useEffect(() => {
    const h = hist.current, prev = h.prev;
    h.prev = draft;
    if (h.skip) { h.skip = false; return; }
    if (prev === draft || HIST_KEYS.every((k) => prev[k] === draft[k])) return;
    const now = Date.now();
    if (now - h.last > 800 || !h.past.length) { h.past.push(prev); if (h.past.length > 100) h.past.shift(); }
    h.last = now; h.future = []; setHv((v) => v + 1);
  }, [draft]);
  const pickContent = (d) => Object.fromEntries(HIST_KEYS.map((k) => [k, d[k]]));
  const histGo = (from, to) => {
    const h = hist.current; if (!h[from].length) return;
    const snap = h[from].pop(); h[to].push(draft); h.skip = true; h.last = 0;
    setUndoDel(null);   // 실행 취소로 지운 문항이 돌아왔을 수 있다: '되돌리기'로 한 번 더 넣지 않게
    setDraft((d) => ({ ...d, ...pickContent(snap) })); setHv((v) => v + 1);
  };
  const undo = () => histGo("past", "future"), redo = () => histGo("future", "past");
  const undoRef = useRef(null); undoRef.current = { undo, redo };
  useEffect(() => {
    const h = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const t = e.target, tag = t && t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable) || document.querySelector('[role="dialog"]')) return;   // 모달이 열려 있을 때도 무시   // 입력칸 안에서는 브라우저 기본 되돌리기
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) { e.preventDefault(); undoRef.current.undo(); }
      else if (k === "y" || (k === "z" && e.shiftKey)) { e.preventDefault(); undoRef.current.redo(); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const upd = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const problems = useMemo(() => problemsOf(draft), [draft]);
  const stale = useMemo(() => !!(draft.code && draft.sharedHash !== hashOf(draft)), [draft]);   // 키 입력마다 전체 직렬화하지 않게

  const setOpt = (i, v) => {
    const options = [...draft.options];
    options[i] = v;
    upd({ options });
  };
  const addOpt = () => upd({ options: [...draft.options, ""] });
  const delOpt = (i) => {
    if (draft.options.length <= 2) return;
    const options = draft.options.filter((_, k) => k !== i);
    const questions = draft.questions.map((q) =>
      q.options ? q : { ...q, answers: q.answers.filter((a) => a !== i).map((a) => (a > i ? a - 1 : a)) }
    );
    upd({ options, questions });
  };

  const setQ = (qi, patch) => upd({ questions: draft.questions.map((q, k) => (k === qi ? { ...q, ...patch } : q)) });
  const setQPassage = (qi, v) => {
    const qs = draft.questions, old = qs[qi].passage || "";
    let a = qi, b = qi;
    if (old) { while (a > 0 && qs[a - 1].passage === old) a--; while (b < qs.length - 1 && qs[b + 1].passage === old) b++; }
    upd({ questions: qs.map((q, k) => (k >= a && k <= b ? { ...q, passage: v } : q)) });
  };
  const toggleAns = (qi, oi) => {
    const q = draft.questions[qi];
    const n = (q.options || draft.options).length;
    if (!q.answers.includes(oi) && q.answers.length >= maxMulti(n)) return flash(`복수 정답은 보기 ${n}개 중 ${maxMulti(n)}개까지입니다. 다른 정답을 먼저 해제하세요.`);
    const answers = q.answers.includes(oi) ? q.answers.filter((a) => a !== oi) : [...q.answers, oi].sort((a, b) => a - b);
    setQ(qi, { answers });
  };
  const setQType = (qi, type) => {
    const q = draft.questions[qi];
    setQ(qi, { type, options: type === "mc" ? (q.options && q.options.length >= 2 ? q.options : DEFAULT_OPTS()) : null, answers: type === "mc" ? q.answers : [] });
  };
  const addQ = () => upd({ questions: [...draft.questions, { id: uid(), text: "", explain: "", options: DEFAULT_OPTS(), answers: [], type: "mc", answerText: "", tags: [], svg: "", passage: "" }] });
  /* 문제별 보기 */
  const useOwnOpts = (qi, on) => {
    const q = draft.questions[qi];
    if (on) setQ(qi, { options: [...draft.options] });
    else setQ(qi, { options: null, answers: q.answers.filter((a) => a < draft.options.length) });
  };
  const setQOpt = (qi, oi, v) => {
    const options = [...draft.questions[qi].options];
    options[oi] = v;
    setQ(qi, { options });
  };
  const addQOpt = (qi) => setQ(qi, { options: [...draft.questions[qi].options, ""] });
  const delQOpt = (qi, oi) => {
    const q = draft.questions[qi];
    if (q.options.length <= 2) return;
    setQ(qi, { options: q.options.filter((_, k) => k !== oi), answers: q.answers.filter((a) => a !== oi).map((a) => (a > oi ? a - 1 : a)) });
  };
  /* AI 생성 결과 병합 */
  /* AI 생성 결과(기본 방식): 고르는 창 없이 전부 바로 넣고 '새로 만든 문항' 표시 + 실행 취소(2026-12-05) */
  const addGenerated = (qs, title, info) => {
    const add = qs.map((q) => ({ id: uid(), text: q.text, explain: q.explain || "", options: q.type && q.type !== "mc" ? null : q.options, answers: q.answers, type: q.type || "mc", answerText: q.answerText || "", tags: q.tags || [], svg: q.svg || "", passage: q.passage || "", ...(q.weak ? { weak: String(q.weak).slice(0, 40) } : {}) }));   // 그림·지문도 함께(빠지면 도형 문항이 그림 없이 들어감)
    setDraft((d) => {   // 만드는 사이에 고친 내용 위에 넣는다(누른 때의 옛 draft 로 덮지 않게)
      const existing = d.questions.filter((q) => q.text.trim() || q.answers.length || (q.answerText || "").trim());
      const lv = info && LEVELS.indexOf(info.level) >= 0 && (!existing.length || !d.level || d.level === "기본") ? info.level : d.level;   // 고른 난이도를 시험지에(2026-12-12 신고: 발전으로 만들어도 기본)
      return { ...d, questions: [...existing, ...add], title: d.title.trim() ? d.title : autoTitle(title || "", 0, priorTitles), subject: String(d.subject || "").trim() ? d.subject : (info && info.subject) || d.subject || "", level: lv };
    });
    setGenOpen(false);
    setFresh({ ids: new Set(add.map((q) => q.id)), n: add.length, dropped: (info && info.dropped) || 0, failed: (info && info.failed) || "" });
  };
  const undoFresh = () => {
    if (!fresh) return;
    const left = draft.questions.filter((q) => !fresh.ids.has(q.id));
    upd({ questions: left.length ? left : [{ id: uid(), text: "", explain: "", options: null, answers: [], type: "mc", answerText: "", tags: [], svg: "", passage: "" }], ...(draft.gen ? { gen: { ...draft.gen, undone: true } } : {}) });
    setFresh(null);
    flash(fresh.server ? "새로 만든 문항을 뺐어요. 저장하면 반영됩니다." : "새로 만든 문항을 뺐어요.");
  };
  /* 문항 삭제는 6초 동안 되돌릴 수 있다 */
  const [undoDel, setUndoDel] = useState(null);   // { q, qi }
  const undoTimer = useRef(null);
  useEffect(() => () => clearTimeout(undoTimer.current), []);
  const delQ = (qi) => {
    if (draft.questions.length <= 1) return;
    setUndoDel({ q: draft.questions[qi], qi });
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndoDel(null), 6000);
    upd({ questions: draft.questions.filter((_, k) => k !== qi) });
  };
  const undoDelete = () => {
    if (!undoDel) return;
    const u = undoDel;
    setDraft((d) => {
      if (d.questions.some((q) => q.id === u.q.id)) return d;   // 이미 돌아와 있으면(Ctrl+Z 등) 다시 넣지 않는다(같은 id 두 개)
      const qs = [...d.questions];
      qs.splice(Math.min(u.qi, qs.length), 0, u.q);
      return { ...d, questions: qs };
    });
    setUndoDel(null);
  };
  /* 저장하지 않은 채 탭을 닫거나 새로고침하면 브라우저 경고 */
  useEffect(() => {
    if (!dirty) return;
    const h = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  const formDrag = useDragSort((id, over, after) => { setUndoDel(null); setDraft((d) => ({ ...d, questions: moveById(d.questions, id, over, after) })); },
    (id, dir) => { const i = draft.questions.findIndex((x) => x.id === id); if (i >= 0) moveQ(i, dir); });
  const moveQ = (qi, dir) => {
    setUndoDel(null);
    const to = qi + dir;
    if (to < 0 || to >= draft.questions.length) return;
    const qs = [...draft.questions];
    [qs[qi], qs[to]] = [qs[to], qs[qi]];
    upd({ questions: qs });
  };

  const tryShare = async () => {
    if (problems.length) {
      setShowProblems(true);
      flash(problems[0]);
      setTimeout(() => { const el = document.getElementById("em-share-problems"); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 50);   // 공유 버튼이 위로 올라가 고칠 목록(아래)이 안 보일 수 있음
      return;
    }
    const code = await onShare();
    if (code) setShareCode(code);
  };

  const back = () => (dirty ? setLeaveAsk(true) : onBack());
  const formNums = qNums(draft.questions);

  return (
    <Shell back="홈으로" backTo={back} toast={toast} wide={view === "paper"}>
      {undoDel && (
        <div className="em-toast" role="status" style={{ position: "fixed", left: "50%", transform: "translateX(-50%)", marginBottom: toast ? 56 : 0, background: C.ink, color: C.bg, padding: "4px 8px 4px 18px", borderRadius: 12, fontSize: 14.5, maxWidth: "88vw", zIndex: 71, display: "flex", alignItems: "center", gap: 8 }}>
          <span>{undoDel.qi + 1}번 문항을 지웠습니다.</span>
          <button type="button" className="em-btn" onClick={undoDelete} style={{ background: "none", border: 0, color: "inherit", fontWeight: 800, textDecoration: "underline", cursor: "pointer", minHeight: 44, padding: "0 6px", font: "inherit" }}>되돌리기</button>
        </div>
      )}
      {fresh && (
        <div role="status" className="em-fresh" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "10px 12px", marginBottom: 12, borderRadius: 12, background: C.lineSoft, border: `1px solid ${C.line}`, fontSize: 14, lineHeight: 1.5 }}>
          <span style={{ flex: "1 1 220px", minWidth: 0 }}>
            <b>새로 만든 문항 {fresh.n}개</b>를 넣었어요{fresh.dropped ? ` · 정답 검사에서 ${fresh.dropped}개 빠짐` : ""}{fresh.failed ? ` · 만들지 못한 유형: ${fresh.failed}` : ""}. 문항마다 '새로 만든 문항' 표시가 붙어 있어요.
          </span>
          <TextBtn onClick={undoFresh}>실행 취소</TextBtn>
          <TextBtn tone="sub" onClick={() => setFresh(null)}>닫기</TextBtn>
        </div>
      )}
      <div className="em-savebar">
        <span role="status" style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, color: saveSt === "fail" ? C.bad : saveSt === "saving" ? C.sub : dirty ? C.warn : C.good, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {saveSt === "saving" ? "저장 중…" : saveSt === "fail" ? "저장 못 함 · 연결을 확인하고 다시 저장해 주세요" : dirty ? "● 저장 안 됨" : "✓ 저장됨"}
        </span>
        <Btn kind="soft" onClick={tryShare} disabled={busy || saveSt === "saving"} ariaLabel={busy ? "공유 중" : draft.code ? (stale ? "바뀐 내용 다시 공유" : "공유 코드 보기") : "공유하기"} style={{ width: "auto", flex: "0 0 auto", padding: "9px 14px", fontSize: 15, minHeight: 40 }}>{busy ? "공유 중…" : draft.code ? (stale ? "다시 공유" : "코드 보기") : "공유"}</Btn>
        <Btn onClick={doSave} disabled={busy || saveSt === "saving"} style={{ width: "auto", flex: "0 0 auto", padding: "9px 18px", fontSize: 15, minHeight: 40 }}>{saveSt === "saving" ? "저장 중…" : "저장하기"}</Btn>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          {draft.code ? (
            <Badge tone={stale ? "warn" : "good"}>{stale ? `코드 ${draft.code} · 공유본과 다름` : `코드 ${draft.code} · 공유 중`}</Badge>
          ) : (
            <Badge>{draft.autoShare ? "저장하면 공유 코드가 생겨요" : "아직 공유 안 함"}</Badge>
          )}
        </div>
        <div style={{ display: "flex", gap: 2 }}>
          {(genAvail || remote().kind === "server") && <TextBtn onClick={() => setGenOpen(true)}>AI로 문제 만들기</TextBtn>}
          {draft.code && <TextBtn onClick={() => setResultsOpen(true)}>응시 기록</TextBtn>}
          <TextBtn onClick={onExport}>내보내기</TextBtn>
          {onPrint && <TextBtn onClick={() => onPrint(draft)}>인쇄·PDF</TextBtn>}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
        <Seg value={view} onChange={setView} items={[["paper", "문제지"], ["form", "자세히 편집"]]} />
        {view === "paper" && <span style={{ fontSize: 12.5, color: C.sub }}>과목·난이도·응시 조건·태그·문항 유형 바꾸기는 '자세히 편집'에서</span>}
      </div>
      {view === "paper" ? <PaperEditor draft={draft} setDraft={setDraft} flash={flash} aiOk={genAvail} freshIds={fresh ? fresh.ids : null} hist={{ undo, redo, canUndo: hist.current.past.length > 0, canRedo: hist.current.future.length > 0 }} /> : <>
      <Field value={draft.title} onChange={(v) => upd({ title: v })} placeholder="시험지 제목" maxLength={80} style={{ fontSize: 21, fontWeight: 700, padding: "14px 15px", marginBottom: 10 }} />
      <Field value={draft.desc} onChange={(v) => upd({ desc: v })} placeholder="안내문 (선택)" maxLength={300} multiline rows={2} style={{ marginBottom: 10, fontSize: 15 }} />
      <Field value={draft.subject || ""} onChange={(v) => upd({ subject: v })} placeholder="과목 (선택) 예: 통합과학" maxLength={20} style={{ marginBottom: 10, fontSize: 15 }} ariaLabel="과목" />
      <Card style={{ padding: "12px 14px", marginBottom: 22 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: C.inkMid, marginBottom: 6 }}>응시 조건 (선택)</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8 }}>
          <label style={labStyle}>제한 시간(분)<input type="number" min="0" max="300" className="em-in" style={inStyle} value={draft.timeLimit || ""} placeholder="없음" onChange={(e) => upd({ timeLimit: Math.max(0, Math.min(300, parseInt(e.target.value, 10) || 0)) })} /></label>
          <label style={labStyle}>응시 시작<input type="datetime-local" className="em-in" style={inStyle} value={toLocalInput(draft.openAt)} onChange={(e) => upd({ openAt: fromLocalInput(e.target.value) })} /></label>
          <label style={labStyle}>응시 마감<input type="datetime-local" className="em-in" style={inStyle} value={toLocalInput(draft.closeAt)} onChange={(e) => upd({ closeAt: fromLocalInput(e.target.value) })} /></label>
          <label style={labStyle}>난이도<select className="em-in" style={inStyle} value={draft.level || "기본"} onChange={(e) => upd({ level: e.target.value })} aria-label="난이도">{LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}</select></label>
        </div>
        <div style={{ fontSize: 12.5, color: C.sub, marginTop: 8, lineHeight: 1.5 }}>비워 두면 제한 없음. 시작 전·마감 뒤에는 코드로 열 수 없고, 시간이 끝나면 자동 제출됩니다.</div>
      </Card>

      <h3 style={{ fontSize: 17, fontWeight: 700, margin: "0 0 4px" }}>문제</h3>
      <p style={{ fontSize: 13.5, color: C.sub, margin: "0 0 12px", lineHeight: 1.5 }}>문항마다 유형을 고르세요. 복수 정답은 보기의 절반까지입니다.</p>

      <div style={{ display: "grid", gap: 12 }}>
        {draft.questions.map((q, qi) => (
          <div key={q.id} {...formDrag.item(q.id)} style={{ borderRadius: 18 }}>
          <Card style={{ padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>{draft.questions.length > 1 && <button type="button" className="em-grip" {...formDrag.grip(q.id, `${formNums[qi]}번 문항 끌어서 옮기기`)}><PpIco n="grip" /></button>}<span style={{ fontSize: 14.5, fontWeight: 700, color: C.accent }}>{formNums[qi]}번</span><SrcPill src={q.src} />{q.weak && <Badge>약점 · {q.weak}</Badge>}{fresh && fresh.ids.has(q.id) && <Badge tone="good">새로 만든 문항</Badge>}</span>
              <div style={{ display: "flex", gap: 0 }}>
                <TextBtn tone="sub" ariaLabel="위로" onClick={() => moveQ(qi, -1)} disabled={qi === 0} style={{ fontSize: 15 }}>▲</TextBtn>
                <TextBtn tone="sub" ariaLabel="아래로" onClick={() => moveQ(qi, 1)} disabled={qi === draft.questions.length - 1} style={{ fontSize: 15 }}>▼</TextBtn>
                <TextBtn tone="sub" onClick={() => delQ(qi)} disabled={draft.questions.length <= 1} style={{ fontSize: 13.5 }}>삭제</TextBtn>
              </div>
            </div>
            <div style={{ margin: "0 0 10px" }}><Seg value={q.type || "mc"} onChange={(v) => setQType(qi, v)} items={[["mc", "객관식"], ["short", "주관식"], ["essay", "서술형"]]} /></div>
            {(q.passage || ownGet(pasOpen, q.id)) && (
              <Field value={q.passage || ""} onChange={(v) => setQPassage(qi, v)} placeholder="지문 (이어지는 문항에 같은 지문이면 한 번만 보여요)" multiline rows={4} maxLength={4000} style={{ marginBottom: 8, fontSize: 14.5, background: C.lineSoft }} ariaLabel={`${qi + 1}번 지문`} />
            )}
            <Field value={q.text} onChange={(v) => setQ(qi, { text: v })} placeholder="문제를 입력하세요" multiline />
            {q.svg && !ownGet(figOpen, q.id) && <Figure svg={q.svg} />}
            <div style={{ marginTop: 6 }}><TextBtn tone="sub" onClick={() => setFigOpen({ ...figOpen, [q.id]: !ownGet(figOpen, q.id) })} style={{ padding: 0, fontSize: 13 }}>{ownGet(figOpen, q.id) ? "그림 코드 닫기" : q.svg ? "그림(SVG) 고치기" : "그림(SVG) 넣기"}</TextBtn>{!q.passage && !ownGet(pasOpen, q.id) && <TextBtn tone="sub" onClick={() => { setPasOpen({ ...pasOpen, [q.id]: true }); if (qi > 0 && draft.questions[qi - 1].passage) setQ(qi, { passage: draft.questions[qi - 1].passage }); }} style={{ padding: 0, fontSize: 13, marginLeft: 10 }}>지문 넣기{qi > 0 && draft.questions[qi - 1].passage ? " (앞 문항과 같은 지문)" : ""}</TextBtn>}</div>
            {ownGet(figOpen, q.id) && (
              <div style={{ marginTop: 6 }}>
                <Field value={q.svg || ""} onChange={(v) => setQ(qi, { svg: sanitizeSvg(v) || (v.trim() ? q.svg : "") })} placeholder={'<svg viewBox="0 0 320 200" ...> … </svg>'} multiline rows={4} maxLength={20000} style={{ fontSize: 12.5, fontFamily: "ui-monospace, Consolas, monospace" }} ariaLabel={`${qi + 1}번 그림 코드`} />
                <Figure svg={q.svg} />
              </div>
            )}
            {(q.type || "mc") === "short" && (
              <Field value={q.answerText || ""} onChange={(v) => setQ(qi, { answerText: v })} placeholder="정답 (여러 개를 인정하면 | 로 구분) 예: 이온 결합|이온결합" maxLength={300} style={{ marginTop: 10, fontSize: 15 }} ariaLabel={`${qi + 1}번 정답`} />
            )}
            {q.type === "essay" && (
              <Field value={q.answerText || ""} onChange={(v) => setQ(qi, { answerText: v })} placeholder="모범 답안·채점 기준 (선택) — 학생은 채점 뒤에 봐요" multiline rows={3} maxLength={1000} style={{ marginTop: 10, fontSize: 14.5 }} ariaLabel={`${qi + 1}번 모범 답안`} />
            )}
            {(q.type || "mc") === "mc" && q.options && (
              <div style={{ marginTop: 12, padding: 12, background: C.lineSoft, borderRadius: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: C.inkMid }}>보기 {q.options.length}개</span>
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  {q.options.map((o, oi) => (
                    <div key={oi} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span aria-hidden="true" style={{ width: 20, color: C.accent, fontSize: 16, flex: "0 0 20px" }}>{mark(oi)}</span>
                      <Field value={o} onChange={(v) => setQOpt(qi, oi, v)} placeholder={`보기 ${oi + 1}`} maxLength={200} style={{ padding: "9px 11px", fontSize: 15 }} />
                      <TextBtn tone="sub" ariaLabel={`보기 ${oi + 1} 삭제`} onClick={() => delQOpt(qi, oi)} disabled={q.options.length <= 2} style={{ fontSize: 18, padding: "0 2px" }}>×</TextBtn>
                    </div>
                  ))}
                </div>
                <TextBtn onClick={() => addQOpt(qi)} disabled={q.options.length >= 12} style={{ marginTop: 8, padding: 0, fontSize: 14 }}>+ 보기 추가</TextBtn>
              </div>
            )}
            {(q.type || "mc") === "mc" && <div style={{ fontSize: 13.5, color: C.sub, margin: "14px 0 8px" }}>정답 고르기 <span style={{ fontSize: 12.5 }}>(여러 개면 보기의 절반까지)</span></div>}
            {(q.type || "mc") === "mc" && <div style={{ display: "grid", gap: 7 }}>
              {(q.options || draft.options).map((o, oi) => {
                const on = q.answers.includes(oi);
                return (
                  <CheckRow key={oi} on={on} onToggle={() => toggleAns(qi, oi)}>
                    <Check on={on} size={20} />
                    <span style={{ color: C.accent, fontSize: 16 }}>{mark(oi)}</span>
                    <span style={{ fontSize: 15.5, color: o.trim() ? C.ink : C.sub, lineHeight: 1.45 }}>{o.trim() || "(보기가 비어 있음)"}</span>
                  </CheckRow>
                );
              })}
            </div>}
            <Field value={q.explain} onChange={(v) => setQ(qi, { explain: v })} placeholder="해설 (선택)" multiline rows={1} maxLength={500} style={{ marginTop: 12, fontSize: 14.5, background: C.lineSoft }} />
            <Field value={ownGet(tagsRaw, q.id) !== undefined ? ownGet(tagsRaw, q.id) : (q.tags || []).join(", ")} onChange={(v) => { setTagsRaw({ ...tagsRaw, [q.id]: v }); setQ(qi, { tags: splitTags(v) }); }} placeholder="태그 (선택, 쉼표로) 예: 이온, 화학 반응식" maxLength={120} style={{ marginTop: 8, fontSize: 13.5, padding: "9px 11px" }} ariaLabel={`${qi + 1}번 태그`} />
          </Card>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12 }}>
        <Btn kind="soft" onClick={addQ}>+ 문제 추가</Btn>
      </div>

      <CheckRow on={draft.shuffle} onToggle={() => upd({ shuffle: !draft.shuffle })} padding={16} style={{ alignItems: "flex-start", gap: 12, marginTop: 24, borderRadius: 14, background: C.card }}>
        <Check on={draft.shuffle} />
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>문제와 보기 순서 섞기</div>
          <div style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.5 }}>푸는 사람마다 순서가 달라집니다. 답을 외워서 찍는 것을 막고 싶을 때 켜세요.</div>
        </div>
      </CheckRow>
      {keepOn != null && onKeep && (
        <CheckRow on={keepOn} onToggle={() => onKeep(!keepOn)} padding={16} style={{ alignItems: "flex-start", gap: 12, marginTop: 10, borderRadius: 14, background: C.card }}>
          <Check on={keepOn} />
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>보관하기</div>
            <div style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.5 }}>오래 안 쓰거나 배정 마감이 지나도 휴지통으로 옮기지 않아요. 바로 적용됩니다.</div>
          </div>
        </CheckRow>
      )}
      </>}

      {showProblems && problems.length > 0 && (
        <div id="em-share-problems" style={{ marginTop: 18, padding: "12px 14px", background: C.warnSoft, border: `1px solid ${C.warnLine}`, borderRadius: 12 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.warn, marginBottom: 6 }}>공유하기 전에 고쳐 주세요</div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: C.inkMid, lineHeight: 1.7 }}>
            {problems.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ display: "grid", gap: 10, marginTop: 26 }}>
        {!draft.code && draft.autoShare !== undefined && (
          <CheckRow on={!!draft.autoShare} onToggle={() => setDraft((d) => ({ ...d, autoShare: !d.autoShare }))}>
            <Check on={!!draft.autoShare} size={20} />
            <span style={{ fontSize: 14.5, lineHeight: 1.45 }}>저장할 때 공유 코드 바로 만들기</span>
          </CheckRow>
        )}
      </div>

      {shareCode && (
        <Modal title="공유 코드" onClose={() => setShareCode(null)}>
          <p style={{ fontSize: 14.5, color: C.sub, lineHeight: 1.6, margin: "0 0 16px" }}>
            이 사이트 주소와 코드를 보내면 '코드로 문제 풀기'에서 열 수 있어요. 문제를 고친 뒤에는 '다시 공유'를 눌러야 반영됩니다.
          </p>
          <div style={{ textAlign: "center", background: C.accentSoft, border: `1px solid ${C.line}`, borderRadius: 12, padding: "18px 12px", fontSize: 34, fontWeight: 800, letterSpacing: "0.14em", color: C.accent, marginBottom: 16 }}>
            {shareCode}
          </div>
          <div style={{ display: "grid", gap: 9 }}>
            <Btn kind="soft" onClick={async () => flash((await copyText(shareCode)) ? "코드를 복사했습니다." : "복사가 안 돼요. 코드를 직접 적어 주세요.")}>코드 복사</Btn>
            <Btn kind="ghost" onClick={() => setShareCode(null)}>닫기</Btn>
          </div>
        </Modal>
      )}

      {leaveAsk && (
        <Modal title="저장하지 않은 변경이 있습니다" onClose={() => setLeaveAsk(false)}>
          <p style={{ fontSize: 14.5, color: C.sub, lineHeight: 1.6, margin: "0 0 16px" }}>이대로 나가면 변경 내용이 사라집니다.</p>
          <div style={{ display: "grid", gap: 9 }}>
            <Btn onClick={async () => { const ok = await doSave(); if (ok) onBack(); }}>저장하고 나가기</Btn>
            <Btn kind="danger" onClick={onBack}>저장하지 않고 나가기</Btn>
            <Btn kind="ghost" onClick={() => setLeaveAsk(false)}>계속 편집</Btn>
          </div>
        </Modal>
      )}

      {resultsOpen && draft.code && <ResultsModal code={draft.code} ownerKey={draft.ownerKey} exam={draft} onClose={() => setResultsOpen(false)} flash={flash} />}
      <div className="em-jump" aria-label="화면 이동">
        <button className="em-btn" aria-label="맨 위로" title="맨 위로" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14.5 L12 9.5 L17 14.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        <button className="em-btn" aria-label="맨 아래로" title="맨 아래로" onClick={() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9.5 L12 14.5 L17 9.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      </div>
      {genOpen && <GenerateModal level={draft.level} onClose={() => setGenOpen(false)} onAdd={addGenerated} initScope={genInit || ""} initFiles={genFilesInit} genAvail={genAvail} subject={draft.subject} manual={manualMode} initWeak={weakInit} onPrepare={onGenPrepare} onQueue={(job) => { setGenOpen(false); if (onGenQueued) onGenQueued(job); else flash("Claude에게 요청했습니다. 완료되면 알림이 뜹니다."); }} />}
    </Shell>
  );
}

/* 이스터에그 숫자: THISISJUSTHIS 의 9:00 타이머(10배 빠르게 흐름) · KARMA COLLECTOR 의 오르다 0 으로 털리는 숫자 */
function EggCount({ kind }) {
  const [v, setV] = useState(kind === "timer" ? 540 : 0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => {
      const s = (Date.now() - t0) / 1000;
      if (kind === "timer") setV(Math.max(0, 540 - Math.floor(Math.max(0, s - 0.6) * 10)));
      else setV(s < 0.3 || s >= 2.9 ? 0 : Math.floor(Math.pow((s - 0.3) / 2.6, 2) * 9999999));
    }, 50);
    return () => clearInterval(id);
  }, [kind]);
  if (kind === "timer") return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
  return <span className={"em-w-count em-w-chrome" + (v === 0 ? " zero" : "")}>{v.toLocaleString("en-US")}</span>;
}

/* ── 화면: 코드 입력 ─────────────────────────── */
function CodeScreen({ codeInput, setCodeInput, codeErr, busy, onLoad, onBack, toast, user, onOpenCode }) {
  const server = remote().kind === "server" && !!user;
  const [d] = useHomeData(server ? user : null, server ? "server" : "local");   // 배정된 시험지(홈과 같은 캐시)
  /* 이스터에그(2026-12-10~13): 코드 칸에 2MH41K·RUNAWAY·ANECDOTE·RIPPLE 을 통째로 치면 한 줄 + 효과 → 그 테마 미리보기(이 화면에서만) + 숨은 테마 열림, 효과가 끝나면 공식 음원 링크.
     화면 장식일 뿐: 서버 요청·다른 기능 없음, 입력값을 화면에 다시 쓰지 않음(고정 문구만). 실제 코드는 이 접두어로 발급되지 않는다(worker lib/util.js codeReserved) */
  /* RIPPLE(파급효과)은 이젤 위 흰 캔버스에 붓으로 물감을 튀기고 비가 내림, 칸에 있는 동안은 누른 자리에 물감 자국 */
  const word = EGG_WORDS[codeInput] ? codeInput : "";
  const [wfx, setWfx] = useState("");
  const [fxDone, setFxDone] = useState("");   // 효과가 끝난 단어(그때 음원 링크를 보여 줌)
  const [rings, setRings] = useState([]);
  useEffect(() => {
    if (!word) return;
    let reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    const info = EGG_WORDS[word];
    eggThemeUnlockId(info.theme);
    const pref0 = themeGet();
    let n = 0;
    const ts = [];
    ts.push(setTimeout(() => { if (themeGet() === pref0) document.documentElement.setAttribute("data-theme", info.theme); }, reduce ? 0 : info.at));
    const ring = (x, y) => { const id = ++n; setRings((r) => (r.length >= 40 ? r : r.concat({ id, x, y }))); ts.push(setTimeout(() => setRings((r) => r.filter((q) => q.id !== id)), 1600)); };
    let onDown = null;
    if (reduce) setFxDone(word);
    else {
      setWfx(word);
      ts.push(setTimeout(() => { setWfx(""); setFxDone(word); }, info.ms));
      if (word === "RIPPLE") { onDown = (e) => ring(e.clientX, e.clientY); document.addEventListener("pointerdown", onDown, { passive: true }); }
      if (word === "BLACKNUT") { ts.push(setTimeout(() => eggSound("thud"), 1900)); ts.push(setTimeout(() => eggSound("laugh"), 2900)); ts.push(setTimeout(() => eggSound("beep"), 3600)); }   // 사용자 순서(2026-12-13 밤 고침): 암전 → BLACKNUT 타이핑 → 빨간 도장 쿵·번쩍 → 1초 뒤 웃음 → 웃는 중에 삐 3초 → 웃음이 작아져 삐 한가운데(5.1초)서 사라짐 → 밝아지며 테마
      if (word === "KARMA") [400, 1200, 2000, 2800].forEach((t) => ts.push(setTimeout(() => eggSound("thud"), t)));
    }
    return () => { ts.forEach(clearTimeout); eggSoundStop(); if (onDown) document.removeEventListener("pointerdown", onDown); setWfx(""); setFxDone(""); setRings([]); applyTheme(); };   // 단어를 지우거나 화면을 떠나면 원래 테마로
  }, [word]);
  /* 장난 단어(2026-12-13): FUCKU·TLQKF(한/영 키 영어로 친 욕)·HELLO·12345 같은 다섯 자에 짧은 한 줄. 욕이면 칸이 살짝 흔들림. 입력한 말을 다시 쓰지 않음, 서버에 안 물음.
     한글을 치면(한/영 키가 한글) 안내 한 줄 */
  const prank = EGG_PRANK[codeInput] || null;
  const [fromKo, setFromKo] = useState(false);   // 마지막 입력이 한글 자판이었나(영어로 바꿔 넣음)
  /* 한글 입력기가 글자를 조합하는 동안 칸 값을 바꾸면 조합 중 글자가 겹쳐 들어간다(시 → TTL). 조합 중에는 친 그대로 보여 주고(draft), 한 글자가 확정되면 영어로 바꾼다 */
  const [draft, setDraft] = useState(null);
  const composing = useRef(false);
  const koShow = draft != null && HANGUL_RE.test(draft);
  const takeCode = (v) => {
    const ko = HANGUL_RE.test(v); setFromKo(ko);
    const c = cleanCodeEgg(ko ? hangulToKeys(v) : v); setCodeInput(c);
    if (c.length >= 4 && EGG_SOUND_WORDS.some((w) => w.startsWith(c))) { eggSoundPrime(); if ("BLACKNUT".startsWith(c)) eggLaughLoad(); }   // 효과음 단어를 치는 중: 입력(사람 조작) 안에서 소리 장치를 깨워 두고, BLACKNUT 이면 웃음 파일을 미리 받음
  };
  const wrapRef = useRef(null);
  useEffect(() => {
    if (!prank || prank[0] !== "s" || !wrapRef.current || !wrapRef.current.animate) return;
    try { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (e) {}
    wrapRef.current.animate([{ transform: "translateX(0)" }, { transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(2px)" }, { transform: "translateX(0)" }], { duration: 380, easing: "ease-out" });
  }, [codeInput]);
  const eggCode = !!prank || EGG_RESERVED.some((p) => codeInput.startsWith(p));   // 이스터에그·장난 단어: 서버에 안 물으니 열기 버튼도 끈다(교차 검토)
  const eggLine = word ? EGG_WORDS[word].line : prank ? (fromKo ? prank[2] : prank[1]) : fromKo && codeInput ? "한글 자판으로 친 글자를 영어로 바꿔 넣었어요." : "";
  const eggKo = !word && !!eggLine;
  return (
    <Shell back="홈으로" backTo={onBack} toast={toast}>
      <h2 style={{ fontSize: 25, fontWeight: 800, margin: "0 0 8px" }}>풀기</h2>
      <p style={{ fontSize: 15.5, color: C.sub, lineHeight: 1.6, margin: "0 0 20px" }}>받은 다섯 자리 코드를 넣으세요.</p>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.12em", color: C.accent }}>시험 코드 입력</span>
          <QrIcon size={24} color={C.sub} />
        </div>
        <div ref={wrapRef} style={{ position: "relative" }} onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={(e) => { composing.current = false; setDraft(null); takeCode(e.target.value || ""); }}
          onBlur={(e) => { if (composing.current) { composing.current = false; setDraft(null); takeCode(e.target.value || ""); } }}>
        <Field
          value={draft != null ? draft : codeInput}
          onChange={(v) => { setDraft(composing.current ? v : null); takeCode(v); }}   // 조합 중에도 상태는 바로 갱신(영어도 조합으로 보내는 폰 키보드에서 버튼이 안 켜지던 것, 교차 검토), 칸 표시만 친 그대로
          onEnter={() => !composing.current && codeInput.length === 5 && !eggCode && !busy && onLoad()}
          placeholder="코드 다섯 자리"
          maxLength={8}
          ariaLabel="공유 코드"
          style={{ fontSize: 30, fontWeight: 800, letterSpacing: "0.32em", textIndent: "0.32em", textAlign: "center", padding: "16px 12px", textTransform: "uppercase", borderRadius: 14, ...(koShow ? { color: "transparent", caretColor: "transparent" } : {}) }}
        />
        {/* 한글 입력기가 조합하는 동안 칸 속 글자는 숨기고, 바꾼 영어(codeInput)를 위에 겹쳐 보여 준다 → 치는 즉시 영어로 보임(2026-12-13 사용자) */}
        {koShow && <div className="em-ko-live" aria-hidden="true" style={{ position: "absolute", inset: 0, boxSizing: "border-box", border: `1px solid ${C.accent}`, borderRadius: 14, background: C.field, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none", fontFamily: FONT, fontSize: 30, fontWeight: 800, letterSpacing: "0.32em", textIndent: "0.32em", color: C.ink, whiteSpace: "pre" }}>{codeInput}<span className="em-ko-caret" style={{ display: "inline-block", width: 2, height: "1.1em", marginLeft: "-0.22em", background: C.accent }} /></div>}
        </div>
        <div aria-hidden="true" style={{ display: "flex", justifyContent: "center", gap: 10, margin: "12px 0 2px" }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} style={{ width: 10, height: 10, borderRadius: 999, background: i < codeInput.length ? C.accent : C.lineSoft, border: `1px solid ${i < codeInput.length ? C.accent : C.line}`, transition: "background .15s" }} />
          ))}
        </div>
        <p id="egg2r" role="status" lang={eggKo ? "ko" : word ? EGG_WORDS[word].lang : "en"} style={{ margin: eggLine ? "12px 0 0" : 0, textAlign: "center", fontWeight: eggKo ? 700 : 800, fontSize: eggKo ? 15 : undefined, lineHeight: 1.5, letterSpacing: eggKo ? 0 : "0.06em", color: eggKo ? C.sub : C.ink }}>{eggLine}</p>
        {wfx === "RUNAWAY" && <div className="em-w-fx em-w-runaway" aria-hidden="true"><div className="em-w-key" /><div className="em-w-title">RUNAWAY</div></div>}
        {wfx === "ANECDOTE" && <div className="em-w-fx em-w-anecdote" aria-hidden="true"><div className="em-w-type">THE ANECDOTE</div></div>}
        {wfx === "RIPPLE" && <div className="em-w-fx em-w-ripple" aria-hidden="true">
          <div className="em-w-easel"><div className="em-w-canvas"><svg viewBox="0 0 200 170" preserveAspectRatio="none">
            {EGG_FLICK.map(([x, y, rx, ry, rot, k, o], i) => <g key={i} transform={`rotate(${rot} ${x * 2} ${y * 1.7})`}><ellipse className="em-w-dot" cx={x * 2} cy={y * 1.7} rx={rx * 2} ry={ry * 1.7} fill={k ? "#141414" : "#C8101C"} style={{ animationDelay: `${0.85 + o * 1.6}s` }} /></g>)}
          </svg></div></div>
          {EGG_RAIN.map(([x, d, r], i) => <span key={i} className={"em-w-drop" + (r ? " r" : "")} style={{ left: x + "%", animationDelay: d + "s" }} />)}
          <div className="em-w-pt">파급효과</div>
        </div>}
        {rings.map((r) => <span key={r.id} className="em-w-tap" aria-hidden="true" style={{ left: r.x, top: r.y }} />)}
        {wfx === "FEIN" && <div className="em-w-fx em-w-fein" aria-hidden="true">
          <div className="em-w-jump"><div className="em-w-big">FE!N</div></div>
          <svg className="em-w-seis" viewBox="0 0 400 60" preserveAspectRatio="none"><polyline points={EGG_SEIS} fill="none" stroke="#E0283C" strokeWidth="1.6" /></svg>
          <div className="em-w-mag">M 1.3</div>
        </div>}
        {wfx === "JUSTHIS" && <div className="em-w-fx em-w-justhis" aria-hidden="true">
          <div className="em-w-timer"><EggCount kind="timer" /></div>
          {/* 커버 글씨 느낌(두껍고 세로로 길쭉, 가장자리가 울퉁불퉁, 한 낱말로 붙음): 글꼴을 늘리고 SVG 필터로 일그러뜨림, 커버 그림은 안 씀 */}
          <svg width="0" height="0" style={{ position: "absolute" }}><filter id="emWarp"><feTurbulence type="fractalNoise" baseFrequency="0.018 0.07" numOctaves="2" seed="7" /><feDisplacementMap in="SourceGraphic" scale="7" /></filter></svg>
          <div className="em-w-slams">{["THIS", "IS", "JUSTHIS"].map((t, i) => <span key={t} className="em-w-slam" style={{ animationDelay: `${1.2 + i * 0.55}s` }}>{t.split("").map((ch, k) => <span key={k} style={{ display: "inline-block", transform: `translateY(${((i * 5 + k * 3) % 5) - 2}px) rotate(${((i * 7 + k * 5) % 7) - 3}deg)` }}>{ch}</span>)}</span>)}</div>
        </div>}
        {wfx === "IEFJSL" && <div className="em-w-fx em-w-sky" aria-hidden="true">
          {[[4, 12, 0], [52, 26, 0.4], [18, 52, 0.2], [60, 70, 0.6], [-6, 84, 0.3]].map(([x, y, d], i) => <span key={"c" + i} className="em-w-cloud" style={{ left: x + "%", top: y + "%", animationDelay: -d + "s" }} />)}
          <svg className="em-w-plane" viewBox="0 0 40 40" width="58" height="58"><path d="M2 20 L38 6 L26 36 L20 24 Z" fill="#1F63D6" /><path d="M20 24 L38 6" stroke="#0E3E9A" strokeWidth="1.5" /></svg>
          <div className="em-w-ko" style={{ color: "#fff", textShadow: "0 3px 0 #1F63D6, 0 8px 22px rgba(31,99,214,.35)" }}>IE러니</div>
        </div>}
        {wfx === "DKCLADP" && <div className="em-w-fx em-w-morning" aria-hidden="true">
          {/* 아침에(커버: 종이 위 펜 스케치 + 창에 번진 노란 수채 햇빛): 펜 선이 그려지고 → 수채가 번지고 해가 뜨고 → 창으로 햇살이 들어오고 → 글씨를 펜으로 씀 */}
          <div className="em-w-rays" /><div className="em-w-glow" />
          <svg className="em-w-sketch" viewBox="0 0 200 150">
            <defs>
              <radialGradient id="emWash" cx="50%" cy="72%" r="72%"><stop offset="0" stopColor="#FFE680" /><stop offset=".45" stopColor="#FBB648" /><stop offset=".8" stopColor="#F2873A" /><stop offset="1" stopColor="#E9703A" stopOpacity=".6" /></radialGradient>
              <clipPath id="emWin"><rect x="36" y="14" width="128" height="86" /></clipPath>
              <filter id="emWater" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="3" /><feDisplacementMap in="SourceGraphic" scale="9" /><feGaussianBlur stdDeviation="0.8" /></filter>
              <filter id="emPen"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="5" /><feDisplacementMap in="SourceGraphic" scale="1.3" /></filter>
              <filter id="emBloom" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            </defs>
            <rect className="em-w-bleed" x="30" y="10" width="140" height="94" fill="#FBB648" filter="url(#emWater)" />
            <g clipPath="url(#emWin)" filter="url(#emWater)"><rect className="em-w-wash" x="36" y="14" width="128" height="86" fill="url(#emWash)" /></g>
            <g clipPath="url(#emWin)"><circle className="em-w-sun" cx="100" cy="76" r="12" fill="#FFF6C8" filter="url(#emBloom)" /></g>
            <g className="em-w-ink" fill="none" stroke="#1E1E1E" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" filter="url(#emPen)">
              <path d="M38 16 H162 V98 H38 Z" /><path d="M100 16 V98 M38 57 H162" /><path d="M44 96 V80 H52 V70 H60 V84 H70 V66 H78 V90" /><path d="M126 96 V76 H136 V64 H146 V96" />
              <path d="M28 104 H172" /><path d="M32 104 L26 140 M168 104 L174 140" /><rect x="118" y="110" width="36" height="24" /><circle cx="58" cy="124" r="10" /><circle cx="58" cy="124" r="3" />
            </g>
          </svg>
          <svg className="em-w-title" viewBox="0 0 200 44"><text x="100" y="32" textAnchor="middle" filter="url(#emPen)">아침에</text></svg>
        </div>}
        {wfx === "BLACKNUT" && <div className="em-w-fx em-w-blacknut" aria-hidden="true"><div className="em-w-bnshake">
          <div className="em-w-bntype">{"BLACKNUT".split("").map((ch, i) => <span key={i} style={{ animationDelay: `${0.45 + i * 0.13}s` }}>{ch}</span>)}<i className="em-w-caret" /></div>
          <div className="em-w-stamp">CENSORED</div>
        </div><div className="em-w-bndim" /></div>}
        {wfx === "KARMA" && <div className="em-w-fx em-w-karma" aria-hidden="true">
          {/* KARMA COLLECTOR(KC3, 2025): 커버의 검정 + 크롬 뼈, 평 "느리지만 긴장을 놓지 않는" → 어둠이 조여 오고, 쿵마다 크롬 척추뼈가 하나씩 쌓이며 업보가 쌓였다가 0 으로 수금 → 크롬 KC 가 박히고 빛이 훑고 지나감 */}
          <div className="em-w-stage">
            <svg className="em-w-spine" viewBox="0 0 60 200"><defs><linearGradient id="emChr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".45" stopColor="#8D949C" /><stop offset=".55" stopColor="#3A3F46" /><stop offset="1" stopColor="#D7DCE3" /></linearGradient></defs><g key={0} className="em-w-vert" style={{ animationDelay: "0.4s" }}><rect x="14" y="12" width="32" height="30" rx="9" fill="url(#emChr)" /><path d="M14 22 L2 16 M46 22 L58 16 M30 42 V58" stroke="url(#emChr)" strokeWidth="5" strokeLinecap="round" /></g><g key={1} className="em-w-vert" style={{ animationDelay: "1.2s" }}><rect x="14" y="58" width="32" height="30" rx="9" fill="url(#emChr)" /><path d="M14 68 L2 62 M46 68 L58 62 M30 88 V104" stroke="url(#emChr)" strokeWidth="5" strokeLinecap="round" /></g><g key={2} className="em-w-vert" style={{ animationDelay: "2.0s" }}><rect x="14" y="104" width="32" height="30" rx="9" fill="url(#emChr)" /><path d="M14 114 L2 108 M46 114 L58 108 M30 134 V150" stroke="url(#emChr)" strokeWidth="5" strokeLinecap="round" /></g><g key={3} className="em-w-vert" style={{ animationDelay: "2.8s" }}><rect x="14" y="150" width="32" height="30" rx="9" fill="url(#emChr)" /><path d="M14 160 L2 154 M46 160 L58 154 M30 180 V196" stroke="url(#emChr)" strokeWidth="5" strokeLinecap="round" /></g></svg>
            <div className="em-w-squeeze"><EggCount kind="karma" /><div className="em-w-cap">KARMA · COLLECTED</div></div>
          </div>
          <div className="em-w-kcwrap"><div className="em-w-chrome em-w-kcbig">KC</div><div className="em-w-cap">KARMA COLLECTOR</div></div>
        </div>}
        {wfx === "RNLFH" && <div className="em-w-fx em-w-gwiro" aria-hidden="true">
          <div className="em-w-rec">
            <svg className="em-w-rectext" viewBox="0 0 200 200"><defs><path id="emRecP" d="M100,100 m-90,0 a90,90 0 1,1 180,0 a90,90 0 1,1 -180,0" /></defs><text><textPath href="#emRecP">BACK TO THE SOUL FLIGHT · NAUL · BACK TO THE SOUL FLIGHT · NAUL ·</textPath></text></svg>
            <div className="em-w-disc" />
          </div>
          <div className="em-w-ko2">귀로</div>
        </div>}
        {wfx === "2MH41K" && <div className="em-2mh-fx" aria-hidden="true"><div className="em-2mh-house">{EGG_APPLE ? EGG_EMOJI : EGG_IMG.map((u, i) => <img key={i} src={u} alt="" />)}</div></div>}
        {word && <p style={{ margin: "6px 0 0", textAlign: "center", fontSize: 13, color: C.sub }}>계정 → 화면 색에 {eggThemeById(EGG_WORDS[word].theme).label} 가 생겼어요</p>}
        {word && fxDone === word && <p style={{ margin: "10px 0 0", textAlign: "center" }}><a href={EGG_WORDS[word].url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 14, fontWeight: 700, color: C.accent }}>Spotify 에서 듣기 ↗</a></p>}
        {codeErr && <p role="alert" style={{ color: C.bad, fontSize: 14, margin: "12px 0 0", lineHeight: 1.5 }}>{codeErr}</p>}
        <div style={{ marginTop: 14 }}>
          <Btn onClick={onLoad} disabled={busy || eggCode || codeInput.length !== 5}>
            {busy ? "여는 중…" : "시험지 열기"}
          </Btn>
        </div>
      </Card>
      {server && <div style={{ marginTop: 18 }}><AssignList d={d} onOpen={onOpenCode} /></div>}
    </Shell>
  );
}

/* ── 화면: 응시 ──────────────────────────────── */
/* ── 풀기 화면: 결과 직접 입력 ──────────────────────
   1) 채점자(출제자·관리자·제한 관리자) 아이디/비밀번호 확인 → 2) 모든 문항이 정답으로 체크된 상태에서 틀린 문항만 고쳐 기록.
   기록은 지금 응시 중인 계정의 결과로 남고, 활동 기록에는 채점자가 남는다. 비밀번호는 저장하지 않고 요청에만 쓴다. */
function ManualResultModal({ run, onClose, onDone }) {
  const mnums = qNums(run.questions);
  const [gid, setGid] = useState("");
  const [gpw, setGpw] = useState("");
  const [grader, setGrader] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState(() => run.questions.map((q) => ({ q, ok: true, m: (q.type || "mc") === "mc" ? [...(q.answers || [])] : [], t: "" })));
  const [self, setSelf] = useState(false);    // 로그인한 계정이 출제자·관리자라 비밀번호 없이 채점자
  const [why, setWhy] = useState(null);       // 비밀번호가 필요할 때: { via: "assign"|"share", ownerName, dueAt }
  const [probing, setProbing] = useState(true);
  /* 창을 열면 아이디 없이 먼저 물어본다 → 출제자·관리자면 바로 입력 화면, 아니면 배정/공유 여부를 보여 주고 채점자 확인 */
  useEffect(() => {
    let alive = true;
    remote().graderCheck({ code: run.code }).then((r) => {
      if (!alive) return;
      setProbing(false);
      if (r.ok) { setSelf(true); setGrader(r.grader); fillKey(r.key); }
      else if (r.error === "need_grader") setWhy({ via: r.via, ownerName: r.ownerName || "", dueAt: r.dueAt || 0 });
    }).catch(() => alive && setProbing(false));
    return () => { alive = false; };
  }, [run.code]);
  /* 정답 뺀 응시용 시험지면 채점자 확인 응답의 정답(key)으로 '모두 정답' 기본값을 채운다(12-11) */
  const fillKey = (key) => {
    if (!run.masked || !Array.isArray(key)) return;
    const kq = new Map(runWithKey(run, key).questions.map((q) => [String(q.id), q]));
    setRows((rs) => rs.map((r) => { const q = kq.get(String(r.q.id)) || r.q; return { ...r, q, m: (q.type || "mc") === "mc" && r.ok ? [...(q.answers || [])] : r.m }; }));
  };
  const check = async () => {
    if (!gid.trim() || !gpw) return setErr("아이디와 비밀번호를 넣어 주세요.");
    setBusy(true); setErr("");
    const r = await remote().graderCheck({ code: run.code, graderId: gid.trim(), graderPw: gpw });
    setBusy(false);
    if (!r.ok) return setErr(r.error === "forbidden" ? "이 시험지를 만든 계정이나 관리자 계정만 결과를 직접 입력할 수 있습니다." : errMsg(r));
    setGrader(r.grader); fillKey(r.key);
  };
  const save = async () => {
    setBusy(true); setErr("");
    const toOrig = (q, arr) => arr.map((i) => (q.perm && q.perm[i] != null ? q.perm[i] : i)).sort((a, b) => a - b);
    const detail = rows.map((r) => ({ q: r.q.id, m: toOrig(r.q, r.m), ok: r.ok, ...((r.q.type || "mc") !== "mc" ? { t: r.t.slice(0, 500) } : {}) }));
    const r = await remote().resultManual(self ? { code: run.code, entry: { v: 2, detail } } : { code: run.code, graderId: gid.trim(), graderPw: gpw, entry: { v: 2, detail } });
    setBusy(false);
    if (r.error === "need_grader") { setSelf(false); setGrader(null); setWhy(null); return setErr("이 계정은 이제 이 시험지의 채점자가 아니에요. 출제자나 관리자 계정으로 확인해 주세요."); }
    if (!r.ok) return setErr(errMsg(r));
    setGpw("");
    onDone(r);
  };
  const okCount = rows.filter((r) => r.ok).length;
  const setRow = (i, patch) => setRows(rows.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return (
    <Modal title={grader ? `결과 직접 입력 · 채점 ${grader.name}${self ? " (내 계정)" : ""}` : "결과 직접 입력 · 계정 확인"} onClose={onClose} wide={!!grader} closeOnBackdrop={false}>
      {probing ? <p style={{ fontSize: 14, color: C.sub, margin: 0 }}>확인하는 중…</p> : !grader ? (
        <>
          {why && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: "0 0 10px" }}>
              <Badge tone={why.via === "assign" ? "accent" : "neutral"}>{why.via === "assign" ? "배정받은 시험" : "공유받은 시험"}</Badge>
              <span style={{ fontSize: 13.5, color: C.inkMid }}>{why.via === "assign" ? `${why.ownerName || "출제자"} 선생님이 배정한 시험지예요${why.dueAt ? ` · ${fmtDateTime(why.dueAt)} 마감` : ""}.` : `${why.ownerName || "출제자"}님이 만든 시험지를 공유 코드로 연 거예요.`}</span>
            </div>
          )}
          <p style={{ fontSize: 14, color: C.inkMid, margin: "0 0 12px", lineHeight: 1.55 }}>{why ? "내가 만든 시험지가 아니라서, 이 시험지를 만든 계정이나 관리자 계정으로 확인해야" : "이 시험지를 만든 계정이나 관리자 계정으로 확인하면"} 종이로 푼 결과 등을 문항별로 직접 입력할 수 있습니다. 기록은 지금 로그인한 계정의 결과로 저장됩니다.</p>
          <div style={{ display: "grid", gap: 8 }}>
            <Field value={gid} onChange={setGid} placeholder="채점자 아이디" ariaLabel="채점자 아이디" autoFocus />
            <Field value={gpw} onChange={setGpw} placeholder="비밀번호" type="password" ariaLabel="채점자 비밀번호" onEnter={check} />
          </div>
          {err && <p role="alert" style={{ color: C.bad, fontSize: 13.5, margin: "8px 0 0" }}>{err}</p>}
          <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
            <Btn onClick={check} disabled={busy}>확인</Btn>
            <Btn kind="ghost" onClick={onClose}>닫기</Btn>
          </div>
        </>
      ) : (
        <>
          <p style={{ fontSize: 14, margin: "0 0 8px", lineHeight: 1.5 }}>모든 문항이 <b>정답</b>으로 체크되어 있습니다. 틀린 문항의 배지를 누르거나 학생이 고른 보기를 눌러 고치세요. <b>{okCount}/{rows.length}</b></p>
          <div style={{ display: "grid", gap: 8, maxHeight: "55vh", overflowY: "auto" }}>
            {rows.map((r, i) => {
              const q = r.q, textQ = (q.type || "mc") !== "mc", answers = q.answers || [];
              const pick = (oi) => { const m = r.m.includes(oi) ? r.m.filter((x) => x !== oi) : [...r.m, oi].sort((a, b) => a - b); setRow(i, { m, ok: m.length > 0 && sameSet(m, answers) }); };
              return (
                <div key={q.id} style={{ border: `1px solid ${r.ok ? C.good : C.line}`, background: r.ok ? C.goodSoft : C.card, borderRadius: 12, padding: "10px 12px" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                    <button className="em-btn" onClick={() => setRow(i, { ok: !r.ok })} aria-pressed={r.ok} title="정답/오답 바꾸기" style={{ flex: "0 0 auto", border: "none", background: "none", padding: 0, cursor: "pointer", minHeight: 32 }}><Badge tone={r.ok ? "good" : "bad"}>{r.ok ? "정답" : "오답"}</Badge></button>
                    <div style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, lineHeight: 1.45 }}>{mnums[i]}. {branchText(q.text, mnums[i])}{textQ && <span style={{ color: C.sub, fontWeight: 400 }}> · {QTYPE_KO[q.type]}</span>}</div>
                  </div>
                  {!textQ && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }} role="group" aria-label={`${mnums[i]}번 고른 보기`}>
                      {(q.options || []).map((o, oi) => {
                        const on = r.m.includes(oi), isAns = answers.includes(oi);
                        return (
                          <button key={oi} className="em-btn" onClick={() => pick(oi)} aria-pressed={on}
                            style={{ fontFamily: FONT, fontSize: 13.5, padding: "6px 10px", borderRadius: 999, cursor: "pointer", border: `1.5px solid ${on ? C.accent : isAns ? C.good : C.line}`, background: on ? C.accentSoft : C.field, color: on ? C.accent : C.ink, maxWidth: "100%", textAlign: "left" }}>
                            <span style={{ fontWeight: 800, marginRight: 4 }}>{mark(oi)}</span>{o}{isAns ? <span style={{ color: C.good, fontSize: 11.5, marginLeft: 4 }}>정답</span> : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {textQ && <Field value={r.t} onChange={(v) => setRow(i, { t: v })} placeholder={q.type === "short" ? "학생이 적은 답 (선택)" : "학생이 적은 서술 (선택)"} multiline={q.type === "essay"} rows={q.type === "essay" ? 3 : 1} maxLength={500} style={{ marginTop: 8, fontSize: 14 }} ariaLabel={`${mnums[i]}번 학생 답`} />}
                  {textQ && q.type === "short" && <div style={{ fontSize: 12.5, color: C.sub, marginTop: 6 }}>정답 {String(q.answerText || "").split("|").join(" / ")}</div>}
                </div>
              );
            })}
          </div>
          {err && <p role="alert" style={{ color: C.bad, fontSize: 13.5, margin: "8px 0 0" }}>{err}</p>}
          <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
            <Btn onClick={save} disabled={busy}>{okCount}/{rows.length} 로 기록</Btn>
            <Btn kind="ghost" onClick={onClose}>닫기</Btn>
          </div>
        </>
      )}
    </Modal>
  );
}

function TakeScreen({ run, picked, togglePick, typed, setTyped, name, setName, onSubmit, onExit, toast, onPrint, user, onManualDone, onPaper }) {
  const [confirm, setConfirm] = useState(false);
  const [manual, setManual] = useState(false);   // 결과 직접 입력 창(채점자 계정 확인 → 문항별 정오)
  const loggedIn = useMemo(() => !!(authGet() && authGet().token), []);   // 렌더마다 localStorage 를 읽지 않게
  const multi = run.questions.some((q) => (q.answers || []).length > 1 || q.na > 1);   // na = 정답 뺀 응시용 시험지의 정답 개수
  const nums = qNums(run.questions);
  /* 인쇄: 풀기 화면은 누구든 정답·해설 없는 문제지가 기본(2026-12-12 사용자 지시). 선생님·관리자·출제자 미리 보기는 '정답 포함' 버튼을 따로 */
  const printFull = !!run.preview || (user && user.role !== "student");
  const printQ = { title: run.title, desc: run.desc, subject: run.subject, code: run.code, level: run.level, options: run.options, questions: run.questions };
  /* 제한 시간: 0.5초마다 남은 시간을 계산하고 0이 되면 한 번만 자동 제출 */
  const submitRef = useRef(onSubmit); submitRef.current = onSubmit;
  const limitSec = (run.timeLimit || 0) * 60;
  const calcLeft = () => Math.min(limitSec, Math.max(0, limitSec - Math.floor((Date.now() - run.startedAt) / 1000)));   // 기기 시계를 뒤로 돌려도 제한 시간보다 길어지지 않게
  const [left, setLeft] = useState(limitSec ? calcLeft() : null);
  useEffect(() => {
    if (!limitSec) return;
    let fired = false;
    const id = setInterval(() => { const l = calcLeft(); setLeft(l); if (l <= 0 && !fired) { fired = true; clearInterval(id); submitRef.current(); } }, 500);
    return () => clearInterval(id);
  }, [run]);
  const answered = run.questions.filter((q) => ((q.type || "mc") === "mc" ? (ownGet(picked, q.id) || []).length : (ownGet(typed, q.id) || "").trim())).length;
  const unanswered = run.questions.length - answered;

  const submit = () => (unanswered > 0 ? setConfirm(true) : onSubmit());
  /* 보기 방식: 문제지(편집 화면의 문제지와 같은 종이 모양, 기본) / 크게 보기(문항마다 큰 카드). 이 브라우저에 기억 */
  const [view, setViewRaw] = useState(() => { try { return localStorage.getItem(LS_PREFIX + "takeView") || "paper"; } catch (e) { return "paper"; } });
  const setView = (v) => { setViewRaw(v); try { localStorage.setItem(LS_PREFIX + "takeView", v); } catch (e) {} };
  const level = LEVELS.indexOf(run.level) >= 0 ? run.level : "기본";
  const kindLabel = useMemo(() => { try { return quizKindLabel(printableItems(run)); } catch (e) { return ""; } }, [run]);

  return (
    <Shell back="나가기" backTo={onExit} toast={toast} wide={view === "paper"}>
      <h2 style={{ fontSize: 25, fontWeight: 800, margin: "0 0 6px" }}>{run.title}</h2>
      {run.desc && <p style={{ fontSize: 15, color: C.inkMid, lineHeight: 1.6, margin: "0 0 10px", whiteSpace: "pre-wrap" }}>{run.desc}</p>}
      <p style={{ fontSize: 14.5, color: C.sub, margin: "0 0 14px" }}>
        {run.owner ? `${run.owner} 출제 · ` : ""}{run.partial ? "틀린 문제만 다시 풉니다 · " : ""}문제 {run.questions.length}개{run.timeLimit ? ` · 제한 ${run.timeLimit}분` : ""}{multi ? " · 정답이 여러 개인 문제가 있습니다" : ""}{run.preview ? " · 응시 기간 밖(출제자 미리 보기)" : ""}
        {onPrint && !run.partial && <> · <TextBtn onClick={() => onPrint(printQ, true)} style={{ padding: "10px 0", margin: "-10px 0", minHeight: 0, fontSize: 14 }}>문제지 인쇄·PDF</TextBtn></>}
        {onPrint && !run.partial && printFull && !run.masked && <> · <TextBtn tone="sub" onClick={() => onPrint(printQ, false)} style={{ padding: "10px 0", margin: "-10px 0", minHeight: 0, fontSize: 14 }}>정답 포함 인쇄</TextBtn></>}
        {loggedIn && onManualDone && !run.partial && !run.preview && <> · <TextBtn onClick={() => setManual(true)} style={{ padding: "10px 0", margin: "-10px 0", minHeight: 0, fontSize: 14 }}>결과 직접 입력</TextBtn></>}
      </p>
      {manual && <ManualResultModal run={run} onClose={() => setManual(false)} onDone={(r) => { setManual(false); onManualDone(r); }} />}
      {/* 풀이 방식: 종이로 풀고 답만 입력하면 점수는 그대로, 풀이 시간 통계에서만 빠진다. 제한 시간이 있는 시험은 화면 풀이만(시간 우회 방지) */}
      {onPaper && !run.partial && !run.preview && !run.timeLimit && (
        <div role="group" aria-label="풀이 방식" style={{ margin: "0 0 8px" }}>
          <Seg value={run.paper ? "paper" : "screen"} onChange={(v) => onPaper(v === "paper")} items={[["screen", "화면으로 풀기"], ["paper", "종이로 풀고 답 입력"]]} />
          {run.paper && <p style={{ fontSize: 13.5, color: C.sub, margin: "6px 0 0", lineHeight: 1.5 }}>문제지를 인쇄해 풀고, 고른 답을 아래에 입력해 제출하세요. 점수는 그대로 기록되고, 풀이 시간 통계에서는 빠집니다.{onPrint && <> <TextBtn onClick={() => onPrint(printQ, true)} style={{ padding: 0, minHeight: 0, fontSize: 13.5 }}>문제지 인쇄</TextBtn></>}</p>}
        </div>
      )}
      <div role="group" aria-label="보기 방식" style={{ margin: "0 0 4px" }}><Seg value={view} onChange={setView} items={[["paper", "문제지"], ["card", "크게 보기"]]} /></div>

      <div style={{ position: "sticky", top: 0, zIndex: 10, background: C.bg, padding: "8px 14px 12px" }}>{/* 좌우 안쪽 여백(답한 수가 오른쪽 끝에 붙던 문제, 2026-12-12) */}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, color: C.sub, marginBottom: 6 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {left != null && <Badge tone={left < 60 ? "bad" : left < 300 ? "warn" : "accent"}>⏱ {fmtClock(left)}</Badge>}
            <span>답한 문제</span>
          </span>
          <span style={{ fontWeight: 700, color: C.inkMid }}>
            {answered} / {run.questions.length}
          </span>
        </div>
        <ProgressBar value={answered} max={run.questions.length} />
      </div>

      {!run.partial && !loggedIn && (
        <Field value={name} onChange={(v) => setName(v)} placeholder="이름 (선택) — 출제자에게 보여요" maxLength={20} style={{ marginBottom: 14, fontSize: 15 }} />
      )}

      {view === "paper" ? (
        <div className="em-paper" style={{ "--pac": LEVEL_COLOR[level], "--pacs": LEVEL_SOFT[level] }}>
          <div className="pp-hd">
            <div className="pp-tag"><span>{run.subject || "시험지"}</span><span>{level}</span></div>
            <div className="pp-ttl">{run.title}</div>
            {kindLabel ? <div className="pp-kind">{kindLabel}</div> : <span />}
          </div>
          {run.desc && <div className="pp-box">{run.desc}</div>}
          <div className="pp-cols">
            {run.questions.map((q, qi) => {
              const mine = ownGet(picked, q.id) || [], type = q.type || "mc";
              const opts = type === "mc" ? q.options || [] : [];
              const showPas = !!q.passage && (qi === 0 || run.questions[qi - 1].passage !== q.passage);
              const done = type === "mc" ? mine.length > 0 : !!(ownGet(typed, q.id) || "").trim();
              const sp = splitQ(branchText(q.text, nums[qi]));
              return (
                <div key={q.id} className={"em-pq take" + (done ? " done" : "")}>
                  {showPas && <div className="pq-pas"><M t={q.passage} /></div>}
                  <div className="pq-h" style={{ paddingRight: 0 }}>
                    <span className="pq-n">{nums[qi]}.</span>
                    <span className="pq-t"><M t={sp.lead} />{type === "short" ? <span className="pq-sub"> (주관식)</span> : type === "essay" ? <span className="pq-sub"> (서술형)</span> : ((q.answers || []).length > 1 || q.na > 1) ? <span className="pq-sub"> (정답 여러 개)</span> : null}</span>
                    {q.src && <span className="pq-src">원본 {q.src}</span>}
                  </div>
                  {q.svg && <div className="pq-fig"><Figure svg={q.svg} style={{ margin: 0 }} /></div>}
                  <QRest rest={sp.rest} />
                  {type === "mc" && (
                    <div className={"pq-opts " + (opts.every((o) => String(o).length <= 14) ? "two" : "one")} role="group" aria-label={`${nums[qi]}번 보기`}>
                      {opts.map((o, oi) => (
                        <button key={oi} type="button" className="pq-pick" aria-pressed={mine.includes(oi)} onClick={() => togglePick(q.id, oi)}>
                          <span className="pq-m">{mark(oi)}</span><span className="pq-ot"><M t={o} /></span>
                        </button>
                      ))}
                    </div>
                  )}
                  {type === "short" && <input className="pq-ans" value={ownGet(typed, q.id) || ""} onChange={(e) => setTyped((t) => ({ ...(t || {}), [q.id]: e.target.value }))} maxLength={200} placeholder="답:" aria-label={`${nums[qi]}번 답`} />}
                  {type === "essay" && <textarea className="pq-ans" value={ownGet(typed, q.id) || ""} onChange={(e) => setTyped((t) => ({ ...(t || {}), [q.id]: e.target.value }))} maxLength={2000} placeholder="답을 문장으로 적어 주세요" aria-label={`${nums[qi]}번 답`} />}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
      <div style={{ display: "grid", gap: 12 }}>
        {run.questions.map((q, qi) => {
          const mine = ownGet(picked, q.id) || [];
          const prev = run.questions[qi - 1];
          return (
            <React.Fragment key={q.id}>
            {q.passage && (!prev || prev.passage !== q.passage) && <PassageBox text={q.passage} />}
            <Card style={{ padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}><span style={{ fontSize: 14.5, fontWeight: 700, color: C.accent }}>{nums[qi]}번</span><SrcPill src={q.src} /></div>
              <QCardText text={branchText(q.text, nums[qi])} svg={q.svg} suffix={q.type && q.type !== "mc" && <span style={{ fontSize: 13, color: C.sub, fontWeight: 600 }}> · {QTYPE_KO[q.type]}</span>} />
              {(q.type || "mc") !== "mc" && (
                <Field value={ownGet(typed, q.id) || ""} onChange={(v) => setTyped((t) => ({ ...(t || {}), [q.id]: v }))} placeholder={q.type === "essay" ? "답을 문장으로 적어 주세요" : "답을 적어 주세요"} multiline={q.type === "essay"} rows={q.type === "essay" ? 5 : 2} maxLength={q.type === "essay" ? 2000 : 200} ariaLabel={`${nums[qi]}번 답`} />
              )}
              {(q.type || "mc") === "mc" && <div style={{ display: "grid", gap: 7 }} role="group" aria-label={`${nums[qi]}번 보기`}>
                {q.options.map((o, oi) => {
                  const on = mine.includes(oi);
                  return (
                    <CheckRow key={oi} on={on} onToggle={() => togglePick(q.id, oi)} padding="10px 12px" style={{ minHeight: 52, borderRadius: 14, boxSizing: "border-box" }}>
                      <span aria-hidden="true" style={{ width: 30, height: 30, flex: "0 0 30px", borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14.5, fontWeight: 800, border: `1.5px solid ${on ? C.accent : C.line}`, background: on ? C.accent : C.field, color: on ? C.onAccent : C.accent, transition: "background .15s" }}>{oi + 1}</span>
                      <span style={{ fontSize: 16, lineHeight: 1.45, color: on ? C.ink : C.inkMid, fontWeight: on ? 600 : 400, flex: 1 }}><M t={o} /></span>
                      {on && <span aria-hidden="true" style={{ color: C.accent, fontWeight: 800, fontSize: 16, flex: "0 0 auto" }}>✓</span>}
                    </CheckRow>
                  );
                })}
              </div>}
            </Card>
            </React.Fragment>
          );
        })}
      </div>
      )}
      <p style={{ fontSize: 14, color: unanswered ? C.bad : C.good, textAlign: "center", margin: "20px 0 10px" }}>
        {unanswered ? `아직 답을 고르지 않은 문제가 ${unanswered}개 있습니다.` : "모든 문제에 답했습니다."}
      </p>
      <Btn onClick={submit}>제출하고 채점 보기</Btn>

      <div className="em-jump" aria-label="화면 이동">
        <button className="em-btn" aria-label="맨 위로" title="맨 위로" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14.5 L12 9.5 L17 14.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        <button className="em-btn" aria-label="맨 아래로" title="맨 아래로" onClick={() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9.5 L12 14.5 L17 9.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      </div>
      {confirm && (
        <Modal title="그대로 제출할까요?" onClose={() => setConfirm(false)}>
          <p style={{ fontSize: 14.5, color: C.sub, lineHeight: 1.6, margin: "0 0 16px" }}>답하지 않은 문제 {unanswered}개는 오답으로 채점됩니다.</p>
          <div style={{ display: "grid", gap: 9 }}>
            <Btn onClick={() => { setConfirm(false); onSubmit(); }}>제출하기</Btn>
            <Btn kind="ghost" onClick={() => setConfirm(false)}>더 풀기</Btn>
          </div>
        </Modal>
      )}
    </Shell>
  );
}

/* ── 화면: 결과 ──────────────────────────────── */
/* run.past 가 있으면 분석 리포트 기록에서 다시 연 결과(같은 화면·같은 버튼). readOnly = 선생님이 학생 기록을 볼 때(버튼 없이 보기만) */
/* 개인 해설(2026-12-12): 해설을 펼치면 밑에 버튼 → 내 답을 보고 쓴 짧은 해설. 하루 15회(같은 답 다시 받아도 1회) */
/* 받은 개인 해설·진행 중인 요청을 문항별로 기억(2026-12-12 교차 검토): 해설을 접었다 펴도 다시 묻지 않고(하루 몫 안 깎임), 기다리던 요청은 이어서 받는다 */
const XPL_MEM = new Map();
function PersonalExplain({ resultId, qid }) {
  const key = resultId + ":" + qid;
  const [st, setSt] = useState(() => { const m = XPL_MEM.get(key); return m && m.res ? { busy: false, ...m.res } : { busy: !!(m && m.p), text: "", err: "", left: null }; });
  const alive = useRef(true);
  useEffect(() => { alive.current = true; const m = XPL_MEM.get(key); if (m && m.p && !m.res) m.p.then((res) => { if (alive.current) setSt({ busy: false, ...res }); }); return () => { alive.current = false; }; }, [key]);
  const ask = async () => {
    let r = await remote().explainMe(resultId, qid);
    const left = r && r.left != null ? r.left : null;
    if (r && r.ok && r.job) {
      const job = r.job, t0 = Date.now();
      while (Date.now() - t0 < 180000) {   // 접어도(화면에서 빠져도) 끝까지 받아 둔다
        await new Promise((ok) => setTimeout(ok, 3000));
        r = await remote().explainGet(job);
        if (!(r && r.ok && r.wait)) break;
      }
      if (r && r.ok && r.wait) r = { ok: false, error: "slow" };
    }
    if (r && r.ok && r.text) return { text: r.text, err: "", left };
    return { text: "", left, err: r && r.error === "ai_limit" ? "오늘 개인 해설 횟수를 다 썼어요. 내일 다시 채워져요." : r && r.error === "slow" ? "시간이 오래 걸리고 있어요. 잠시 뒤 다시 눌러 주세요." : (r && r.message) || errMsg(r) };
  };
  const go = async () => {
    if (st.busy) return;
    setSt((s) => ({ ...s, busy: true, err: "" }));
    const p = ask().catch(() => ({ text: "", left: null, err: "개인 해설을 만들지 못했어요. 잠시 뒤 다시 눌러 주세요." }));
    XPL_MEM.set(key, { p });
    const res = await p;
    XPL_MEM.set(key, res.text ? { res } : {});   // 실패는 기억하지 않음(다시 누를 수 있게)
    if (alive.current) setSt({ busy: false, ...res });
  };
  if (st.text) return (
    <div style={{ marginTop: 10, padding: "10px 12px", border: `1px solid ${C.accent}`, background: C.accentSoft, borderRadius: 10, fontSize: 14.5, lineHeight: 1.65, color: C.ink, whiteSpace: "pre-wrap" }}>
      <div style={{ fontWeight: 700, marginBottom: 4 }}>개인 해설 <span style={{ fontWeight: 500, fontSize: 12.5, color: C.sub }}>내 답을 보고 AI 가 쓴 해설{st.left != null ? ` · 오늘 ${st.left}번 남음` : ""}</span></div>
      <M t={st.text} />
    </div>
  );
  return (
    <div style={{ marginTop: 8 }}>
      <TextBtn onClick={go} disabled={st.busy} style={{ padding: 0, fontSize: 14 }}>{st.busy ? "개인 해설 쓰는 중…" : "개인 해설 받기"}</TextBtn>
      {st.err && <p role="alert" style={{ fontSize: 13, color: C.bad, margin: "4px 0 0" }}>{st.err}</p>}
    </div>
  );
}
function ResultScreen({ run, result, onRetryWrong, onRetryAll, onHome, flash, toast, onMyResults, onStudy, loggedIn, resultId, canNote, onMakeNote, saveState, onResend, onRemake, onBack, backLabel, readOnly }) {
  const [reported, setReported] = useState({});   // 문항 id → 신고함
  const report = async (qid) => {
    const pick = window.prompt("어떤 문제가 있나요? 번호를 적어 주세요.\n1 정답이 틀린 것 같아요\n2 문제나 보기에 오류가 있어요\n3 기타\n4 채점 결과가 이상해요", "1");
    if (pick === null) return;
    const reason = { 1: "answer", 2: "broken", 3: "other", 4: "grade" }[String(pick).trim()] || "other";
    const r = await remote().itemReport(run.code, qid, reason);
    if (!r.ok) return flash(errMsg(r));
    setReported((x) => ({ ...x, [qid]: true }));
    flash(r.dup ? "이미 신고한 문항입니다." : "신고했습니다. 출제자에게 알림이 갑니다.");
  };
  const [noteAsked, setNoteAsked] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [explOpen, setExplOpen] = useState({});
  const [allExpl, setAllExpl] = useState(false);
  const isOpen = (id) => (ownGet(explOpen, id) !== undefined ? ownGet(explOpen, id) : allExpl);
  const pendingN = result.rows.filter((r) => r.pending).length;
  const aiBusyN = result.rows.filter((r) => r.pending && r.g === "w").length, aiBusy = aiBusyN > 0 && !result.aiLate && !result.keyWait && !(saveState && saveState !== "ok" && saveState !== "saving");   // 저장 실패면 점수+배너(채점 중 거짓 문구 안 남김)   // 서술형: 선생님 채점 대기 — 오답도 점수 분모도 아니다
  const wrong = result.rows.filter((r) => !r.ok && !r.pending);
  const past = run.past || null;
  const scoreOnly = !!(past && past.scoreOnly);
  const wrongN = scoreOnly ? past.wrongN : wrong.length;   // 점수만 남은 기록은 기록의 틀린 수
  const canRedo = !readOnly && !scoreOnly;
  const rows = showAll || wrong.length === 0 ? result.rows : wrong;
  const rnums = qNums(result.rows.map((r) => r.q));
  const pct = result.total ? Math.round((result.score / result.total) * 100) : 0;
  const msg = !result.total ? "서술형만 있는 시험지입니다. 선생님이 채점하면 분석 리포트에서 볼 수 있어요." : pct === 100 ? (pendingN ? "채점한 문제는 모두 맞혔어요. 대기 문항은 채점이 끝나면 점수에 들어가요." : "모두 맞혔습니다. 완벽해요!") : pct >= 80 ? "잘했어요. 조금만 더 다듬으면 만점입니다." : pct >= 50 ? "절반 이상 맞혔어요. 틀린 문제를 한 번 더 봐요." : "아직 익숙하지 않네요. 해설을 보고 다시 도전해요.";
  const saveFail = saveState && saveState !== "ok" && saveState !== "saving";
  const tone = !result.total ? C.sub : pct >= 80 ? C.good : pct >= 50 ? C.accent : C.warn;   // 점수 구간 색

  /* 정답 뺀 응시용 시험지(12-11): 결과가 서버에 저장돼 정답(key)을 받기 전에는 점수·정답을 보이지 않는다(모두 틀림으로 보이지 않게) */
  if (result.keyWait) return (
    <Shell toast={toast}>
      {saveFail && (
        <div role="alert" style={{ border: `1px solid ${C.bad}`, background: C.badSoft, color: C.ink, borderRadius: 14, padding: "12px 14px", marginBottom: 14, fontSize: 14.5, lineHeight: 1.55 }}>
          <div style={{ fontWeight: 800, color: C.bad, marginBottom: 4 }}>서버에 저장되지 않았습니다</div>
          <div style={{ color: C.inkMid, marginBottom: 10 }}>{saveState.msg}{saveState.error === "bad_token" ? " 다시 로그인하면 이 결과를 이어서 보냅니다." : " 이 화면을 벗어나지 말고 다시 보내 주세요."}</div>
          {onResend && saveState.error !== "bad_token" && <Btn kind="danger" onClick={onResend} style={{ width: "auto", padding: "9px 16px", fontSize: 14.5 }}>다시 보내기</Btn>}
        </div>
      )}
      <Card style={{ textAlign: "center", padding: 26, marginBottom: 22 }}>
        <div style={{ fontSize: 14.5, color: C.sub, marginBottom: 8 }}>{run.title}</div>
        <p role="status" style={{ fontSize: 16, fontWeight: 700, color: C.ink, margin: 0, lineHeight: 1.6 }}>{result.noKey ? "로그인해야 채점돼요. 로그인한 뒤 다시 풀어 주세요." : saveFail ? "결과가 저장되면 점수와 정답이 보여요." : "채점하는 중…"}</p>
      </Card>
      <Btn kind="ghost" onClick={onHome}>홈으로</Btn>
    </Shell>
  );
  const copyResult = async () => {
    const text = `[${run.title}] ${result.score}/${result.total} (${pct}점)${pendingN ? ` · 채점 대기 ${pendingN}문항` : ""} · ${result.paper ? "종이 풀이" : fmtSec(result.sec)}${run.partial ? " · 틀린 문제만" : ""}`;
    flash((await copyText(text)) ? "결과를 복사했습니다." : "복사가 안 돼요.");
  };

  return (
    <Shell toast={toast} back={onBack ? backLabel || "분석 리포트" : undefined} backTo={onBack}>
      {past && (
        <div role="note" style={{ border: `1px solid ${C.line}`, background: C.card, borderRadius: 14, padding: "10px 14px", marginBottom: 14, fontSize: 14, lineHeight: 1.6, color: C.inkMid }}>
          <div style={{ fontWeight: 700, color: C.ink }}>{fmtDateTime(past.at)} 응시 기록{readOnly ? " · 보기만" : ""}</div>
          {scoreOnly && <div>이 기록은 문항이 남아 있지 않아 점수만 볼 수 있어요.</div>}
          {!scoreOnly && past.missing > 0 && <div>응시 뒤 시험지에서 빠진 {past.missing}문항은 보이지 않아요.</div>}
          {!scoreOnly && past.changed > 0 && <div>응시 뒤 고쳐진 문항 {past.changed}개는 지금 내용으로 보여요('응시 뒤 고쳐짐' 표시). 맞음·틀림은 그때 채점 그대로예요.</div>}
          {!scoreOnly && past.noMine && <div>예전 기록이라 그때 고른 보기 위치는 표시하지 않아요. 맞음·틀림은 그대로예요.</div>}
        </div>
      )}
      {saveFail && (
        <div role="alert" style={{ border: `1px solid ${C.bad}`, background: C.badSoft, color: C.ink, borderRadius: 14, padding: "12px 14px", marginBottom: 14, fontSize: 14.5, lineHeight: 1.55 }}>
          <div style={{ fontWeight: 800, color: C.bad, marginBottom: 4 }}>서버에 저장되지 않았습니다</div>
          <div style={{ color: C.inkMid, marginBottom: 10 }}>{saveState.msg}{saveState.error === "bad_token" ? " 다시 로그인하면 이 결과를 이어서 보냅니다." : " 이 화면을 벗어나지 말고 다시 보내 주세요."}</div>
          {onResend && saveState.error !== "bad_token" && <Btn kind="danger" onClick={onResend} style={{ width: "auto", padding: "9px 16px", fontSize: 14.5 }}>다시 보내기</Btn>}
        </div>
      )}
      {saveState === "saving" && <p role="status" style={{ fontSize: 13.5, color: C.sub, margin: "0 0 10px", textAlign: "center" }}>결과를 서버에 저장하는 중…</p>}
      <Card style={{ textAlign: "center", padding: 26, marginBottom: 22, borderTop: `5px solid ${tone}` }}>
        <div style={{ fontSize: 14.5, color: C.sub, marginBottom: 8 }}>
          {run.title}
          {run.partial ? " · 틀린 문제만" : ""}
        </div>
        {aiBusy ? (   /* AI 채점이 끝날 때까지 점수를 보이지 않음(대기 문항이 분모에서 빠져 만점처럼 보이던 문제, 2026-12-12 사용자 결정) */
          <>
            <div role="status" style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.2, color: C.inkMid }}><span className="em-gen-dot" aria-hidden="true" />AI가 채점하는 중</div>
            <div style={{ fontSize: 15, color: C.sub, marginTop: 8, lineHeight: 1.55 }}>주관식·서술형 {aiBusyN}문항을 채점하고 있어요. 끝나면 점수가 나와요(보통 1분 안).</div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.1, color: tone }}>
              {result.score}
              <span style={{ color: C.sub, fontSize: 26, fontWeight: 700 }}> / {result.total}</span>
            </div>
            <div style={{ fontSize: 15.5, color: C.sub, marginTop: 8 }}>
              {pct}점 · 틀린 문제 {wrongN}개 · {result.paper ? "종이 풀이" : fmtSec(result.sec)}
            </div>
            {pendingN > 0 && <div style={{ marginTop: 10 }}><Badge tone="warn">{`채점 대기 ${pendingN}문항 · 아직 점수에 들어가지 않았어요`}</Badge></div>}
            <div style={{ marginTop: 12 }}>
              <ProgressBar value={result.score} max={result.total} />
            </div>
            <p style={{ fontSize: 15.5, fontWeight: 600, color: C.ink, margin: "14px 0 0", lineHeight: 1.6 }}>{msg}</p>
          </>
        )}
      </Card>

      {!scoreOnly && <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>{showAll || wrong.length === 0 ? "전체 문제" : "틀린 문제"}</h3>
        <div style={{ display: "flex", gap: 2 }}>
          {rows.some((r) => r.q.explain) && <TextBtn tone="sub" onClick={() => { setAllExpl((v) => !v); setExplOpen({}); }}>{allExpl ? "해설 모두 닫기" : "해설 모두 보기"}</TextBtn>}
          {wrong.length > 0 && <TextBtn onClick={() => setShowAll((v) => !v)}>{showAll ? "틀린 것만 보기" : "전체 보기"}</TextBtn>}
        </div>
      </div>}

      <div style={{ display: "grid", gap: 12 }}>
        {rows.map(({ q, mine, ok, typed: t, pending, changed, g, why, hm }, ri) => {
          const qi = result.rows.findIndex((r) => r.q.id === q.id);
          const textQ = q.type === "short" || q.type === "essay";
          const prevQ = ri > 0 ? rows[ri - 1].q : null;
          return (
            <React.Fragment key={q.id}>
            {q.passage && (!prevQ || prevQ.passage !== q.passage) && <PassageBox text={q.passage} />}
            <Card style={{ padding: 16, borderColor: ok ? C.line : C.badSoft }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 14.5, fontWeight: 700, color: C.accent }}>{rnums[qi]}번</span>
                <Badge tone={pending || (g === "p" && !hm) ? "warn" : ok ? "good" : "bad"}>{pending ? (g === "w" ? (result.aiLate ? "채점 늦어짐" : "AI 채점 중…") : q.type === "essay" ? "채점 대기 (서술형)" : "채점 대기") : g === "p" && !hm ? "부분 (0점)" : ok ? "정답" : "오답"}</Badge>
                {!hm && (g === "o" || g === "p" || g === "x") && <Badge>AI 채점</Badge>}
                {hm && <Badge>선생님 채점</Badge>}
                {textQ && <Badge>{QTYPE_KO[q.type]}</Badge>}
                {changed && <Badge tone="warn">응시 뒤 고쳐짐</Badge>}
                <SrcPill src={q.src} />
              </div>
              <QCardText text={branchText(q.text, rnums[qi])} svg={q.svg} />
              {pending && g === "w" && result.aiLate && <p style={{ fontSize: 13.5, color: C.sub, margin: "0 0 8px", lineHeight: 1.5 }}>채점이 늦어지고 있어요. 잠시 뒤 지난 결과에서 확인해 주세요.</p>}{/* 폴링 1분이 끝나도 남은 AI 채점(뱃지는 줄바꿈이 안 돼 짧게) */}
              {!hm && why && (g === "o" || g === "p" || g === "x" || g === "n") && <p style={{ fontSize: 13.5, color: C.sub, margin: "0 0 8px", lineHeight: 1.5 }}>{g === "n" ? why : `AI 채점 이유: ${why}`}{g !== "n" && loggedIn && run.code && !readOnly ? " · 이상하면 아래 '신고'로 알려 주세요" : ""}</p>}
              {textQ && (
                <div style={{ display: "grid", gap: 8, marginBottom: 6 }}>
                  <div style={{ padding: "10px 12px", border: `1px solid ${pending ? C.line : ok ? C.good : C.bad}`, background: pending ? C.field : ok ? C.goodSoft : C.badSoft, borderRadius: 10, fontSize: 15, whiteSpace: "pre-wrap" }}><span style={{ fontSize: 12.5, color: C.sub, display: "block" }}>내 답</span>{t || "(비어 있음)"}</div>
                  {q.type === "short" && <div style={{ padding: "10px 12px", border: `1px solid ${C.good}`, background: C.goodSoft, borderRadius: 10, fontSize: 15 }}><span style={{ fontSize: 12.5, color: C.sub, display: "block" }}>정답</span>{String(q.answerText || "").split("|").join(" / ")}</div>}
                  {q.type === "essay" && q.answerText && <div style={{ padding: "10px 12px", background: C.lineSoft, borderRadius: 10, fontSize: 14.5, whiteSpace: "pre-wrap" }}><span style={{ fontSize: 12.5, color: C.sub, display: "block" }}>모범 답안</span><M t={q.answerText} /></div>}
                </div>
              )}
              {!textQ && <div style={{ display: "grid", gap: 7 }}>
                {q.options.map((o, oi) => {
                  const isAns = q.answers.includes(oi);
                  const isMine = mine.includes(oi);
                  let bd = C.line, bg = C.field, tx = C.inkMid, tag = null;
                  if (isAns) {
                    bd = C.good; bg = C.goodSoft; tx = C.ink;
                    tag = <span style={{ color: C.good, fontSize: 13, fontWeight: 700 }}>정답</span>;
                  }
                  if (isMine && !isAns) {
                    bd = C.bad; bg = C.badSoft; tx = C.ink;
                    tag = <span style={{ color: C.bad, fontSize: 13, fontWeight: 700 }}>내가 고름</span>;
                  }
                  if (isMine && isAns) tag = <span style={{ color: C.good, fontSize: 13, fontWeight: 700 }}>정답 · 내가 고름</span>;
                  return (
                    <div key={oi} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 13px", border: `1px solid ${bd}`, background: bg, borderRadius: 10 }}>
                      <span aria-hidden="true" style={{ width: 26, height: 26, flex: "0 0 26px", borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13.5, fontWeight: 800, border: `1.5px solid ${isAns ? C.good : isMine ? C.bad : C.line}`, background: C.field, color: isAns ? C.good : isMine ? C.bad : C.accent }}>{oi + 1}</span>
                      <span style={{ fontSize: 15.5, color: tx, lineHeight: 1.45, flex: 1 }}><M t={o} /></span>
                      {tag}
                    </div>
                  );
                })}
              </div>}
              {!textQ && mine.length === 0 && !(past && past.noMine) && <p style={{ fontSize: 13.5, color: C.bad, margin: "10px 0 0" }}>답을 고르지 않았습니다.</p>}
              {(q.explain && !isOpen(q.id) || loggedIn && run.code && !readOnly) && (
                <div style={{ marginTop: 10, display: "flex", gap: 14, flexWrap: "wrap" }}>
                  {q.explain && !isOpen(q.id) && <TextBtn onClick={() => setExplOpen({ ...explOpen, [q.id]: true })} style={{ padding: 0, fontSize: 14 }}>해설 보기</TextBtn>}
                  {loggedIn && run.code && !readOnly && <TextBtn tone="sub" onClick={() => report(q.id)} disabled={!!ownGet(reported, q.id)} style={{ padding: 0, fontSize: 13 }}>{ownGet(reported, q.id) ? "신고함" : "문항 신고"}</TextBtn>}
                </div>
              )}
              {q.explain && isOpen(q.id) && (
                <div style={{ marginTop: 12, padding: "10px 12px", background: C.lineSoft, borderRadius: 10, fontSize: 14.5, lineHeight: 1.6, color: C.inkMid, whiteSpace: "pre-wrap" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 700, color: C.ink }}>해설</span>
                    <TextBtn tone="sub" onClick={() => setExplOpen({ ...explOpen, [q.id]: false })} style={{ padding: 0, fontSize: 13 }}>닫기</TextBtn>
                  </div>
                  <M t={q.explain} />
                </div>
              )}
              {q.explain && isOpen(q.id) && loggedIn && resultId && remote().kind === "server" && <PersonalExplain resultId={resultId} qid={q.id} />}
            </Card>
            </React.Fragment>
          );
        })}
      </div>

      {readOnly ? (
        <div style={{ display: "grid", gap: 10, marginTop: 22 }}>{onBack && <Btn kind="soft" onClick={onBack}>{backLabel || "돌아가기"}</Btn>}</div>
      ) : (
      <div style={{ display: "grid", gap: 10, marginTop: 22 }}>
        {canRedo && wrong.length > 0 ? <Btn onClick={() => onRetryWrong(wrong.map((r) => r.q.id))}>틀린 문제만 다시 풀기</Btn> : <Btn onClick={onHome}>홈으로</Btn>}
        <div style={{ display: "grid", gridTemplateColumns: canRedo && loggedIn && onMyResults ? "1fr 1fr" : "1fr", gap: 10 }}>
          {canRedo && <Btn kind="soft" onClick={onRetryAll}>처음부터 다시</Btn>}
          {loggedIn && onMyResults && <Btn kind="soft" onClick={onMyResults}>분석 리포트</Btn>}
        </div>
        {canRedo && loggedIn && onRemake && resultId && wrong.length > 0 && !run.partial && (
          <Btn kind="ghost" onClick={onRemake}>오답 변형 문제 만들기</Btn>
        )}
        {loggedIn && canNote && resultId && wrongN > 0 && !run.partial && (
          <Btn kind="ghost" onClick={async () => { if (await onMakeNote(resultId)) setNoteAsked(true); }} disabled={noteAsked}>{noteAsked ? "오답노트 요청됨 · 완료되면 알림" : "이 결과로 오답노트 만들기"}</Btn>
        )}
        <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 18px", marginTop: 4 }}>
          {loggedIn && onStudy && <TextBtn tone="sub" onClick={onStudy}>오답노트 보기</TextBtn>}
          <TextBtn tone="sub" onClick={copyResult}>결과 복사</TextBtn>
          {canRedo && wrong.length > 0 && <TextBtn tone="sub" onClick={onHome}>홈으로</TextBtn>}
        </div>
      </div>
      )}
    </Shell>
  );
}

/* ── 앱 ──────────────────────────────────────── */
/* ── 화면: 오답노트(학습 도우미) ─────────────────
   사진을 서버(드라이브)에 올리면 PC 의 워커(Claude 예약 작업)가 가져가 분석하고 결과를 다시 올린다.
   연결 코드는 PC 의 study-helper\sync.json 에 있는 값. 이 브라우저에 저장된다. */
const SH_STATUS = { uploaded: ["대기 중", "neutral"], extracting: ["처리 중", "accent"], in_progress: ["처리 중", "accent"], needs_confirm: ["확인 필요", "warn"], done: ["완료", "good"], error: ["오류", "bad"] };
/* 사진을 긴 변 1600px JPEG(base64)로 줄인다 — 업로드 크기·워커 읽기 부담을 줄임 */
async function shrinkImage(file, max = 1600) {
  let bmp = null;
  try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { bmp = null; }
  const src = bmp || (await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); }));
  const w = src.width, h = src.height, k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85).split(",")[1] || "";
}
/* 오답노트 과목: 이름 앞부분(첫 '_'·공백 앞)이 아는 과목이면 그 과목을 기본값으로(고칠 수 있음) */
const SH_SUBJECTS = ["국어", "수학", "영어", "한국사", "통합사회", "통합과학", "과학탐구실험", "물리학", "화학", "생명과학", "지구과학", "사회", "과학", "역사", "도덕", "기술가정", "정보"];
const guessSubject = (name) => { const h = String(name || "").trim().split(/[_\s]/)[0].replace(/[0-9Ⅰ-Ⅻ]+$/, ""); return h && SH_SUBJECTS.some((s) => h.startsWith(s)) ? h.slice(0, 20) : ""; };
/* 오답노트 이름을 화면에서만 사람이 읽게(2026-12-10 시험지UI 6-4): 밑줄 → 띄어쓰기, 끝의 날짜 숫자·코드 꼬리는 작게. 저장된 이름은 그대로 */
const shNameParts = (name) => {
  const s = String(name || "");
  const m = s.match(/^(.*?)((?:_(?:\d{3,8}|[A-Z0-9]{5}))+)$/);
  const head = (m && m[1].trim() ? m[1] : s).replace(/_+/g, " ").trim();
  const tail = m && m[1].trim() ? m[2].replace(/_+/g, " ").trim() : "";
  return [head || s, tail];
};
const fileToBase64 = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(file); });

function StudyScreen({ onBack, flash, toast, user }) {
  const allowed = !!user && (user.role === "admin" || !!user.shOn);   // 관리자가 계정에 준 오답노트 권한
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(false);
  const [wsName, setWsName] = useState("");
  const [wsSubj, setWsSubj] = useState(null);   // null = 이름에서 추정한 과목을 기본값으로(직접 고치면 그 값)
  const [wsScope, setWsScope] = useState("wrong");   // 틀린 문제만(기본) / 시험지 전체. 이미 있는 문제지에 사진을 더하면 서버가 범위를 바꾸지 않음
  const [files, setFiles] = useState([]);
  const fileUrls = useObjectUrls(files);
  const [progress, setProgress] = useState("");
  const [formOpen, setFormOpen] = useState(false);   // 올리기 칸은 접어 두고 목록 먼저(시험지UI 6-4). 오답노트가 0개면 펼친 채
  const [detail, setDetail] = useState(null);      // 상세 화면 데이터
  const [answers, setAnswers] = useState({});
  const [noteHtml, setNoteHtml] = useState(null);  // 오답노트 HTML(iframe)
  const fileRef = useRef(null);
  const r = remote();
  const [photoLeft, setPhotoLeft] = useState(null);   // 오늘 남은 사진 장수(관리자 = null)
  useEffect(() => { if (allowed && r.kind === "server") r.aiUsage().then((u) => { const x = u && u.ok && u.items.find((i) => i.f === "photo"); if (x) setPhotoLeft(x.left); }).catch(() => {}); }, []);

  const load = async () => {
    if (!allowed) return;
    setBusy(true);
    const res = await r.shList();
    setBusy(false);
    if (!res.ok) { flash(ERR[res.error] || "목록을 불러오지 못했습니다."); setList([]); return; }
    setList(res.worksheets);
  };
  useEffect(() => { load(); }, []);


  const upload = async () => {
    const name = wsName.trim();
    if (!name) return flash("문제지 이름을 넣어 주세요.");
    if (!files.length) return flash("사진을 골라 주세요.");
    if (photoLeft != null && files.length > photoLeft) return flash(photoLeft ? `오늘은 사진을 ${photoLeft}장까지 더 올릴 수 있어요. 사진 수를 줄여 주세요.` : ERR.ai_daily_limit);
    setBusy(true);
    let done = 0;
    for (const f of files) {
      setProgress(`${done + 1}/${files.length} 올리는 중…`);
      const data = await shrinkImage(f, 2200).catch(() => fileToBase64(f));   // 긴 변 2200px JPEG 로 줄여 전송(서버 한도·워커 읽기 부담)
      const res = await r.shUpload({ worksheet: name, filename: f.name, mime: "image/jpeg", data, subject: (wsSubj === null ? guessSubject(name) : wsSubj).trim(), scope: wsScope });
      if (!res.ok) { setBusy(false); setProgress(""); if (res.error === "ai_daily_limit") setPhotoLeft(0); return flash(errMsg(res, { too_big: "사진이 너무 큽니다(9MB 이하)." }) + (done ? ` (앞의 ${done}장은 올라갔어요)` : "")); }
      if (res.left != null) setPhotoLeft(res.left);
      done++;
    }
    setBusy(false); setProgress("");
    setFiles([]); setWsName(""); setWsSubj(null); setWsScope("wrong"); if (fileRef.current) fileRef.current.value = "";
    flash(`사진 ${done}장을 올렸습니다. 보통 10분 안에 처리됩니다.`);
    load();
  };

  const openDetail = async (name) => {
    setBusy(true);
    const res = await r.shDetail(name);
    setBusy(false);
    if (!res.ok) return flash(ERR[res.error] || "상세를 불러오지 못했습니다.");
    setAnswers({}); setNoteHtml(null); setDetail(res);
  };
  const openNote = async () => {
    setBusy(true);
    const res = await r.shNote(detail.name);
    setBusy(false);
    if (!res.ok) return flash(res.error === "no_note" ? "아직 오답노트가 만들어지지 않았습니다." : "오답노트를 불러오지 못했습니다.");
    setNoteHtml(res.html);
  };
  const saveConfirm = async () => {
    const filled = Object.fromEntries(Object.entries(answers).filter(([, v]) => v && v.trim()));
    if (!Object.keys(filled).length) return flash("적은 답이 없습니다.");
    setBusy(true);
    const res = await r.shConfirm({ worksheet: detail.name, answers: filled });
    setBusy(false);
    if (!res.ok) return flash("저장하지 못했습니다.");
    flash(`답 ${res.saved}개를 저장했습니다. 다음 자동 처리 때 반영됩니다.`);
    openDetail(detail.name);
  };

  const statusBadge = (s) => { const [t, tone] = SH_STATUS[s] || [s || "대기 중", "neutral"]; return <Badge tone={tone}>{t}</Badge>; };

  /* 문제지 목록 (목록 화면과 PC 상세 화면의 왼쪽 열에서 같이 쓴다) */
  const listEl = (
    <>
      {list === null && <p style={{ color: C.sub, fontSize: 14 }}>불러오는 중…</p>}
      {list && list.length === 0 && <p style={{ color: C.sub, fontSize: 14 }}>아직 올린 문제지가 없습니다.</p>}
      {(list || []).map((w) => {
        const active = !!detail && detail.name === w.name;
        return (
          <button key={w.name} className="em-btn em-row" onClick={() => openDetail(w.name)} aria-current={active ? "true" : undefined}
            style={{ display: "block", width: "100%", textAlign: "left", background: active ? C.accentSoft : C.card, border: `1px solid ${active ? C.accent : C.cardLine}`, borderRadius: 14, padding: "14px 16px", marginBottom: 10, cursor: "pointer", fontFamily: FONT, boxShadow: C.shadow }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {(() => { const [h, t] = shNameParts(w.name); return <span style={{ fontSize: 16, fontWeight: 700, color: C.ink, overflowWrap: "anywhere" }}>{h}{t && <span style={{ fontSize: 12.5, fontWeight: 500, color: C.sub }}> {t}</span>}</span>; })()}{statusBadge(w.status)}{w.pending > 0 && <Badge tone="warn">확인 질문 {w.pending}</Badge>}
            </div>
            <div style={{ fontSize: 13.5, color: C.sub, marginTop: 4 }}>
              {w.subject ? `${w.subject} · ` : ""}{w.site ? "사이트 결과" : `${w.scope === "full" ? "시험지 전체" : "틀린 문제만"} · 사진 ${w.photos}장`}{w.summary && w.summary.questions != null ? ` · ${w.summary.questions}문항 · 틀림 ${w.summary.wrong || 0}${w.summary.suspect ? ` · 정답 검토 필요 ${w.summary.suspect}` : ""}` : ""}{w.hasNote ? " · 오답노트 있음" : ""}
            </div>
          </button>
        );
      })}
    </>
  );

  /* 권한 없음 */
  if (!allowed)
    return (
      <Shell back="홈으로" backTo={onBack} toast={toast}>
        <h2 style={{ fontSize: 24, fontWeight: 800, margin: "6px 0 8px" }}>오답노트</h2>
        <Card>
          <p style={{ fontSize: 15, color: C.inkMid, lineHeight: 1.6, margin: 0 }}>이 계정은 아직 오답노트를 쓸 수 없습니다. 관리자에게 문의하세요.</p>
        </Card>
      </Shell>
    );

  /* 오답노트 보기 */
  if (detail && noteHtml !== null)
    return (
      <Shell back={detail.name} backTo={() => setNoteHtml(null)} toast={toast}>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", flex: 1 }}><Btn onClick={() => openHtmlWindow(noteHtml, flash, true)} style={{ width: "auto", flex: "1 1 160px" }}>인쇄·PDF 저장</Btn><Btn kind="soft" onClick={() => openHtmlWindow(noteHtml, flash)} style={{ width: "auto", flex: "1 1 160px" }}>새 창에서 열기</Btn></div>
        </div>
        <iframe title="오답노트" srcDoc={noteHtml} sandbox="allow-popups" style={{ width: "100%", height: "78vh", border: `1px solid ${C.line}`, borderRadius: 12, background: "#fff" }} />
      </Shell>
    );

  /* 상세 */
  if (detail) {
    const pending = (detail.confirm || []).filter((c) => !c.answer);
    const answered = (detail.confirm || []).filter((c) => c.answer);
    return (
      <Shell back="오답노트 목록" backTo={() => setDetail(null)} toast={toast} wide>
       <div className="em-split">
        <aside className="em-split-side" aria-label="문제지 목록">
          <h3 style={{ fontSize: 15, fontWeight: 700, margin: "6px 0 10px", color: C.inkMid }}>문제지 목록</h3>
          {listEl}
        </aside>
        <div style={{ minWidth: 0 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, margin: "6px 0 6px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>{detail.name} {statusBadge(detail.status)}</h2>
        <div style={{ fontSize: 14, color: C.sub, margin: "0 0 10px" }}>과목: <b style={{ color: C.inkMid }}>{detail.subject || "정하지 않음"}</b> · <TextBtn onClick={async () => { const v = window.prompt("이 문제지의 과목(분석 리포트의 과목별 정답률에 쓰여요)", detail.subject || guessSubject(detail.name)); if (v === null) return; const res = await r.shSubject(detail.name, v.trim()); if (!res.ok) return flash(errMsg(res)); flash("과목을 바꿨습니다."); openDetail(detail.name); load(); }} style={{ fontSize: 14, padding: 0, minHeight: 0 }}>바꾸기</TextBtn>
          {!detail.site && <> · 범위: <b style={{ color: C.inkMid }}>{detail.scope === "full" ? "시험지 전체" : "틀린 문제만"}</b> · <TextBtn onClick={async () => { const to = detail.scope === "full" ? "wrong" : "full"; const res = await r.shSubject(detail.name, undefined, to); if (!res.ok) return flash(errMsg(res)); flash(to === "full" ? "시험지 전체로 바꿨습니다(정답률에 들어가요)." : "틀린 문제만으로 바꿨습니다(정답률에서 빠져요)."); openDetail(detail.name); load(); }} style={{ fontSize: 14, padding: 0, minHeight: 0 }}>{detail.scope === "full" ? "틀린 문제만으로" : "시험지 전체로"}</TextBtn></>}</div>
        {detail.summary && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, margin: "10px 0 14px" }}>
            {[["문항", detail.summary.questions], ["틀림", detail.summary.wrong], ["오류 의심", detail.summary.suspect], ["확인 필요", detail.summary.confirm]].map(([t, v]) => (
              <Card key={t} style={{ padding: "10px 12px" }}><div style={{ fontSize: 20, fontWeight: 800 }}>{v ?? 0}</div><div style={{ fontSize: 12.5, color: C.sub }}>{t}</div></Card>
            ))}
          </div>
        )}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
          {detail.hasNote && <Btn onClick={openNote} disabled={busy}>오답노트 보기</Btn>}
          <Btn kind="soft" onClick={() => openDetail(detail.name)} disabled={busy}>새로고침</Btn>
        </div>
        {pending.length > 0 && (
          <Card style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>확인 질문 {pending.length}개</div>
            <div style={{ fontSize: 13.5, color: C.sub, marginBottom: 10 }}>답을 저장하면 다음 자동 처리 때 오답노트에 반영됩니다. 모르면 비워 두세요.</div>
            {pending.map((c) => (
              <div key={c.id} style={{ borderTop: `1px solid ${C.line}`, padding: "10px 0" }}>
                <div style={{ fontSize: 14.5, marginBottom: 6 }}><Badge>{c.no}번</Badge> {c.question}</div>
                <Field value={answers[c.id] || ""} onChange={(v) => setAnswers({ ...answers, [c.id]: v })} placeholder={`추정: ${c.guess || ""}`} ariaLabel={`${c.no}번 확인 답`} />
              </div>
            ))}
            <div style={{ marginTop: 10 }}><Btn onClick={saveConfirm} disabled={busy}>답 저장</Btn></div>
          </Card>
        )}
        {answered.length > 0 && (
          <Card style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>확인 완료</div>
            {answered.map((c) => <div key={c.id} style={{ fontSize: 14, padding: "4px 0", color: C.inkMid }}>{c.no}번 · {c.answer} <span style={{ color: C.sub }}>({c.applied ? "반영됨" : "반영 대기"})</span></div>)}
          </Card>
        )}
        {(detail.questions || []).length > 0 && (
          <Card style={{ padding: 8 }}>
            <div className="em-tbl-wrap"><table className="em-tbl" style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead><tr>{["번호", "정답", "내 답", "결과", "검증"].map((h) => <th key={h} style={{ textAlign: "left", padding: "6px 8px", color: C.sub, fontWeight: 600, borderBottom: `1px solid ${C.line}` }}>{h}</th>)}</tr></thead>
              <tbody>{detail.questions.map((q) => (
                <tr key={q.no}>
                  <td style={{ padding: "6px 8px" }}>{q.no}</td><td style={{ padding: "6px 8px" }}>{q.answer}</td><td style={{ padding: "6px 8px" }}>{q.mine || "?"}</td>
                  <td style={{ padding: "6px 8px", color: q.mine && q.mine !== q.answer ? C.bad : C.ink, fontWeight: q.mine && q.mine !== q.answer ? 700 : 400 }}>{q.mine ? (q.mine === q.answer ? "정답" : "오답") : "-"}</td>
                  <td style={{ padding: "6px 8px" }}>{q.verify === "ok" ? "일치" : q.verify === "suspect" ? "⚠ 의심" : "-"}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </Card>
        )}
        </div>
       </div>
      </Shell>
    );
  }

  /* 목록 + 업로드 */
  return (
    <Shell back="홈으로" backTo={onBack} toast={toast}>
      <h2 style={{ fontSize: 24, fontWeight: 800, margin: "6px 0 8px" }}>오답노트</h2>
      <p style={{ fontSize: 14.5, color: C.sub, lineHeight: 1.6, margin: "0 0 14px" }}>사진을 올리면 보통 10분 안에 정답·해설·오답노트가 만들어집니다.</p>
      {(() => { const open = formOpen || (list && list.length === 0) || !!progress; return (<>
      {!(list && list.length === 0) && <div style={{ marginBottom: 12 }}><Btn kind={open ? "ghost" : "soft"} onClick={() => setFormOpen((v) => !v)} disabled={!!progress} style={{ width: "auto", padding: "10px 18px" }}>{open ? "올리기 칸 접기" : "+ 사진 올리기"}</Btn></div>}
      {open && <Card style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 14, color: C.sub, marginBottom: 6 }}>문제지 이름 (예: 통합과학_2학기_2차)</div>
        <Field value={wsName} onChange={setWsName} placeholder="과목_학기_회차" ariaLabel="문제지 이름" />
        <div style={{ fontSize: 14, color: C.sub, margin: "12px 0 6px" }}>과목</div>
        <Field value={wsSubj === null ? guessSubject(wsName) : wsSubj} onChange={setWsSubj} placeholder="예: 통합과학" ariaLabel="과목" maxLength={20} list="sh-subjects" />
        <datalist id="sh-subjects">{SH_SUBJECTS.map((s) => <option key={s} value={s} />)}</datalist>
        <div style={{ fontSize: 14, color: C.sub, margin: "12px 0 6px" }}>찍은 범위</div>
        <Seg value={wsScope} onChange={setWsScope} items={[["wrong", "틀린 문제만"], ["full", "시험지 전체"]]} />
        <div style={{ fontSize: 12.5, color: C.sub, marginTop: 6, lineHeight: 1.5 }}>{wsScope === "full" ? "맞은 문제까지 다 찍었으면: 정답률·평균·주간 그래프에도 들어가요." : "틀린 문제만 찍었으면: 정답률에는 넣지 않고 약한 단원을 찾는 데만 써요."}</div>
        <div style={{ fontSize: 14, color: C.sub, margin: "12px 0 6px" }}>사진 (페이지 순서대로)</div>
        <FilePick inputRef={fileRef} count={files.length} onFiles={setFiles} />
        {files.length > 0 && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>{files.map((f, i) => <img key={i} src={fileUrls[i]} alt={f.name} style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 8, border: `1px solid ${C.line}` }} />)}</div>}
        <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 10 }}>
          <Btn onClick={upload} disabled={busy || !files.length}>{progress || "올리기"}</Btn>
          {!files.length && !progress && <span style={{ fontSize: 13, color: C.sub, flex: "0 0 auto" }}>사진을 먼저 골라 주세요</span>}
          {photoLeft != null && <span style={{ fontSize: 13, color: photoLeft === 0 ? C.bad : C.sub }}>오늘 남은 사진 {photoLeft}장</span>}
        </div>
      </Card>}
      </>); })()}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "0 0 8px" }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: C.inkMid }}>문제지 목록</h3>
        <TextBtn onClick={load} disabled={busy}>새로고침</TextBtn>
      </div>
      {listEl}
    </Shell>
  );
}

/* ── 계정: 로그인·역할별 화면 ─────────────────────
   토큰은 이 브라우저에 저장(localStorage). 서버가 역할(admin/teacher/student)을 판정한다. */
const authGet = () => { try { return JSON.parse(localStorage.getItem(LS_PREFIX + "auth") || "null"); } catch (e) { return null; } };
const authSet = (a) => { try { a ? localStorage.setItem(LS_PREFIX + "auth", JSON.stringify(a)) : localStorage.removeItem(LS_PREFIX + "auth"); } catch (e) {} idbPut("auth", a && a.token ? { api: syncUrl(), token: a.token } : null); };
/* 서비스 워커(sw.js)와 같은 IndexedDB "exam-maker" / store "kv" */
function idbPut(key, val) {
  try {
    if (typeof indexedDB === "undefined") return;
    const req = indexedDB.open("exam-maker", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => { try { const tx = req.result.transaction("kv", "readwrite"); val == null ? tx.objectStore("kv").delete(key) : tx.objectStore("kv").put(val, key); } catch (e) {} };
  } catch (e) {}
}
/* 비밀번호 바꾸기·이 기기로 알림 받기·오늘 AI 사용량은 HEO Works 포털 '내 계정'으로 옮김(2026-10-31). 예전에 여기서 켠 알림 구독은 서버에 그대로 남아 계속 옴 */
const HUB_URL = "https://heoworks.pages.dev/";
/* 예전에 이 사이트에서 켠 알림만 끌 수 있게(켜기는 포털). 포털은 다른 주소라 이 구독을 못 끈다 */
function OldPushOff({ flash }) {
  const [sub, setSub] = useState(null);
  useEffect(() => { (async () => { try { if (!("serviceWorker" in navigator)) return; const reg = await navigator.serviceWorker.getRegistration(); const s = reg && reg.pushManager && (await reg.pushManager.getSubscription()); if (s) setSub(s); } catch (e) {} })(); }, []);
  if (!sub) return null;
  const off = async () => { try { await remote().pushUnsubscribe(sub.endpoint); await sub.unsubscribe(); } catch (e) {} setSub(null); flash("이 기기의 시험지 알림을 껐습니다."); };
  return <p style={{ fontSize: 13, color: C.sub, lineHeight: 1.5, margin: "-6px 2px 12px" }}>이 기기에는 예전에 시험지 사이트에서 켠 알림이 켜져 있어요. <TextBtn onClick={off} style={{ fontSize: 13, padding: 0 }}>끄기</TextBtn></p>;
}
const ROLE_KO = { admin: "관리자", teacher: "선생님", student: "학생" };
/* 계정 권한: 관리자는 전부, 그 외는 서버가 준 perms */
const PERM_KO = { custom: "맞춤 설정(범위·프롬프트)", gen: "문제 생성", solve: "문제 풀기", share: "문제 공유", rename: "이름·아이디·비밀번호 변경", genPlus: "확장 생성(사진 30장·문제 100개)", adminLite: "제한 관리자(열람)", liteResults: "제한: 결과 수정·삭제", liteAssign: "제한: 배정", liteUsers: "제한: 학생·선생님 계정", liteCopy: "제한: 시험지 복제", liteNotify: "제한: 개인 알림" };
/* 제한 관리자 세부 권한: adminLite 가 켜져 있을 때만 의미 있음(관리자는 전부) */
const LITE_KEYS = ["liteResults", "liteAssign", "liteUsers", "liteCopy", "liteNotify"];
const PERM_KEYS = Object.keys(PERM_KO);
const BASE_KEYS = PERM_KEYS.filter((k) => !LITE_KEYS.includes(k));   // 잠김 개수 셀 때 쓰는 일반 기능 권한
const can = (u, k) => !!u && (u.role === "admin" || !!((u.perms || {})[k]));
const isLite = (u) => !!u && (u.role === "admin" || !!((u.perms || {}).adminLite));
/* 출제 한도(서버 genLimits 와 같은 규칙) */
const genLimitsOf = (u) => (u && (u.role === "admin" || (u.perms || {}).genPlus) ? { count: 100, photos: 30 } : { count: 50, photos: 10 });
const isLiteCan = (u, k) => !!u && (u.role === "admin" || (!!((u.perms || {}).adminLite) && !!((u.perms || {})[k])));
function PermPicker({ value, onChange, hideLite }) {
  const v = value || {};
  const pill = (k, on, disabled) => <button key={k} type="button" className="em-btn" aria-pressed={on} disabled={disabled} onClick={() => onChange({ ...v, [k]: !on })} style={{ fontFamily: FONT, fontSize: 13, fontWeight: 600, padding: "6px 10px", borderRadius: 999, cursor: disabled ? "default" : "pointer", border: `1.5px solid ${on ? C.accent : C.line}`, background: on ? C.accentSoft : C.field, color: on ? C.accent : C.sub, opacity: disabled ? 0.45 : 1 }}>{on ? "✓ " : ""}{PERM_KO[k]}</button>;
  return (
    <div style={{ display: "grid", gap: 6 }} role="group" aria-label="권한">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{BASE_KEYS.filter((k) => !(hideLite && k === "adminLite")).map((k) => pill(k, !!v[k], false))}</div>
      {!hideLite && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, paddingLeft: 14, borderLeft: `2px solid ${C.line}` }} aria-label="제한 관리자 세부 권한">
          {LITE_KEYS.map((k) => pill(k, !!v.adminLite && !!v[k], !v.adminLite))}
        </div>
      )}
    </div>
  );
}
const PERMS_ALL = { custom: true, gen: true, solve: true, share: true, rename: true, genPlus: false, adminLite: false, liteResults: false, liteAssign: false, liteUsers: false, liteCopy: false, liteNotify: false };

function LoginScreen({ needSetup, onDone, toast, flash }) {
  const [mode, setMode] = useState("login");   // login | signup
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup" && !needSetup;
  const go = async () => {
    if (!id.trim() || !pw) return flash("아이디와 비밀번호를 넣어 주세요.");
    if (signup && pw.length < 4) return flash(ERR.weak_pw);
    if (signup && pw !== pw2) return flash("비밀번호 확인이 다릅니다.");
    if (signup && !name.trim()) return flash("이름을 넣어 주세요.");
    setBusy(true);
    const r = needSetup ? await remote().setup({ id: id.trim(), pw, name: name.trim() || id.trim() })
      : signup ? await remote().signup({ id: id.trim(), pw, name: name.trim() })
      : await remote().login({ id: id.trim(), pw });
    setBusy(false);
    if (!r.ok) return flash(errMsg(r));
    authSet({ token: r.token, user: r.user });
    onDone(r.user);
  };
  return (
    <Shell toast={toast}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, margin: "26px 0 10px" }}>
        <AppMark size={56} />
        <div>
          <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.02em", margin: 0, lineHeight: 1.15 }}>시험지</h1>
          <div style={{ fontSize: 14, color: C.sub, marginTop: 2 }}>문제 만들기 · 풀기 · 바로 채점</div>
        </div>
      </div>
      <p style={{ fontSize: 15.5, color: C.sub, lineHeight: 1.6, margin: "0 0 20px" }}>
        {needSetup ? "처음 실행입니다. 관리자 계정을 만들어 주세요. 이 계정으로 선생님·학생 계정을 등록합니다." : signup ? "가입하면 바로 문제를 만들고 풀 수 있어요." : "아이디와 비밀번호로 들어갑니다. 계정이 없으면 회원가입하세요."}
      </p>
      <Card>
        <div style={{ display: "grid", gap: 10 }}>
          {(needSetup || signup) && <Field value={name} onChange={setName} placeholder="이름" ariaLabel="이름" autoFocus />}
          <Field value={id} onChange={setId} placeholder="아이디 (한글·영문·숫자 2~30자)" ariaLabel="아이디" autoFocus={!signup && !needSetup} />
          <Field type="password" value={pw} onChange={setPw} placeholder={signup ? "비밀번호 (4자 이상)" : "비밀번호"} onEnter={signup ? undefined : go} ariaLabel="비밀번호" />
          {signup && <Field type="password" value={pw2} onChange={setPw2} placeholder="비밀번호 확인" onEnter={go} ariaLabel="비밀번호 확인" />}
          <Btn onClick={go} disabled={busy}>{busy ? "확인 중…" : needSetup ? "관리자 계정 만들기" : signup ? "회원가입" : "들어가기"}</Btn>
          {!needSetup && <Btn kind="ghost" onClick={() => { setMode(signup ? "login" : "signup"); setPw2(""); }}>{signup ? "이미 계정이 있어요 · 로그인" : "회원가입"}</Btn>}
        </div>
      </Card>
      {!needSetup && !signup && (
        <ul style={{ listStyle: "none", padding: 0, margin: "22px 4px 0", display: "grid", gap: 10 }}>
          {[["선생님이 준 5자리 코드로 바로 풀기", "play"], ["제출하면 바로 채점하고 해설 보기", "note"], ["틀린 문제와 분석 리포트로 복습", "chart"]].map(([t, i]) => (
            <li key={t} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14.5, color: C.inkMid }}>
              <span className="em-ico" style={{ width: 22, height: 22, color: C.accent, display: "inline-flex", flex: "0 0 22px" }}><NavIcon name={i} /></span>{t}
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}

function AccountModal({ user, onClose, onLogout, flash, onUser }) {
  const [theme, setTheme] = useState(themeGet);
  const [subj, setSubj] = useState((user.subjects || []).join(", "));
  const [sch, setSch] = useState(schoolGet);
  const [schMsg, setSchMsg] = useState("");
  const saveSchool = async () => {
    const v = { school: String(sch.school || "").trim() || SCHOOL_DEFAULT.school, grade: Number(sch.grade) || 1, year: Number(sch.year) || SCHOOL_DEFAULT.year };
    schoolSet(v); setSch(v);
    if (remote().kind !== "server") return flash("저장했습니다.");
    const r = await remote().schoolLookup({ school: v.school, year: v.year, grade: v.grade });
    if (!r.ok) return flash(errMsg(r));
    setSchMsg(r.found ? `교과서 ${r.items.length}과목 있음` : "교과서 목록을 찾는 중 — 찾으면 알림이 옵니다");
    flash(r.found ? `저장했습니다. 교과서 ${r.items.length}과목이 등록되어 있습니다.` : "저장했습니다. 이 학교의 교과서 목록을 찾아 두겠습니다.");
  };
  const [subjBusy, setSubjBusy] = useState(false);
  const saveSubj = async () => {
    setSubjBusy(true);
    const r = await remote().profileUpdate({ subjects: splitTags(subj).slice(0, 10) });
    setSubjBusy(false);
    if (!r.ok) return flash(errMsg(r));
    if (onUser && r.user) onUser(r.user);
    flash("수강 과목을 저장했습니다.");
  };
  const [pname, setPname] = useState(user.name || "");
  const [pid, setPid] = useState(user.id || "");
  const [pscope, setPscope] = useState(user.scope || "");
  const [pprompt, setPprompt] = useState(user.prompt || "");
  const [pproof, setPproof] = useState(!!(user.prefs || {}).proof);   // 서술형 증명·설명 문제(기본 끔)
  const [reqMsg, setReqMsg] = useState("");
  const [reqSel, setReqSel] = useState({});
  const [pBusy, setPBusy] = useState(false);
  const locked = BASE_KEYS.filter((k) => k !== "adminLite" && !can(user, k)).concat(user.role === "admin" ? [] : [!user.shOn ? "shOn" : null, !user.repOn ? "repOn" : null].filter(Boolean));
  const lockKo = { ...PERM_KO, shOn: "오답노트", repOn: "분석 리포트" };
  const saveProfile = async () => {
    const body = {};
    if (pname.trim() && pname.trim() !== user.name) body.name = pname.trim();
    if (pid.trim() && pid.trim() !== user.id) body.newId = pid.trim();
    if (!Object.keys(body).length) return flash("바뀐 내용이 없습니다.");
    if (body.newId && !confirm(`아이디를 "${body.newId}"(으)로 바꿀까요? 기록·시험지·배정이 모두 새 아이디로 옮겨집니다.`)) return;
    setPBusy(true);
    const r = await remote().profileUpdate(body);
    setPBusy(false);
    if (!r.ok) return flash(errMsg(r));
    if (onUser && r.user) onUser(r.user);
    flash("저장했습니다." + (body.newId ? ` 아이디가 ${r.user.id}(으)로 바뀌었습니다.` : ""));
  };
  const saveCustom = async () => {
    setPBusy(true);
    const r = await remote().profileUpdate({ scope: pscope, prompt: pprompt, proof: pproof });
    setPBusy(false);
    if (!r.ok) return flash(errMsg(r));
    if (onUser && r.user) onUser(r.user);
    flash("맞춤 설정을 저장했습니다. AI 문제 만들기에 반영됩니다.");
  };
  const sendReq = async () => {
    const perms = Object.keys(reqSel).filter((k) => reqSel[k]);
    if (!perms.length && !reqMsg.trim()) return flash("요청할 권한을 고르거나 한 줄을 적어 주세요.");
    setPBusy(true);
    const r = await remote().permRequest({ perms, message: reqMsg.trim() });
    setPBusy(false);
    if (!r.ok) return flash(errMsg(r));
    setReqMsg(""); setReqSel({});
    flash("관리자에게 요청을 보냈습니다. 하루에 한 번만 보낼 수 있습니다.");
  };
  return (
    <Modal title="내 계정" onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "0 0 14px" }}>
        <Avatar size={52} />
        <p style={{ fontSize: 15, margin: 0, lineHeight: 1.5 }}><b>{user.name}</b> <Badge tone="accent">{ROLE_KO[user.role] || user.role}</Badge><br /><span style={{ color: C.sub, fontSize: 13.5 }}>{user.id}</span></p>
      </div>
      <div style={{ fontSize: 13.5, color: C.sub, margin: "4px 0 6px" }}>학교 · 학년 · 학년도</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 72px 84px auto", gap: 6, marginBottom: schMsg ? 4 : 12 }}>
        <Field value={sch.school} onChange={(v) => setSch({ ...sch, school: v })} placeholder="학교 (예: 상현고)" ariaLabel="학교" maxLength={40} style={{ fontSize: 14.5 }} onEnter={saveSchool} />
        <select value={sch.grade} onChange={(e) => setSch({ ...sch, grade: Number(e.target.value) })} className="em-in" aria-label="학년" style={{ fontFamily: FONT, fontSize: 14.5, color: C.ink, background: C.field, border: `1px solid ${C.line}`, borderRadius: 12, padding: "10px 8px" }}>{[1, 2, 3].map((g) => <option key={g} value={g}>{g}학년</option>)}</select>
        <input type="number" min="2020" max="2040" value={sch.year} onChange={(e) => setSch({ ...sch, year: Number(e.target.value) || SCHOOL_DEFAULT.year })} className="em-in" aria-label="학년도" style={{ fontFamily: FONT, fontSize: 14.5, color: C.ink, background: C.field, border: `1px solid ${C.line}`, borderRadius: 12, padding: "10px 8px", width: "100%", boxSizing: "border-box" }} />
        <Btn kind="soft" onClick={saveSchool} style={{ width: "auto", padding: "10px 14px", fontSize: 14, whiteSpace: "nowrap", flexShrink: 0 }}>저장</Btn>
      </div>
      {schMsg && <div style={{ fontSize: 12.5, color: C.sub, marginBottom: 12 }}>{schMsg}</div>}
      {remote().kind === "server" && (
        <>
          <div style={{ fontSize: 13.5, color: C.sub, margin: "4px 0 6px" }}>수강 과목 <span style={{ fontSize: 12 }}>(쉼표로 구분)</span></div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            <Field value={subj} onChange={setSubj} placeholder="예: 통합과학, 수학" ariaLabel="수강 과목" maxLength={200} style={{ fontSize: 14.5 }} onEnter={saveSubj} />
            <Btn kind="soft" onClick={saveSubj} disabled={subjBusy} style={{ width: "auto", padding: "10px 14px", fontSize: 14, whiteSpace: "nowrap", flexShrink: 0 }}>저장</Btn>
          </div>
        </>
      )}
      {remote().kind === "server" && (
        <>
          <div style={{ fontSize: 13.5, color: C.sub, margin: "4px 0 6px" }}>이름 · 아이디{can(user, "rename") ? "" : " (변경 권한 없음)"}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 6, marginBottom: 12 }}>
            <Field value={pname} onChange={setPname} placeholder="이름" ariaLabel="이름" maxLength={20} style={{ fontSize: 14.5 }} />
            <Field value={pid} onChange={setPid} placeholder="아이디" ariaLabel="아이디" maxLength={30} style={{ fontSize: 14.5 }} />
            <Btn kind="soft" onClick={saveProfile} disabled={pBusy || !can(user, "rename")} style={{ width: "auto", padding: "10px 14px", fontSize: 14, whiteSpace: "nowrap", flexShrink: 0 }}>저장</Btn>
          </div>
          <p style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.5, background: C.field, border: `1px solid ${C.line}`, borderRadius: 12, padding: "10px 12px", margin: "0 0 12px" }}>비밀번호 바꾸기 · 이 기기로 알림 받기 · 오늘 AI 사용량은 HEO Works 내 계정에서 할 수 있어요. <a href={HUB_URL} target="_blank" rel="noopener" style={{ color: C.accent, fontWeight: 700, whiteSpace: "nowrap" }}>HEO Works 열기 ›</a></p>
          <OldPushOff flash={flash} />
          <div style={{ fontSize: 13.5, color: C.sub, margin: "4px 0 6px" }}>학습 범위 · 개인 맞춤 지시{can(user, "custom") ? "" : " (권한 없음)"}</div>
          <div style={{ display: "grid", gap: 6, marginBottom: 12 }}>
            <Field value={pscope} onChange={setPscope} placeholder="범위 예: 고1 통합과학 2단원, 한국사 1-1" ariaLabel="학습 범위" maxLength={200} style={{ fontSize: 14.5 }} />
            <Field value={pprompt} onChange={setPprompt} placeholder="맞춤 지시 예: 해설은 쉬운 말로 길게, 계산 문제는 풀이 과정까지, 영어 지시문은 한국어로" ariaLabel="개인 맞춤 지시" multiline rows={3} maxLength={1000} style={{ fontSize: 14 }} />
            <CheckRow on={pproof} onToggle={() => can(user, "custom") && setPproof(!pproof)} padding="10px 12px"><span style={{ fontSize: 14.5, lineHeight: 1.45 }}>서술형에 "증명하시오·설명하시오" 문제도 내기 <span style={{ color: C.sub, fontSize: 13 }}>(끄면 값·식·용어를 쓰는 서술형만)</span></span></CheckRow>
            <Btn kind="soft" onClick={saveCustom} disabled={pBusy || !can(user, "custom")} style={{ fontSize: 14 }}>맞춤 설정 저장</Btn>
          </div>
          {locked.length > 0 && (
            <>
              <div style={{ fontSize: 13.5, color: C.sub, margin: "4px 0 6px" }}>관리자에게 권한 요청 <span style={{ fontSize: 12 }}>(하루 1회)</span></div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                {locked.map((k) => <button key={k} type="button" className="em-btn" aria-pressed={!!reqSel[k]} onClick={() => setReqSel({ ...reqSel, [k]: !reqSel[k] })} style={{ fontFamily: FONT, fontSize: 13, fontWeight: 600, padding: "6px 10px", borderRadius: 999, cursor: "pointer", border: `1.5px solid ${reqSel[k] ? C.accent : C.line}`, background: reqSel[k] ? C.accentSoft : C.field, color: reqSel[k] ? C.accent : C.sub }}>{reqSel[k] ? "✓ " : "🔒 "}{lockKo[k]}</button>)}
              </div>
              <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
                <Field value={reqMsg} onChange={setReqMsg} placeholder="한 줄 메모 (선택) 예: 수행평가 문제를 만들어야 해요" ariaLabel="요청 메모" maxLength={200} style={{ fontSize: 14 }} onEnter={sendReq} />
                <Btn kind="soft" onClick={sendReq} disabled={pBusy} style={{ width: "auto", padding: "10px 14px", fontSize: 14 }}>요청</Btn>
              </div>
            </>
          )}
        </>
      )}
      <div style={{ fontSize: 13.5, color: C.sub, margin: "4px 0 6px" }}>화면 색</div>
      <div role="radiogroup" aria-label="화면 색" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 14 }}>
        {(() => {
          const pill = (k, t, egg) => (
            <button key={k} role="radio" aria-checked={theme === k} className="em-btn" onClick={() => { themeSet(k); setTheme(k); }}
              style={{ letterSpacing: egg ? "0.06em" : undefined, fontFamily: FONT, fontSize: 14, fontWeight: 600, padding: "10px 6px", borderRadius: 999, border: `1px solid ${theme === k ? C.accent : C.line}`, background: theme === k ? C.accentSoft : C.field, color: theme === k ? C.accent : C.sub, cursor: "pointer" }}>{t}</button>
          );
          const hidden = EGG_THEMES.filter((t) => eggThemeOpenId(t.id) || theme === t.id);   // 숨은 테마: 이 기기에서 찾은 것만
          const base = [["auto", "기기 설정"], ["light", "밝게"], ["dark", "어둡게"]].map(([k, t]) => pill(k, t));
          if (!hidden.length) return base;
          return base.concat(
            <div key="hid" style={{ gridColumn: "span 3", fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: C.sub, margin: "8px 0 0" }}>숨은 테마 {hidden.length}/{EGG_THEMES.length}</div>,
            <div key="hg" style={{ gridColumn: "span 3", display: "grid", gridTemplateColumns: hidden.length === 1 ? "1fr" : "repeat(2, 1fr)", gap: 6 }}>{hidden.map((t) => pill(t.id, t.label, true))}</div>
          );
        })()}
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        <Btn kind="ghost" onClick={onLogout}>로그아웃</Btn>
      </div>
    </Modal>
  );
}

const ACT_KO = { login: "로그인", setup: "관리자 생성", share: "시험지 공유", quiz_delete: "공유 코드 삭제", exam_delete: "시험지 삭제", submit: "응시 제출", results_clear: "응시 기록 비우기", result_update: "결과 수정", result_manual: "결과 직접 입력", result_delete: "결과 삭제", sh_upload: "오답노트 사진 올림", sh_confirm: "확인 질문 답", assign: "배정", unassign: "배정 해제", assign_update: "배정 조건 변경", remind: "미완료 독촉", job_create: "작업 요청(AI·사진·오답노트)", job_done: "작업 완료", job_error: "작업 실패", report_request: "리포트 요청", report_put: "리포트 생성", user_create: "계정 만들기", user_update: "계정 수정", user_delete: "계정 삭제", pw_change: "비밀번호 변경", profile: "프로필 수정", gen: "AI 기본 생성" };

/* 관리자: 응시 결과의 문항별 정오를 고친다(점수는 자동 계산). 문항별 기록이 없으면 점수만 고친다. */
function ResultEditModal({ item, onClose, onSaved, flash }) {
  const [quiz, setQuiz] = useState(null);
  const [rows, setRows] = useState(Array.isArray(item.detail) ? item.detail.map((d) => ({ ...d })) : null);
  const [score, setScore] = useState(String(item.score));
  const [busy, setBusy] = useState(false);
  useEffect(() => { (async () => { const r = await remote().getQuiz(item.code); setQuiz(r.ok ? r.quiz : {}); })(); }, []);
  const qOf = (id) => ((quiz && quiz.questions) || []).find((q) => q.id === id);
  const save = async () => {
    setBusy(true);
    const r = await remote().resultUpdate(rows ? { id: item.id, detail: rows, seen: (item.detail || []).map((d) => [String(d.q), d.g || ""]) } : { id: item.id, score: Math.max(0, Math.min(item.total, parseInt(score, 10) || 0)) });
    setBusy(false);
    if (!r.ok) return flash(errMsg(r));
    onSaved({ ...item, score: r.score, total: r.total || item.total, detail: rows || item.detail });
    flash(`저장했습니다. ${r.score}/${r.total}`);
  };
  const okCount = rows ? rows.filter((d) => d.ok).length : null;
  const pendingN = rows ? rows.filter((d) => d.p).length : 0;
  /* v:2 기록은 고른 보기가 원본 번호. 섞기 시험지의 옛 기록(v 없음)은 표시 순서 번호라 보기 번호가 어긋날 수 있다 */
  const legacyShuffle = !!(quiz && quiz.shuffle && Number(item.v) !== 2 && rows && rows.some((d) => d.m && d.m.length));
  const numOf = qNumMap((quiz && quiz.questions) || []);
  return (
    <Modal title={`결과 수정 · ${item.name}`} onClose={onClose} wide>
      <p style={{ fontSize: 13.5, color: C.sub, margin: "0 0 10px", lineHeight: 1.5 }}>{item.title || item.code} · {fmtDateTime(item.at)} · 지금 {item.score}/{item.total}{pendingN ? ` · 채점 대기 ${pendingN}문항` : ""}</p>
      {legacyShuffle && <p role="note" style={{ fontSize: 13, color: C.warn, background: C.warnSoft, border: `1px solid ${C.warnLine}`, borderRadius: 10, padding: "8px 10px", margin: "0 0 10px", lineHeight: 1.5 }}>섞기 시험지의 옛 기록은 보기 번호가 다를 수 있습니다. 고른 보기를 누르지 말고 배지로만 정오를 바꿔 주세요.</p>}
      {rows ? (
        <>
          <p style={{ fontSize: 14, margin: "0 0 8px" }}>문항을 눌러 정답/오답을 바꿉니다. 점수는 정답 수로 다시 계산됩니다. <b>{okCount}/{item.total}</b>{pendingN ? <span style={{ color: C.sub }}> · 서술형 {pendingN}문항은 배지를 눌러 채점</span> : null}</p>
          <div style={{ display: "grid", gap: 8, maxHeight: "55vh", overflowY: "auto" }}>
            {rows.map((d, i) => {
              const q = qOf(d.q);
              const textQ = q && (q.type === "short" || q.type === "essay");
              const opts = q && !textQ ? (Array.isArray(q.options) && q.options.length >= 2 ? q.options : (quiz.options || [])) : [];
              const answers = (q && q.answers) || [];
              const setRow = (patch) => setRows(rows.map((x, k) => (k === i ? { ...x, ...patch } : x)));
              /* 고른 보기를 바꾸면 정오는 정답과 비교해 자동으로 다시 정해진다(직접 토글도 가능). 채점 대기(p) 는 해제 */
              const pick = (oi) => { const m = (d.m || []).includes(oi) ? d.m.filter((x) => x !== oi) : [...(d.m || []), oi].sort((a, b) => a - b); setRow({ m, ok: m.length > 0 && sameSet(m, answers), p: undefined }); };
              return (
                <div key={d.q + i} style={{ border: `1px solid ${d.ok ? C.good : C.line}`, background: d.ok ? C.goodSoft : C.card, borderRadius: 12, padding: "10px 12px" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                    <button className="em-btn" onClick={() => setRow({ ok: !d.ok, p: undefined })} aria-pressed={!!d.ok} title="정답/오답 바꾸기" style={{ flex: "0 0 auto", border: "none", background: "none", padding: 0, cursor: "pointer", minHeight: 32 }}><Badge tone={d.p ? "warn" : d.ok ? "good" : "bad"}>{d.p ? "채점 대기" : d.ok ? "정답" : "오답"}</Badge></button>
                    <div style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, lineHeight: 1.45 }}>{numOf[String(d.q)] || i + 1}. {q ? branchText(q.text, numOf[String(d.q)] || "") : quiz === null ? "불러오는 중…" : "(시험지에서 문항을 찾지 못함)"}{textQ && <span style={{ color: C.sub, fontWeight: 400 }}> · {QTYPE_KO[q.type]}</span>}</div>
                  </div>
                  {opts.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }} role="group" aria-label={`${numOf[String(d.q)] || i + 1}번 고른 보기`}>
                      {opts.map((o, oi) => {
                        const on = (d.m || []).includes(oi), isAns = answers.includes(oi);
                        return (
                          <button key={oi} className="em-btn" onClick={() => pick(oi)} aria-pressed={on} title={isAns ? "정답 보기" : ""}
                            style={{ fontFamily: FONT, fontSize: 13.5, padding: "6px 10px", borderRadius: 999, cursor: "pointer", border: `1.5px solid ${on ? C.accent : isAns ? C.good : C.line}`, background: on ? C.accentSoft : C.field, color: on ? C.accent : C.ink, maxWidth: "100%", textAlign: "left" }}>
                            <span style={{ fontWeight: 800, marginRight: 4 }}>{mark(oi)}</span>{o}{isAns ? <span style={{ color: C.good, fontSize: 11.5, marginLeft: 4 }}>정답</span> : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {textQ && (
                    <Field value={d.t || ""} onChange={(v) => setRow({ t: v })} placeholder={q.type === "short" ? "학생이 적은 답" : "학생이 적은 서술"} multiline={q.type === "essay"} rows={q.type === "essay" ? 3 : 1} maxLength={500} style={{ marginTop: 8, fontSize: 14 }} ariaLabel={`${numOf[String(d.q)] || i + 1}번 학생 답`} />
                  )}
                  <div style={{ fontSize: 12.5, color: C.sub, marginTop: 6 }}>
                    {textQ ? (q.type === "short" ? `정답 ${String(q.answerText || "").split("|").join(" / ")}` : "서술형 · 정답/오답 배지를 눌러 채점") : `고른 답 ${d.m && d.m.length ? d.m.map((k) => mark(k)).join("") : "없음"}${answers.length ? ` · 정답 ${answers.map((k) => mark(k)).join("")}` : ""} · 배지를 누르면 정오를 직접 바꿉니다`}
                  </div>
                  {(d.g || d.hm) && <div style={{ fontSize: 12.5, color: d.hm ? C.sub : C.warn, marginTop: 4, lineHeight: 1.5 }}>{d.hm ? "선생님 채점(고친 값이 AI 보다 우선)" : d.g === "w" ? "AI 채점 중" : d.g === "n" ? (d.w || "AI 채점을 못 함") : `AI 채점: ${{ o: "맞음", p: "부분(0점)", x: "틀림" }[d.g] || ""}${d.w ? " · " + d.w : ""}`}</div>}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <p style={{ fontSize: 14, margin: "0 0 8px", color: C.inkMid }}>문항별 기록이 없는 결과라 점수만 고칠 수 있습니다. (0 ~ {item.total})</p>
          <input type="number" min="0" max={item.total} value={score} onChange={(e) => setScore(e.target.value)} className="em-in" aria-label="점수" style={{ width: "100%", boxSizing: "border-box", fontFamily: FONT, fontSize: 16, color: C.ink, background: C.field, border: `1px solid ${C.line}`, borderRadius: 12, padding: "12px 13px" }} />
        </>
      )}
      <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
        <Btn onClick={save} disabled={busy}>저장</Btn>
        <Btn kind="ghost" onClick={onClose}>닫기</Btn>
      </div>
    </Modal>
  );
}

/* 관리자: 학교 교과서 목록 보기·붙여넣기 저장. 한 줄에 "과목[탭]출판사[탭]저자" (학년은 위에서 고름) */
function TextbookAdmin({ flash }) {
  const sc0 = schoolGet();
  const [school, setSchool] = useState(sc0.school);
  const [year, setYear] = useState(sc0.year);
  const [grade, setGrade] = useState(1);
  const [text, setText] = useState("");
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loadedKey, setLoadedKey] = useState("");
  const keyNow = () => school.trim() + "|" + year;
  const load = async () => { const k = keyNow(); setBusy(true); const r = await remote().textbookGet(school.trim(), year); setBusy(false); if (!r.ok) { setItems(null); setLoadedKey(""); return flash(errMsg(r)); } setItems(r.items || []); setLoadedKey(k); };
  const stale = () => { if (items === null || loadedKey !== keyNow()) { flash("학교·학년도를 바꿨거나 목록을 못 불러왔어요. 먼저 '불러오기'를 눌러 주세요."); return true; } return false; };
  useEffect(() => { load(); }, []);
  const parseLines = () => text.split(/\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const c = l.split(/\t| {2,}|\|/).map((x) => x.trim()).filter(Boolean); return c.length >= 2 ? { subject: c[0], publisher: c[1], author: c[2] || "", grade } : null; }).filter(Boolean);
  const add = async () => {
    if (stale()) return;
    const add = parseLines(); if (!add.length) return flash("한 줄에 '과목 탭 출판사 탭 저자' 형식으로 붙여 넣어 주세요.");
    const merged = [...(items || []).filter((x) => !add.some((a) => a.subject === x.subject && a.grade === x.grade)), ...add];
    setBusy(true); const r = await remote().textbookSet({ school: school.trim(), year, items: merged }); setBusy(false);
    if (!r.ok) return flash(errMsg(r)); setText(""); flash(`${r.count}과목을 저장했습니다.`); load();
  };
  const removeOne = async (i) => { if (busy || stale()) return; const next = (items || []).filter((_, k) => k !== i); setBusy(true); const r = await remote().textbookSet({ school: school.trim(), year, items: next }); setBusy(false); if (!r.ok) return flash(errMsg(r)); load(); };
  const inStyle = { fontFamily: FONT, fontSize: 14.5, color: C.ink, background: C.field, border: `1px solid ${C.line}`, borderRadius: 12, padding: "10px 10px", width: "100%", boxSizing: "border-box" };
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 90px auto", gap: 6, marginBottom: 10 }}>
        <Field value={school} onChange={setSchool} placeholder="학교" ariaLabel="학교" maxLength={40} onEnter={load} />
        <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value) || year)} className="em-in" aria-label="학년도" style={inStyle} />
        <Btn kind="soft" onClick={load} disabled={busy} style={{ width: "auto", padding: "10px 14px", fontSize: 14 }}>불러오기</Btn>
      </div>
      {items === null ? <p style={{ color: C.sub }}>불러오는 중…</p> : items.length === 0 ? <p style={{ color: C.sub, fontSize: 14 }}>등록된 교과서가 없습니다. 아래에 붙여 넣어 저장하세요. 학생이 계정 창에서 학교를 저장하면 워커가 자동으로 찾아 채우기도 합니다.</p> : (
        <Card style={{ padding: 8, marginBottom: 12 }}>
          <div className="em-tbl-wrap"><table className="em-tbl" style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead><tr>{["학년", "과목", "출판사", "저자", ""].map((h) => <th key={h} style={{ textAlign: "left", padding: "6px 8px", color: C.sub, fontWeight: 600, borderBottom: `1px solid ${C.line}` }}>{h}</th>)}</tr></thead>
            <tbody>{items.map((t, i) => <tr key={i}><td style={{ padding: "5px 8px" }}>{t.grade || "-"}</td><td style={{ padding: "5px 8px" }}>{t.subject}</td><td style={{ padding: "5px 8px" }}>{t.publisher}</td><td style={{ padding: "5px 8px" }}>{t.author}</td><td style={{ padding: "5px 8px" }}><TextBtn tone="sub" onClick={() => removeOne(i)} style={{ fontSize: 13 }}>삭제</TextBtn></td></tr>)}</tbody>
          </table></div>
        </Card>
      )}
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
        <span style={{ fontSize: 13.5, color: C.sub }}>추가 (학년 선택 후 붙여넣기)</span>
        <select value={grade} onChange={(e) => setGrade(Number(e.target.value))} className="em-in" aria-label="학년" style={{ ...inStyle, width: "auto", padding: "6px 8px" }}>{[1, 2, 3].map((g) => <option key={g} value={g}>{g}학년</option>)}</select>
      </div>
      <Field multiline rows={5} value={text} onChange={setText} placeholder={"과목\t출판사\t저자  (한 줄에 하나, 탭이나 | 로 구분)\n통합과학1\t㈜미래엔\t오현선"} maxLength={5000} style={{ fontSize: 13.5 }} />
      <div style={{ marginTop: 8 }}><Btn onClick={add} disabled={busy}>붙여 넣은 목록 저장</Btn></div>
    </div>
  );
}

/* 관리자: 계정 관리 + 전체 기록 */
function AdminScreen({ onBack, toast, flash, lite, user, onOpenExam, onCopyExam }) {
  const liteCan = (k) => isLiteCan(user, k);   // 관리자는 전부 true, 제한 관리자는 세부 권한이 켜진 것만
  const [users, setUsers] = useState(null);
  const [assign, setAssign] = useState(null);   // 시험지 탭의 배정 창
  const [tab, setTab] = useState("users");
  const [form, setForm] = useState({ id: "", pw: "", name: "", role: "student", teacherId: "", subjects: "", shOn: false, repOn: false, perms: { ...PERMS_ALL } });
  const [allExams, setAllExams] = useState(null);
  const [cleanStat, setCleanStat] = useState(null);   // 시험지 정리 현황(관리자만, 2026-12-11)
  const [bc, setBc] = useState({ title: "", body: "" });   // 전체 알림
  const [newOpen, setNewOpen] = useState(false);   // 계정 만들기 폼 펼침
  const [tempPw, setTempPw] = useState(null);   // { id, pw } — 서버가 응답에 한 번만 주는 임시 비밀번호. 어디에도 저장하지 않는다
  const loadExams = async () => {
    if (!lite) remote().examCleanupStats().then((s) => setCleanStat(s && s.ok ? s : { ok: false })).catch(() => setCleanStat({ ok: false }));
    const r = await remote().examListAll(); if (!r.ok) return flash(errMsg(r)); setAllExams(r.exams);
  };
  const delExam = async (e) => { if (!confirm(`"${e.title || "제목 없음"}" (${e.ownerName || e.ownerId}) 시험지를 지울까요? 공유 코드와 응시 기록도 지워집니다.`)) return; const r = await remote().examDelete(e.id); if (!r.ok) return flash(errMsg(r)); setAllExams(allExams.filter((x) => x.id !== e.id)); };
  const sendAll = async () => { if (!bc.title.trim() && !bc.body.trim()) return flash("제목이나 내용을 적어 주세요."); if (!confirm("모든 계정에 알림을 보낼까요?")) return; const r = await remote().adminNotify({ all: true, title: bc.title.trim(), body: bc.body.trim() }); if (!r.ok) return flash(errMsg(r)); setBc({ title: "", body: "" }); flash(`${r.sent}명에게 보냈습니다.`); };
  const [msg, setMsg] = useState({ title: "", body: "" });   // 계정 수정 창의 알림
  const sendOne = async () => { if (!msg.title.trim() && !msg.body.trim()) return flash("제목이나 내용을 적어 주세요."); const r = await remote().adminNotify({ userId: edit.id, title: msg.title.trim(), body: msg.body.trim() }); if (!r.ok) return flash(errMsg(r)); setMsg({ title: "", body: "" }); flash("알림을 보냈습니다."); };
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState(null);
  const [workerKey, setWorkerKey] = useState("");
  const [usage, setUsage] = useState(null);
  const loadUsage = async () => { const r = await remote().usage(); if (!r.ok) return flash(errMsg(r)); setUsage(r); };
  const teachers = (users || []).filter((u) => u.role === "teacher" || u.role === "admin");

  const load = async () => { const r = await remote().userList(); if (!r.ok) return flash(errMsg(r)); setUsers(r.users); };
  useEffect(() => { load(); }, []);
  const loadResults = async () => { const r = await remote().allResults(); if (!r.ok) return flash(errMsg(r)); setResults(r.items); };
  const [resView, setResView] = useState("results");   // results | activity
  const [acts, setActs] = useState(null);
  const [actType, setActType] = useState("");
  const [actUser, setActUser] = useState("");
  const [editRes, setEditRes] = useState(null);
  const [actShow, setActShow] = useState(10);   // 모든 활동: 10건씩 더 보기
  const loadActs = async (t, uid) => { setActs(null); setActShow(10); const r = await remote().activityList({ limit: 300, type: t || "", userId: (uid || "").trim() }); if (!r.ok) return flash(errMsg(r)); setActs(r.items); };

  const create = async () => {
    if (!form.id.trim() || form.pw.length < 4) return flash("아이디와 4자 이상 비밀번호를 넣어 주세요.");
    setBusy(true);
    const body = { ...form, id: form.id.trim(), name: form.name.trim() };
    if (lite) { delete body.perms; if (body.role === "admin") body.role = "student"; }   // 제한 관리자: 학생·선생님만, 기능 권한은 서버 기본값
    const r = await remote().userCreate(body);
    setBusy(false);
    if (!r.ok) return flash(errMsg(r));
    setForm({ id: "", pw: "", name: "", role: form.role, teacherId: form.teacherId, subjects: "", shOn: form.shOn, repOn: form.repOn, perms: form.perms });
    flash(`${r.user.name} (${ROLE_KO[r.user.role]}) 계정을 만들었습니다.`);
    if (r.tempPw) setTempPw({ id: r.user.id, pw: String(r.tempPw) });
    load();
  };
  const save = async () => {
    setBusy(true);
    const subjects = Array.isArray(edit.subjects) ? edit.subjects : splitTags(edit.subjects).slice(0, 10);
    const body = lite
      ? { id: edit.id, name: edit.name, teacherId: edit.role === "student" ? edit.teacherId : "", active: edit.active, shOn: !!edit.shOn, repOn: !!edit.repOn, subjects }   // 제한 관리자: 역할·권한·아이디·범위·지시는 못 바꿈
      : { id: edit.id, name: edit.name, role: edit.role, teacherId: edit.role === "student" ? edit.teacherId : "", active: edit.active, shOn: !!edit.shOn, repOn: !!edit.repOn, perms: edit.perms || PERMS_ALL, scope: edit.scope || "", prompt: edit.prompt || "", ...(edit.newId && edit.newId.trim() !== edit.id ? { newId: edit.newId.trim() } : {}), subjects };
    if (edit.pw) body.pw = edit.pw;
    const r = await remote().userUpdate(body);
    setBusy(false);
    if (!r.ok) return flash(errMsg(r));
    if (r.tempPw) setTempPw({ id: edit.id, pw: String(r.tempPw) });
    setEdit(null); flash("저장했습니다."); load();
  };
  const del = async () => {
    if (!confirm(`${edit.name} (${edit.id}) 계정을 지울까요? 이 계정의 응시 기록은 남습니다.`)) return;
    const r = await remote().userDelete(edit.id);
    if (!r.ok) return flash(errMsg(r));
    setEdit(null); flash("삭제했습니다."); load();
  };
  const delResult = async (it) => {
    if (!confirm(`${it.name}의 "${it.title || it.code}" 기록을 지울까요?`)) return;
    const r = await remote().resultDelete(it.id);
    if (!r.ok) return flash(errMsg(r));
    setResults(results.filter((x) => x.id !== it.id));
  };
  const setWorker = async () => {
    if (workerKey.trim().length < 8) return flash("연결 코드는 8자 이상입니다.");
    const r = await remote().workerKeySet(workerKey.trim());
    if (!r.ok) return flash(errMsg(r, { bad_key: "연결 코드가 올바르지 않습니다." }));
    setWorkerKey(""); flash("리포트 워커 연결 코드를 등록했습니다.");
  };
  const teacherName = (id) => (users || []).find((u) => u.id === id)?.name || id || "-";
  const sel = { fontFamily: FONT, fontSize: 15, padding: "10px 12px", border: `1px solid ${C.line}`, borderRadius: 10, background: C.field, color: C.ink };

  return (
    <Shell back="홈으로" backTo={onBack} toast={toast}>
      <h2 style={{ fontSize: 24, fontWeight: 800, margin: "6px 0 12px" }}>관리자</h2>
      <Seg value={tab} onChange={(v) => { setTab(v); if (v === "results" && results === null) loadResults(); if (v === "exams" && allExams === null) loadExams(); }} items={lite ? [["users", "계정"], ["results", "전체 기록"], ...(liteCan("liteCopy") || liteCan("liteAssign") ? [["exams", "시험지"]] : [])] : [["users", "계정"], ["results", "전체 기록"], ["exams", "시험지"], ["textbook", "교과서"], ["worker", "리포트 워커"], ["usage", "AI 사용량"]]} />
      {lite && <p style={{ fontSize: 13, color: C.sub, margin: "8px 0 0" }}>제한 관리자: 열람{LITE_KEYS.filter(liteCan).length ? " + " + LITE_KEYS.filter(liteCan).map((k) => PERM_KO[k].replace("제한: ", "")).join(" · ") : "만"} 할 수 있습니다.</p>}
      {tab === "exams" && (
        <div style={{ marginTop: 14 }}>
          {!lite && cleanStat && (cleanStat.ok ? (
            <Card style={{ padding: "12px 14px", marginBottom: 12 }}>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 8 }}>정리 현황</div>
              <div className="em-clean-stat" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8 }}>
                {[["쓰는 중", cleanStat.live, ""], ["보관 중", cleanStat.kept, "자동 정리 안 함"], [`${cleanStat.warnDays}일 안 휴지통행`, cleanStat.toTrash, "한 달 미사용 기준"], ["휴지통", cleanStat.trashed, ""],
                  ["알림 못 봐 보류", cleanStat.held, "주인이 볼 때까지 안 지움"], [`${cleanStat.warnDays}일 안 영구 삭제`, cleanStat.soon, ""]].map(([t, v, d]) => (
                  <div key={t} style={{ background: C.bg, border: `1px solid ${C.line}`, borderRadius: 12, padding: "8px 10px" }}>
                    <div style={{ fontSize: 12.5, color: C.sub }}>{t}</div>
                    <div style={{ fontSize: 20, fontWeight: 800 }}>{v}</div>
                    {d && <div style={{ fontSize: 11.5, color: C.sub, lineHeight: 1.35 }}>{d}</div>}
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 12.5, color: C.sub, margin: "8px 0 0", lineHeight: 1.5 }}>휴지통 {cleanStat.trashDays}일이 지나고 주인이 삭제 예정 알림을 본 날부터 {cleanStat.warnDays}일이 지나야 영구 삭제됩니다(응시 기록은 남음). 매시 정각에 정리합니다. "휴지통행" 수에는 배정 마감 기준으로 옮겨질 것은 빠져 있습니다.</p>
            </Card>
          ) : <p style={{ fontSize: 13, color: C.sub, margin: "0 0 10px" }}>정리 현황을 불러오지 못했습니다.</p>)}
          {allExams === null ? <p style={{ color: C.sub }}>불러오는 중…</p> : allExams.length === 0 ? <p style={{ color: C.sub }}>시험지가 없습니다.</p> : (
            <Card style={{ padding: 8 }}>
              <div className="em-tbl-wrap"><table className="em-tbl" style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead><tr>{["출제자", "제목", "문제", "코드", "수정", ""].map((h, i) => <th key={i} style={{ textAlign: "left", padding: "6px 8px", color: C.sub, fontWeight: 600, borderBottom: `1px solid ${C.line}` }}>{h}</th>)}</tr></thead>
                <tbody>{allExams.map((e) => (
                  <tr key={e.id}>
                    <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{e.ownerName || e.ownerId}</td>
                    <td className="em-wrap" style={{ padding: "6px 8px" }}>{e.title || "제목 없음"}{e.subject ? <span style={{ color: C.sub, fontSize: 12.5 }}> · {e.subject}</span> : null}</td>
                    <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{(e.questions || []).length}</td>
                    <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{e.code || "-"}</td>
                    <td style={{ padding: "6px 8px", whiteSpace: "nowrap", color: C.sub }}>{fmtDate(e.updatedAt)}</td>
                    <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{!lite && onOpenExam && <TextBtn onClick={() => onOpenExam(e)} style={{ fontSize: 13 }}>편집</TextBtn>}{liteCan("liteCopy") && onCopyExam && <TextBtn onClick={() => onCopyExam(e)} style={{ fontSize: 13 }}>복제</TextBtn>}{liteCan("liteAssign") && e.code && <TextBtn onClick={() => setAssign(e)} style={{ fontSize: 13 }}>배정</TextBtn>}{!lite && <TextBtn tone="sub" onClick={() => delExam(e)} style={{ fontSize: 13 }}>삭제</TextBtn>}</td>
                  </tr>
                ))}</tbody>
              </table></div>
              <p style={{ fontSize: 12.5, color: C.sub, margin: "8px 8px 2px" }}>모든 계정의 시험지 {allExams.length}개 · <TextBtn tone="sub" onClick={loadExams} style={{ fontSize: 12.5 }}>새로고침</TextBtn></p>
            </Card>
          )}
          {assign && <AssignModal exam={assign} onClose={() => setAssign(null)} flash={flash} />}
        </div>
      )}
      {tab === "textbook" && <TextbookAdmin flash={flash} />}

      {tab === "users" && (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, margin: "18px 0 8px" }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: C.inkMid }}>계정 목록 {users ? `(${users.length})` : ""}</h3>
            {liteCan("liteUsers") && <TextBtn onClick={() => setNewOpen((v) => !v)} style={{ fontSize: 14.5 }}>{newOpen ? "만들기 닫기" : "+ 새 계정 만들기"}</TextBtn>}
          </div>
          {liteCan("liteUsers") && newOpen && <Card style={{ margin: "0 0 14px" }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>계정 만들기</div>
            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <Field value={form.id} onChange={(v) => setForm({ ...form, id: v })} placeholder="아이디" ariaLabel="아이디" />
                <Field value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="이름" ariaLabel="이름" />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <Field type="password" value={form.pw} onChange={(v) => setForm({ ...form, pw: v })} placeholder="비밀번호 (4자 이상)" ariaLabel="비밀번호" />
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} style={sel} aria-label="역할">
                  <option value="student">학생</option><option value="teacher">선생님</option>{!lite && <option value="admin">관리자</option>}
                </select>
              </div>
              {form.role === "student" && (
                <select value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} style={sel} aria-label="담당 선생님">
                  <option value="">담당 선생님 없음</option>
                  {teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.id})</option>)}
                </select>
              )}
              <Field value={form.subjects} onChange={(v) => setForm({ ...form, subjects: v })} placeholder="수강 과목 (선택, 쉼표로) 예: 통합과학, 수학" ariaLabel="수강 과목" maxLength={200} />
              {form.role !== "admin" && <CheckRow on={!!form.shOn} onToggle={() => setForm({ ...form, shOn: !form.shOn })}><Check on={!!form.shOn} size={20} /><span style={{ fontSize: 14.5 }}>오답노트 사용 허용</span></CheckRow>}
              {form.role !== "admin" && <CheckRow on={!!form.repOn} onToggle={() => setForm({ ...form, repOn: !form.repOn })}><Check on={!!form.repOn} size={20} /><span style={{ fontSize: 14.5 }}>분석 리포트 허용</span></CheckRow>}
              {form.role !== "admin" && !lite && <><div style={{ fontSize: 13, color: C.sub }}>기능 권한</div><PermPicker value={form.perms} onChange={(v) => setForm({ ...form, perms: v })} /></>}
              <Btn onClick={create} disabled={busy}>계정 만들기</Btn>
            </div>
          </Card>}
          {users === null && <p style={{ color: C.sub }}>불러오는 중…</p>}
          {(users || []).map((u) => (
            <button key={u.id} className="em-btn em-row" onClick={() => { if (lite && !liteCan("liteUsers") && !liteCan("liteNotify")) return flash("제한 관리자는 열람만 할 수 있습니다."); if (lite && u.role === "admin" && !liteCan("liteNotify")) return flash("관리자 계정은 수정할 수 없습니다."); setEdit({ ...u, pw: "", newId: u.id, perms: u.perms || { ...PERMS_ALL } }); setMsg({ title: "", body: "" }); }}
              style={{ display: "flex", width: "100%", alignItems: "center", gap: 10, textAlign: "left", background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: "12px 14px", marginBottom: 8, cursor: "pointer", fontFamily: FONT, opacity: u.active ? 1 : 0.55 }}>
              <span style={{ fontWeight: 700, color: C.ink }}>{u.name}</span>
              <Badge tone={u.role === "admin" ? "accent" : u.role === "teacher" ? "good" : "neutral"}>{ROLE_KO[u.role]}</Badge>
              <span style={{ color: C.sub, fontSize: 13.5, flex: 1, minWidth: 0 }}>{u.id}{u.role === "student" && u.teacherId ? ` · 담당 ${teacherName(u.teacherId)}` : ""}{u.shOn && u.role !== "admin" ? " · 오답노트" : ""}{u.repOn && u.role !== "admin" ? " · 리포트" : ""}{u.active ? "" : " · 정지"}{u.role !== "admin" && u.perms && BASE_KEYS.some((k) => k !== "adminLite" && k !== "genPlus" && !u.perms[k]) ? ` · 잠김 ${BASE_KEYS.filter((k) => k !== "adminLite" && k !== "genPlus" && !u.perms[k]).length}` : ""}{u.perms && u.perms.adminLite && u.role !== "admin" ? " · 제한 관리자" : ""}</span>
              <span aria-hidden="true" style={{ color: C.sub, fontSize: 20, lineHeight: 1 }}>›</span>
            </button>
          ))}
          {!lite && (
            <details style={{ marginTop: 22, background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: "12px 16px" }}>
              <summary style={{ fontSize: 15, fontWeight: 700, cursor: "pointer", color: C.inkMid }}>전체 알림 보내기 <span style={{ fontWeight: 400, fontSize: 13, color: C.sub }}>· 모든 계정에 한 번에</span></summary>
              <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
                <Field value={bc.title} onChange={(v) => setBc({ ...bc, title: v })} placeholder="제목" ariaLabel="알림 제목" maxLength={80} />
                <Field value={bc.body} onChange={(v) => setBc({ ...bc, body: v })} placeholder="내용" ariaLabel="알림 내용" multiline rows={2} maxLength={300} />
                <Btn kind="soft" onClick={sendAll}>모든 계정에 보내기</Btn>
              </div>
            </details>
          )}
        </>
      )}

      {tab === "results" && (
        <div style={{ marginTop: 14 }}>
          <Seg value={resView} onChange={(v) => { setResView(v); if (v === "activity" && acts === null) loadActs(actType, actUser); }} items={[["results", "응시 결과"], ["activity", "모든 활동"]]} />
          {resView === "activity" && (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8, alignItems: "center", marginBottom: 10 }}>
                <select value={actType} onChange={(e) => { setActType(e.target.value); loadActs(e.target.value, actUser); }} style={sel} aria-label="활동 종류">
                  <option value="">모든 활동</option>
                  {Object.keys(ACT_KO).map((k) => <option key={k} value={k}>{ACT_KO[k]}</option>)}
                </select>
                <Field value={actUser} onChange={setActUser} placeholder="아이디로 거르기" ariaLabel="아이디" onEnter={() => loadActs(actType, actUser)} style={{ padding: "10px 12px", fontSize: 14.5 }} />
                <Btn kind="soft" onClick={() => loadActs(actType, actUser)} style={{ width: "auto", padding: "10px 14px", fontSize: 14 }}>새로고침</Btn>
              </div>
              {acts === null ? <p style={{ color: C.sub }}>불러오는 중…</p> : acts.length === 0 ? <p style={{ color: C.sub }}>기록이 없습니다.</p> : (
                <Card style={{ padding: 8 }}>
                  <div className="em-tbl-wrap"><table className="em-tbl" style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                    <thead><tr>{["때", "계정", "활동", "내용"].map((h) => <th key={h} style={{ textAlign: "left", padding: "6px 8px", color: C.sub, fontWeight: 600, borderBottom: `1px solid ${C.line}` }}>{h}</th>)}</tr></thead>
                    <tbody>{acts.slice(0, actShow).map((a, i) => (
                      <tr key={i}>
                        <td style={{ padding: "5px 8px", whiteSpace: "nowrap", color: C.sub }}>{fmtDateTime(a.at)}</td>
                        <td style={{ padding: "5px 8px", whiteSpace: "nowrap" }}>{a.name}</td>
                        <td style={{ padding: "5px 8px", whiteSpace: "nowrap" }}><Badge tone={/error|delete|clear/.test(a.type) ? "bad" : /done|login|submit/.test(a.type) ? "good" : "neutral"}>{ACT_KO[a.type] || a.type}</Badge></td>
                        <td className="em-wrap" style={{ padding: "5px 8px", wordBreak: "break-all" }}>{a.detail}</td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "8px 8px 2px", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 12.5, color: C.sub }}>{Math.min(actShow, acts.length)} / {acts.length}건 표시 · 6,000건이 넘으면 오래된 것부터 지워집니다.</span>
                    {acts.length > actShow && <TextBtn onClick={() => setActShow((n) => n + 10)} style={{ fontSize: 13 }}>10건 더 보기</TextBtn>}
                  </div>
                </Card>
              )}
            </div>
          )}
          {resView === "results" && (results === null ? <p style={{ color: C.sub, marginTop: 12 }}>불러오는 중…</p> : results.length === 0 ? <p style={{ color: C.sub, marginTop: 12 }}>아직 기록이 없습니다.</p> : (
            <Card style={{ padding: 8 }}>
              <div className="em-tbl-wrap"><table className="em-tbl" style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead><tr>{["때", "이름", "시험지", "점수", ""].map((h) => <th key={h} style={{ textAlign: "left", padding: "6px 8px", color: C.sub, fontWeight: 600, borderBottom: `1px solid ${C.line}` }}>{h}</th>)}</tr></thead>
                <tbody>{results.map((it) => (
                  <tr key={it.id}>
                    <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{fmtDate(it.at)}</td>
                    <td style={{ padding: "6px 8px" }}>{it.name}{it.userId ? "" : <span style={{ color: C.sub }}> (비회원)</span>}</td>
                    <td className="em-wrap" style={{ padding: "6px 8px" }}>{it.title || it.code}</td>
                    <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{it.score}/{it.total}{pendN(it) > 0 && <span style={{ color: C.warn, fontSize: 12.5 }}> · 대기 {pendN(it)}</span>}</td>
                    <td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{liteCan("liteResults") && <><TextBtn onClick={() => setEditRes(it)} style={{ fontSize: 13 }}>수정</TextBtn><TextBtn tone="sub" onClick={() => delResult(it)} style={{ fontSize: 13 }}>삭제</TextBtn></>}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            </Card>
          ))}
          {editRes && <ResultEditModal item={editRes} onClose={() => setEditRes(null)} flash={flash} onSaved={(it) => { setResults(results.map((x) => (x.id === it.id ? it : x))); setEditRes(null); }} />}
        </div>
      )}

      {tab === "usage" && (() => {
        const modelKo = (m) => (m.startsWith("claude:") ? `Claude · ${m.slice(7)}` : m.startsWith("gemini") ? `Gemini · ${m}` : m);
        const Tbl = ({ by }) => {
          const ents = Object.entries(by || {});
          if (!ents.length) return <p style={{ color: C.sub, fontSize: 14, margin: "4px 0 0" }}>기록 없음</p>;
          return (
            <div className="em-tbl-wrap"><table className="em-tbl" style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead><tr>{["모델", "호출", "성공", "입력 토큰", "출력 토큰"].map((h) => <th key={h} style={{ textAlign: "left", padding: "6px 8px", color: C.sub, fontWeight: 600, borderBottom: `1px solid ${C.line}` }}>{h}</th>)}</tr></thead>
              <tbody>{ents.map(([m, v]) => <tr key={m}><td style={{ padding: "6px 8px" }}>{modelKo(m)}</td><td style={{ padding: "6px 8px" }}>{v.calls}</td><td style={{ padding: "6px 8px" }}>{v.ok}</td><td style={{ padding: "6px 8px" }}>{v.inputTokens.toLocaleString()}</td><td style={{ padding: "6px 8px" }}>{v.outputTokens.toLocaleString()}</td></tr>)}</tbody>
            </table></div>
          );
        };
        return (
          <Card style={{ marginTop: 14 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>AI 문제 생성 사용량</div>
            <p style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.5, margin: "0 0 8px" }}>계정별 하루 AI 한도는 HEO Works 관리자 → AI 한도에서 바꿔요. <a href={HUB_URL + "#admin"} target="_blank" rel="noopener" style={{ color: C.accent, fontWeight: 700, whiteSpace: "nowrap" }}>HEO Works 관리자 열기 ›</a></p>
            <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6, margin: "0 0 10px" }}>Gemini(기본 방식)는 무료 등급이라 요금 0원, Claude(고급 방식·오답노트·리포트)는 서버의 구독 예약 작업이라 요금 0원입니다. "오늘"은 매일 0시(한국 시간)에 새로 셉니다.</p>
            {usage === null ? <Btn kind="soft" onClick={loadUsage}>불러오기</Btn> : (
              <>
                <div style={{ fontSize: 14.5, fontWeight: 700, margin: "6px 0 4px" }}>오늘 <span style={{ color: C.sub, fontWeight: 400, fontSize: 13 }}>({usage.today}) · {usage.todayRows}건</span></div>
                <Tbl by={usage.todayByModel} />
                <div style={{ fontSize: 14.5, fontWeight: 700, margin: "16px 0 4px" }}>누적 <span style={{ color: C.sub, fontWeight: 400, fontSize: 13 }}>{usage.rows}건{usage.first ? ` · ${fmtDate(new Date(usage.first).getTime())}부터` : ""}</span></div>
                <Tbl by={usage.byModel} />
                {usage.quality && usage.quality.calls > 0 && (
                  <>
                    <div style={{ fontSize: 14.5, fontWeight: 700, margin: "16px 0 4px" }}>Gemini 생성 품질 <span style={{ color: C.sub, fontWeight: 400, fontSize: 13 }}>(최근 7일 · {usage.quality.calls}회)</span></div>
                    <p style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                      검증 통과 {usage.quality.passed}/{usage.quality.generated}문항({usage.quality.passRate}%) · 요청 {usage.quality.requested} → 전달 {usage.quality.delivered}
                      {usage.quality.unverifiedCalls > 0 && ` · 검증 실패 호출 ${usage.quality.unverifiedCalls}회`}
                    </p>
                    <p style={{ fontSize: 13, color: C.sub, lineHeight: 1.6, margin: "2px 0 0" }}>
                      걸러낸 이유: {Object.entries(usage.quality.reasons || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${{ verify: "정답 불일치", self_mismatch: "정답 표시 불일치", calc: "계산 불일치", format: "형식", no_material: "자료 없음", hanja: "한자", artifact: "끼워 맞춤" }[k] || k} ${n}`).join(" · ") || "없음"}
                    </p>
                    <p style={{ fontSize: 13, color: C.sub, lineHeight: 1.6, margin: "2px 0 0" }}>
                      과목별 통과율: {Object.entries(usage.quality.bySubject || {}).map(([k, v]) => `${k} ${v.generated ? Math.round(v.passed / v.generated * 100) : 0}%`).join(" · ")}
                    </p>
                  </>
                )}
                {Array.isArray(usage.recent) && usage.recent.length > 0 && (
                  <>
                    <div style={{ fontSize: 14.5, fontWeight: 700, margin: "16px 0 4px" }}>최근 호출 {usage.recent.length}건</div>
                    <div className="em-tbl-wrap"><table className="em-tbl" style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                      <thead><tr>{["때", "모델", "대상", "토큰", "상태"].map((h) => <th key={h} style={{ textAlign: "left", padding: "5px 8px", color: C.sub, fontWeight: 600, borderBottom: `1px solid ${C.line}` }}>{h}</th>)}</tr></thead>
                      <tbody>{usage.recent.map((r, k) => <tr key={k}><td style={{ padding: "5px 8px", whiteSpace: "nowrap", color: C.sub }}>{fmtDateTime(r.at)}</td><td style={{ padding: "5px 8px", whiteSpace: "nowrap" }}>{modelKo(r.model)}</td><td style={{ padding: "5px 8px", wordBreak: "break-all" }}>{r.scope}</td><td style={{ padding: "5px 8px", whiteSpace: "nowrap" }}>{(r.inputTokens + r.outputTokens).toLocaleString()}</td><td style={{ padding: "5px 8px" }}><Badge tone={r.status === "ok" ? "good" : "bad"}>{r.status}</Badge></td></tr>)}</tbody>
                    </table></div>
                  </>
                )}
                <div style={{ fontSize: 13, color: C.sub, marginTop: 8 }}><TextBtn tone="sub" onClick={loadUsage} style={{ fontSize: 13 }}>새로고침</TextBtn></div>
              </>
            )}
          </Card>
        );
      })()}

      {tab === "worker" && (
        <Card style={{ marginTop: 14 }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>분석 리포트 워커 연결</div>
          <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6, margin: "0 0 10px" }}>학생 분석 리포트는 서버의 Claude 예약 작업이 만듭니다. 서버의 study-helper\sync.json 에 있는 연결 코드를 등록하면 그 서버만 기록을 읽고 리포트를 올릴 수 있습니다.</p>
          <Field value={workerKey} onChange={setWorkerKey} placeholder="연결 코드" ariaLabel="연결 코드" onEnter={setWorker} />
          <div style={{ marginTop: 10 }}><Btn kind="soft" onClick={setWorker}>등록</Btn></div>
        </Card>
      )}
      {tab === "worker" && <p style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.5, margin: "12px 2px 0" }}>PC 가 꺼졌을 때 Claude API 로 고급 생성하는 설정은 HEO Works 관리자 → 시험지에서 해요. <a href={HUB_URL + "#admin"} target="_blank" rel="noopener" style={{ color: C.accent, fontWeight: 700, whiteSpace: "nowrap" }}>HEO Works 관리자 열기 ›</a></p>}

      {tempPw && (
        <Modal title="임시 비밀번호 (이번 한 번만 표시)" onClose={() => setTempPw(null)}>
          <p style={{ fontSize: 14, color: C.inkMid, lineHeight: 1.6, margin: "0 0 10px" }}><b>{tempPw.id}</b> 계정의 비밀번호입니다. 서버에도 이 화면 밖에도 남지 않으니 지금 복사해 전해 주세요. 창을 닫으면 다시 볼 수 없습니다.</p>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 14px", background: C.field, border: `1px solid ${C.line}`, borderRadius: 12 }}>
            <code style={{ flex: 1, fontFamily: "ui-monospace, Consolas, monospace", fontSize: 18, fontWeight: 700, letterSpacing: "0.04em", wordBreak: "break-all" }}>{tempPw.pw}</code>
            <Btn kind="soft" onClick={async () => flash((await copyText(tempPw.pw)) ? "복사했습니다." : "복사가 안 돼요. 직접 선택해서 복사해 주세요.")} style={{ width: "auto", padding: "9px 14px", fontSize: 14 }}>복사</Btn>
          </div>
          <div style={{ display: "grid", gap: 8, marginTop: 14 }}><Btn kind="ghost" onClick={() => setTempPw(null)}>닫기</Btn></div>
        </Modal>
      )}
      {edit && (() => {
        const canEdit = !lite || (liteCan("liteUsers") && edit.role !== "admin");   // 제한 관리자는 학생·선생님 계정만
        const canNotify = liteCan("liteNotify");
        return (
        <Modal title={`${canEdit ? "계정 수정" : "알림 보내기"} · ${edit.id}`} onClose={() => setEdit(null)}>
          <div style={{ display: "grid", gap: 8 }}>
            {canEdit && <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <Field value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} placeholder="이름" ariaLabel="이름" />
              {lite ? <div style={{ ...sel, color: C.sub }}>{edit.id} · {ROLE_KO[edit.role]}</div> : <Field value={edit.newId !== undefined ? edit.newId : edit.id} onChange={(v) => setEdit({ ...edit, newId: v })} placeholder="아이디" ariaLabel="아이디" maxLength={30} />}
            </div>
            <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.5 }}>비밀번호는 암호화되어 저장되므로 볼 수 없습니다. 아래에서 새로 정하면 저장 직후 한 번만 표시됩니다.</div>
            {!lite && <select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })} style={sel} aria-label="역할">
              <option value="student">학생</option><option value="teacher">선생님</option><option value="admin">관리자</option>
            </select>}
            {edit.role === "student" && (
              <select value={edit.teacherId || ""} onChange={(e) => setEdit({ ...edit, teacherId: e.target.value })} style={sel} aria-label="담당 선생님">
                <option value="">담당 선생님 없음</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.id})</option>)}
              </select>
            )}
            <Field value={Array.isArray(edit.subjects) ? edit.subjects.join(", ") : edit.subjects || ""} onChange={(v) => setEdit({ ...edit, subjects: v })} placeholder="수강 과목 (쉼표로)" ariaLabel="수강 과목" maxLength={200} />
            <Field type="password" value={edit.pw} onChange={(v) => setEdit({ ...edit, pw: v })} placeholder="새 비밀번호 (바꿀 때만)" ariaLabel="새 비밀번호" />
            {edit.role !== "admin" && <CheckRow on={!!edit.shOn} onToggle={() => setEdit({ ...edit, shOn: !edit.shOn })}><Check on={!!edit.shOn} size={20} /><span style={{ fontSize: 14.5 }}>오답노트 사용 허용</span></CheckRow>}
            {edit.role !== "admin" && <CheckRow on={!!edit.repOn} onToggle={() => setEdit({ ...edit, repOn: !edit.repOn })}><Check on={!!edit.repOn} size={20} /><span style={{ fontSize: 14.5 }}>분석 리포트 허용</span></CheckRow>}
            <CheckRow on={edit.active !== false} onToggle={() => setEdit({ ...edit, active: edit.active === false })}>로그인 허용</CheckRow>
            {edit.role !== "admin" && !lite && <><div style={{ fontSize: 13, color: C.sub }}>기능 권한</div><PermPicker value={edit.perms || PERMS_ALL} onChange={(v) => setEdit({ ...edit, perms: v })} /></>}
            {!lite && <>
            <div style={{ fontSize: 13, color: C.sub, marginTop: 4 }}>학습 범위 · 개인 맞춤 지시 (열람·수정)</div>
            <Field value={edit.scope || ""} onChange={(v) => setEdit({ ...edit, scope: v })} placeholder="학습 범위" ariaLabel="학습 범위" maxLength={200} />
            <Field value={edit.prompt || ""} onChange={(v) => setEdit({ ...edit, prompt: v })} placeholder="개인 맞춤 지시 (AI 문제 만들기에 반영)" ariaLabel="개인 맞춤 지시" multiline rows={2} maxLength={1000} />
            </>}
            <Btn onClick={save} disabled={busy}>저장</Btn>
            </>}
            {canNotify && <div style={{ borderTop: canEdit ? `1px solid ${C.line}` : "none", paddingTop: canEdit ? 10 : 0, marginTop: 4 }}>
              <div style={{ fontSize: 13, color: C.sub, marginBottom: 6 }}>이 계정에 알림 보내기</div>
              <div style={{ display: "grid", gap: 6 }}>
                <Field value={msg.title} onChange={(v) => setMsg({ ...msg, title: v })} placeholder="제목" ariaLabel="알림 제목" maxLength={80} />
                <Field value={msg.body} onChange={(v) => setMsg({ ...msg, body: v })} placeholder="내용" ariaLabel="알림 내용" multiline rows={2} maxLength={300} />
                <Btn kind="soft" onClick={sendOne}>알림 보내기</Btn>
              </div>
            </div>}
            {!lite && <Btn kind="danger" onClick={del}>계정 삭제</Btn>}
          </div>
        </Modal>
        );
      })()}
    </Shell>
  );
}

/* 결과 표 + 리포트 (선생·관리자가 학생을 볼 때, 학생이 자기 기록을 볼 때 공용) */
/* onOpen(it): 줄(휴대폰은 카드 전체)을 누르면 그 응시의 결과 화면을 다시 연다 */
/* offOf: 리포트에서 뺀 기록(흐리게) · onToggle: 본인 화면의 '리포트에 넣기' 스위치 · teacher: 선생님 화면(뺀 기록도 숫자에 넣음) · subjCell: 과목 없는 시험지에 과목 붙이기 */
function ResultsTable({ items, onNote, overall, onOpen, offOf, onToggle, toggleBusy, teacher, subjCell }) {
  if (!items.length) return <p style={{ color: C.sub, fontSize: 14.5 }}>아직 응시 기록이 없습니다.</p>;
  const isOff = (it) => !!(offOf && offOf(it));
  const inc = teacher ? items : items.filter((it) => !isOff(it)), offN = items.length - inc.length;
  /* 평균 정답률 = 맞은 문항 합 ÷ 문항 합(과목별 정답률·홈과 같은 계산). overall 을 받으면 시험지 전체 오답노트까지 넣은 값 */
  const sc = inc.reduce((a, r) => ({ c: a.c + r.score, t: a.t + r.total }), { c: 0, t: 0 });
  const avg = overall ? overall.pct : sc.t ? Math.round((sc.c / sc.t) * 100) : 0;
  const offTag = (it) => (isOff(it) ? <span style={{ color: C.sub }}>{teacher ? " · 학생이 리포트에서 뺌" : " · 리포트에서 뺌"}</span> : null);
  return (
    <>
      <p style={{ fontSize: 14.5, color: C.sub, margin: "0 0 8px" }}>{inc.length}회 응시{offN ? ` (뺀 ${offN}회 제외)` : ""} · 평균 정답률 {avg}%</p>
      {/* 휴대폰: 한 줄 카드(점수가 잘리지 않게) */}
      <div className="em-rt-cards">
        {items.map((it) => {
          const wait = Array.isArray(it.detail) ? it.detail.filter((d) => d.p).length : 0;
          const canNote = onNote && Array.isArray(it.detail) && it.detail.some((d) => !d.ok && !d.p);
          return (
            <div key={it.id} className={onOpen ? "em-rt-open" : undefined} role={onOpen ? "button" : undefined} tabIndex={onOpen ? 0 : undefined} aria-label={onOpen ? `${it.title || it.code} ${fmtDate(it.at)} 결과 보기` : undefined}
              onClick={onOpen ? () => onOpen(it) : undefined} onKeyDown={onOpen ? (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); onOpen(it); } } : undefined}
              style={{ display: "flex", alignItems: "center", gap: 10, background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: "10px 14px", cursor: onOpen ? "pointer" : undefined, opacity: isOff(it) ? 0.5 : 1 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.title || it.code}</div>
                <div style={{ fontSize: 12.5, color: C.sub, marginTop: 2 }}>{fmtDate(it.at)} · {fmtRunTime(it)}{wait ? ` · 채점 대기 ${wait}` : ""}{canNote && <> · <TextBtn onClick={(e) => { if (e && e.stopPropagation) e.stopPropagation(); onNote(it.id); }} style={{ fontSize: 12.5, padding: 0, minHeight: 0 }}>오답노트</TextBtn></>}{offTag(it)}</div>
                {(onToggle || (subjCell && subjCell(it))) && <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 4 }}>{onToggle && <RepToggle on={!isOff(it)} onClick={() => onToggle(it)} disabled={toggleBusy} label={it.title || it.code} />}{subjCell && subjCell(it)}</div>}
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: it.score === it.total ? C.good : C.ink, flex: "0 0 auto" }}>{it.score}<span style={{ fontSize: 13, color: C.sub, fontWeight: 600 }}>/{it.total}</span></div>
              {onOpen && <span aria-hidden="true" style={{ color: C.sub, fontSize: 20, lineHeight: 1, flex: "0 0 auto" }}>›</span>}
            </div>
          );
        })}
      </div>
      <Card style={{ padding: 8 }} className="em-rt-table">
        <div className="em-tbl-wrap"><table className="em-tbl" style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead><tr>{["때", "시험지", "점수", "시간"].concat(onToggle ? ["리포트"] : []).concat(onNote || onOpen ? [""] : []).map((h, i) => <th key={i} style={{ textAlign: "left", padding: "6px 8px", color: C.sub, fontWeight: 600, borderBottom: `1px solid ${C.line}` }}>{h}</th>)}</tr></thead>
          <tbody>{items.map((it) => (
            <tr key={it.id} className={onOpen ? "em-rt-open" : undefined} onClick={onOpen ? () => onOpen(it) : undefined} style={{ cursor: onOpen ? "pointer" : undefined, opacity: isOff(it) ? 0.5 : 1 }}><td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{fmtDate(it.at)}</td><td className="em-wrap" style={{ padding: "6px 8px" }}>{it.title || it.code}{offTag(it)}{subjCell && subjCell(it) && <div style={{ marginTop: 3 }}>{subjCell(it)}</div>}</td><td style={{ padding: "6px 8px", whiteSpace: "nowrap", fontWeight: 700, color: it.score === it.total ? C.good : C.ink }}>{it.score}/{it.total}{Array.isArray(it.detail) && it.detail.some((d) => d.p) ? <span style={{ fontWeight: 500, color: C.warn, fontSize: 12.5 }}> · 대기 {it.detail.filter((d) => d.p).length}</span> : null}</td><td style={{ padding: "6px 8px", whiteSpace: "nowrap" }}>{fmtRunTime(it)}</td>
              {onToggle && <td style={{ padding: "2px 6px", whiteSpace: "nowrap" }}><RepToggle on={!isOff(it)} onClick={() => onToggle(it)} disabled={toggleBusy} label={it.title || it.code} /></td>}
              {(onNote || onOpen) && <td style={{ padding: "4px 6px", whiteSpace: "nowrap" }}>{onOpen && <TextBtn onClick={(e) => { if (e && e.stopPropagation) e.stopPropagation(); onOpen(it); }} style={{ fontSize: 13 }}>결과 보기</TextBtn>}{onNote && Array.isArray(it.detail) && it.detail.some((d) => !d.ok && !d.p) && <TextBtn onClick={(e) => { if (e && e.stopPropagation) e.stopPropagation(); onNote(it.id); }} style={{ fontSize: 13 }}>오답노트</TextBtn>}</td>}
            </tr>
          ))}</tbody>
        </table></div>
      </Card>
    </>
  );
}

/* 제출 현황표: 학생 × 배정한 시험지. 공유 코드가 있는 최근 시험지 12개의 배정을 모아 한눈에 */
function SubmitGrid({ exams, students, flash }) {
  const [data, setData] = useState(null);   // { cols: [{code,title}], rows: {studentId: {code: cell}} }
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setBusy(true);
    const list = (exams || []).filter((e) => e.code).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 12);
    const many = await remote().assignListMany(list.map((e) => e.code));
    const got = many && many.ok && many.forCodes
      ? list.map((e) => ({ ok: true, forCode: many.forCodes[e.code] || [] }))
      : await Promise.all(list.map((e) => remote().assignList(e.code)));
    setBusy(false);
    const cols = [], rows = Object.create(null);   // 학생 아이디가 키
    got.forEach((r, i) => {
      if (!r || !r.ok) return;
      const fc = r.forCode || [];
      if (!fc.length) return;
      cols.push({ code: list[i].code, title: list[i].title || list[i].code });
      fc.forEach((x) => { (rows[x.studentId] = rows[x.studentId] || { name: x.name, staff: x.staff || "" })[list[i].code] = x; });
    });
    if (got.some((r) => r && !r.ok)) flash(errMsg(got.find((r) => r && !r.ok)));
    setData({ cols, rows });
  };
  if (!data)
    return <div style={{ marginBottom: 14 }}><Btn kind="soft" onClick={load} disabled={busy}>{busy ? "불러오는 중…" : "제출 현황표 보기 (학생 × 배정한 시험지)"}</Btn></div>;
  const now = Date.now();
  const ids = [...new Set([...(students || []).map((s) => s.id), ...Object.keys(data.rows)])].filter((id) => data.rows[id]);
  const nameOf = (id) => ((students || []).find((s) => s.id === id) || {}).name || data.rows[id].name || id;
  if (!data.cols.length) return <p style={{ fontSize: 14, color: C.sub, margin: "0 0 14px" }}>최근 시험지에 배정한 학생이 없습니다. 내 시험지에서 "배정"으로 학생에게 보내면 여기에 나타납니다.</p>;
  const th = { padding: "8px 10px", fontSize: 13, color: C.sub, fontWeight: 700, textAlign: "left", borderBottom: `1px solid ${C.line}`, whiteSpace: "nowrap" };
  const td = { padding: "8px 10px", fontSize: 14, borderBottom: `1px solid ${C.lineSoft}`, whiteSpace: "nowrap" };
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 15, fontWeight: 800 }}>제출 현황표</span>
        <TextBtn onClick={load} disabled={busy}>새로고침</TextBtn>
      </div>
      <div style={{ overflowX: "auto", border: `1px solid ${C.line}`, borderRadius: 12, background: C.card }}>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead><tr><th style={th}>학생</th>{data.cols.map((c) => <th key={c.code} style={th} title={c.title}>{c.title.length > 10 ? c.title.slice(0, 10) + "…" : c.title}</th>)}<th style={th}>완료</th></tr></thead>
          <tbody>
            {ids.map((id) => {
              const row = data.rows[id];
              const asg = data.cols.filter((c) => row[c.code]);
              const done = asg.filter((c) => row[c.code].done).length;
              return (
                <tr key={id}>
                  <td style={{ ...td, fontWeight: 700 }}>{nameOf(id)}{row.staff && <span style={{ color: C.sub, fontWeight: 400, fontSize: 12.5 }}> · {row.staff === "admin" ? "관리자" : "선생님"}</span>}</td>
                  {data.cols.map((c) => {
                    const x = row[c.code];
                    if (!x) return <td key={c.code} style={{ ...td, color: C.sub }}>·</td>;
                    const late = !x.done && x.dueAt && now > x.dueAt;
                    return <td key={c.code} style={{ ...td, fontWeight: x.done ? 700 : 400, color: x.done ? C.ink : late ? C.bad : C.sub }}>{x.done ? `${x.score}/${x.total}` : late ? "기한 지남" : "아직"}</td>;
                  })}
                  <td style={{ ...td, color: done < asg.length ? C.warn : C.good, fontWeight: 700 }}>{done}/{asg.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── 오답 변형 문제: 시험지를 골라 틀린 문항(바꿀 수 있음)을 변형해 다시 낸다 ──
   기본은 AI 가 문제를 살짝 바꿔 답이 달라지게(객관식·참거짓·주관식·서술형 모두, 지문·그림은 그대로).
   AI 를 못 쓰면 보기 순서만 섞기(객관식만 의미 있음). 바로 풀기 또는 내 시험지에 저장 */
const isTF = (q) => Array.isArray(q.options) && q.options.length === 2 && q.options[0] === "참" && q.options[1] === "거짓";
const shuffleUseless = (q) => q.type === "short" || q.type === "essay" || isTF(q);   // 보기를 섞어도 같은 문제
/* 보기 순서를 섞되 정답 자리가 원래와 달라지게(가능하면) */
function remakeByShuffle(q) {
  const n = (q.options || []).length;
  if (shuffleUseless(q) || n < 2) return { ...q };
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  let perm = range(n);
  for (let t = 0; t < 30; t++) {
    perm = shuffled(range(n));
    const ans = q.answers.map((a) => perm.indexOf(a)).sort((x, y) => x - y);
    if (!same(ans, [...q.answers].sort((x, y) => x - y))) break;
  }
  return { ...q, options: perm.map((i) => q.options[i]), answers: q.answers.map((a) => perm.indexOf(a)).sort((x, y) => x - y) };
}
function WrongRemakeModal({ items, studentId, user, onClose, onPractice, onSave, flash, autoOpen }) {
  /* 시험지마다 가장 최근 기록 하나 */
  const exams = useMemo(() => {
    const seen = {};
    (items || []).forEach((it) => { if (it.code && !(it.code in seen) && Array.isArray(it.detail)) seen[it.code] = it; });
    return Object.values(seen).map((it) => ({ ...it, wrong: it.detail.filter((d) => !d.ok && !d.p).length }));
  }, [items]);
  const [pick, setPick] = useState(null);       // 고른 기록
  const [src, setSrc] = useState(null);         // 그 시험지 원본(정규화)
  const [sel, setSel] = useState({});           // 문항 id → 포함 여부
  const aiOk = remote().kind === "server" && (can(user, "gen") || can(user, "solve"));   // 변형은 풀기 권한만 있어도(계정별 하루 한도)
  const [how, setHow] = useState(aiOk ? "ai" : "shuffle");
  const [busy, setBusy] = useState(false);
  const open = async (it) => {
    setBusy(true);
    const r = await remote().quizReview(it.code, studentId);
    setBusy(false);
    if (!r.ok) return flash(errMsg(r));
    const ex = parsePayload(JSON.stringify(r.quiz));
    if (!ex) return flash("시험지 데이터가 손상되어 열 수 없습니다.");
    const dm = detailMap(it);
    const s0 = {};
    ex.questions.forEach((q) => { const d = dm.get(String(q.id)); s0[q.id] = !!d && !d.ok && !d.p; });
    setPick(it); setSrc(ex); setSel(s0);
  };
  useEffect(() => { if (autoOpen && exams.length === 1) open(exams[0]); }, []);   // 결과 화면에서 연 경우: 그 시험지로 바로
  const chosen = src ? src.questions.filter((q) => ownGet(sel, q.id)) : [];
  const vnums = src ? qNums(src.questions) : [];
  const build = async () => {
    /* 공용 보기를 쓰는 옛 시험지도 문항마다 보기를 갖게 한 뒤 바꾼다 */
    const base = chosen.map((q) => ({ ...q, options: Array.isArray(q.options) && q.options.length >= 2 ? q.options : src.options }));
    let out = base.map(remakeByShuffle);
    if (how === "ai") {
      const r = await remote().generate({ variant: base.map((q) => ({ type: q.type || "mc", text: q.text, options: shuffleUseless(q) && !isTF(q) ? [] : q.options, answers: q.answers || [], answerText: q.answerText || "", explain: q.explain || "", passage: q.passage || "", figure: !!q.svg })) });
      if (!r.ok) { flash(errMsg(r)); return null; }
      let got = 0;
      (r.variant || []).forEach((v) => {
        const q = base[v.i]; if (!q) return;
        const typed = v.type === "short" || v.type === "essay";
        out[v.i] = { ...q, text: v.text, options: typed ? [] : v.options, answers: typed ? [] : v.answers, answerText: typed ? v.answerText : q.answerText, explain: v.explain || q.explain };   // 지문·그림·태그는 원본 그대로
        got++;
      });
      const vfail = (r.dropped || []).filter((d) => d.why === "verify").length;
      if (r.verified === false) flash("AI 정답 검증을 하지 못했습니다. 저장·배정 전에 편집 화면에서 정답을 꼭 확인하세요.");
      else if (got < base.length) flash(`${base.length - got}문항은 원래 문항(객관식은 보기 섞기)으로 넣었습니다${vfail ? ` — 그중 ${vfail}문항은 AI 정답 검증에서 걸러짐` : ""}.`);
    }
    const title = `${src.title || pick.title || "시험지"} · 오답 변형`.slice(0, 80);
    return normalizeExam({ id: uid(), title, subject: src.subject || "", level: src.level, desc: `${pick.title || src.title || ""}에서 고른 ${out.length}문항${how === "ai" ? "을 살짝 바꾼 변형 문제" : ", 보기 순서만 섞음"}`, options: [], questions: out.map((q) => ({ ...q, id: uid(), src: q.src || vnums[src.questions.findIndex((x) => x.id === q.id)] || "" })) });
  };
  const go = async (then) => {
    if (!chosen.length) return flash("문항을 하나 이상 골라 주세요.");
    setBusy(true);
    try { const ex = await build(); if (ex) { then(ex); onClose(); } } finally { setBusy(false); }
  };
  return (
    <Modal title="오답 변형 문제 만들기" onClose={onClose} wide>
      {!src ? (
        <>
          <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.55, margin: "0 0 12px" }}>시험지를 고르면 틀린 문항이 체크돼요.</p>
          {exams.length === 0 && <p style={{ color: C.sub, fontSize: 14.5 }}>아직 푼 시험지 기록이 없습니다.</p>}
          <div style={{ display: "grid", gap: 6, marginBottom: 14 }}>
            {exams.map((it) => (
              <button key={it.code} className="em-btn em-row" disabled={busy} onClick={() => open(it)}
                style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left", background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: "11px 14px", cursor: "pointer", fontFamily: FONT, minHeight: 44 }}>
                <span style={{ flex: 1, minWidth: 0, fontWeight: 700, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.title || it.code}</span>
                <span style={{ fontSize: 13, color: C.sub, whiteSpace: "nowrap" }}>{fmtDate(it.at)} · {it.score}/{it.total}{pendN(it) > 0 ? ` · 대기 ${pendN(it)}` : ""}</span>
                <Badge tone={it.wrong ? "bad" : "good"}>{it.wrong ? `틀림 ${it.wrong}` : "다 맞음"}</Badge>
              </button>
            ))}
          </div>
          <Btn kind="ghost" onClick={onClose}>닫기</Btn>
        </>
      ) : (
        <>
          <p style={{ fontSize: 14, color: C.sub, margin: "0 0 8px" }}><b style={{ color: C.ink }}>{src.title || pick.title}</b> · {chosen.length}문항 선택</p>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
            <TextBtn onClick={() => { const d = detailMap(pick); const s0 = {}; src.questions.forEach((q) => { const x = d.get(String(q.id)); s0[q.id] = !!x && !x.ok && !x.p; }); setSel(s0); }}>틀린 것만</TextBtn>
            <TextBtn onClick={() => setSel(Object.fromEntries(src.questions.map((q) => [q.id, true])))}>모두</TextBtn>
            <TextBtn tone="sub" onClick={() => setSel({})}>모두 해제</TextBtn>
          </div>
          <div style={{ display: "grid", gap: 6, maxHeight: "42vh", overflowY: "auto", marginBottom: 12 }}>
            {src.questions.map((q, qi) => {
              const d = detailMap(pick).get(String(q.id));
              return (
                <CheckRow key={q.id} on={!!ownGet(sel, q.id)} onToggle={() => setSel((m) => ({ ...m, [q.id]: !ownGet(m, q.id) }))}>
                  <span style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 0 }}>
                    <b style={{ flex: "0 0 auto" }}>{vnums[qi]}번</b>
                    <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14 }}>{String(branchText(q.text, vnums[qi]) || "").replace(/\s+/g, " ")}</span>
                    {d && <Badge tone={d.p ? "warn" : d.ok ? "good" : "bad"}>{d.p ? "채점 대기" : d.ok ? "맞음" : "틀림"}</Badge>}
                    {how === "shuffle" && shuffleUseless(q) && <Badge>그대로</Badge>}
                  </span>
                </CheckRow>
              );
            })}
          </div>
          <Seg value={how} onChange={(v) => (v === "ai" && !aiOk ? flash(ERR.perm_solve) : setHow(v))} items={[["ai", "문제 살짝 바꾸기 (AI)"], ["shuffle", "보기 순서만 섞기"]]} />
          <p style={{ fontSize: 13, color: C.sub, lineHeight: 1.55, margin: "8px 0 12px" }}>
            {how === "ai"
              ? "같은 개념으로 숫자·조건을 조금 바꿔 답이 달라지게 만들어요. 몇 초 걸려요."
              : "보기 순서만 섞어 정답 번호를 바꿔요. 참/거짓·주관식·서술형은 그대로예요."}
          </p>
          <div style={{ display: "grid", gap: 8 }}>
            <Btn onClick={() => go(onPractice)} disabled={busy || !chosen.length}>{busy ? "만드는 중…" : "바로 풀기 (기록 안 남음)"}</Btn>
            <Btn kind="soft" onClick={() => go(onSave)} disabled={busy || !chosen.length}>내 시험지에 저장 (편집 화면)</Btn>
            <Btn kind="ghost" onClick={() => { setSrc(null); setPick(null); }} disabled={busy}>다른 시험지 고르기</Btn>
          </div>
        </>
      )}
    </Modal>
  );
}

/* 분석 리포트 보기(2026-12-05): 기간 칩 + 과목 계열 칩(국어·영어·수학·과학·사회·한국사·기타) → 계열 안 세부 과목 칩(2개 이상일 때).
   '리포트에 넣기'를 끈 기록(서버 sel)은 숫자·그래프·추천에서 빼고 표에는 흐리게 남긴다. keepAll(선생님 화면)이면 숫자엔 다 넣고 흐리게만.
   own: 본인 화면이면 { setDetail, flash } → 넣기/빼기·과목 붙이기·한꺼번에 빼기를 여기서 한다. 기간·과목은 이 기기에 기억 */
const repTermStart = (now) => { const d = new Date(now), y = d.getFullYear(), m = d.getMonth(); return (m >= 2 && m < 7 ? new Date(y, 2, 1) : m >= 7 ? new Date(y, 7, 1) : new Date(y - 1, 7, 1)).getTime(); };   // 1학기 3~7월, 2학기 8~2월
function useSubjectFilter(detail, keepAll, own) {
  const lsGet = (k, d) => { try { return localStorage.getItem(LS_PREFIX + k) || d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(LS_PREFIX + k, v); } catch (e) {} };
  const [subj, setSubjRaw] = useState(() => lsGet("repSubj", "all"));
  const [period, setPeriodRaw] = useState(() => lsGet("repPeriod", "all"));
  const [selBusy, setSelBusy] = useState(false);
  const setSubj = (v) => { setSubjRaw(v); lsSet("repSubj", v); };
  const setPeriod = (v) => { setPeriodRaw(v); lsSet("repPeriod", v); };
  const v = repView(detail, keepAll);
  const since = period === "4w" ? Date.now() - 28 * 864e5 : period === "term" ? repTermStart(Date.now()) : 0;
  const inP = (at) => !since || (Number(at) || 0) >= since;
  const subOf = (it) => subjKeyOf((v.quizzes[it.code] || {}).subject);
  const rowsP = v.allItems.filter((it) => inP(it.at)), notesP = v.allNotes.filter((n) => inP(n.at));
  const incI = keepAll ? rowsP : rowsP.filter((it) => !v.offItem(it)), incN = keepAll ? notesP : notesP.filter((n) => !v.offNote(n));
  const famCnt = {}, subCnt = {};
  const tally = (k) => { const f = subjFamily(k); famCnt[f] = (famCnt[f] || 0) + 1; const m = (subCnt[f] = subCnt[f] || Object.create(null)); m[k] = (m[k] || 0) + 1; };
  incI.forEach((it) => tally(subOf(it))); incN.forEach((n) => tally(subjKeyOf(n.subject)));
  const [f0, s0] = String(subj).split("|");
  const fam = f0 !== "all" && famCnt[f0] ? f0 : "all";
  const subs = fam === "all" ? [] : Object.keys(subCnt[fam]).sort((a, b) => subCnt[fam][b] - subCnt[fam][a] || a.localeCompare(b));
  const subName = fam !== "all" && s0 && subCnt[fam][s0] && subs.length >= 2 ? s0 : "";
  const match = (k) => fam === "all" || (subjFamily(k) === fam && (!subName || k === subName));
  const rows = rowsP.filter((it) => match(subOf(it))), noteRows = notesP.filter((n) => match(subjKeyOf(n.subject)));
  const items = incI.filter((it) => match(subOf(it))), notes = incN.filter((n) => match(subjKeyOf(n.subject)));
  const group = fam === "all" ? (k) => subjFamily(k) : (k) => subjKeyOf(k);   // 전체 = 계열별 막대, 계열 안 = 세부 과목별 막대
  const famList = SUBJ_FAMS.filter((f) => famCnt[f]);
  const label = { fontSize: 13.5, color: C.sub, margin: "0 0 6px" };
  const bar = detail ? (
    <div style={{ margin: "0 0 14px", display: "grid", gap: 10 }}>
      <div><div style={label}>기간</div><Seg value={period} onChange={setPeriod} items={[["all", "전체"], ["term", "이번 학기"], ["4w", "최근 4주"]]} /></div>
      {(famList.length >= 2 || fam !== "all") && (
        <div>
          <div style={label}>과목</div>
          <Seg value={fam} onChange={(f) => setSubj(f)} items={[["all", `전체 ${incI.length + incN.length}`], ...famList.map((f) => [f, `${f} ${famCnt[f]}`])]} />
          {subs.length >= 2 && <div style={{ marginTop: 8 }}><Seg value={subName || "*"} onChange={(x) => setSubj(x === "*" ? fam : fam + "|" + x)} items={[["*", `${fam} 전체`], ...subs.map((x) => [x, `${x} ${subCnt[fam][x]}`])]} /></div>}
        </div>
      )}
    </div>
  ) : null;
  /* 과목별 리포트 키: 세부 과목을 골랐으면 그 이름, 계열만 골랐으면 계열 이름(서버 subjMatch 가 계열 전체로 모음). 세부 과목 이름이 계열 이름과 같으면 계열로 */
  const sub = fam === "all" ? "" : subName && !SUBJ_FAMS.includes(subName) ? subName : fam;
  const famWide = !!(subName && SUBJ_FAMS.includes(subName));   /* 세부 칩 이름이 계열 이름과 같으면 리포트는 계열 전체로 만든다(교차 검토) */
  const srep = sub ? ((detail && detail.subjectReports) || []).find((x) => x.subject === sub) || null : null;
  const repNote = sub ? (srep ? (srep.pending ? `${sub} 리포트를 만드는 중이에요(보통 10분 안).${srep.ready ? " 지금은 이전 리포트가 열려요." : ""}` : srep.ready ? `${sub} 리포트 · ${fmtDate(srep.updatedAt)} 기준` : `${sub} 기록이 없어 리포트를 만들지 못했어요.`) : `${sub} 리포트는 아직 없어요. '${sub} 리포트 만들기'를 누르면 이 과목 기록만으로 따로 만들어요.`) + (famWide ? ` (과목 리포트는 '${fam}' 계열 전체 기록으로 만들어요)` : "") : "";
  /* 리포트 요약이 '넣을 기록'을 바꾸기 전에 만든 것이면 알려 준다(서버 sel.at = 마지막으로 바꾼 때) */
  const sel = (detail && detail.sel) || {};
  const stale = !!(sel.at && detail && detail.report && detail.report.updatedAt && sel.at > detail.report.updatedAt);
  const offN = v.allItems.filter(v.offItem).length + v.allNotes.filter(v.offNote).length;
  /* 본인 화면: 넣기/빼기·과목 붙이기 */
  const STALE_TIP = "리포트 요약은 바꾸기 전 기록 기준이에요. '리포트 새로 만들기'를 누르면 고른 기록으로 다시 만들어요.";
  const apply = async (call, okMsg) => {
    if (!own || selBusy) return;
    setSelBusy(true);
    let r; try { r = await call(); } catch (e) { r = { ok: false, error: "network" }; }
    setSelBusy(false);
    if (!r || !r.ok) return own.flash(r && r.error === "too_many" && r.max === 300 ? "과목을 붙일 수 있는 시험지 수(300)를 넘었어요. 다른 시험지의 붙인 과목을 먼저 지워 주세요." : r && r.error === "too_many" ? "리포트에서 뺄 수 있는 기록 수를 넘었어요. 다시 넣을 기록을 먼저 넣어 주세요." : r && r.error === "has_subject" ? "이 시험지는 이미 과목이 있어요." : errMsg(r || {}));
    own.setDetail((d) => (d ? { ...d, sel: r.sel } : d));
    if (okMsg) own.flash(okMsg(r));
  };
  const toggleItem = own ? (it) => { const off = v.offItem(it); apply(() => remote().repSelSet([it.id], [], off), () => (off ? "리포트에 다시 넣었어요." : `리포트에서 뺐어요. ${STALE_TIP}`)); } : null;
  const toggleNote = own ? (n) => { const off = v.offNote(n); apply(() => remote().repSelSet([], [n.name], off), () => (off ? "리포트에 다시 넣었어요." : `리포트에서 뺐어요. ${STALE_TIP}`)); } : null;
  const setQuizSubj = own ? (code, subject) => apply(() => remote().repSubjSet(code, subject), () => (subject ? `과목을 '${subject}'(으)로 붙였어요. 리포트·과목 칸이 이 과목으로 셉니다.` : "붙인 과목을 지웠어요.")) : null;
  /* 0초(풀지 않고 낸 것, 종이 풀이 제외)·같은 시험지 두 번째부터(처음 푼 것만 남김) 기록을 한꺼번에 뺀다 */
  const junkIds = (() => {
    const first = {}; [...v.allItems].sort((a, b) => (a.at || 0) - (b.at || 0)).forEach((it) => { if (!(it.code in first)) first[it.code] = it.id; });
    return v.allItems.filter((it) => !v.offItem(it) && ((!it.sec && !it.paper) || first[it.code] !== it.id)).map((it) => it.id);
  })();
  const dropJunk = own ? () => { if (!junkIds.length) return own.flash("뺄 0초·다시 풀기 기록이 없어요."); apply(() => remote().repSelSet(junkIds.slice(0, 200), [], false), (r) => `${r.changed || 0}건을 리포트에서 뺐어요. ${STALE_TIP}`); } : null;
  /* 과목 없는 시험지 줄에 붙일 과목 고르기(제목으로 추천, 확정은 본인) */
  const subjCell = own ? (it) => {
    const orig = ownGet(detail && detail.quizzes, it.code) || {};
    if (String(orig.subject || "").trim() && subjKeyOf(orig.subject) !== "기타") return null;
    const cur = ownGet(sel.s, it.code) || "", guess = subjGuess(it.title || orig.title);
    return (
      <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <select aria-label={`${it.title || it.code} 과목 붙이기`} value={cur} disabled={selBusy} onChange={(e) => setQuizSubj(it.code, e.target.value)}
          style={{ fontFamily: FONT, fontSize: 12.5, padding: "3px 6px", borderRadius: 8, border: `1px solid ${C.line}`, background: C.field, color: cur ? C.ink : C.sub }}>
          <option value="">{cur ? "과목 지우기" : "과목 없음"}</option>
          {SUBJ_FAMS.filter((f) => f !== "기타").map((f) => <option key={f} value={f}>{f}{f === guess && !cur ? " (추천)" : ""}</option>)}
        </select>
        {!cur && guess && <TextBtn onClick={() => setQuizSubj(it.code, guess)} disabled={selBusy} style={{ fontSize: 12.5, padding: 0, minHeight: 0 }}>추천대로 {guess}</TextBtn>}
      </span>
    );
  } : null;
  return { subj: fam === "all" ? "all" : subName || fam, fam, sub, srep, repNote, items, notes, rows, noteRows, bar, group, quizzes: v.quizzes, offItem: v.offItem, offNote: v.offNote, stale, offN, toggleItem, toggleNote, dropJunk, junkN: junkIds.length, subjCell, selBusy, groupTitle: fam === "all" ? "과목별 정답률" : `${fam} 세부 과목별 정답률` };
}

/* 사진 오답노트 목록(분석 리포트 화면): 리포트에 넣기를 끄면 흐리게. onToggle 이 없으면(선생님) 보기만 */
function RepNoteRows({ notes, offOf, onToggle, busy, teacher }) {
  if (!notes.length) return null;
  return (
    <Card style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 6 }}>사진 오답노트 <span style={{ fontSize: 12.5, color: C.sub, fontWeight: 400 }}>{notes.length}권</span></div>
      {notes.map((n) => {
        const off = offOf(n);
        return (
          <div key={n.name} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderTop: `1px solid ${C.lineSoft}`, opacity: off ? 0.5 : 1 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.name}</div>
              <div style={{ fontSize: 12.5, color: C.sub }}>{n.at ? fmtDate(n.at) + " · " : ""}{n.full ? `${n.total - n.wrong}/${n.total}` : `틀림 ${n.wrong}`}{n.subject ? ` · ${n.subject}` : ""}{off && teacher ? " · 학생이 리포트에서 뺌" : ""}</div>
            </div>
            {onToggle && <RepToggle on={!off} onClick={() => onToggle(n)} disabled={busy} label={n.name} />}
          </div>
        );
      })}
    </Card>
  );
}
/* '리포트에 넣기' 스위치(줄을 눌러 결과를 여는 것과 겹치지 않게 전파를 막음) */
function RepToggle({ on, onClick, disabled, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={`${label} 리포트에 넣기`} disabled={disabled} className="em-btn"
      onClick={(e) => { e.stopPropagation(); onClick(); }} onKeyDown={(e) => e.stopPropagation()}
      style={{ flex: "0 0 auto", display: "inline-flex", alignItems: "center", gap: 6, fontFamily: FONT, fontSize: 12.5, fontWeight: 600, color: on ? C.accent : C.sub, background: "transparent", border: "none", padding: "6px 4px", cursor: disabled ? "default" : "pointer" }}>
      <span aria-hidden="true" style={{ width: 30, height: 18, borderRadius: 999, background: on ? C.accent : C.line, position: "relative", transition: "background .15s" }}>
        <span style={{ position: "absolute", top: 2, left: on ? 14 : 2, width: 14, height: 14, borderRadius: 999, background: "#fff", transition: "left .15s" }} />
      </span>
      리포트에 넣기
    </button>
  );
}

function StudentsScreen({ user, onBack, toast, flash, exams, onRemakePractice, onRemakeSave }) {
  const [remakeOpen, setRemakeOpen] = useState(false);
  const [students, setStudents] = useState(null);
  const [detail, setDetail] = useState(null);
  const sf = useSubjectFilter(detail, true);   // 선생님: 학생이 뺀 기록도 숫자에 넣고 흐리게만
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [tNames, setTNames] = useState({});   // 선생님 아이디 → 이름(관리자 화면의 담당 표시)
  const [past, setPast] = useState(null);   // 학생 기록 한 건의 결과 화면(보기만)
  const openPast = async (it) => {
    if (busy) return;
    let src = null;
    if (Array.isArray(it.detail) && it.detail.length) {
      setBusy(true);
      const r = await remote().quizReview(it.code, detail.student.id);
      setBusy(false);
      if (r.ok) src = parsePayload(JSON.stringify(r.quiz));
      else if (r.error !== "not_found" && r.error !== "corrupt") return flash(errMsg(r));
    }
    setPast(pastResult(it, src)); window.scrollTo(0, 0);
  };
  useEffect(() => { (async () => { const r = await remote().userList(); if (!r.ok) return flash(errMsg(r)); setStudents(r.users.filter((u) => u.role === "student")); setTNames(Object.fromEntries(r.users.filter((u) => u.role !== "student").map((u) => [u.id, u.name]))); })(); }, []);
  const open = async (st) => {
    setBusy(true);
    const r = await remote().studentResults(st.id);
    setBusy(false);
    if (!r.ok) return flash(errMsg(r));
    setReport(null); setPast(null); setDetail(r);
  };
  const openReport = async () => {
    setBusy(true);
    const r = await remote().reportGet(detail.student.id, sf.sub);
    setBusy(false);
    if (!r.ok) return flash(r.error === "no_report" ? (sf.sub ? `아직 ${sf.sub} 리포트가 없습니다. '${sf.sub} 리포트 만들기'를 눌러 주세요.` : "아직 리포트가 만들어지지 않았습니다. 보통 응시 후 10분 안에 만들어집니다.") : errMsg(r));
    setReport(r.html);
  };
  if (detail && past)
    return <ResultScreen run={past.run} result={past.result} readOnly loggedIn flash={flash} toast={toast} onBack={() => setPast(null)} backLabel={detail.student.name} onHome={() => setPast(null)} onRetryWrong={() => {}} onRetryAll={() => {}} />;
  if (detail && report !== null)
    return (
      <Shell back={detail.student.name} backTo={() => setReport(null)} toast={toast}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}><Btn onClick={() => openHtmlWindow(report, flash, true)} style={{ width: "auto", flex: "1 1 160px" }}>인쇄·PDF 저장</Btn><Btn kind="soft" onClick={() => openHtmlWindow(report, flash)} style={{ width: "auto", flex: "1 1 160px" }}>새 창에서 열기</Btn></div>
        <iframe title="분석 리포트" srcDoc={report} sandbox="allow-popups" style={{ width: "100%", height: "78vh", border: `1px solid ${C.line}`, borderRadius: 12, background: "#fff" }} />
      </Shell>
    );
  if (detail)
    return (
      <Shell back="학생 목록" backTo={() => setDetail(null)} toast={toast}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, margin: "6px 0 4px" }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>{detail.student.name} <span style={{ color: C.sub, fontSize: 14, fontWeight: 500 }}>{detail.student.id}</span></h2>
          <TextBtn tone="sub" onClick={() => open(detail.student)} disabled={busy} style={{ fontSize: 14 }}>새로고침</TextBtn>
        </div>
        <div style={{ height: 8 }} />
        {sf.bar}
        <div style={{ display: "grid", gap: 8, margin: "0 0 14px" }}>
          {detail.student.repOn && <Btn onClick={openReport} disabled={busy}>{sf.sub ? `${sf.sub} 리포트 열기` : "리포트 열기"}</Btn>}
          {detail.student.repOn && sf.repNote && <div style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.5 }}>{sf.repNote}</div>}
          <div className="em-btn-grid">
            {detail.student.repOn && <Btn kind="soft" onClick={async () => { const r = await remote().reportRequest(detail.student.id, sf.sub); flash(r.ok ? `요청했습니다. 보통 10분 안에 ${sf.sub ? sf.sub + " " : "새 "}리포트가 만들어집니다.` : errMsg(r)); if (r.ok && sf.sub) open(detail.student); }} disabled={busy} style={{ fontSize: 14.5, padding: "11px 10px" }}>{sf.sub ? (sf.srep && sf.srep.ready ? `${sf.sub} 리포트 새로 만들기` : `${sf.sub} 리포트 만들기`) : "리포트 새로 만들기"}</Btn>}
            {onRemakeSave && detail.items.length > 0 && <Btn kind="soft" onClick={() => setRemakeOpen(true)} disabled={busy} style={{ fontSize: 14.5, padding: "11px 10px" }}>오답 변형 문제</Btn>}
          </div>
        </div>
        {!detail.student.repOn && <p style={{ fontSize: 14, color: C.sub, margin: "0 0 14px", lineHeight: 1.5 }}>이 계정은 분석 리포트 허용이 꺼져 있습니다. 관리자 화면의 계정 수정에서 켤 수 있습니다.</p>}
        {detail.report && !sf.sub && (
          <Card style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 13.5, color: C.sub }}>리포트 요약 · {fmtDate(detail.report.updatedAt)} 기준 {detail.report.basis}회</div>
            {detail.report.summary && detail.report.summary.headline && <div style={{ fontSize: 15, marginTop: 4 }}>{detail.report.summary.headline}</div>}
            {detail.report.summary && Array.isArray(detail.report.summary.weak) && detail.report.summary.weak.length > 0 && <div style={{ fontSize: 14, marginTop: 6 }}>취약: {detail.report.summary.weak.join(" · ")}</div>}
            {detail.report.summary && detail.report.summary.notes > 0 && <div style={{ fontSize: 13.5, color: C.sub, marginTop: 4 }}>오답노트 {detail.report.summary.notes}권 포함{detail.report.summary.noteWrong ? ` · 틀림 ${detail.report.summary.noteWrong}문항` : ""}</div>}
          </Card>
        )}
        <TrendChart items={sf.items} notes={sf.notes} />
        <BreakdownChart items={sf.items} quizzes={sf.quizzes} notes={sf.notes} group={sf.group} title={sf.groupTitle} />
        {sf.offN > 0 && <p style={{ fontSize: 13, color: C.sub, margin: "0 0 8px", lineHeight: 1.5 }}>흐린 줄은 학생이 자기 분석 리포트에서 뺀 기록이에요({sf.offN}건). 이 화면의 숫자에는 그대로 들어가요.</p>}
        <ResultsTable items={sf.rows} onOpen={openPast} offOf={sf.offItem} teacher overall={aggregateResults(sf.items, sf.quizzes, sf.notes).overall} />
        <RepNoteRows notes={sf.noteRows} offOf={sf.offNote} teacher />
        {remakeOpen && <WrongRemakeModal items={sf.items} studentId={detail.student.id} user={user} flash={flash} onClose={() => setRemakeOpen(false)} onPractice={onRemakePractice} onSave={onRemakeSave} />}
      </Shell>
    );
  return (
    <Shell back="홈으로" backTo={onBack} toast={toast}>
      <h2 style={{ fontSize: 24, fontWeight: 800, margin: "6px 0 12px" }}>내 학생</h2>
      {students === null && <p style={{ color: C.sub }}>불러오는 중…</p>}
      {students && students.length > 0 && <SubmitGrid exams={exams} students={students} flash={flash} />}
      {students && students.length === 0 && <p style={{ color: C.sub, fontSize: 14.5 }}>{user.role === "admin" ? "등록된 학생이 없습니다. 관리자 화면에서 계정을 만드세요." : "담당 학생이 없습니다. 관리자에게 학생 등록을 요청하세요."}</p>}
      {(students || []).map((st) => (
        <button key={st.id} className="em-btn em-row" onClick={() => open(st)} disabled={busy}
          style={{ display: "flex", width: "100%", alignItems: "center", gap: 10, textAlign: "left", background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: "12px 14px", marginBottom: 8, cursor: "pointer", fontFamily: FONT }}>
          <span style={{ fontWeight: 700, color: C.ink }}>{st.name}</span><span style={{ color: C.sub, fontSize: 13.5, flex: 1, minWidth: 0 }}>{st.id}{user.role === "admin" && st.teacherId ? ` · 담당 ${tNames[st.teacherId] || st.teacherId}` : ""}</span>
          <span aria-hidden="true" style={{ color: C.sub, fontSize: 20, lineHeight: 1 }}>›</span>
        </button>
      ))}
    </Shell>
  );
}

function MyResultsScreen({ user, onBack, toast, flash, onPractice, onMakeNote, onWrongBank, onRemakePractice, onRemakeSave, onOpenResult }) {
  const [remakeOpen, setRemakeOpen] = useState(false);
  const repOn = user.role === "admin" || !!user.repOn;
  const [detail, setDetail] = useState(null);
  const sf = useSubjectFilter(detail, false, { setDetail, flash });
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = async () => { const r = await remote().studentResults(user.id); if (!r.ok) return flash(errMsg(r)); setDetail(r); };
  useEffect(() => { load(); }, []);
  const openReport = async () => {
    setBusy(true);
    const r = await remote().reportGet(user.id, sf.sub);
    setBusy(false);
    if (!r.ok) return flash(r.error === "no_report" ? (sf.sub ? `아직 ${sf.sub} 리포트가 없습니다. '${sf.sub} 리포트 만들기'를 눌러 주세요.` : "아직 리포트가 없습니다. '리포트 새로 만들기'를 누르면 보통 10분 안에 만들어집니다.") : errMsg(r));
    setReport(r.html);
    if (!sf.sub && detail && detail.report) { try { localStorage.setItem(REP_SEEN(user.id), String(detail.report.updatedAt)); } catch (e) {} }   // 전체 리포트를 열면 홈 '새 분석 리포트' 주인공에서 빠진다
  };
  const request = async () => { const r = await remote().reportRequest("", sf.sub); if (r.ok) load(); flash(r.ok ? `요청했습니다. 보통 10분 안에 ${sf.sub ? sf.sub + " 리포트가 " : ""}만들어집니다.` : errMsg(r)); };
  if (report !== null)
    return (
      <Shell back="분석 리포트" backTo={() => setReport(null)} toast={toast}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}><Btn onClick={() => openHtmlWindow(report, flash, true)} style={{ width: "auto", flex: "1 1 160px" }}>인쇄·PDF 저장</Btn><Btn kind="soft" onClick={() => openHtmlWindow(report, flash)} style={{ width: "auto", flex: "1 1 160px" }}>새 창에서 열기</Btn></div>
        <iframe title="분석 리포트" srcDoc={report} sandbox="allow-popups" style={{ width: "100%", height: "78vh", border: `1px solid ${C.line}`, borderRadius: 12, background: "#fff" }} />
      </Shell>
    );
  return (
    <Shell back="홈으로" backTo={onBack} toast={toast}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, margin: "6px 0 12px" }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>분석 리포트</h2>
        <TextBtn tone="sub" onClick={load} disabled={busy} style={{ fontSize: 14 }}>새로고침</TextBtn>
      </div>
      {detail && sf.bar}
      {remakeOpen && detail && <WrongRemakeModal items={sf.items} user={user} flash={flash} onClose={() => setRemakeOpen(false)} onPractice={onRemakePractice} onSave={onRemakeSave} />}
      {/* 큰 버튼 둘(2026-12-10 시험지UI 4-1): 주 "리포트 열기"(리포트가 아직 없으면 "리포트 새로 만들기", 불러오기 전엔 안 보임 — 있는 리포트를 새로 만들게 누르지 않게), 보조 "연습 문제 만들기".
          나머지는 더보기 ⋯ 에(복습 먼저, 드문 관리 동작은 끝). "리포트 새로 만들기"는 화면 전체에 한 번만 */}
      {(() => {
        const hasRep = sf.sub ? !!(sf.srep && sf.srep.ready) : !!(detail && detail.report);
        const staleCard = !!(detail && sf.stale && repOn && !sf.sub);   // 아래 '기록을 바꿨어요' 칸에 새로 만들기 버튼이 따로 있다
        const reqLabel = sf.sub ? (hasRep ? `${sf.sub} 리포트 새로 만들기` : `${sf.sub} 리포트 만들기`) : "리포트 새로 만들기";
        const has = !!detail && sf.items.length > 0;
        const weakNow = detail ? weakPoints({ items: sf.items, quizzes: sf.quizzes, notes: sf.notes, report: sf.subj === "all" ? detail.report : null }).map((x) => x.k) : [];
        const agg0 = detail && weakNow.length ? aggregateResults(sf.items, sf.quizzes, sf.notes) : null;
        const subj0 = sf.subj !== "all" && sf.subj !== "기타" ? sf.subj : agg0 && agg0.subs.length && agg0.subs[0].k !== "(과목 없음)" ? agg0.subs[0].k : "";
        const more = [
          onWrongBank && has && { t: "틀린 문제 모아 풀기", on: async () => { setBusy(true); try { await onWrongBank(sf.items); } finally { setBusy(false); } }, disabled: busy },
          onRemakePractice && has && { t: "오답 변형 문제", on: () => setRemakeOpen(true), disabled: busy },
          repOn && detail && detail.report && !sf.sub && { t: "리포트의 맞춤 연습 문제 보기", on: openReport, disabled: busy },
          repOn && hasRep && !staleCard && { t: reqLabel, on: request, disabled: busy, sep: true },
        ];
        return (
          <div style={{ display: "grid", gap: 8, margin: "0 0 14px" }}>
            {repOn && detail && (hasRep ? <Btn onClick={openReport} disabled={busy}>{sf.sub ? `${sf.sub} 리포트 열기` : "리포트 열기"}</Btn>
              : !staleCard && <Btn onClick={request} disabled={busy}>{reqLabel}</Btn>)}
            {repOn && sf.repNote && <div style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.5 }}>{sf.repNote}</div>}
            {onPractice && weakNow.length > 0 && <Btn kind="ghost" onClick={() => onPractice(weakNow.join(", "), subj0)} disabled={busy} style={{ color: C.accent, borderColor: C.accent }}>연습 문제 만들기 <span style={{ fontSize: 12.5, fontWeight: 600, color: C.sub }}>AI</span></Btn>}
            <MoreMenu items={more} label="더보기" ariaLabel="분석 리포트 더보기" />
          </div>
        );
      })()}
      {!repOn && <p style={{ fontSize: 14, color: C.sub, margin: "0 0 14px", lineHeight: 1.5 }}>이 계정은 아직 분석 리포트를 받을 수 없습니다. 관리자에게 문의하세요.</p>}
      {detail && sf.stale && repOn && !sf.sub && (
        <Card style={{ marginBottom: 10, borderColor: C.warn }}>
          <div style={{ fontSize: 14, lineHeight: 1.55 }}>리포트에 넣을 기록을 바꿨어요. 아래 요약은 바꾸기 전 기록 기준이에요.</div>
          <div style={{ marginTop: 8 }}><Btn kind="soft" onClick={request} disabled={busy} style={{ fontSize: 14.5, padding: "9px 10px" }}>리포트 새로 만들기</Btn></div>
        </Card>
      )}
      {detail && detail.report && !sf.sub && (
        <Card style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13.5, color: C.sub }}>리포트 요약 · {fmtDate(detail.report.updatedAt)} 기준 {detail.report.basis}회</div>
          {detail.report.summary && detail.report.summary.headline && <div style={{ fontSize: 15, marginTop: 4 }}>{detail.report.summary.headline}</div>}
          {detail.report.summary && Array.isArray(detail.report.summary.weak) && detail.report.summary.weak.length > 0 && <div style={{ fontSize: 14, marginTop: 6 }}>취약: {detail.report.summary.weak.join(" · ")}</div>}
            {detail.report.summary && detail.report.summary.notes > 0 && <div style={{ fontSize: 13.5, color: C.sub, marginTop: 4 }}>오답노트 {detail.report.summary.notes}권 포함{detail.report.summary.noteWrong ? ` · 틀림 ${detail.report.summary.noteWrong}문항` : ""}</div>}
        </Card>
      )}
      {detail && (sf.items.length > 0 || sf.notes.length > 0) && (() => {
        const agg = aggregateResults(sf.items, sf.quizzes, sf.notes);
        /* 리포트(Claude)의 취약 개념은 전체 기준이라 과목을 골랐을 때는 그 과목 기록의 태그만 쓴다 */
        const weak = weakPoints({ items: sf.items, quizzes: sf.quizzes, notes: sf.notes, report: sf.subj === "all" ? detail.report : null }).map((x) => x.k);   // 약점 목록은 weakPoints 한 곳에서(AI 문제 만들기의 '분석 리포트 반영'과 같은 값)
        return (
          <>
            {weak.length > 0 && (
              <Card style={{ marginBottom: 14, borderColor: C.accent }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}><SubjThumb kind="ai" size={38} /><div style={{ fontSize: 14.5, fontWeight: 700 }}>추천 학습</div></div>
                <div style={{ fontSize: 14, color: C.inkMid, lineHeight: 1.6 }}>약한 부분: <b>{weak.join(" · ")}</b></div>
                {onPractice && <div style={{ fontSize: 13, color: C.sub, marginTop: 4 }}>위의 '연습 문제 만들기'가 이 약한 부분으로 문제를 만들어요.</div>}
              </Card>
            )}
            <TrendChart items={sf.items} notes={sf.notes} />
            <BreakdownChart items={sf.items} quizzes={sf.quizzes} notes={sf.notes} group={sf.group} title={sf.groupTitle} />
          </>
        );
      })()}
      {detail && sf.rows.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", margin: "0 0 8px" }}>
          <span style={{ fontSize: 13, color: C.sub, lineHeight: 1.5 }}>스위치를 끈 기록은 리포트·그래프·추천에서 빠져요{sf.offN ? ` (지금 ${sf.offN}건)` : ""}.</span>
          <TextBtn onClick={sf.dropJunk} disabled={sf.selBusy || !sf.junkN} style={{ fontSize: 13.5 }}>0초·다시 풀기 기록 빼기{sf.junkN ? ` (${sf.junkN})` : ""}</TextBtn>
        </div>
      )}
      {detail === null ? <p style={{ color: C.sub }}>불러오는 중…</p> : <ResultsTable items={sf.rows} onNote={onMakeNote} onOpen={onOpenResult} offOf={sf.offItem} onToggle={sf.toggleItem} toggleBusy={sf.selBusy} subjCell={sf.subjCell} overall={aggregateResults(sf.items, sf.quizzes, sf.notes).overall} />}
      {detail && <RepNoteRows notes={sf.noteRows} offOf={sf.offNote} onToggle={sf.toggleNote} busy={sf.selBusy} />}
    </Shell>
  );
}

function ExamMaker() {
  const [screen, setScreen] = useState("home");
  const [exams, setExams] = useState([]);
  const [recent, setRecent] = useState([]);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);
  const [busy, setBusy] = useState(false);
  const wantRef = useRef(null);   // 로그인 전에 주소로 연 화면
  const [cleanup, setCleanup] = useState(null);   // 자동 정리 예고 {trashAt, at}(examList 응답, 시험지UI 1-1)

  const [draft, setDraft] = useState(null);
  const [savedSnap, setSavedSnap] = useState(null);
  const [exportText, setExportText] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [codeInput, setCodeInput] = useState("");
  const [codeErr, setCodeErr] = useState("");

  const [run, setRun] = useState(null);
  const [picked, setPicked] = useState({});
  const [typed, setTyped] = useState({});   // 주관식·서술형 답
  const [name, setName] = useState("");
  const [result, setResult] = useState(null);
  const [resultId, setResultId] = useState(null);   // 방금 제출한 결과의 서버 행 id(오답노트 만들기용)
  const [saveState, setSaveState] = useState(null);   // null | "saving" | "ok" | { error, msg } — 결과의 서버 저장 상태
  const pendingRef = useRef(null);                     // 서버에 못 보낸 결과 { code, entry } (재로그인·다시 보내기용)
  const submittingRef = useRef(false);                 // 타이머 자동 제출과 버튼 제출이 겹쳐도 한 번만
  const canNote = () => remote().kind === "server" && !!user && (user.role === "admin" || !!user.shOn);
  const makeNote = async (rid) => {
    const r = await remote().jobCreate({ resultId: rid }, "note");
    flash(r.ok ? "오답노트를 요청했습니다. 보통 10분 안에 만들어지고 알림이 뜹니다." : errMsg(r));
    return r.ok;
  };

  /* 계정 */
  const [user, setUser] = useState(null);
  const [needSetup, setNeedSetup] = useState(false);
  const [acctOpen, setAcctOpen] = useState(false);
  const [genInit, setGenInit] = useState(null);
  const [genWeak, setGenWeak] = useState(false);     // 추천 학습 → AI 생성 창의 '내 분석 리포트 반영'을 켠 채로
  const [genFresh, setGenFresh] = useState(null);    // 발주 문항이 막 들어간 시험지를 열 때: 편집 화면 '새로 만든 문항' 표시
  /* 고급 발주 상태(2026-12-05): 서버 jobs 가 원본 → 시험지마다 '생성 중'·'생성 실패'·'새로 만들어짐'. 다른 기기·새로고침에서도 같음 */
  const [jobs, setJobs] = useState([]);
  const jobsRef = useRef([]);   // 추천 학습 → 편집 화면을 열며 AI 생성 창에 넣을 범위
  const [printSrc, setPrintSrc] = useState(null); // 인쇄·PDF 모달에 넘길 시험지
  const [genAuto, setGenAuto] = useState(false);
  const [genFiles, setGenFiles] = useState(null);   // 스캐너에서 보낸 사진·글자 → AI 생성 창 파일 칸에
  const handoffOpened = useRef(false);   // 스캐너에서 넘긴 것을 열었으면 로그인 마무리(afterLogin)가 홈으로 덮지 않게(2026-12-14: 첫 로그인 때 창이 열렸다 바로 닫히던 것)
  const handoffDone = useRef(false);   // 새 시험지는 AI 생성 창을 먼저 연다(직접 만들기 버튼으로 닫음)
  const examsRef = useRef([]);
  useEffect(() => { examsRef.current = exams; }, [exams]);
  const migrateAsked = useRef(false);
  const loadServerExams = async (u) => {
    const r = await remote().examList();
    if (!r.ok) { setCleanup(null); return false; }
    setCleanup({ trashAt: r.trashAt || {}, at: Date.now() });   // 자동 정리 예고(시험지UI 1-1). 옛 계정 이전 길로 빠져도 앞 사람 값이 남지 않게 여기서
    const local = examsRef.current;
    const cur = u || user;
    if (r.exams.length === 0 && local.length > 0 && cur && cur.role !== "student" && !migrateAsked.current) {
      /* 계정 도입 전 이 브라우저에만 저장돼 있던 시험지를 서버로 한 번 옮긴다 — 학생 계정으로는 옮기지 않고, 반드시 물어본다(공용 PC) */
      migrateAsked.current = true;
      if (window.confirm(`이 브라우저에 저장된 시험지 ${local.length}개를 ${cur.name || cur.id} 계정으로 옮길까요?`)) {
        for (const e of local) await remote().examSave(e);
        setExams(local);
        await store.del("exams");   // 옮긴 뒤 브라우저 사본은 지운다(다른 계정에 섞이지 않게)
        return true;
      }
    }
    const list = r.exams.map(normalizeExam);
    examsRef.current = list;   // 바로 뒤 openExam 이 새 목록을 보게
    setExams(list);
    return true;
  };
  /* '최근 푼 시험지'·이름은 계정별 키(recent:<id>, name:<id>) — 공용 PC 에서 다음 계정에 앞 사람 기록이 보이지 않게 */
  const loadMine = async (uid0, accName) => {
    const k = String(uid0 || "");
    const [rawRecent, rawName] = await Promise.all([store.get("recent:" + k), store.get("name:" + k)]);
    let list = [];
    try { list = rawRecent ? JSON.parse(rawRecent) : []; } catch (e) {}
    setRecent(Array.isArray(list) ? list.filter((r) => r && typeof r.code === "string") : []);
    setName(accName || rawName || "");
  };
  const afterLogin = async (u) => {
    setNeedSetup(false);
    setUser(u);
    await loadMine(u.id, u.name);
    await loadServerExams(u);
    await flushQueue(u.id);   // 옛 항목을 먼저 보내고 나서 방금 결과를 보낸다(같은 결과 이중 전송 방지)
    /* 로그인이 풀려 못 보낸 결과가 있으면 — 같은 계정일 때만 — 결과 화면으로 돌아가 이어서 보낸다. 다른 계정이면 버린다(기기 큐에 남은 것도 그 계정만 보냄) */
    const p = pendingRef.current;
    const want = wantRef.current; wantRef.current = null;   // 로그인 전에 주소로 연 화면(#/admin 등)이 있으면 로그인 뒤 그 화면으로(못 보낸 결과가 먼저면 버림)
    if (p && p.uid === u.id && p.view) { setRun(p.view.run); setResult(p.view.result); setSaveState(null); setScreen("result"); sendResult(p); return; }
    pendingRef.current = null;
    if (handoffOpened.current) { handoffOpened.current = false; return; }   // 스캐너에서 넘긴 새 시험지·AI 생성 창이 이미 열림(한 번만)
    setScreen(want && canOpenScreen(u, want) ? want : "home");
  };
  /* 로그아웃·세션 만료: 앞 사용자의 응시·결과·편집 상태도 비운다(뒤로 가기로 다음 사람이 보지 않게). 못 보낸 결과는 pendingRef 에 화면째 남아 같은 계정이 다시 들어올 때만 되살림 */
  const clearSession = () => {
    authSet(null); setUser(null); setExams([]); setCleanup(null); setAcctOpen(false); homeCache = null; setTrash(null); setTrashOpen(false); setUndo(null); clearTimeout(undoTimer.current); setTrashErr(false); trashAt.current = 0; trashSeq.current++;
    gradePoll.current++;
    setRun(null); setResult(null); setResultId(null); setSaveState(null); setPicked({}); setTyped({});
    setDraft(null); setSavedSnap(null); setPrintSrc(null); setExportText(null); setRemakeItems(null);
    setRecent([]); setName(""); handoffOpened.current = false; setGenFiles(null); setGenView("");
  };
  const logoutNow = async () => {
    await remote().logout();
    clearSession(); setScreen("home"); pendingRef.current = null;
    const pg = await remote().ping(); setNeedSetup(!!(pg && pg.setup));
  };
  /* apiPost 가 bad_token 을 받으면 em-logout 이벤트 → 로그인 화면으로(응시 중이던 결과는 pendingRef 에 남겨 재로그인 뒤 보냄) */
  useEffect(() => {
    const onOut = () => { if (!authGet()) { clearSession(); flash("로그인이 풀렸습니다. 다시 들어와 주세요."); } };
    window.addEventListener("em-logout", onOut);
    return () => window.removeEventListener("em-logout", onOut);
  }, []);

  /* 초기 로드 */
  useEffect(() => {
    (async () => {
      const rawExams = await store.get("exams");
      try {
        const list = rawExams ? JSON.parse(rawExams) : [];
        setExams(Array.isArray(list) ? list.map(normalizeExam) : []);
      } catch (e) {
        setExams([]);
      }
      store.del("recent"); store.del("name");   // 옛 공용 키(계정 구분 없음)는 읽지 않고 지운다
      /* 계정 확인: 저장된 토큰이 살아 있으면 자동 로그인, 아니면 로그인 화면(관리자가 없으면 설정 화면) */
      if (remote().kind === "server") {
        /* HEO Works(heoworks.pages.dev)에서 열었으면 주소의 일회용 코드(#sso=…)로 로그인. 코드는 바로 주소에서 지운다 */
        const sso = (INITIAL_HASH.match(/[#&]sso=([A-Za-z0-9]{40})/) || [])[1];
        if (sso) {
          try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
          const r = await apiPost({ action: "ssoRedeem", svc: "exam", code: sso });
          if (r.ok) authSet({ token: r.token, user: r.user });
          else flash("공유 계정 로그인 코드가 만료됐어요. 다시 열거나 직접 로그인해 주세요.");
        }
        const a = authGet();
        const meR = a && a.token ? await remote().me() : { ok: false };
        /* 서버가 토큰을 거절(bad_token)했을 때만 로그인을 지운다. 네트워크·서버 오류면 저장된 로그인 그대로 들어가고 안내만 */
        const offline = !meR.ok && a && a.token && meR.error !== "bad_token" && a.user && typeof a.user === "object" && a.user.id;
        const u0 = meR.ok ? meR.user : offline ? a.user : null;
        if (u0) {
          if (meR.ok) authSet({ token: a.token, user: meR.user });
          else flash("서버에 연결하지 못했어요. 잠시 뒤 새로고침해 주세요.");
          setUser(u0); await loadMine(u0.id, u0.name); await loadServerExams(); flushQueue(u0.id);
          const h = (INITIAL_HASH.match(/^#\/(\w+)/) || [])[1];
          const pid = (INITIAL_HASH.match(/^#\/result\/(\d+)$/) || [])[1];
          if (pid) { setScreen("myresults"); openPastRef.current(pid, u0); }   // 새로고침: 지난 결과 화면을 다시(그 아래는 분석 리포트)
          else if (RESTORE_SCREENS.includes(h) || (ROLE_SCREENS.includes(h) && canOpenScreen(u0, h))) setScreen(h);
        }
        else { wantRef.current = (() => { const h = (INITIAL_HASH.match(/^#\/(\w+)/) || [])[1]; return RESTORE_SCREENS.includes(h) || ROLE_SCREENS.includes(h) ? h : null; })(); if (!a || !a.token || meR.error === "bad_token") authSet(null); const pg = await remote().ping(); setNeedSetup(!!(pg && pg.setup)); }
      } else {
        setUser({ id: "local", role: "admin", name: "로컬" });
        await loadMine("local", "");
      }
      setReady(true);
    })();
  }, []);

  const flash = (m) => {
    setToast(m);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), Math.min(6000, 1500 + String(m).length * 60));   // 긴 안내는 더 오래
  };

  /* ── 휴지통(삭제 예정 알림 1단계, 2026-12-10): 메뉴 배지·홈 안내·휴지통 창이 같은 목록을 쓴다. 홈·시험지 화면에 올 때 1분에 한 번만 새로 받는다 ── */
  const [trash, setTrash] = useState(null);
  const [trashOpen, setTrashOpen] = useState(false);
  const [trashBusy, setTrashBusy] = useState(false);
  const [undo, setUndo] = useState(null);   // 방금 되살리거나(kind 'restore') 휴지통에 넣은(kind 'trash') 시험지 { kind, items, msg } → '실행 취소'
  const [trashErr, setTrashErr] = useState(false);   // 휴지통 창에서 목록을 못 받음(비어 있다고 보이지 않게)
  const trashAt = useRef(0);
  const trashSeq = useRef(0);   // 늦게 온 옛 응답이 새 목록을 덮지 않게 마지막 요청만 반영
  const undoTimer = useRef(null);
  const uidRef = useRef(""); uidRef.current = (user && user.id) || "";
  const trashOn = remote().kind === "server" && !!user;
  const loadTrash = async (force) => {
    if (!trashOn) return;
    if (!force && Date.now() - trashAt.current < 60000) return;
    trashAt.current = Date.now();
    const uid = uidRef.current, seq = ++trashSeq.current;
    const r = await remote().examTrashList(false, true);   // seen: 이 목록으로 배지·홈 안내를 그린다 → 서버가 '알림 본 날'을 남김
    if (uidRef.current !== uid || seq !== trashSeq.current) return;   // 그사이 로그아웃·계정 바뀜 또는 더 새 요청이 있음
    if (r && r.ok) { setTrash(Array.isArray(r.items) ? r.items : []); setTrashErr(false); }
    else { trashAt.current = 0; if (force) { flash(errMsg(r)); setTrashErr(true); } }
  };
  useEffect(() => { if (trashOn && (screen === "home" || screen === "list")) loadTrash(false); }, [user && user.id, screen]);
  const trashDay = kstDayNo(Date.now());
  const trashSoon = useMemo(() => trashSoonOf(trash), [trash, trashDay]);   // 자정을 넘기면 남은 일수를 다시 센다
  const openTrash = () => { setTrashErr(false); setTrashOpen(true); loadTrash(true); };
  useEffect(() => { clearTimeout(undoTimer.current); setUndo(null); }, [screen]);   // 다른 화면(편집 등)으로 가면 '실행 취소'를 거둔다 — 열어 둔 시험지를 휴지통에 되돌리지 않게
  const inParts = async (arr, f) => {   // 4개씩 나눠 보낸다(서버에 한꺼번에 몰리지 않게) → [성공, 실패]
    const done = [], fail = [];
    for (let i = 0; i < arr.length; i += 4) {
      const part = arr.slice(i, i + 4);
      const rs = await Promise.all(part.map((it) => f(it).catch(() => ({ ok: false }))));
      rs.forEach((r, k) => (r && r.ok ? done : fail).push(part[k]));
    }
    return [done, fail];
  };
  const showUndo = (kind, items, msg) => { clearTimeout(undoTimer.current); setUndo({ kind, items, msg }); undoTimer.current = setTimeout(() => setUndo(null), 10000); };
  const purgeTrash = async (arr) => {   // 휴지통에서 바로 영구 삭제(2026-12-12): 응시 기록은 남음
    if (trashBusy || !arr.length) return arr.map((x) => x.id);
    const uid = uidRef.current;
    setTrashBusy(true);
    const [done, fail] = await inParts(arr, (it) => remote().examPurge(it.id));
    setTrashBusy(false);
    if (uidRef.current !== uid) return [];
    if (done.length) { const ids = new Set(done.map((x) => x.id)); setTrash((t) => (t || []).filter((x) => !ids.has(x.id))); flash(done.length === 1 ? `"${done[0].title || "제목 없음"}"을(를) 영구 삭제했습니다.` : `시험지 ${done.length}개를 영구 삭제했습니다.`); }
    await loadTrash(true);
    if (fail.length) flash(`${fail.length}개는 지우지 못했습니다. 잠시 후 다시 시도해 주세요.`);
    return fail.map((x) => x.id);
  };
  const restoreTrash = async (arr, keep) => {
    if (trashBusy || !arr.length) return arr.map((x) => x.id);
    const uid = uidRef.current;
    setTrashBusy(true);
    const [done, fail] = await inParts(arr, (it) => remote().examRestore(it.id, keep));   // 서버가 되살리며 마지막 사용일(usedAt)을 지금으로 바꾼다. keep = 되살리고 보관
    setTrashBusy(false);
    if (uidRef.current !== uid) return [];   // 그사이 로그아웃: 다음 사람 화면에 앞 사람 제목을 띄우지 않는다
    migrateAsked.current = true;   // 아래 목록 다시 받기가 '이 브라우저 시험지 옮기기' 창을 띄우지 않게(로그인 때 이미 물었음)
    if (done.length) {
      const ids = new Set(done.map((x) => x.id));
      setTrash((t) => (t || []).filter((x) => !ids.has(x.id)));
      const what = done.length === 1 ? `"${done[0].title || "제목 없음"}"을(를)` : `시험지 ${done.length}개를`;
      showUndo("restore", done, `${what} ${keep ? "되살려 보관했습니다" : "되살렸습니다"}.`);
    }
    await Promise.all([loadServerExams(user), loadTrash(true)]);
    if (fail.length) flash(`${fail.length}개는 되살리지 못했습니다. 잠시 후 다시 시도해 주세요.`);
    return fail.map((x) => x.id);
  };
  const undoRestore = async () => {
    const u = undo; if (!u || trashBusy) return;
    clearTimeout(undoTimer.current); setUndo(null);
    const uid = uidRef.current;
    if (!uid) return;
    setTrashBusy(true);
    const back = u.kind === "trash";   // 휴지통에 넣은 것을 되돌림 = 되살리기
    const [, fail] = await inParts(u.items, (it) => (back ? remote().examRestore(it.id, !!it.keep) : remote().examTrash(it.id)));   // 보관 중이던 걸 지웠다 취소하면 보관도 되돌림
    setTrashBusy(false);
    if (uidRef.current !== uid) return;
    migrateAsked.current = true;   // 서버 목록이 0개가 돼도 '옮길까요?' 창을 띄우지 않는다
    await Promise.all([loadServerExams(user), loadTrash(true)]);
    if (back) flash(fail.length ? `${fail.length}개는 되돌리지 못했습니다. 휴지통에서 되살려 주세요.` : "휴지통으로 옮기기를 취소했습니다.");
    else flash(fail.length ? `${fail.length}개는 휴지통으로 되돌리지 못했습니다.` : "되살리기를 취소했습니다. 영구 삭제 날짜는 오늘부터 30일 뒤로 다시 잡혔습니다.");
  };
  /* 보관(자동 정리 안 함) 켜기·끄기: 바로 서버에 쓰고 목록·편집 중인 시험지에 반영(저장과 따로) */
  const keepExam = async (id, keep) => {
    const uid = uidRef.current;
    const r = await remote().examKeep(id, keep);
    if (uidRef.current !== uid) return;   // 그사이 계정이 바뀜
    if (!r.ok && r.error === "trashed") {   // 열어 둔 사이 정기 작업이 휴지통으로 옮김
      migrateAsked.current = true;
      flash("이 시험지는 이미 휴지통으로 옮겨졌습니다. 휴지통에서 '되살리고 보관'을 눌러 주세요.");
      return Promise.all([loadServerExams(user), loadTrash(true)]);
    }
    if (!r.ok) return flash(errMsg(r));
    const next = examsRef.current.map((x) => (x.id === id ? { ...x, keep: !!r.keep } : x));
    examsRef.current = next; setExams(next);
    setDraft((d) => (d && d.id === id ? { ...d, keep: !!r.keep } : d));
    flash(r.keep ? "보관했습니다. 자동 정리로 휴지통에 가지 않습니다." : "보관을 풀었습니다. 오늘부터 한 달 동안 쓰지 않으면 휴지통으로 옮겨집니다.");
  };

  const persist = async (list) => {
    const prev = examsRef.current;
    setExams(list);
    let ok = true, stale = false;
    if (remote().kind !== "server") ok = await store.set("exams", JSON.stringify(list));
    if (remote().kind === "server" && user) {
      for (const e of list) {
        const p = prev.find((x) => x.id === e.id);
        if (!p || p.updatedAt !== e.updatedAt || p.code !== e.code) { const r = await remote().examSave(e); if (!r.ok) { ok = false; flash(errMsg(r)); if (r.error === "gen_stale") stale = true; } }
      }
      for (const p of prev) if (!list.some((x) => x.id === p.id)) { const r = await remote().examDelete(p.id); if (!r.ok) { ok = false; setExams((cur) => (cur.some((x) => x.id === p.id) ? cur : [...cur, p])); flash(`서버에서 '${p.title || "시험지"}'를 지우지 못해 목록에 되돌렸어요. 잠시 후 다시 시도해 주세요. (${errMsg(r)})`); } }
    } else if (!ok) flash("저장에 실패했어요. 잠시 후 다시 시도해 주세요.");
    if (stale) await loadServerExams();   // 서버가 발주 문항을 넣은 시험지: 옛 사본으로 덮지 않고 새로 받는다
    return ok;
  };

  const snapOf = (e) => JSON.stringify({ ...e, updatedAt: 0, autoShare: undefined, keep: undefined });   // keep(보관)은 저장과 따로 바로 쓰므로 '고침'으로 보지 않는다   // autoShare(저장 때 공유 코드 만들기)는 편집 화면에만 있는 표시
  const dirty = useMemo(() => (draft ? snapOf(draft) !== savedSnap : false), [draft, savedSnap]);

  /* 화면이 바뀌면 맨 위로(2026-12-10 시험지UI 7-1: 메뉴를 옮겨도 전 화면 스크롤 위치가 남던 것). 뒤로·앞으로 가기면 그 화면에서 보던 위치로 되돌린다.
     같은 화면 안 탭·필터 바꿈은 screen 이 그대로라 해당 없음. 위치는 화면 이름별로 스크롤할 때마다 적어 둔다 */
  const scrollMem = useRef({});
  const popNav = useRef(false);
  useEffect(() => {
    const onScroll = () => { scrollMem.current[stRef.current.screen] = window.scrollY; };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!popNav.current) { window.scrollTo(0, 0); return; }
    popNav.current = false;
    const y = scrollMem.current[screen] || 0;
    let tries = 0, alive = true;
    const tryRestore = () => {   // 내용이 그려져 그 높이가 될 때까지 짧게 다시 시도(최대 약 1초), 안 되면 갈 수 있는 데까지
      if (!alive) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max >= y - 2 || tries >= 20) { window.scrollTo(0, Math.min(y, Math.max(0, max))); return; }
      tries++; setTimeout(tryRestore, 50);
    };
    requestAnimationFrame(tryRestore);
    return () => { alive = false; };
  }, [screen]);

  /* 브라우저 뒤로가기·앞으로가기: 화면을 주소(#/화면)와 맞춘다. 되살릴 상태가 없는 화면(편집·풀이·결과)은 홈으로 */
  const stRef = useRef({});
  const flashRef = useRef(null);
  flashRef.current = (m) => flash(m);
  stRef.current = { screen, dirty, draft, run, result, user };
  const firstHash = useRef(true);
  const replaceNext = useRef(false);
  useEffect(() => {
    const want = "#/" + screen + (screen === "result" && run && run.past ? "/" + run.past.id : "");
    if (location.hash !== want) {
      if (firstHash.current || replaceNext.current) history.replaceState(null, "", want); else history.pushState(null, "", want);
    }
    firstHash.current = false; replaceNext.current = false;
  }, [screen]);
  useEffect(() => {
    const can = { editor: (s) => !!s.draft, take: (s) => !!s.run && !s.result, result: (s) => !!s.run && !!s.result };
    const onPop = () => {
      const target = (location.hash.match(/^#\/(\w+)/) || [])[1] || "home";
      const cur = stRef.current;
      if (target === cur.screen) return;
      if (cur.screen === "editor" && cur.dirty && !window.confirm("저장하지 않은 변경이 있습니다. 나갈까요?")) { history.pushState(null, "", "#/editor"); return; }
      const pastId = (location.hash.match(/^#\/result\/(\d+)$/) || [])[1];
      if (target === "result" && pastId && !(cur.run && cur.run.past && cur.run.past.id === pastId)) { openPastRef.current(pastId); return; }   // 앞으로 가기로 다른 지난 결과
      const blocked = !SCREENS.includes(target) || (can[target] && !can[target](cur)) || (ROLE_SCREENS.includes(target) && !canOpenScreen(cur.user, target));
      if (blocked) replaceNext.current = true;
      /* 15) 풀이 중 뒤로가기: 답은 기기에 저장돼 있으니 안내만 */
      if (cur.screen === "take" && cur.run && !cur.run.partial && !cur.run.preview) flashRef.current("푼 답은 이 기기에 저장돼 같은 코드로 다시 열면 이어서 풉니다.");
      popNav.current = !blocked;   // 뒤로·앞으로 가기: 그 화면에서 보던 위치로(아래 화면 바뀜 효과)
      setScreen(blocked ? "home" : target);
      if (blocked) window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /* 편집 */
  const openEditor = (exam, isNew, noAutoShare, fresh) => {
    exam = withOwnOptions(exam);
    setGenFresh(fresh || null);   // 편집 화면 '새로 만든 문항' 표시는 발주 문항이 막 들어간 시험지를 열 때만
    /* 새 시험지는 처음 저장할 때 공유 코드를 바로 만든다(2026-12-05 사용자 지시). 편집 화면 체크로 끌 수 있음. 복제·가져오기는 해당 없음 */
    if (isNew && !noAutoShare && !exam.code && remote().kind === "server" && user && can(user, "share")) exam = { ...exam, autoShare: true };
    setDraft(exam);
    setSavedSnap(isNew ? null : snapOf(exam));
    setScreen("editor");
  };
  const newExam = () => { setGenAuto(true); openEditor(normalizeExam({ id: uid(), options: DEFAULT_OPTS() }), true); };
  /* 스캐너 '시험지로 보내기': 로그인된 뒤 한 번, 보낸 것이 있으면 새 시험지 + AI 생성 창을 열고 파일 칸에 넣는다 */
  useEffect(() => {
    if (!ready || !user || handoffDone.current) return;
    handoffDone.current = true;
    (async () => {
      const h = await scanHandoffTake(user.id); if (!h) return;
      handoffOpened.current = true;
      setGenFiles(h); newExam();
      flash(h.copy ? `스캐너에서 보낸 사진 ${h.files.length}장을 넣었어요. '사진 속 문제 그대로 옮기기'가 켜져 있어요.` : `스캐너에서 보낸 ${h.files.length ? `사진 ${h.files.length}장` : '글자'}을 'AI로 문제 만들기'에 넣었어요.`);
    })();
  }, [ready, user]);
  /* 추천 학습: 약점 태그를 범위로 AI 생성 창을 바로 연다 */
  /* 오답 은행: 시험지마다 마지막 응시에서 틀린 문항만 모아 한 번에 다시 푼다(기록에는 안 남음).
     2026-12-14 '오답만 다시 풀기': o.subj = 과목 계열만, o.quizzes = 과목을 알 서버 quizzes, o.all = 다시 풀어 맞힌 것도 넣기. 최근 시험지 20개까지 */
  const wrongBank = async (items, opt) => {
    const o = opt || {};
    setBusy(true);
    try {
      const pool = wrongPool(items, o.quizzes, user ? user.id : "", o.all).filter((g) => !o.subj || g.subj === o.subj);
      const doneN = pool.reduce((s, g) => s + g.done, 0);
      const wrongBy = pool.filter((g) => g.ids.length).slice(0, WRONG_MAX_EX).map((g) => ({ code: g.code, ids: new Set(g.ids) }));
      if (!wrongBy.length) {
        if (doneN && !o.all) { if (window.confirm(`틀렸던 문제 ${doneN}개를 다시 풀어서 다 맞혔어요. 맞힌 것까지 처음부터 다시 풀까요?`)) await wrongBank(items, { ...o, all: true }); return; }
        return flash(o.subj ? `${o.subj} 기록에 틀린 문제가 없습니다.` : "최근 기록에 틀린 문제가 없습니다.");
      }
      // 정답 가리기(QUIZ_MASK)면 getQuiz 는 정답이 빠진 시험지를 준다 → 그 코드만 푼 사람용 quizReview 로 다시(12-12 검수: 전부 틀림·해설 빈칸). 볼 권한이 없을 때만 masked 그대로 → 아래서 건너뜀
      const got = await Promise.all(wrongBy.map(async (x) => {
        const g = await remote().getQuiz(x.code); if (!(g && g.ok && g.masked)) return g;
        const v = await remote().quizReview(x.code); return v && v.error === "forbidden" ? g : v;
      }));
      const questions = [], gone = [];
      got.forEach((g, i) => {
        /* 마감·휴지통·삭제된 시험지와 정답을 뺀 시험지(QUIZ_MASK: 기기에서 채점 못 함)는 건너뛰고 기기에 적어 홈 숫자에서도 뺀다. 네트워크 실패는 안 적음 */
        if (g && (g.masked || (!g.ok && ["closed", "trashed", "not_found", "corrupt"].includes(g.error)))) { gone.push(`${wrongBy[i].code}:*`); return; }
        const src = g && g.ok ? parsePayload(JSON.stringify(g.quiz)) : null;
        if (!src) return;
        src.questions.filter((q) => wrongBy[i].ids.has(String(q.id))).forEach((q) => {
          const own = Array.isArray(q.options) && q.options.length >= 2 ? q.options : src.options;
          questions.push({ ...q, id: `${wrongBy[i].code}:${q.id}`, src: q.src || `${(src.title || wrongBy[i].code).slice(0, 10)} ${src.questions.indexOf(q) + 1}번`, options: own, tags: [...(q.tags || []), src.title].filter(Boolean) });
        });
      });
      if (user && gone.length) wrongOkAdd(user.id, gone);
      if (!questions.length) return flash("틀린 문제가 있던 시험지를 지금은 열 수 없습니다(마감·삭제).");
      const src = { title: o.subj ? `오답 모아 풀기 · ${o.subj}` : "오답 모아 풀기", desc: `최근 시험지 ${wrongBy.length}개에서 틀린 ${questions.length}문항${doneN && !o.all ? ` · 다시 풀어 맞힌 ${doneN}개는 뺐어요` : ""}`, options: [], questions, shuffle: true, timeLimit: 0, subject: o.subj || "" };
      const run0 = buildRun(src, "", new Set(questions.map((q) => q.id)));
      run0.owner = ""; run0.bank = true;
      setRun(run0);
      setPicked({}); setTyped({});
      setResult(null);
      setScreen("take");
      window.scrollTo(0, 0);
    } finally { setBusy(false); }
  };
  /* 만든 시험지를 기록 없는 연습으로 바로 푼다(오답 모아 풀기와 같은 방식) */
  const practiceNow = (ex) => {
    const run0 = buildRun(ex, "", new Set(ex.questions.map((q) => q.id)));
    run0.owner = "";
    setRun(run0);
    setPicked({}); setTyped({});
    setResult(null);
    setScreen("take");
    window.scrollTo(0, 0);
  };
  const remakeSave = (ex) => { openEditor(ex, true, true);   // 오답 변형은 복제처럼 자동 공유 안 함(남의 시험지 문항을 옮긴 것)
    flash("저장하면 내 시험지에 들어갑니다."); };
  const practiceExam = (scope, subject) => { setGenInit(scope); setGenWeak(true); openEditor(normalizeExam({ id: uid(), subject: subject || "", title: `약점 보완 · ${autoTitle(scope, 16)}`.slice(0, 80) }), true); };
  const isActiveJob = (j) => ["queued", "running", "uploading"].includes(j.status);
  const genDismissed = () => { try { return JSON.parse(localStorage.getItem("exam-maker:genDismiss") || "[]"); } catch (e) { return []; } };
  /* 시험지 하나의 발주 상태: busy(생성 중) / fail(생성 실패, 닫기 전까지) / new(새로 만들어짐, 열어 보기 전까지) / null */
  const genOf = (e, list) => {
    const js = (list || jobs).filter((j) => j.params && j.params.examId === e.id).sort((a, b) => b.createdAt - a.createdAt);
    const j = js[0];
    if (j && isActiveJob(j)) return { st: "busy", job: j };
    if (j && j.status === "error" && j.createdAt > ((e.gen && e.gen.at) || 0) && !genDismissed().includes(j.id)) return { st: "fail", job: j };
    if (e.gen && !e.gen.seen && !e.gen.undone) return { st: "new", job: j || null };
    return null;
  };
  /* 발주마다 가장 멀리 간 단계를 이 기기에 기억(새로고침해도 진행률이 뒤로 안 감). 목록에 없는 발주는 지운다 */
  const genTops = (list) => {
    const k = LS_PREFIX + "genTop:" + ((user && user.id) || ""); let old = {};   // 계정마다 따로(계정을 바꿨다 와도 숫자가 안 내려감)
    try { old = JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) {}
    const next = {}; list.forEach((j) => { const t = Math.max(genRank(j), Math.min(4, Math.floor(Number(old[j.id]) || 0))); if (t) next[j.id] = t; });
    try { localStorage.setItem(k, JSON.stringify(next)); } catch (e) {}
    return list.map((j) => ({ ...j, top: next[j.id] || 0 }));
  };
  const [genView, setGenView] = useState("");   // 진행률 창에 띄운 발주 id
  const genViewJob = genView ? jobs.find((j) => j.id === genView) : null;
  const loadJobs = async () => {
    if (remote().kind !== "server" || !authGet()) return;
    const r = await remote().jobList(); if (!r || !r.ok) return;
    const prevActive = jobsRef.current.filter(isActiveJob).map((j) => j.id);
    const list = genTops((r.jobs || []).filter((j) => j.type === "gen" || j.type === "photo"));
    jobsRef.current = list; setJobs(list);
    setGenView((v) => (v && !list.some((j) => j.id === v) ? "" : v));   // 다른 기기에서 취소한 발주면 창도 닫음
    if (prevActive.some((id) => { const n = list.find((j) => j.id === id); return !n || !isActiveJob(n); })) await loadServerExams();   // 끝났거나 취소됨 → 시험지 다시 받기
  };
  useEffect(() => { if (!user) { jobsRef.current = []; setJobs([]); return; } loadJobs(); }, [user && user.id]);
  useEffect(() => { if (user && (screen === "list" || screen === "home")) loadJobs(); }, [screen]);
  useEffect(() => {   // 생성 중인 발주가 있으면 30초마다 상태 확인(화면이 보일 때만)
    if (!jobs.some(isActiveJob)) return;
    const id = setInterval(() => { if (document.visibilityState === "visible") loadJobs(); }, genView ? 10000 : 30000);   // 진행률 창을 보고 있으면 10초
    return () => clearInterval(id);
  }, [jobs, genView]);
  const BUSY_MSG = "만드는 중이에요. 끝나면 알려 드려요.";
  const openExam = (id) => {
    const e = examsRef.current.find((x) => x.id === id) || exams.find((x) => x.id === id);
    if (!e) return;
    const g = genOf(e, jobsRef.current);
    if (g && g.st === "busy") return setGenView(g.job.id);   // 편집 대신 진행률 창
    const copy = JSON.parse(JSON.stringify(e));
    if (g && g.st === "new") {
      /* 열어 보면 '새로 만들어짐' 표시를 끈다(서버에도 저장) — 편집 화면에는 방금 들어간 문항 표시와 실행 취소 */
      const fresh = { ids: e.gen.ids || [], n: e.gen.n, dropped: e.gen.dropped };
      const seen = { ...e, gen: { ...e.gen, seen: true }, updatedAt: Date.now() };
      persist(upsert(examsRef.current, seen));
      copy.gen = seen.gen; copy.updatedAt = seen.updatedAt;
      if (e.genAutoShare && !e.code) return openEditor(copy, true, false, fresh);   // 새 시험지로 발주했던 것: 처음 공유 저장 규칙(1/3) 그대로
      return openEditor(copy, false, false, fresh);
    }
    openEditor(copy, false);
  };
  const genCancel = async (job) => {
    const r = await remote().jobCancel(job.id);
    if (!r.ok) return flash(errMsg(r));
    await loadJobs();
    flash(r.refunded === false ? "발주를 취소했어요. 이미 만들기 시작해서 오늘 횟수는 돌아오지 않아요." : "발주를 취소했어요. 시험지는 발주 전 그대로예요.");
  };
  const retrying = useRef(false);   // 두 번 눌러도 한 번만
  const genRetry = async (job) => {
    if (retrying.current) return;
    retrying.current = true;
    try {
      const r = await remote().jobRetry(job.id);
      if (!r.ok) return flash(errMsg(r));
      if (genView) setGenView(r.job.id);   // 진행률 창에서 다시 발주하면 새 발주로 이어서
      await loadJobs();
    } finally { retrying.current = false; }
    if (!genView) flash("같은 설정으로 다시 발주했어요. 끝나면 알려 드려요.");
  };
  const genDismiss = (job) => {
    try { localStorage.setItem("exam-maker:genDismiss", JSON.stringify([job.id, ...genDismissed()].slice(0, 50))); } catch (e) {}
    setJobs((js) => [...js]);
  };
  /* AI 창의 고급 발주 직전: 지금 시험지를 저장(제목이 비면 범위로 임시 제목)하고 id 를 돌려준다 */
  const genPrepare = async (scope, hasPhotos, subj) => {
    if (!draft) return null;
    const { autoShare, ...base } = draft;
    const title = (base.title || "").trim() || autoTitle(scope || (hasPhotos ? "사진으로 만든 문제" : "AI 문제"), 0, examsRef.current.filter((e) => e.id !== base.id).map((e) => e.title)).slice(0, 80);
    const next = { ...base, title, subject: String(base.subject || "").trim() ? base.subject : (subj || base.subject || ""), updatedAt: Date.now(), ...(autoShare && !base.code ? { genAutoShare: true } : {}) };
    if (!(await persist(upsert(examsRef.current, next)))) return null;
    setDraft(autoShare !== undefined ? { ...next, autoShare } : next);
    setSavedSnap(snapOf(next));
    return next.id;
  };
  const genQueued = (job0) => {
    const job = job0 && job0.status === "uploading" ? { ...job0, status: "queued" } : job0;   // 여기 오면 사진은 다 올라간 뒤(jobReady)
    if (job) { jobsRef.current = [job, ...jobsRef.current.filter((j) => j.id !== job.id)]; setJobs(jobsRef.current); }
    setDraft(null); setSavedSnap(null);   // 발주한 시험지는 서버가 문항을 넣으므로 옛 초안을 들고 있지 않는다
    setScreen("list");
    if (job) setGenView(job.id);
  };

  const upsert = (list, item) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list]);

  const savingRef = useRef(false);   // 저장 버튼 두 번: 공유 코드가 두 개 생기지 않게 한 번만
  const saveDraft = async (silent) => {
    if (!draft || savingRef.current) return false;
    savingRef.current = true;
    try { return await saveDraftNow(silent); } finally { savingRef.current = false; }
  };
  const saveDraftNow = async (silent) => {
    const { autoShare, ...base } = draft;
    const next = { ...base, updatedAt: Date.now() };
    setDraft(autoShare !== undefined ? { ...next, autoShare } : next);
    const ok = await persist(upsert(exams, next));
    if (ok) {
      setSavedSnap(snapOf(next));
      /* 새 시험지: 문제가 다 채워져 있으면 저장하면서 공유 코드도 만든다. 덜 채워졌으면 다음 저장 때 다시 */
      if (autoShare && !next.code && !problemsOf(next).length) {
        const code = await shareDraft(next);
        if (code) { flash(`저장했습니다. 공유 코드 ${code}`); return true; }
        return true;   // 공유 실패 안내는 shareDraft 가 띄움(저장은 됨, 체크는 남아 다음 저장 때 다시)
      }
      if (!silent) flash(autoShare && !next.code ? "저장했습니다. 문제를 다 채운 뒤 이 화면에서 다시 저장하면 공유 코드가 만들어집니다." : "저장했습니다.");
    }
    return ok;
  };

  const shareDraft = async (base0) => {
    if (!draft && !base0) return null;
    const { autoShare, ...d } = base0 || draft;
    setBusy(true);
    const payload = { ...payloadOf(d), sharedAt: Date.now() };
    let r = await remote().share(d.code, d.ownerKey, payload);
    if (!r.ok && r.error === "bad_key") {
      flash("수정 권한이 없어 새 코드로 공유합니다.");
      r = await remote().share(null, null, payload);
    }
    if (!r.ok) {
      setBusy(false);
      flash(errMsg(r));
      return null;
    }
    const next = { ...d, code: r.code, ownerKey: r.key || d.ownerKey, sharedHash: hashOf(d), sharedAt: payload.sharedAt, updatedAt: Date.now() };
    setDraft((cur) => (cur && cur.id === next.id ? { ...cur, code: next.code, ownerKey: next.ownerKey, sharedHash: next.sharedHash, sharedAt: next.sharedAt } : cur));   // 서버 왕복 사이에 고친 내용은 두고 공유로 바뀐 칸만

    await persist(upsert(exams, next));
    setSavedSnap(snapOf(next));
    setBusy(false);
    return r.code;
  };

  const removeExam = async (id) => {
    const e = exams.find((x) => x.id === id);
    const g = e && genOf(e); if (g && g.st === "busy") await remote().jobCancel(g.job.id).catch(() => {});   // 지운 시험지의 발주가 새 시험지로 되살아나지 않게
    if (remote().kind === "server" && user) {
      /* 2026-12-11: 서버 계정의 '삭제'는 휴지통으로(응시 기록·공유 코드·배정 보존, 30일 + 알림 본 날부터 7일 안에 되살릴 수 있음).
         예전에는 시험지 행을 지우고 공유 코드(quiz)·응시 기록(results)까지 바로 지웠다(휴지통 안내와 달랐음) */
      const uid = uidRef.current;
      const r = await remote().examTrash(id);
      if (uidRef.current !== uid) return;
      const gone = !r.ok && r.error === "not_found";   // 서버 저장이 실패해 목록에만 있던 시험지: 목록에서만 뺀다(예전 examDelete 의 gone 과 같게)
      if (!r.ok && !gone) return flash(errMsg(r));
      const next = examsRef.current.filter((x) => x.id !== id);
      examsRef.current = next; setExams(next);
      if (gone) { persist(next); flash("삭제했습니다."); return; }
      if (e) showUndo("trash", [e], `"${e.title || "제목 없음"}"을(를) 휴지통으로 옮겼습니다.`);
      loadTrash(true);
      return;
    }
    if (!(await persist(exams.filter((x) => x.id !== id)))) return;   // 실패 알림을 '삭제했습니다'로 덮지 않게
    if (e && e.code) remote().deleteQuiz(e.code, e.ownerKey);
    flash("삭제했습니다.");
  };

  const duplicateExam = async (id) => {
    const e = exams.find((x) => x.id === id);
    if (!e) return;
    const g = genOf(e); if (g && g.st === "busy" && !e.code) return flash(BUSY_MSG);
    const copy = normalizeExam({ ...JSON.parse(JSON.stringify(e)), gen: undefined, genAutoShare: undefined, keep: false, id: uid(), title: `${e.title || "제목 없음"} (복사본)`, code: null, ownerKey: null, sharedHash: null, sharedAt: null, createdAt: Date.now(), updatedAt: Date.now() });
    copy.questions = copy.questions.map((q) => ({ ...q, id: uid() }));
    if (!(await persist([copy, ...exams]))) return;
    flash("복제했습니다.");
  };

  /* 관리자 › 시험지 탭의 "복제": 다른 계정의 시험지를 내 시험지로(새 id, 공유 코드 없음) */
  const copyExamIn = async (e) => {
    if (!e) return;
    const copy = normalizeExam({ ...JSON.parse(JSON.stringify(e)), gen: undefined, genAutoShare: undefined, keep: false, id: uid(), title: `${e.title || "제목 없음"} (복사본)`, code: null, ownerKey: null, ownerId: undefined, ownerName: undefined, sharedHash: null, sharedAt: null, createdAt: Date.now(), updatedAt: Date.now() });
    copy.questions = copy.questions.map((q) => ({ ...q, id: uid() }));
    if (!(await persist([copy, ...exams]))) return;
    flash("내 시험지로 복제했습니다.");
  };

  const importExams = async (list) => {
    const dup = list.filter((e) => e.code && exams.some((x) => x.code === e.code)).length;   // 같은 공유 코드가 이미 있으면 어느 쪽을 다시 공유해도 같은 코드를 덮어쓴다
    list = list.map((e) => ({ ...e, keep: false }));   // 보관 표시는 서버 칸(examKeep)으로만 — 가져온 파일의 keep 은 버린다
    if (!(await persist([...list, ...exams]))) return;   // 실패면 창을 닫지 않고 실패 안내를 남김
    setImportOpen(false);
    flash(`시험지 ${list.length}개를 가져왔습니다.` + (dup ? ` 이미 있는 시험지와 공유 코드가 같은 것이 ${dup}개 있습니다(다시 공유하면 서로 덮어씁니다).` : ""));
  };

  const exportOne = () => draft && setExportText(JSON.stringify({ exams: [draft] }, null, 2));
  const exportAll = () => setExportText(JSON.stringify({ exams }, null, 2));

  /* 응시 */
  const loadByCode = async (codeArg) => {
    const code = cleanCode(codeArg || codeInput);
    if (code.length !== 5) return;
    if (EGG_PRANK[code] || EGG_RESERVED.some((p) => code.startsWith(p))) return;   // 이스터에그 ②③·장난 단어: 화면 장식이라 서버에 묻지 않는다(서버도 이 접두어 코드는 발급하지 않음)
    setBusy(true);
    setCodeErr("");
    const r = await remote().getQuiz(code);
    setBusy(false);
    if (!r.ok) {
      if (r.error === "not_open") setCodeErr(`아직 응시 시작 전입니다. ${fmtDateTime(r.openAt)}부터 풀 수 있습니다.`);
      else if (r.error === "closed") setCodeErr(`${fmtDateTime(r.closeAt)}에 마감된 시험지입니다.`);
      else setCodeErr(errMsg(r));
      return;
    }
    const src = parsePayload(JSON.stringify(r.quiz));
    if (!src) {
      setCodeErr("시험지 데이터가 손상되어 열 수 없습니다. 출제자에게 다시 공유해 달라고 해 주세요.");
      return;
    }
    /* 새로고침·실수로 나갔다 들어오면 풀던 답과 시작 시각을 되살린다(제한 시간도 이어서 흐름) */
    let saved = null;
    if (!r.preview) { try { saved = JSON.parse((await store.get(takeKey(code))) || "null"); } catch (e) {} }
    if (saved && (!(saved.at > 0) || Date.now() - saved.at > TAKE_KEEP_MS || saved.sig !== takeSig(src))) { store.del(takeKey(code)); saved = null; }
    const run0 = buildRun(src, code, null, saved);
    run0.paper = !!(saved && saved.paper) && !run0.timeLimit;   // 종이 풀이로 고른 채 나갔다 와도 유지
    run0.owner = asStr(r.owner);
    run0.preview = !!r.preview;
    run0.masked = !!r.masked && !r.preview;   // 서버가 정답을 뺀 응시용 시험지(QUIZ_MASK): 정답은 제출 뒤 submit 응답의 key 로 받는다
    setRun(run0);
    setPicked((saved && saved.picked) || {}); setTyped((saved && saved.typed) || {});
    if (saved && (Object.keys(saved.picked || {}).length || Object.keys(saved.typed || {}).length)) flash("풀던 답을 이어서 불러왔습니다.");
    setResult(null);
    setScreen("take");
    window.scrollTo(0, 0);
  };

  /* 풀이 중 답 임시 저장(기기 안). 제출하면 지운다 */
  const takeKey = (code) => `take:${(user && user.id) || ""}:${code}`;
  useEffect(() => {
    if (screen !== "take" || !run || run.partial || run.preview) return;
    const perm = Object.create(null); run.questions.forEach((q) => { if (q.perm) perm[q.id] = q.perm; });
    const t = setTimeout(() => { if (!submittingRef.current) store.set(takeKey(run.code), JSON.stringify({ at: run.startedAt, sig: takeSig(run.src), sp: run.sharedPerm, perm, order: run.questions.map((q) => q.id), picked, typed, paper: !!run.paper })); }, 300);
    return () => clearTimeout(t);
  }, [screen, run, picked, typed]);
  /* 답을 하나라도 고른 채 탭을 닫거나 새로고침하면 브라우저 경고(답은 저장돼 있지만 실수 방지) */
  useEffect(() => {
    if (screen !== "take") return;
    const h = (e) => { if (Object.keys(picked).length || Object.values(typed || {}).some(Boolean)) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [screen, picked, typed]);

  const togglePick = (qid, oi) =>
    setPicked((p) => {
      const cur = ownGet(p, qid) || [];
      const next = cur.includes(oi) ? cur.filter((x) => x !== oi) : [...cur, oi].sort((a, b) => a - b);
      return { ...p, [qid]: next };
    });

  /* 못 보낸 결과는 기기에도 남겨 두었다가(새로고침해도 유지) 다음 로그인·접속 때 자동으로 다시 보낸다 */
  const RETRY_ERRORS = ["network", "timeout", "server", "busy", "bad_token"];
  const qChain = useRef(Promise.resolve());
  const qOp = (f) => (qChain.current = qChain.current.then(f, f));   // 큐 읽고-쓰기를 차례로
  const queueGet = async () => { try { const v = JSON.parse((await store.get("pending-results")) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const queuePut = (list) => store.set("pending-results", JSON.stringify(list.slice(-20)));
  const queueDrop = (id) => qOp(async () => queuePut((await queueGet()).filter((x) => x.id !== id)));
  const queueAdd = (item) => qOp(async () => queuePut([...(await queueGet()).filter((x) => x.id !== item.id), item]));
  const flushQueue = async (uid) => {
    const list = await queueGet();
    let sent = 0;
    for (const x of list) {
      if (x.uid !== uid || (pendingRef.current && pendingRef.current.id === x.id)) continue;
      if (!(await queueGet()).some((y) => y.id === x.id)) continue;   // 그사이 다른 경로로 보냈으면 건너뜀
      const r = await remote().submit(x.code, x.entry);
      if (r && r.ok) { sent++; await queueDrop(x.id); }
      else if (!r || !RETRY_ERRORS.includes(r.error)) await queueDrop(x.id);   // 마감·삭제 등 다시 보내도 안 되는 것은 버린다
      else break;
    }
    if (sent) flash(`전에 보내지 못한 결과 ${sent}개를 저장했습니다.`);
  };
  /* 결과를 서버에 보낸다. 실패하면 pendingRef 에 남기고 결과 화면에 빨간 배너 + 다시 보내기 */
  /* 서버 채점(2026-12-05): 서버가 시험지로 다시 매긴 값이 기준. 'AI 채점 중'(g:'w')이 있으면 2.5초마다 최대 1분 다시 물어 화면을 고친다 */
  const gradePoll = useRef(0);
  const applyGrade = (gd) => {
    if (!gd || !Array.isArray(gd.items)) return;
    const by = new Map(gd.items.map((d) => [String(d.q), d]));
    setResult((r) => (r ? { ...r, score: gd.score, total: Math.max(0, gd.items.length - (gd.pending || 0)), pending: gd.pending, rows: r.rows.map((row) => { const d = by.get(String(row.q.id)); return d ? { ...row, ok: !!d.ok, pending: !!d.p, g: d.g, why: d.w || "", hm: !!d.hm } : row; }) } : r));
  };
  const pollGrade = async (id, gd) => {
    const my = ++gradePoll.current;
    let cur = gd;
    for (let i = 0; i < 24 && cur && cur.ai > 0; i++) {
      await new Promise((ok) => setTimeout(ok, 2500));
      if (gradePoll.current !== my) return;   // 다른 시험으로 넘어감
      const r = await remote().resultAi(id).catch(() => null);
      if (gradePoll.current !== my) return;
      if (r && r.ok) { cur = r.grade; applyGrade(cur); }
    }
    if (gradePoll.current === my && cur && cur.ai > 0) setResult((r) => (r ? { ...r, aiLate: true } : r));   // 1분 안에 안 끝남: '채점 중' 대신 늦어진다는 안내로
  };
  /* 문항 하나 채점(브라우저 표시용). aiGrade = 서버가 AI 로 다시 매기는 풀이 */
  const gradeRow = (q, mine, t, aiGrade) => {
    if (q.type === "short") { const acc = String(q.answerText || "").split("|").map(normAns).filter(Boolean); const ok = !!t && acc.includes(normAns(t)); return aiGrade && !ok && t && acc.length ? { q, mine: [], typed: t, ok: false, pending: true, g: "w" } : { q, mine: [], typed: t, ok }; }
    if (q.type === "essay") return aiGrade && t && String(q.answerText || "").trim() ? { q, mine: [], typed: t, ok: false, pending: true, g: "w" } : !t ? { q, mine: [], typed: t, ok: false } : { q, mine: [], typed: t, ok: false, pending: true };   // 빈 답은 틀림, 모범 답안이 없으면 선생님 채점
    return { q, mine, ok: mine.length > 0 && sameSet(mine, q.answers) };
  };
  /* 정답 뺀 응시용 시험지: 제출 응답의 정답(key)으로 시험지·결과 화면을 채우고 다시 매긴다(서버 채점 값은 이어서 applyGrade 가 덮음) */
  const addRecent = (rn, score, total) => {
    const mk = String((user && user.id) || "");   // 계정별 키(loadMine 과 같게)
    setRecent((cur) => {
      const next = [{ code: rn.code, title: rn.title, owner: rn.owner || "", subject: rn.subject || "", score, total, at: Date.now() }, ...cur.filter((r) => r.code !== rn.code)].slice(0, 8);
      store.set("recent:" + mk, JSON.stringify(next));
      return next;
    });
  };
  const applyKey = (p, key) => {
    const vr = p.view && p.view.run, vres = p.view && p.view.result;
    if (!vr || !vr.masked || !vres || !Array.isArray(key)) return;
    const kr = runWithKey(vr, key), by = new Map(kr.questions.map((q) => [String(q.id), q]));
    const rows = vres.rows.map((row) => { const q = by.get(String(row.q.id)); return q ? gradeRow(q, row.mine || [], row.typed === undefined ? "" : row.typed, true) : row; });
    const pn = rows.filter((x) => x.pending).length, score = rows.filter((x) => x.ok).length, total = rows.length - pn;
    const same = (r) => r && r.code === p.code && r.startedAt === vr.startedAt;
    setRun((r) => (same(r) && r.masked ? { ...kr, paper: r.paper } : r));
    setResult((r) => (r && r.keyWait ? { ...r, rows, score, total, pending: pn, keyWait: false, noKey: false } : r));
    addRecent(kr, score, total);
  };
  const sendResult = async (p) => {
    if (!p) return;
    setSaveState("saving");
    const sr = await remote().submit(p.code, p.entry);
    if (sr && sr.ok) {
      pendingRef.current = null; setSaveState("ok"); if (sr.id) setResultId(String(sr.id)); if (p.id) queueDrop(p.id);
      if (sr.key) applyKey(p, sr.key);
      if (sr.grade) { applyGrade(sr.grade); if (sr.grade.ai > 0 && sr.id) pollGrade(String(sr.id), sr.grade); }
      else if (!sr.dup) setResult((r) => { if (!r) return r; const rows = r.rows.map((row) => (row.g === "w" ? (row.q.type === "essay" ? { ...row, g: undefined } : { ...row, pending: false, g: undefined }) : row)); const pn = rows.filter((x) => x.pending).length; return { ...r, rows, pending: pn, total: Math.max(1, rows.length - pn), score: rows.filter((x) => x.ok).length }; });   // 서버 채점이 꺼져 있으면 예전 표시(주관식 틀림·서술형 대기)
      else if (sr.dup && sr.id) { const r = await remote().resultAi(String(sr.id)).catch(() => null); if (r && r.ok) { applyGrade(r.grade); if (r.grade.ai > 0) pollGrade(String(sr.id), r.grade); } }
      return;
    }
    pendingRef.current = p;   // p.uid = 푼 계정, p.view = 결과 화면(세션이 끊겨 화면을 비워도 같은 계정이 다시 들어오면 되살림)
    if (p.id && user && RETRY_ERRORS.includes((sr && sr.error) || "network")) await queueAdd({ code: p.code, entry: p.entry, id: p.id, uid: p.uid || user.id });
    setSaveState({ error: (sr && sr.error) || "network", msg: errMsg(sr) });
    if (sr && sr.error === "bad_token") { authSet(null); clearSession(); flash("로그인이 풀렸습니다. 다시 로그인하면 결과를 이어서 보냅니다."); }   // 로그인 화면으로(결과는 보존)
  };
  const submit = async () => {
    if (submittingRef.current) return;   // 타이머 자동 제출 + 버튼 제출이 겹쳐도 한 번만
    submittingRef.current = true;
    try {
    const aiGrade = !run.partial && !run.preview && remote().kind === "server" && !!user;   // 서버가 AI 로 매기는 풀이(기록이 남는 것)
    gradePoll.current++;   // 이전 결과의 다시 묻기를 멈춤
    const rows = run.questions.map((q) => gradeRow(q, ownGet(picked, q.id) || [], String(ownGet(typed, q.id) || "").trim(), aiGrade));
    const keyWait = !!run.masked;   // 정답 뺀 시험지: 정답을 받기 전엔 점수·정답을 안 보임
    const pendingN = rows.filter((r) => r.pending).length;
    const score = rows.filter((r) => r.ok).length;
    const total = rows.length - pendingN;   // 채점 대기(서술형)는 분모에서 뺀다
    const sec = (Date.now() - run.startedAt) / 1000;
    if (!run.partial && !run.preview) store.del(takeKey(run.code));
    const paper = !!run.paper && !run.timeLimit;
    setResult({ rows, score, total, pending: pendingN, sec, paper, ...(keyWait ? { keyWait: true, ...(aiGrade ? {} : { noKey: true }) } : {}) });
    setResultId(null);
    setSaveState(null);
    pendingRef.current = null;
    setScreen("result");
    window.scrollTo(0, 0);

    /* 오답만 다시 풀기: 다시 풀어 맞힌 문항을 기기에 적어 두면 다음 오답 모음에서 빠진다(오답 모음 = 코드 없는 run.bank, 시험지 하나의 틀린 문제 다시 풀기 = 코드 있는 partial) */
    if (user && !run.preview && (run.bank || (run.partial && run.code)) && !keyWait) wrongOkAdd(user.id, rows.filter((r) => r.ok).map((r) => (run.bank ? String(r.q.id) : `${run.code}:${r.q.id}`)));
    if (run.partial || run.preview) return;   // 틀린 문제 다시 풀기·출제자 미리 보기는 기록하지 않는다
    const trimmed = name.trim().slice(0, 20);
    /* 최근 목록 + 이름 기억 (내 저장소). 정답 뺀 시험지는 정답을 받은 뒤(applyKey) 점수와 함께 넣는다 */
    if (!keyWait) addRecent(run, score, total);
    if (trimmed) store.set("name:" + String((user && user.id) || ""), trimmed);
    /* 출제자에게 결과 전달. 고른 보기(m)는 섞기 전 원본 번호로 되돌려 보내고 v:2 로 표시한다 */
    const toOrig = (q, arr) => arr.map((i) => (q.perm && q.perm[i] != null ? q.perm[i] : i)).sort((a, b) => a - b);
    const srcQ = new Map(((run.src && run.src.questions) || []).map((q) => [String(q.id), q]));
    const sigOf = (q) => { const s0 = srcQ.get(String(q.id)); return s0 && !run.masked ? { h: qSig(s0, run.src.options) } : {}; };   // 정답 뺀 시험지는 지문(정답 포함)을 못 만들어 안 보냄
    /* 보내는 값은 예전 규칙(주관식 글자 맞춤·서술형 모두 대기): 서버 채점이 켜져 있으면 서버가 시험지로 다시 매기고, 꺼져 있으면(kv AI_GRADE=0) 이 값이 그대로 쓰인다 */
    const essN = rows.filter((r) => r.q.type === "essay").length;
    const entry = { v: 2, name: trimmed, score, total: Math.max(1, rows.length - essN), pending: essN, sec: Math.round(sec), ...(paper ? { paper: 1 } : {}), detail: rows.map((r) => ({ q: r.q.id, m: toOrig(r.q, r.mine), ok: r.ok, ...(r.typed !== undefined ? { t: r.typed.slice(0, 500) } : {}), ...(r.q.type === "essay" ? { p: true } : {}), ...sigOf(r.q) })) };
    const id = Date.now();
    entry.cid = String(id);
    await sendResult({ code: run.code, entry, id, uid: user ? user.id : "", view: { run, result: { rows, score, total, pending: pendingN, sec, paper, ...(keyWait ? { keyWait: true } : {}) } } });
    store.del(takeKey(run.code));   // 제출 중 늦게 돈 임시 저장 타이머가 남긴 것까지 지운다
    } finally { submittingRef.current = false; }
  };

  const retryWrong = (ids) => {
    const r0 = buildRun(run.src, run.code, new Set(ids));
    r0.owner = run.owner; r0.preview = run.preview; r0.bank = run.bank;
    setRun(r0);
    setPicked({}); setTyped({});
    setResult(null);
    setScreen("take");
    window.scrollTo(0, 0);
  };
  const retryAll = () => {
    const r0 = buildRun(run.src, run.code, run.code ? null : new Set(run.src.questions.map((q) => q.id)));   // 코드 없는 런(오답 모아 풀기)은 기록하지 않는 연습으로
    r0.owner = run.owner; r0.preview = run.preview; r0.bank = run.bank;
    setRun(r0);
    setPicked({}); setTyped({});
    setResult(null);
    setScreen("take");
    window.scrollTo(0, 0);
  };

  /* 분석 리포트 기록 → 그때 결과 화면 다시 열기. it = 기록 한 건(studentResults 항목) 또는 id 만(새로고침·앞으로 가기) */
  const [remakeItems, setRemakeItems] = useState(null);   // 결과 화면의 '오답 변형 문제 만들기' 창
  useEffect(() => { setRemakeItems(null); }, [screen, run]);   // 화면·결과가 바뀌면 닫는다(뒤로 가기 뒤 다른 기록에서 다시 뜨지 않게)
  const pastBusy = useRef(false);
  const openPast = async (itOrId, u) => {
    gradePoll.current++;   // 방금 낸 시험의 AI 채점 결과가 지난 결과 화면을 덮지 않게
    const me = u || user;
    if (!me || pastBusy.current) return;
    pastBusy.current = true;
    try {
      let it = typeof itOrId === "object" ? itOrId : null;
      if (!it) {
        const rr = await remote().studentResults(me.id);
        it = rr.ok ? (rr.items || []).find((x) => String(x.id) === String(itOrId)) : null;
        if (!it) { flash(rr.ok ? "그 응시 기록을 찾을 수 없어요." : errMsg(rr)); replaceNext.current = true; setScreen("myresults"); return; }
      }
      let src = null;
      if (Array.isArray(it.detail) && it.detail.length) {
        const r = await remote().quizReview(it.code);
        if (r.ok) src = parsePayload(JSON.stringify(r.quiz));
        else if (r.error !== "not_found" && r.error !== "corrupt") { flash(errMsg(r)); return; }   // 네트워크 등: 점수만으로 열지 않고 다시 누르게
      }
      const p = pastResult(it, src);
      setRun(p.run); setResult(p.result); setResultId(p.run.past.id); setSaveState(null); pendingRef.current = null;
      setPicked({}); setTyped({});
      setScreen("result");
      window.scrollTo(0, 0);
    } finally { pastBusy.current = false; }
  };
  const openPastRef = useRef(openPast); openPastRef.current = openPast;

  const goHome = () => {
    setDraft(null);
    setSavedSnap(null);
    setScreen("home");
  };

  /* ── 알림: 워커(Claude)가 끝낸 일을 1분마다 확인해 토스트·배지·홈 패널로 보여 준다 */
  const [notes, setNotes] = useState([]);
  const toastedRef = useRef(new Set());
  const pollNotes = async () => {
    if (remote().kind !== "server" || !user) return;
    const r = await remote().noteList();
    if (!r.ok) return;
    setNotes(r.notes || []);
    const fresh = (r.notes || []).filter((n) => !n.seen && !toastedRef.current.has(n.id) && Date.now() - n.at < 3 * 86400000);
    if (fresh.length) {
      fresh.forEach((n) => toastedRef.current.add(n.id));
      flash(fresh.length === 1 ? `🔔 ${fresh[0].title}` : `🔔 새 알림 ${fresh.length}개 — 홈에서 확인하세요`);
      if (fresh.some((n) => n.kind === "gen")) { await loadServerExams(); loadJobs(); }
    }
  };
  useEffect(() => {
    if (remote().kind !== "server" || !user) { setNotes([]); return; }
    pollNotes();
    const id = setInterval(() => { if (document.visibilityState === "visible") pollNotes(); }, 60000);
    const onVis = () => { if (document.visibilityState === "visible") pollNotes(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [user && user.id]);
  const unseen = notes.filter((n) => !n.seen).length;
  const markSeen = async (ids) => {
    setNotes((ns) => ns.map((n) => (ids === "all" || ids.includes(n.id) ? { ...n, seen: true } : n)));
    await remote().noteSeen(ids === "all" ? [] : ids);
  };
  const openNote = async (n) => {
    markSeen([n.id]);
    if (n.kind === "gen" && n.ref) {
      await loadServerExams(); await loadJobs();   // 발주 문항은 서버가 넣으므로 늘 새로 받는다
      const e = examsRef.current.find((x) => x.id === n.ref);
      const g = e && genOf(e, jobsRef.current);
      if (e && !(g && (g.st === "fail" || g.st === "busy"))) return openExam(n.ref);
      return setScreen("list");
    }
    if (n.kind === "assign" && n.ref) { setCodeInput(n.ref); setCodeErr(""); setScreen("code"); return loadByCode(n.ref); }
    if (n.kind === "note") return setScreen("study");
    if (n.kind === "report") return setScreen("myresults");
    if (n.kind === "repsel") return setScreen("students");
    if (n.kind === "perm") return setScreen("admin");
  };

  /* ── 내비게이션(하단 탭/사이드바): 로그인 뒤, 응시·편집 중이 아닐 때만 */
  const navOn = ready && !!user && !["take", "result", "editor"].includes(screen);
  useEffect(() => { document.body.classList.toggle("em-has-nav", navOn); }, [navOn]);
  const navGo = (k) => {
    if (k === "home") return goHome();
    if (k === "code") { setCodeInput(""); setCodeErr(""); return setScreen("code"); }
    setScreen(k);
  };
  const chrome = (
    <>
      {printSrc && <PrintModal src={printSrc} onClose={() => setPrintSrc(null)} flash={flash} />}
      {acctOpen && user && <AccountModal user={user} onClose={() => setAcctOpen(false)} onLogout={logoutNow} flash={flash} onUser={(u) => { setUser(u); const a = authGet(); if (a) authSet({ token: a.token, user: u }); }} />}
      {navOn && <NavBar screen={screen} role={(user && user.role) || "admin"} go={navGo} onAccount={() => setAcctOpen(true)} user={user} badge={unseen} trashBadge={trashSoon.length} />}
      {trashOpen && trashOn && <TrashModal items={trashErr ? null : trash} failed={trashErr} onRetry={() => { setTrashErr(false); loadTrash(true); }} busy={trashBusy} onClose={() => setTrashOpen(false)} onRestore={restoreTrash} onPurge={purgeTrash} />}
      {undo && (
        <div className="em-toast em-undo" role="status" style={{ position: "fixed", left: "50%", transform: "translateX(-50%)", marginBottom: toast ? 56 : 0, background: C.ink, color: C.bg, padding: "4px 8px 4px 18px", borderRadius: 12, fontSize: 14.5, maxWidth: "88vw", zIndex: 75, display: "flex", alignItems: "center", gap: 8 }}>
          <span>{undo.msg}</span>
          <button type="button" className="em-btn" onClick={undoRestore} style={{ background: "none", border: 0, color: "inherit", fontWeight: 800, textDecoration: "underline", cursor: "pointer", minHeight: 44, padding: "0 6px", font: "inherit", flex: "0 0 auto" }}>실행 취소</button>
        </div>
      )}
    </>
  );

  /* ── 렌더 ──────────────────────────────────── */
  if (!ready)
    return (
      <div style={{ minHeight: "100vh", background: C.bg, fontFamily: FONT, color: C.sub, display: "flex", alignItems: "center", justifyContent: "center" }}>
        불러오는 중…
      </div>
    );

  if (remote().kind === "server" && !user)
    return <LoginScreen needSetup={needSetup} onDone={afterLogin} toast={toast} flash={flash} />;

  if (screen === "admin") return <>{<AdminScreen onBack={goHome} toast={toast} flash={flash} lite={!!user && user.role !== "admin"} user={user} onCopyExam={copyExamIn} onOpenExam={(e) => openEditor(JSON.parse(JSON.stringify(normalizeExam(e))), false)} />}{chrome}</>;
  if (screen === "students") return <>{<StudentsScreen user={user} onBack={goHome} toast={toast} flash={flash} exams={exams} onRemakePractice={practiceNow} onRemakeSave={remote().kind === "server" ? remakeSave : null} />}{chrome}</>;
  if (screen === "myresults") return <>{<MyResultsScreen user={user} onBack={goHome} toast={toast} flash={flash} onPractice={practiceExam} onMakeNote={canNote() ? makeNote : null} onWrongBank={remote().kind === "server" ? wrongBank : null} onRemakePractice={remote().kind === "server" ? practiceNow : null} onRemakeSave={remakeSave} onOpenResult={remote().kind === "server" ? openPast : null} />}{chrome}</>;

  const overlays = (
    <>
      {chrome}
      {exportText !== null && <ExportModal title="내보내기" text={exportText} onClose={() => setExportText(null)} flash={flash} />}
      {importOpen && <ImportModal onImport={importExams} onClose={() => setImportOpen(false)} />}
      {genViewJob && <GenProgressModal job={genViewJob} title={(exams.find((x) => x.id === genViewJob.params.examId) || {}).title || ""} shared={!!(exams.find((x) => x.id === genViewJob.params.examId) || {}).code} onClose={() => setGenView("")} onRetry={() => genRetry(genViewJob)}
        onOpen={async () => { const id = (genViewJob.result && genViewJob.result.examId) || genViewJob.params.examId; setGenView(""); await loadServerExams(); openExam(id); }} />}
    </>
  );

  if (screen === "home")
    return (
      <>
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} flash={flash} />}
      {overlays}
      <HomeScreen
        exams={exams}
        recent={recent}
        notes={notes}
        onOpenNote={openNote}
        onSeenAll={() => markSeen("all")}
        cleanup={cleanup}
        trashSoon={trashSoon}
        onTrash={openTrash}
        onWrongBank={remote().kind === "server" ? wrongBank : null}
        mode={remote().kind}
        toast={toast}
        onSettings={() => setSettingsOpen(true)}
        onNew={newExam}
        onList={() => setScreen("list")}
        onStudy={() => setScreen("study")}
        user={user}
        onAdmin={() => setScreen("admin")}
        onStudents={() => setScreen("students")}
        onMyResults={() => setScreen("myresults")}
        onAccount={() => setAcctOpen(true)}
        onCode={() => {
          setCodeInput("");
          setCodeErr("");
          setScreen("code");
        }}
        onOpenRecent={(code) => {
          setCodeInput(code);
          setCodeErr("");
          setScreen("code");
          loadByCode(code);
        }}
      />
      </>
    );

  if (screen === "study") return <>{<StudyScreen onBack={() => setScreen("home")} flash={flash} toast={toast} user={user} />}{chrome}</>;

  if (screen === "list")
    return (
      <>
        <ListScreen
          exams={exams}
          toast={toast}
          user={user}
          flash={flash}
          onOpen={openExam}
          onNew={newExam}
          onDelete={removeExam}
          onDuplicate={duplicateExam}
          onImport={() => setImportOpen(true)}
          onExportAll={exportAll}
          onBack={goHome}
          onReload={() => loadServerExams(user)}
          cleanup={cleanup}
          genOf={genOf}
          onGenCancel={genCancel}
          onGenRetry={genRetry}
          onGenDismiss={genDismiss}
          onTrash={openTrash}
          trashSoonN={trashSoon.length}
          onKeep={(e, k) => keepExam(e.id, k)}
        />
        {overlays}
      </>
    );

  if (screen === "editor" && draft)
    return (
      <>
        <EditorScreen
          draft={draft}
          setDraft={setDraft}
          priorTitles={exams.filter((x) => x.id !== draft.id).map((x) => x.title)}
          keepOn={remote().kind === "server" && user && exams.some((x) => x.id === draft.id) ? !!draft.keep : null}
          onKeep={(k) => keepExam(draft.id, k)}
          dirty={dirty}
          busy={busy}
          onSave={() => saveDraft(false)}
          onShare={() => shareDraft()}
          onBack={goHome}
          onExport={exportOne}
          onPrint={(d) => setPrintSrc(d)}
          flash={flash}
          toast={toast}
          genInit={genInit}
          genAuto={genAuto}
          genFiles={genFiles}
          onGenInitUsed={() => { setGenInit(null); setGenAuto(false); setGenFiles(null); setGenWeak(false); }}
          genFresh={genFresh}
          genWeak={genWeak}
          onGenPrepare={remote().kind === "server" ? genPrepare : null}
          onGenQueued={genQueued}
        />
        {overlays}
      </>
    );

  if (screen === "code")
    return <>{<CodeScreen codeInput={codeInput} setCodeInput={setCodeInput} codeErr={codeErr} busy={busy} onLoad={() => loadByCode()} onBack={goHome} toast={toast} user={user} onOpenCode={(code) => { setCodeInput(code); setCodeErr(""); loadByCode(code); }} />}{chrome}</>;

  if (screen === "take" && run)
    return <>{<TakeScreen run={run} picked={picked} togglePick={togglePick} typed={typed} setTyped={setTyped} name={name} setName={setName} onSubmit={submit} onExit={() => { if (!run.partial && !run.preview && (Object.keys(picked).length || Object.values(typed || {}).some(Boolean))) flash("푼 답은 이 기기에 저장돼 같은 코드로 다시 열면 이어서 풉니다."); goHome(); }} toast={toast} onPrint={(d, noKey) => setPrintSrc({ ...d, noKey: !!noKey })} user={user} onManualDone={(r) => { flash(`결과를 기록했습니다. ${r.score}/${r.total}`); setScreen("myresults"); }} onPaper={(v) => setRun((x) => ({ ...x, paper: !!v }))} />}{chrome}</>;

  if (screen === "result" && result && run) {
    const loggedIn = remote().kind === "server" && !!user;
    /* 오답 변형: 이 응시 한 건으로 창을 바로 연다(기록의 문항 id·정오만 쓰므로 방금 낸 결과도 같은 모양으로) */
    const remakeIt = { id: resultId, code: run.code, title: run.title, at: run.past ? run.past.at : Date.now(), score: result.score, total: result.total, detail: result.rows.map((r) => ({ q: r.q.id, ok: r.ok, ...(r.pending ? { p: true } : {}) })) };
    return <>{<ResultScreen run={run} result={result} onRetryWrong={retryWrong} onRetryAll={retryAll} onHome={goHome} flash={flash} toast={toast} loggedIn={loggedIn} onMyResults={() => setScreen("myresults")} onStudy={() => setScreen("study")} resultId={resultId} canNote={canNote()} onMakeNote={makeNote} saveState={run.partial || run.preview || run.past ? null : saveState} onResend={() => sendResult(pendingRef.current)}
      onRemake={loggedIn && run.code && !run.partial && !run.preview ? () => setRemakeItems([remakeIt]) : null} onBack={run.past ? () => setScreen("myresults") : null} backLabel="분석 리포트" />}
      {remakeItems && <WrongRemakeModal items={remakeItems} autoOpen user={user} flash={flash} onClose={() => setRemakeItems(null)} onPractice={practiceNow} onSave={remakeSave} />}{chrome}</>;
  }

  return (
    <Shell back="홈으로" backTo={goHome} toast={toast}>
      <Card>화면을 불러오지 못했습니다. 홈으로 돌아가 주세요.</Card>
    </Shell>
  );
}

/* 그리기 중 예외가 나도 흰 화면 대신 안내(이상한 자료 하나로 화면 전체가 죽지 않게) */
class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err) { try { console.warn("화면 오류", err); } catch (e) {} }
  render() {
    if (!this.state.err) return this.props.children;
    const reload = (home) => { try { if (home) history.replaceState(null, "", location.pathname + location.search + "#/home"); } catch (e) {} location.reload(); };
    return (
      <div style={{ minHeight: "100vh", background: C.bg, fontFamily: FONT, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <Card style={{ maxWidth: 420, width: "100%", textAlign: "center" }}>
          <p style={{ fontSize: 17, fontWeight: 800, margin: "4px 0 8px", color: C.ink }}>문제가 생겼어요</p>
          <p style={{ fontSize: 14.5, color: C.sub, lineHeight: 1.6, margin: "0 0 16px" }}>새로고침하면 대부분 해결돼요. 계속되면 관리자에게 문의해 주세요.</p>
          <div style={{ display: "grid", gap: 8 }}>
            <Btn onClick={() => reload(false)}>새로고침</Btn>
            <Btn kind="ghost" onClick={() => reload(true)}>홈으로</Btn>
          </div>
        </Card>
      </div>
    );
  }
}
ReactDOM.createRoot(document.getElementById("root")).render(<ErrorBoundary><ExamMaker /></ErrorBoundary>);
