/**
 * 문서 목록(카탈로그) — 사이트의 모든 주소가 여기서 파생된다.
 *
 * ★ 사이트맵·RSS·목록·관련 글·이전/다음 링크가 전부 이 배열을 읽는다.
 *   페이지를 추가하고 여기 넣는 것을 잊으면 검색 로봇은 그 페이지를 영영 모른다.
 * ★ 예약 발행일도 여기서 정해진다(lib/publish.ts). 화면·사이트맵·RSS 가 같은 값을 본다.
 */
import { TREATMENTS, type Treatment } from './treatments';
import { TREATMENT_PAGES } from './treatmentPages';
import { IMPLANT_TOPICS } from './implantTopics';
import { SYMPTOMS, SYMPTOM_GROUPS } from './symptoms';
import { CONDITIONS } from './conditions';
import { JOURNEYS, COST_TOPICS, GLOSSARY, COST_LABEL } from './insight';
import { SPECIALS } from './specials';
import { CLINIC_QA } from './faq';
import { DOCTORS } from './doctors';
import { IMG } from './assets';
import { CLINIC } from './clinic';
import { REGIONS, AREA_TREATMENTS, regionDistanceM, type Region } from './regions';
import { allBlogPosts } from './blog';
import { HOME_TITLE, KEY_SUFFIX, KEY_SUFFIX_SHORT, LAUNCH_DATE, SITE_URL } from './site';
import { isPublished, scheduleDate, stableHash } from './publish';
import { clampText, stripTags } from './text';
import { fmtDistance } from './site';
import { generatedImageFor } from './generatedImages';
import { KEEP_PATHS, isKeptHref } from './focus';
import { POSTS, type Post } from './posts';

export type DocKind =
  | 'home'
  | 'page'
  | 'doctor'
  | 'treatment'
  | 'implant-topic'
  | 'symptom'
  | 'condition'
  | 'journey'
  | 'cost'
  | 'glossary'
  | 'qa'
  | 'blog'
  | 'area'
  | 'area-treatment';

export interface Doc {
  path: string;
  kind: DocKind;
  /** H1. */
  title: string;
  /** <title>. */
  seoTitle: string;
  /** meta description (≤155자). */
  description: string;
  /** 목록 카드·RSS 요약. */
  excerpt: string;
  image?: { src: string; alt: string };
  keywords: string[];
  /** 카드 라벨·RSS category. */
  category: string;
  publishAt: string;
  updated: string;
  priority: number;
  /** 개시일에 바로 공개되는 핵심 문서인가. */
  core: boolean;
  /**
   * 구글에 색인시킬 문서인가 (2026-09-11 2층 구조).
   *  · true  = 1층: 홈·소개·의료진·진료·증상·질환·칼럼·목록 허브 79쪽 → sitemap-google.xml 에 실리고 구글이 평가한다.
   *  · false = 2층: 지역 상세·지역×진료·문답·용어·비용·여정 → <meta name="googlebot" content="noindex,follow">.
   *    네이버(Yeti)·Bing 은 이 태그를 안 보므로 네이버 노출은 그대로다.
   * ★ 이유: 구글 2026 스팸 업데이트가 동네 이름만 바꾼 지역 페이지·대량 템플릿 글을 직접 겨냥한다.
   *   지역×진료는 서로 66~75% 같은 본문, 문답은 진료 페이지 안에 이미 있는 내용이라 구글에는 중복이다.
   *   구글 색인에서 빼면 사이트 전체가 얇다는 판정을 피하고, Gemini 인용은 1층이 맡는다.
   *
   * ★ 2026-09-14 실측으로 지역 상세(kind='area') 26쪽도 2층으로 내렸다 (오너 GO).
   *   프로덕션 전 쪽을 8어절 셰이글로 재 보니 종류별 평균 겹침이
   *   진료 25% · 질환 32% · 칼럼 30% · 증상 42% 인데 **지역만 61%(최대 74%)** 였다.
   *   공통 머리말·꼬리말이 만드는 바닥값이 25~30% 이므로 지역은 본문 자체가 거의 같다는 뜻이다.
   *   남길 후보로 추린 화정동·고양시·덕양구끼리도 64~70% 라, 몇 개를 고르든 템플릿으로 읽힌다.
   *   '화정동 치과' 검색은 홈이 받는다(홈 title 이 이미 화정치과·화정동) — 오히려 경쟁이 준다.
   *   목록 허브 /area 는 kind='page' 라 그대로 1층에 남는다(링크가 흐르는 입구).
   */
  googleIndex: boolean;
  /** RSS 전문(있을 때만). */
  rssHtml?: string;
}

/** 문답 글 하나 — /qa/{slug} 페이지가 읽는다. */
export interface QaItem {
  slug: string;
  path: string;
  q: string;
  a: string;
  parent: { kind: 'treatment' | 'special' | 'clinic' | 'implant-topic' | 'condition'; slug: string; name: string; href: string };
  /** 같은 부모 아래 형제 문답. */
  siblings: Array<{ q: string; path: string }>;
  category: string;
  relatedTreatments: string[];
  relatedSymptoms: string[];
}

