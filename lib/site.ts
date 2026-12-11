/**
 * 사이트 전역 설정 — 주소·제목 규칙·발행 일정.
 *
 * ★ SITE_URL 은 반드시 서치어드바이저에 등록한 주소와 **글자 하나까지** 같아야 한다.
 *   RSS 의 <channel><link> 가 등록 주소와 다르면 네이버가 RSS 제출 자체를 거부한다
 *   (www 유무·http/https 까지 본다). 여기 한 곳에서만 읽고, 화면 어디에도 주소를 직접 적지 않는다.
 */
import { CLINIC } from './clinic';

/*
 * 기본값 = 실제 도메인 (2026-09-10). 예전 기본값은 `circle-dental-seo.vercel.app` 이었는데
 * **앞뒤가 바뀐 오타라 열리지도 않는 주소였다**(실제는 seo-circle-dental). 환경변수가 덮고 있어
 * 겉으로는 멀쩡했지만, 환경변수가 빠지는 순간 canonical·sitemap·RSS·robots 가 통째로
 * 죽은 주소를 가리킨다. 기본값은 '없어도 맞는 값' 이어야 한다.
 */
export const SITE_URL = (process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'https://circle-dental.shop').replace(/\/+$/, '');

/** 본원 홈페이지 — 구조화 데이터에서 같은 병원임을 잇는 sameAs 로 쓴다. */
export const MAIN_SITE_URL = CLINIC.url;

export const SITE_NAME = CLINIC.name;
export const SITE_SHORT = CLINIC.shortName;

/** 홈 <title> — 실측한 상위 노출 사이트들의 '지역+업종 | 지역+업종 | 역+업종' 3중 구조. */
/* 2026-09-22 오너: 메인 검색어는 '화정 치과'·'화정역 치과' 둘 — 사이트 제목 맨 앞에 둔다(웹사이트 결과의 제목 줄 = 이 값) */
/* 2026-10-27 오너 GO: '화정치과' 1위 → 통합 밖(10-27 09시). 서치어드바이저 URL 검사 '40자 이내로' 경고 + 공식 가이드(메인 제목=상호명, 과도한 길이·반복 키워드 불이익)
 * → 화정 치과·화정역 치과만 남기고 3호선·화목 야간진료 뺌(43자 → 25자). ★ 잦은 제목 변경도 불이익 — 최소 7일(11-03)은 다시 바꾸지 말 것 */
/* 2026-10-30 오너 GO: 병원 이름을 맨 앞으로 — 1위 화정서울치과의원처럼 '상호명 먼저'(공식 가이드 '메인 제목=상호명'). 낱말은 그대로, 순서만.
 * 본원(circle-dental.co.kr)의 '동그라미치과의원 | 고양시 덕양구 화정동 치과'와 겹치지 않게 꼬리는 화정 치과·화정역 치과. ★ 다음 변경은 11-06 뒤 */
/* 2026-11-03 오너 "shop 제목은 화정치과 … 그 부산치과 1위처럼" — 부산치과(16,320) 1위 busandental.co.kr 제목이 '부산 치과' 한 마디. 검색어 하나만.
 * ★ 10-30 판('동그라미치과의원 | 화정 치과 · 화정역 치과')에서 4일 만의 변경 — 주석의 '11-06 뒤' 를 오너가 알고 앞당김. */
export const HOME_TITLE = '화정치과';
/**
 * 검색 결과 '사이트 이름' 줄(도메인 위) — og:site_name · WebSite name 에만 쓴다 (2026-11-03 오너 "도메인 위에 제목은 ○○치과 • 동그라미치과 이런식으로").
 *   부산치과 1위 사이트 이름 줄 = '부산치과 • 서울뿌리튼튼치과' 와 같은 꼴. 제목 꼬리·RSS·applicationName 은 SITE_NAME 그대로.
 * ⚠️ store = '덕양구치과 | 동그라미치과', co.kr = '덕양구 화정 동그라미치과의원' — 세 도메인 이름이 같은 글자가 되지 않게.
 */
export const SEARCH_SITE_NAME = '화정치과 | 동그라미치과'; // 2026-12-11 '•' → '|' (오너 "healthguidebook 방식" — 그쪽 '광화문치과 | 광화문선치과', 이름 줄엔 '|' 앞만)
/** 검색어 그대로의 사이트 별칭 — WebSite.alternateName, og:site_name 보조 */
export const SITE_ALIASES = ['화정 치과', '화정역 치과', '화정치과', '화정역치과'] as const;
/*
 * 검색 유입을 본 홈페이지로 보내던 장치(components/SearchRedirect.tsx, 2026-09-22)는 2026-09-28 에 뺐다 (오너 지시).
 * 네이버 공식 스팸 정책(searchadvisor.naver.com/guide/content-abusing)이 '레퍼러 기준으로 다른 화면'을 클로킹으로,
 * '리다이렉트로 검색 자질 전달'을 백링크 악용으로 적어 두었다 — 걸리면 이 사이트와 본 홈페이지가 함께 불이익이다.
 * ★ 되살리지 말 것. 본 홈페이지로 가는 길은 화면에 보이는 링크·버튼(누구에게나 같은 것)으로만 낸다.
 */