export const GLOSSARY_SLUGS: Record<string, string> = {
  법랑질: 'enamel',
  상아질: 'dentin',
  치수: 'pulp',
  치수염: 'pulpitis',
  근관치료: 'root-canal',
  '치근단 농양': 'periapical-abscess',
  치은염: 'gingivitis',
  치주염: 'periodontitis',
  치주낭: 'periodontal-pocket',
  치석: 'calculus',
  크라운: 'crown',
  인레이: 'inlay',
  브릿지: 'bridge',
  골이식: 'bone-graft',
  '상악동 거상술': 'sinus-lift',
  골유착: 'osseointegration',
  '임플란트 주위염': 'peri-implantitis',
  매복치: 'impacted-tooth',
  드라이소켓: 'dry-socket',
  교합: 'occlusion',
  실란트: 'sealant',
  '치경부 마모': 'cervical-abrasion',
};
export const glossarySlug = (term: string) => GLOSSARY_SLUGS[term] ?? `term-${stableHash(term).toString(36)}`;

export function seoTitle(title: string, suffix: string = KEY_SUFFIX) {
  const full = `${title} | ${suffix}`;
  return full.length <= 72 ? full : `${title} | ${KEY_SUFFIX_SHORT}`;
}

/*
 * meta description · og:description 길이 = 80자 (2026-09-11 네이버 서치어드바이저 검사:
 * "사용자가 쉽게 사이트를 파악할 수 있도록 80자 이내로 설명문을 작성해주세요"). 전에는 구글 기준 155자였다.
 * clampText 가 문장 끝(. ) 에서 자른다 — 홈처럼 손으로 쓴 설명도 여기를 지나므로 80자 안에 문장이 끝나게 쓴다.
 */
export const DESC_MAX = 80;

/** 구글 1층 종류 (Doc.googleIndex 주석 참조). 2층 = area · area-treatment · qa · glossary · journey · cost. */
const GOOGLE_INDEX_KINDS = new Set<DocKind>(['home', 'page', 'doctor', 'treatment', 'implant-topic', 'symptom', 'condition', 'blog']);

/**
 * 종류는 1층인데 개별로 빼는 주소 (kind='page' 안에 성격이 다른 쪽이 섞여 있다).
 *  · /privacy  — 색인시킬 이유가 없는 법적 고지.
 *  · /cost · /journey — 2026-09-14 `npm run seo:audit` 실측 본문 529자 · 726자.
 *    소개 몇 줄 + 링크 목록인데 그 목록이 가리키는 하위 문서가 전부 2층(googlebot noindex)이라,
 *    구글에게는 '읽을 것도 적고 따라가도 색인 안 되는' 막다른 쪽이다.
 *    같은 허브라도 /glossary(1556자)·/qa(1289자)·/area(1267자)·/blog(877자)는 그 자체로 읽을
 *    내용이 있어 남긴다. 본문을 채우면 여기서 빼면 된다 — 되돌리기 쉬운 선택이다.
 * ★ 네이버·Bing 에는 그대로 나간다(sitemap.xml·robots 무변화).
 */
const GOOGLE_EXCLUDED_PATHS = new Set<string>(['/privacy', '/cost', '/journey']);
const desc = (s: string) => clampText(stripTags(s), DESC_MAX);

export const treatmentBySlugStrict = (slug: string): Treatment => {
  const t = TREATMENTS.find((x) => x.slug === slug);
  if (!t) throw new Error(`[catalog] 진료 slug 없음: ${slug}`);
  return t;
};

export function treatmentImage(t: Treatment): { src: string; alt: string } {
  const page = TREATMENT_PAGES[t.slug];
  if (page?.hero) return { src: page.hero.src, alt: page.hero.alt };
  const key = ({ implant: 'implant', 'save-natural-tooth': 'natural', laminate: 'aesthetic', whitening: 'aesthetic', 'crown-prosthesis': 'aesthetic', 'wisdom-tooth': 'wisdom' } as Record<string, keyof typeof IMG.treatment>)[t.slug];
  const img = key ? IMG.treatment[key] : IMG.treatment.natural;
  return { src: img.src, alt: img.alt };
}

export const AREA_TREATMENT_LIST = AREA_TREATMENTS.map(treatmentBySlugStrict);

/* ────────────────────────────────────────────── 문답 글 목록 */
function buildQa(): QaItem[] {
  const items: QaItem[] = [];
  const push = (
    base: string,
    list: Array<{ q: string; a: string }>,
    parent: QaItem['parent'],
    category: string,
    relatedTreatments: string[],
    relatedSymptoms: string[],
  ) => {
    const paths = list.map((_, i) => `/qa/${base}-${i + 1}`);
    list.forEach((qa, i) => {
      items.push({
        slug: `${base}-${i + 1}`,
        path: paths[i],
        q: qa.q,
        a: qa.a,
        parent,
        siblings: list.map((s, j) => ({ q: s.q, path: paths[j] })).filter((_, j) => j !== i),
        category,
        relatedTreatments,
        relatedSymptoms,
      });
    });
  };
  for (const t of TREATMENTS) {
    push(t.slug, t.qa, { kind: 'treatment', slug: t.slug, name: t.name, href: `/treatment/${t.slug}` }, t.short, [t.slug], t.relatedSymptoms);
  }
  for (const s of SPECIALS) {
    push(s.slug, s.faq, { kind: 'special', slug: s.slug, name: s.title, href: `/about#${s.slug}` }, '병원 안내', s.key === 'implant' ? ['implant'] : [], []);
  }
  push('visit', CLINIC_QA, { kind: 'clinic', slug: 'visit', name: '내원 안내', href: '/visit' }, '내원 안내', [], []);
  for (const t of IMPLANT_TOPICS) {
    push(`implant-${t.slug}`, t.faq, { kind: 'implant-topic', slug: t.slug, name: t.name, href: `/treatment/implant/${t.slug}` }, '임플란트', ['implant'], ['missing-tooth']);
  }
  for (const c of CONDITIONS) {
    push(c.slug, c.faq, { kind: 'condition', slug: c.slug, name: c.name, href: `/condition/${c.slug}` }, c.name, c.relatedTreatments, c.relatedSymptoms);
  }
  return items;
}
export const QA_ITEMS: QaItem[] = buildQa();
export const qaBySlug = (slug: string) => QA_ITEMS.find((q) => q.slug === slug);