/** 내부 문서 제목 뒤에 붙는 꼬리. 검색 결과 한 줄에 지역·병원이 함께 잡히게 한다. */
/* 2026-10-27: '화정치과 동그라미치과의원' → '동그라미치과의원' — 글 제목 100곳에 '화정치과'가 두 번 들어가던 것(공식 스팸 정책 '키워드 반복·남용 — 실제 명칭 대신 검색량 많은 키워드로 치환') */
export const KEY_SUFFIX = '동그라미치과의원';
export const KEY_SUFFIX_SHORT = '동그라미치과의원';

/** 사이트를 처음 공개한 날 = 핵심 문서의 발행일. */
export const LAUNCH_DATE = '2026-09-08';
/** 예약 발행 — 첫날 한 번에 내보내는 글 수, 그 뒤 하루에 내보내는 글 수. */
export const PUBLISH_FIRST_BATCH = Number(process.env.PUBLISH_FIRST_BATCH ?? 80);
export const PUBLISH_PER_DAY = Number(process.env.PUBLISH_PER_DAY ?? 6);

/**
 * IndexNow 키 — 네이버 서치어드바이저가 공식 지원하는 즉시 수집 프로토콜.
 * 같은 값이 public/{KEY}.txt 로 서빙돼야 한다(scripts/indexnow.mjs 가 검사한다).
 */
export const INDEXNOW_KEY = process.env.INDEXNOW_KEY ?? 'c1d2e0a7f3b94e6c8a5d1f0b7e2c9a4d';

/**
 * 네이버 서치어드바이저 소유확인 값 (2026-09-10 등록).
 * ★ 이 태그를 빼면 소유확인이 풀리고 사이트맵·RSS 제출까지 함께 무효가 된다. 지우지 말 것.
 * ★ 비밀이 아니다 — 어차피 모든 페이지의 HTML 에 그대로 노출되는 값이라 코드에 둔다.
 *   환경변수로만 두면 그 변수가 지워지는 순간 조용히 소유확인이 풀린다.
 */
export const NAVER_SITE_VERIFICATION = process.env.NAVER_SITE_VERIFICATION ?? 'dd1337fcfdf147a54b15e3fc8198611c2e5c635f';
/**
 * 구글 서치콘솔 소유확인 (2026-09-14) — **메타 태그가 아니라 파일 방식**으로 했다.
 * ★ `public/google597cd610e0e68c4b.html` 이 그 증거다. 지우면 소유확인이 풀리고
 *   사이트맵 제출·색인 요청까지 함께 무효가 된다. public 정리할 때 지우지 말 것.
 *   (도메인 속성 DNS TXT 는 이 도메인 DNS 가 카페24에 있어 코드로 못 해 택하지 않았다.)
 * 아래 값은 나중에 메타 태그 방식으로 바꿀 때를 위해 배선만 남겨 둔 것이다 — 지금은 비어 있다.
 */
export const GOOGLE_SITE_VERIFICATION = process.env.GOOGLE_SITE_VERIFICATION ?? '';
/** 네이버 애널리틱스 '동그라미SEO' 발급 ID — 오너 요청 2026-10-19 */
export const NAVER_ANALYTICS_ID = process.env.NAVER_ANALYTICS_ID || '12971c722d8ac20';

// ★ 홈은 끝에 '/' 를 붙인다(https://circle-dental.shop/) — 2026-10-02: 네이버에서 홈에 카드 줄이 붙은 홈 6곳은 모두 canonical 이 '…/' 꼴,
//   우리 두 홈(shop·store)만 '/' 가 없었다. 네이버가 읽는 주소(…/)와 선언한 주소(…)가 달라 홈이 사본처럼 보였을 수 있다(하위 쪽은 원래 같음).
export const abs = (path: string) => `${SITE_URL}${path}`;

/** 가장 가까운 지하철역 — 좌표는 OSM Nominatim 실측(2026-09-08). */
export const STATION = {
  name: '화정역',
  line: '지하철 3호선',
  lat: 37.635681,
  lng: 126.8310287,
} as const;

export const CLINIC_GEO = { lat: 37.6331145, lng: 126.8326594 } as const;

/** 두 좌표 사이 직선거리(m). 도보 시간은 사람마다 달라 적지 않고, 계산된 거리만 적는다. */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

export const STATION_DISTANCE_M = Math.round(distanceM(CLINIC_GEO, STATION) / 10) * 10;

export function fmtDistance(m: number) {
  return m < 1000 ? `약 ${m}m` : `약 ${(m / 1000).toFixed(1)}km`;
}

/** 3호선 역 순서(북→남). 정거장 수를 계산하는 근거. */
export const LINE3 = ['구파발', '지축', '삼송', '원흥', '원당', '화정', '대곡', '백석', '마두', '정발산', '주엽', '대화'] as const;
export type Line3Station = (typeof LINE3)[number];
export function stopsToHwajeong(station: Line3Station) {
  return Math.abs(LINE3.indexOf(station) - LINE3.indexOf('화정'));
}