/* ────────────────────────────────────────────── 문서 목록 */
function buildDocs(): Doc[] {
  const docs: Doc[] = [];
  const add = (d: Omit<Doc, 'seoTitle' | 'updated' | 'publishAt' | 'googleIndex'> & { seoTitle?: string; publishAt?: string; updated?: string; googleIndex?: boolean }) => {
    docs.push({
      seoTitle: d.seoTitle ?? seoTitle(d.title),
      updated: d.updated ?? LAUNCH_DATE,
      publishAt: d.publishAt ?? (d.core ? LAUNCH_DATE : ''),
      googleIndex: d.googleIndex ?? (GOOGLE_INDEX_KINDS.has(d.kind) && !GOOGLE_EXCLUDED_PATHS.has(d.path)),
      ...d,
    } as Doc);
  };

  add({
    path: '/',
    kind: 'home',
    title: '뽑기 전에 살릴 수 있는지 먼저 보는 화정동 치과',
    seoTitle: HOME_TITLE,
    /* 2026-12-11 오너 "healthguidebook 방식 그대로" — 광화문치과 통합 1위·카드 healthguidebook.co.kr 설명 꼴: 검색어로 시작('광화문치과 | 위치 병원 : 광화문치과를 알아보신다면 …')
       + 위치·야간진료·장비 + '☎ 광화문치과 상담문의 : 전화'. 홈만 80자 자르기(desc)를 거치지 않는다(그쪽 설명은 170자 남짓). store 설명과 문장이 겹치지 않게.
       그 전(80자): '동그라미치과의원. 화정역 3호선 인근, 화·목 저녁 8시 30분까지 야간 진료. 자연치아 살리기·임플란트·사랑니 발치.' */
    description: '화정치과 | 3호선 화정역 동그라미치과의원 : 화정치과를 알아보신다면 뽑기 전에 살릴 수 있는지부터 확인합니다. 화·목 저녁 8시 30분까지 야간진료, 저선량 CT와 구강스캐너로 진단하고 자연치아 살리기·임플란트·사랑니 발치를 안내합니다. ☎ 화정치과 상담문의 : 031-972-2875',
    excerpt: CLINIC.description,
    image: { src: IMG.doctorsTeam, alt: '동그라미치과의원 의료진 세 명' },
    keywords: ['화정치과', '화정 치과', '화정동 치과', '화정역 치과', '덕양구 치과', '고양 치과', '동그라미치과의원'],
    category: '병원',
    priority: 1,
    core: true,
  });

  add({ path: '/about', kind: 'page', title: '동그라미치과의원 소개 — 의료진·장비·진료 원칙', seoTitle: seoTitle('병원 소개 · 의료진 · 진료 원칙'), description: desc('고양 화정동 동그라미치과의원의 의료진 3인, 통증을 줄이는 방법, 디지털 진단 장비, 위생 관리, 치료 후 보증 제도를 정리했습니다.'), excerpt: '통합치의학과 전문의 세 명이 진료하는 화정동 치과. 진료를 대하는 기준과 장비, 위생, 보증 제도.', image: { src: '/img/tile/about.jpg', alt: '병원 소개 — 동그라미치과의원 · 화정역' }, keywords: ['화정동 치과 의료진', '동그라미치과 원장', '덕양구 치과 전문의'], category: '병원', priority: 0.9, core: true });
  for (const d of DOCTORS) {
    add({ path: `/about/doctors/${d.slug}`, kind: 'doctor', title: `${d.name} ${d.role} — ${d.license}`, seoTitle: seoTitle(`${d.name} ${d.role}`), description: desc(`동그라미치과의원 ${d.name} ${d.role}. ${d.career.slice(0, 3).join(', ')}. 진료 영역: ${d.focus.join(', ')}.`), excerpt: `${d.career[0]} · ${d.license}`, image: { src: d.photo, alt: `${d.name} ${d.role}` }, keywords: [`${d.name} 원장`, `화정동 ${d.name}`, '동그라미치과 의료진'], category: '의료진', priority: 0.7, core: true });
  }
  add({ path: '/visit', kind: 'page', title: '오시는 길·진료시간·예약', seoTitle: seoTitle('오시는 길 · 진료시간 · 예약'), description: desc(`${CLINIC.address.full}. 화정역 3호선 인근, 건물 내 기계식 주차 무료. 화·목 저녁 8시 30분까지 야간 진료. 전화 ${CLINIC.phone}, 네이버 예약, 카카오톡 상담.`), excerpt: '화정역 인근 현창빌딩 3층. 진료시간·주차·예약 방법.', image: { src: '/img/tile/visit.jpg', alt: '오시는 길 — 동그라미치과의원 · 3호선 화정역' }, keywords: ['화정역 치과 위치', '동그라미치과 진료시간', '화정동 치과 야간진료'], category: '내원 안내', priority: 0.9, core: true });
  /* 바로가기 타일(lib/quicklinks) 전용 쪽 — 사이트링크 띠의 '예약하기' 칸. 예약 수단 셋을 한 화면에 */
  add({ path: '/booking', kind: 'page', title: '예약하기 — 네이버 예약 · 전화 · 카카오톡 상담', seoTitle: seoTitle('예약하기'), description: desc(`동그라미치과의원 예약 방법. 네이버 예약으로 시간을 고르거나, 전화 ${CLINIC.phone}, 카카오톡 상담. 화·목 저녁 8시 30분까지 야간 진료.`), excerpt: '네이버 예약 · 전화 · 카카오톡, 세 가지 예약 방법.', image: { src: '/img/tile/booking.jpg', alt: '예약하기 — 동그라미치과의원' }, keywords: ['화정역 치과 예약', '동그라미치과 예약', '화정 치과 네이버 예약'], category: '내원 안내', priority: 0.9, core: true });
  add({ path: '/faq', kind: 'page', title: '자주 묻는 질문', description: desc('진료시간, 예약, 주차, 비용, 다른 병원 엑스레이, 복용 중인 약, 임신 중 치료 등 내원 전 궁금한 것을 정리했습니다.'), excerpt: '내원 전 자주 묻는 질문 모음.', keywords: ['화정동 치과 예약', '치과 자주 묻는 질문'], category: '내원 안내', priority: 0.7, core: true });
  add({ path: '/emergency', kind: 'page', title: '치과 응급 상황 — 병원에 오기 전 지금 할 일', seoTitle: seoTitle('치과 응급 상황 대처'), description: desc('치아가 빠졌을 때, 부러졌을 때, 밤에 참기 힘들 때, 얼굴이 부었을 때, 발치 후 피가 안 멈출 때. 병원 도착 전 할 수 있는 것과 하면 안 되는 것.'), excerpt: '치아가 빠졌을 때·부러졌을 때·붓기·출혈. 응급 대처법.', keywords: ['치과 응급', '고양 치과 응급', '치아 빠졌을 때'], category: '응급', priority: 0.8, core: true });
  add({ path: '/privacy', kind: 'page', title: '개인정보처리방침', description: desc('동그라미치과의원 개인정보처리방침.'), excerpt: '개인정보처리방침.', keywords: [], category: '병원', priority: 0.2, core: true });

  add({ path: '/treatment', kind: 'page', title: '진료 안내 — 자연치아 살리기부터 임플란트까지', seoTitle: seoTitle('진료 안내'), description: desc('화정동 동그라미치과의원의 진료 과목. 자연치아 살리기, 임플란트, 신경치료, 잇몸치료, 충치치료, 사랑니 발치, 라미네이트, 크라운, 스케일링, 치아미백.'), excerpt: '진료 과목 열 가지와 각 진료에서 먼저 확인하는 것.', image: { src: '/img/tile/treatment.jpg', alt: '진료 안내 — 동그라미치과의원' }, keywords: ['화정동 치과 진료', '고양 치과 진료 과목'], category: '진료', priority: 0.9, core: true });
  /* 제목의 지역 표기는 '화정동' 이 아니라 '화정' — 검색광고 키워드도구 실측(2026-09-14) 결과
     진료 11종 전부에서 '화정 X' 가 '화정동 X' 보다 같거나 많다(임플란트 65 vs 45, 사랑니 발치 35 vs 15,
     스케일링 25 vs 15, 나머지는 동률). 키워드 배열에는 두 형태를 다 남기므로 잃는 것은 없다.
     '고양 X'(임플란트 75·사랑니 85 등)가 더 크지만 그 자리는 /area/goyang/<진료> 페이지가 받는다 —
     제목에 지역을 둘씩 넣지 않는다(오너 원칙). */
  for (const t of TREATMENTS) {
    add({ path: `/treatment/${t.slug}`, kind: 'treatment', title: `화정 ${t.name}`, seoTitle: seoTitle(`화정 ${t.name}`), description: desc(t.summary), excerpt: t.summary, image: treatmentImage(t), keywords: [`화정 ${t.short}`, `화정동 ${t.short}`, `화정역 ${t.short}`, `고양 ${t.short}`, `덕양구 ${t.short}`, t.name], category: t.short, priority: 0.9, core: true });
  }
  for (const it of IMPLANT_TOPICS) {
    add({ path: `/treatment/implant/${it.slug}`, kind: 'implant-topic', title: `임플란트 ${it.name} — ${it.tagline}`, seoTitle: seoTitle(`임플란트 ${it.name}`), description: desc(it.answer), excerpt: it.answer, image: treatmentImage(treatmentBySlugStrict('implant')), keywords: [`화정동 임플란트 ${it.name}`, `고양 ${it.name}`, it.name], category: '임플란트', priority: 0.8, core: true });
  }

  add({ path: '/symptom', kind: 'page', title: '증상으로 찾기 — 지금 느끼는 불편으로 원인 짚어보기', seoTitle: seoTitle('증상으로 찾기'), description: desc('밤에 욱신거림, 찬물에 시림, 잇몸 출혈, 치아 흔들림, 입냄새, 턱 소리 등 26가지 증상별 원인과 지금 할 수 있는 것.'), excerpt: '26가지 증상별 원인·자가 대처·바로 진료가 필요한 신호.', keywords: ['치아 증상', '이가 시려요', '잇몸 피'], category: '증상', priority: 0.9, core: true });
  for (const s of SYMPTOMS) {
    const group = SYMPTOM_GROUPS.find((g) => g.symptoms.includes(s.slug));
    add({ path: `/symptom/${s.slug}`, kind: 'symptom', title: s.title, seoTitle: seoTitle(s.title), description: desc(s.answer), excerpt: s.answer, image: s.image, keywords: [s.short, `${s.short} 원인`, `화정동 치과 ${s.short}`], category: group?.short ?? '증상', priority: 0.8, core: true });
  }

  add({ path: '/condition', kind: 'page', title: '치과 질환 안내 — 병명으로 이해하기', seoTitle: seoTitle('치과 질환 안내'), description: desc('충치, 치수염, 치은염, 치주염, 사랑니 염증, 드라이소켓, 치아균열, 시린이, 턱관절장애, 이갈이, 임플란트주위염, 매복치, 구강건조, 구취, 무치악. 15가지 질환의 정의·단계·치료.'), excerpt: '15가지 치과 질환의 정의, 진행 단계, 표준 치료.', keywords: ['치과 질환', '치주염', '치수염'], category: '질환', priority: 0.8, core: true });
  for (const c of CONDITIONS) {
    add({ path: `/condition/${c.slug}`, kind: 'condition', title: `${c.name}(${c.aka[0]}) — 증상·원인·치료`, seoTitle: seoTitle(`${c.name} ${c.aka[0]}`), description: desc(c.definition + ' ' + c.detail), excerpt: c.definition, keywords: [c.name, ...c.aka, `${c.name} 치료`, `화정동 치과 ${c.aka[0]}`], category: '질환', priority: 0.8, core: true });
  }

  add({ path: '/journey', kind: 'page', title: '치료 여정 — 몇 번 가고 얼마나 걸리나', seoTitle: seoTitle('치료 기간과 내원 횟수'), description: desc('임플란트, 신경치료, 잇몸치료, 사랑니, 충치, 크라운, 심미치료, 자연치아 살리기. 치료별 내원 횟수와 기간, 회차마다 하는 일.'), excerpt: '치료별 내원 횟수·기간·회차별 내용.', keywords: ['임플란트 기간', '신경치료 몇 번', '치료 기간'], category: '치료 여정', priority: 0.7, core: true });
  for (const j of JOURNEYS) {
    add({ path: `/journey/${j.slug}`, kind: 'journey', title: j.question, seoTitle: seoTitle(j.question), description: desc(j.answer), excerpt: j.answer, keywords: [`${j.treatment} 기간`, `${j.treatment} 내원 횟수`, `화정동 ${j.treatment}`], category: j.treatment, priority: 0.7, core: false });
  }

  add({ path: '/cost', kind: 'page', title: '치과 비용 기준 — 건강보험이 되는 것과 안 되는 것', seoTitle: seoTitle('치과 비용 · 건강보험 기준'), description: desc('만 65세 이상 임플란트 보험, 스케일링 보험, 신경치료·잇몸치료·사랑니 발치·충치 치료의 급여와 비급여 기준. 비용이 사람마다 다른 이유.'), excerpt: '급여·비급여의 경계와 비용을 가르는 요인.', image: { src: '/img/tile/cost.jpg', alt: '치료 비용 — 동그라미치과의원' }, keywords: ['치과 비용', '임플란트 보험', '스케일링 보험'], category: '비용', priority: 0.8, core: true });
  for (const c of COST_TOPICS) {
    add({ path: `/cost/${c.slug}`, kind: 'cost', title: c.title, seoTitle: seoTitle(c.title), description: desc(c.answer), excerpt: c.answer, keywords: [c.title.replace(/[?？]/g, ''), COST_LABEL[c.covered], '화정동 치과 비용'], category: '비용', priority: 0.7, core: false });
  }

  add({ path: '/glossary', kind: 'page', title: '치과 용어 사전 — 진료실에서 듣는 말 풀이', seoTitle: seoTitle('치과 용어 사전'), description: desc('법랑질, 상아질, 치수, 근관치료, 치주낭, 골이식, 상악동 거상술, 골유착, 드라이소켓, 교합 등 진료실에서 듣게 되는 용어 22가지.'), excerpt: '진료실에서 듣게 되는 치과 용어 22가지.', keywords: ['치과 용어', '근관치료 뜻', '골유착'], category: '용어', priority: 0.6, core: true });
  for (const g of GLOSSARY) {
    const slug = glossarySlug(g.term);
    add({ path: `/glossary/${slug}`, kind: 'glossary', title: `${g.term}${g.reading ? `(${g.reading})` : ''} 뜻`, seoTitle: seoTitle(`${g.term} 뜻`), description: desc(g.def), excerpt: g.def, keywords: [g.term, `${g.term} 뜻`, `${g.term}이란`], category: '용어', priority: 0.5, core: false });
  }

  add({ path: '/qa', kind: 'page', title: '진료실 문답 — 환자분들이 실제로 묻는 질문', seoTitle: seoTitle('진료실 문답'), description: desc(`자연치아 살리기, 임플란트, 신경치료, 사랑니, 잇몸, 충치, 비용, 마취, 예약. 진료실에서 실제로 받는 질문 ${QA_ITEMS.length}가지에 답합니다.`), excerpt: `진료실에서 실제로 받는 질문 ${QA_ITEMS.length}가지.`, keywords: ['치과 질문', '치과 궁금한 점'], category: '문답', priority: 0.8, core: true });
  for (const q of QA_ITEMS) {
    add({ path: q.path, kind: 'qa', title: q.q, seoTitle: seoTitle(q.q), description: desc(q.a), excerpt: q.a, keywords: [q.category, q.parent.name, `화정동 치과 ${q.category}`], category: q.category, priority: 0.7, core: false });
  }

  add({ path: '/blog', kind: 'page', title: '동그라미치과 칼럼', seoTitle: seoTitle('치과 칼럼'), description: desc('스케일링 오해, 지르코니아와 금 크라운, 임플란트·브릿지·틀니 비교, 신경치료한 치아, 뽑을지 살릴지, 사랑니 발치 시기 등 원장이 쓰는 칼럼.'), excerpt: '원장이 쓰는 치과 칼럼.', keywords: ['치과 칼럼', '화정동 치과 블로그'], category: '칼럼', priority: 0.7, core: true });
  for (const p of allBlogPosts()) {
    add({ path: `/blog/${p.slug}`, kind: 'blog', title: p.title, seoTitle: seoTitle(p.title), description: desc(p.summary), excerpt: p.summary, image: p.image ? { src: p.image, alt: p.imageAlt ?? p.title } : undefined, keywords: [p.category ?? '칼럼', `화정동 치과 ${p.category ?? ''}`.trim()], category: p.category ?? '칼럼', priority: 0.7, core: false, publishAt: p.date, updated: p.updated ?? p.date, rssHtml: p.html });
  }

  add({ path: '/area', kind: 'page', title: '지역별 안내 — 고양·덕양구·은평에서 오시는 길', seoTitle: seoTitle('지역별 오시는 길'), description: desc('화정동, 화정역, 행신동, 능곡, 원당, 주교동, 원흥, 삼송, 지축, 화전, 향동, 덕은, 구파발에서 동그라미치과의원까지. 3호선 정거장 수와 직선거리.'), excerpt: '동네별 오시는 길과 거리.', keywords: ['덕양구 치과', '고양 치과', '행신동 치과'], category: '지역', priority: 0.8, core: true });
  for (const r of REGIONS) {
    add({ path: `/area/${r.slug}`, kind: 'area', title: `${r.slug === 'hwajeong' ? '화정치과 · ' : ''}${r.keyword} — 동그라미치과의원 오시는 길과 진료 안내`, seoTitle: `${r.slug === 'hwajeong' ? '화정치과 · ' : ''}${r.keyword} | 동그라미치과의원 · 화정역 3호선 야간진료`, description: desc(`${r.alt ?? r.keyword}를 찾으신다면 — ${r.intro}`), excerpt: r.intro, image: { src: IMG.interior[REGIONS.indexOf(r) % IMG.interior.length].src, alt: IMG.interior[REGIONS.indexOf(r) % IMG.interior.length].alt }, keywords: [r.keyword, ...(r.alt ? [r.alt] : []), ...(r.slug === 'hwajeong' ? ['화정치과'] : []), `${r.name} 임플란트`, `${r.name} 신경치료`, `${r.name} 야간진료 치과`], category: '지역', priority: 0.8, core: true });
    if (r.tier === 'far') continue;
    for (const t of AREA_TREATMENT_LIST) {
      add({ path: `/area/${r.slug}/${t.slug}`, kind: 'area-treatment', title: `${r.name} ${t.name}`, seoTitle: `${r.name} ${t.short} | 동그라미치과의원 · 화정역 3호선`, description: desc(`${r.name}에서 ${t.name}을 알아보신다면. 동그라미치과의원까지 ${fmtDistanceLabel(r)}. ${t.summary}`), excerpt: `${r.name}에서 ${t.name}을 알아보시는 분께 — ${t.summary}`, image: treatmentImage(t), keywords: [`${r.name} ${t.short}`, ...(r.slug === 'hwajeong' ? [`화정 ${t.short}`, '화정치과'] : []), `${r.name} 치과`, t.name], category: t.short, priority: 0.6, core: false });
    }
  }

  /* 사진 없는 문서에 생성 이미지(content/images.json)를 붙인다. */
  for (const d of docs) {
    if (!d.image) {
      const g = generatedImageFor(d.path);
      if (g) d.image = g;
    }
  }

  /* 예약 발행일 배정 — 경로 해시 순서라 글을 추가해도 기존 글 날짜가 안 바뀐다. */
  const scheduled = docs.filter((d) => !d.publishAt).sort((a, b) => stableHash(a.path) - stableHash(b.path));
  scheduled.forEach((d, i) => {
    d.publishAt = scheduleDate(i);
    if (d.updated < d.publishAt) d.updated = d.publishAt;
  });
  return docs;
}

function fmtDistanceLabel(r: Region) {
  const m = regionDistanceM(r);
  return m === null ? '3호선 화정역 인근' : `직선거리 ${fmtDistance(m)}`;
}

/*
 * ★★ 2026-10-08 네 검색어 집중판(lib/focus.ts) — 위 buildDocs 는 예전 412쪽 목록 그대로 두고, 남기는 여덟 쪽만 걸러 낸다.
 *   사이트맵·RSS·llms·카탈로그가 전부 DOCS 를 읽으므로 여기서 거르면 함께 줄어든다. 지운 주소는 middleware 가 301·410.
 *   제목·설명은 아래 표가 덮는다 — 쪽마다 노리는 검색어 하나를 큰 제목(h1) 맨 앞에.
 */
const FOCUS_UPDATED = '2026-10-08';
const FOCUS_OVERRIDE: Record<string, Partial<Doc>> = {
  '/': {
    title: '동그라미치과의원 — 뽑기 전에 살릴 수 있는지 먼저 보는 화정 치과',
    keywords: ['화정치과', '화정 치과', '동그라미치과의원'],
  },
  '/area/hwajeong-station': {
    title: '화정역 치과 — 3호선 화정역 덕양구청 방면, 동그라미치과의원',
    description: desc('화정역 치과 동그라미치과의원. 3호선 화정역에서 덕양구청 방면, 화·목은 저녁 8시 30분까지 진료합니다.'),
    keywords: ['화정역 치과', '화정역치과', '동그라미치과의원'],
    image: { src: '/img/20210923_43d85ec16a0eb.jpg', alt: '진료실로 이어지는 복도 — 양옆이 유리 파티션으로 나뉘어 있다' },
  },
  '/area/hwajeong-1': {
    title: '화정동 치과 — 화정2동 화신로260번길, 동그라미치과의원',
    seoTitle: '화정동 치과 | 동그라미치과의원 · 화정역 3호선 야간진료',
    description: desc('화정동 치과 동그라미치과의원. 화정2동 화신로260번길 현창빌딩 3층, 화정동 단지에서 걸어서 오실 수 있습니다.'),
    keywords: ['화정동 치과', '화정동치과', '동그라미치과의원'],
    excerpt: '화정2동 화신로260번길 현창빌딩 3층. 화정1동과 화정2동 단지에서 오시는 길.',
    image: { src: '/img/20210902_c9d4c8d8ff172.jpg', alt: '접수 데스크와 대기 공간 — 좌석과 벽면 로고' },
  },
  '/area/deogyang': {
    title: '덕양구 치과 — 덕양구청 옆 화정동, 동그라미치과의원',
    description: desc('덕양구 치과 동그라미치과의원. 덕양구청 옆 화정동에서 통합치의학과 전문의 세 명이 진료합니다. 화·목 야간 진료.'),
    keywords: ['덕양구 치과', '덕양구치과', '고양 덕양구 치과', '동그라미치과의원'],
    image: { src: '/img/20210923_6b7e0b66df9e0.jpg', alt: '창가 진료실의 진료 의자와 벽걸이 모니터' },
  },
  '/treatment': {
    title: '화정 치과 진료 안내 — 자연치아 살리기부터 임플란트까지',
    seoTitle: '화정 치과 진료 안내 | 동그라미치과의원',
    description: desc('화정 치과 동그라미치과의원의 진료 열 가지. 진료마다 먼저 확인하는 것과 살릴 수 있는 조건을 적었습니다.'),
    keywords: ['화정 치과 진료', '동그라미치과의원 진료'],
  },
  '/about': {
    title: '화정치과 의료진 — 통합치의학과 전문의 세 명과 진료 원칙',
    seoTitle: '의료진 · 병원 소개 | 동그라미치과의원',
    description: desc('동그라미치과의원 의료진. 보건복지부인증 통합치의학과 전문의 세 명과 진료 원칙, 장비, 위생 관리.'),
    keywords: ['화정치과 의료진', '동그라미치과의원 원장'],
  },
  '/blog': {
    title: '진료 이야기 — 오시기 전에 읽어 보는 안내',
    seoTitle: '진료 이야기 | 동그라미치과의원',
    description: desc('동그라미치과의원이 진료 전에 알아 두면 좋은 것을 글로 정리했습니다. 증상과 진료, 관리 습관, 오시는 길.'),
    excerpt: '진료 전에 알아 두면 좋은 것을 글로 정리했습니다.',
    keywords: ['화정치과', '화정 치과'],
    category: '진료 이야기',
  },
  '/visit': {
    title: '진료시간과 오시는 길 — 예약 방법까지',
    seoTitle: '진료시간 · 오시는 길 · 예약 | 동그라미치과의원',
    keywords: ['동그라미치과의원 진료시간', '동그라미치과의원 위치'],
  },
};

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** RSS 전문 — 네이버 RSS 는 본문을 읽는다. 끝에 홈(지역 글이면 그 지역 쪽)으로 가는 링크 */
function postRss(p: Post) {
  const body = p.sections.map((x) => `<h2>${esc(x.h2)}</h2>${x.paras.map((t) => `<p>${esc(t)}</p>`).join('')}`).join('');
  const back = p.area ? `<p><a href="${SITE_URL}${p.area.path}">${esc(p.area.label)}</a></p>` : '';
  return `<p><img src="${SITE_URL}${p.image.src}" alt="${esc(p.image.alt)}" /></p><p>${esc(p.summary)}</p>${body}${back}<p><a href="${SITE_URL}/">동그라미치과의원</a> · ${esc(CLINIC.address.full)} · ${CLINIC.phone}</p>`;
}

/** 화정치과 이야기 글(lib/posts.ts) — 공개일은 글마다(첫날 30편, 그 뒤 하루 6편) */
const POST_DOCS: Doc[] = POSTS.map((p) => ({
  path: p.path,
  kind: 'blog',
  title: p.title,
  seoTitle: seoTitle(p.title),
  description: desc(p.summary),
  excerpt: p.summary,
  image: p.image,
  keywords: [p.kw, '동그라미치과의원'],
  category: p.kw,
  publishAt: p.publishAt,
  updated: p.publishAt,
  priority: 0.6,
  core: false,
  googleIndex: true,
  rssHtml: postRss(p),
}));

export const DOCS: Doc[] = [
  ...buildDocs()
    .filter((d) => KEEP_PATHS.has(d.path) || d.path === '/blog')
    .map((d) => ({ ...d, ...FOCUS_OVERRIDE[d.path], publishAt: LAUNCH_DATE, updated: d.path === '/privacy' ? d.updated : FOCUS_UPDATED, googleIndex: d.path !== '/privacy', core: true })),
  ...POST_DOCS,
];

const byPath = new Map(DOCS.map((d) => [d.path, d]));
export const docByPath = (path: string) => byPath.get(path);
export const docByPathStrict = (path: string): Doc => {
  const d = byPath.get(path);
  if (!d) throw new Error(`[catalog] 문서 없음: ${path}`);
  return d;
};

export const publishedDocs = () => DOCS.filter((d) => isPublished(d.publishAt));
/** 구글 사이트맵(sitemap-google.xml)용 — 발행됐고 1층인 문서만. */
export const googleDocs = () => publishedDocs().filter((d) => d.googleIndex);
export const isDocPublished = (d: Doc) => isPublished(d.publishAt);

/**
 * 검색엔진(네이버 포함) 색인에 낼 문서인가 — 2026-09-28 오너 GO: 지역×진료는 전부 뺀다.
 * ★ 이유: 지역×진료 107쪽은 지역 이름만 바꾼 같은 틀이라 서로 65%(문장을 줄여도 50~60%) 같았다.
 *   네이버 스팸 정책(searchadvisor.naver.com/guide/content-abusing)의 '동일·유사 템플릿에 문장 일부만 바꾼 페이지를
 *   수십 개 이상' 에 그대로 해당한다 — 걸리면 사이트 전체(카드가 붙은 지역 페이지 포함)가 함께 빠진다.
 *   이 쪽들이 1위이던 검색어 50개 중 49개가 월 10회 미만이었고, 카드는 한 번도 붙지 않았다(09-28 실측 172검색어).
 * ★ 페이지는 그대로 열린다(사람은 계속 볼 수 있다). <meta robots noindex,follow> + 사이트맵·RSS·llms 에서 제외.
 * ★ 지역 페이지 카드(ItemList)는 이 쪽이 아니라 진료 안내로 잇는다(lib/carousel.ts regionCards) — 색인 밖 주소를 카드로 내지 않는다.
 */
export const isSearchIndexed = (d: Doc) => d.kind !== 'area-treatment';
export const indexedDocs = () => publishedDocs().filter(isSearchIndexed);

/**
 * 이 주소로 링크를 걸어도 되는가 — 카탈로그 문서면 발행됐을 때만, 카탈로그 밖(정적 페이지·앵커·외부·전화)은 늘 true.
 * ★ 빙 사이트 검사(2026-09-11) 가 4xx 73건을 잡았다 — 전부 "아직 발행일이 안 된 문서"로 가는 내부 링크였다
 *   (문답·지역×진료·여정·비용·용어). 페이지는 requireDoc 이 404 를 내는데 링크는 발행 여부를 안 봤다.
 *   링크를 그리는 공용 부품(LinkList·Chips·Faq)과 홈 카드가 이 함수로 거른다. 발행일이 지나면 ISR 재생성 때 저절로 나타난다.
 */
export function isLivePath(href: string): boolean {
  if (!href.startsWith('/')) return true;
  const path = href.split('#')[0].split('?')[0].replace(/\/+$/, '') || '/';
  const d = byPath.get(path);
  return d ? isDocPublished(d) : isKeptHref(path); // 카탈로그 밖 = 지운 주소면 false (2026-10-08)
}
export const docsOfKind = (...kinds: DocKind[]) => publishedDocs().filter((d) => kinds.includes(d.kind));

/** 최신 글 — 발행일 내림차순, 같은 날이면 경로 해시. 홈·RSS 가 쓴다. */
export function latestDocs(n: number, kinds?: DocKind[]) {
  return publishedDocs()
    .filter((d) => d.kind !== 'home' && d.kind !== 'page' && (!kinds || kinds.includes(d.kind)))
    .sort((a, b) => (a.publishAt === b.publishAt ? stableHash(a.path) - stableHash(b.path) : a.publishAt < b.publishAt ? 1 : -1))
    .slice(0, n);
}

/** 관련 글 — 같은 분류 우선, 종류는 섞어서. */
export function relatedDocs(doc: Doc, n = 6) {
  const pool = publishedDocs().filter((d) => d.path !== doc.path && d.kind !== 'home' && d.kind !== 'page' && d.kind !== 'area' && d.kind !== 'area-treatment');
  const same = pool.filter((d) => d.category === doc.category);
  const others = pool.filter((d) => d.category !== doc.category && doc.keywords.some((k) => d.keywords.includes(k)));
  const seen = new Set<string>();
  return [...same, ...others].filter((d) => (seen.has(d.path) ? false : (seen.add(d.path), true))).slice(0, n);
}

export const TOTAL_DOCS = DOCS.length;
