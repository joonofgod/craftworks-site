/**
 * @description
 * <pre>
 * Cloudflare Pages 프로젝트 하나로 여러 도메인을 서비스하는 라우팅 워커.
 *   - craftworks.kr / *.pages.dev        -> company/ 폴더
 *   - www.craftworks.kr                  -> craftworks.kr 로 301 이동
 *   - <app>.craftworks.kr                -> <app>/ 폴더 (예: rhythmcast, fablewith)
 * 그 밖에
 *   - 리듬예보 공유 딥링크(2026-12-17): 앱 연결 확인 파일 2개를 JSON 으로 돌려주고,
 *     /open, /open/... 주소는 모두 rhythmcast/open/index.html(스토어 안내 페이지)을 보여 준다.
 *   - 예전 주소(옮겨 간 방침·약관 페이지)는 새 주소로 301 이동해 검색엔진 404를 없앤다.
 *   - 없는 주소는 company/404.html 본문을 404 상태로 돌려준다.
 * </pre>
 * @Method : fetch
 * @author : leewonjoon <support@craftworks.kr>
 * @date : 2026.12.17
 * @param request 들어온 요청
 * @param env     Pages 바인딩 (env.ASSETS 로 정적 파일을 읽는다)
 * @return 정적 파일 응답, 이동(301) 응답, 또는 404 응답
 **/

// 1. 하위 도메인으로 서비스하는 앱 폴더 목록 (폴더 이름 = 하위 도메인 이름)
const APPS = new Set(["rhythmcast", "fablewith"]);

// 2. craftworks.kr 에 잠깐(2026-11-30) 있다가 rhythmcast.craftworks.kr 로 옮긴 페이지들.
//    Google 이 예전 주소를 기억하고 404 로 보고하므로 새 주소로 영구 이동(301)시킨다.
//    키는 끝 슬래시를 뗀 경로, 값은 새 주소.
const LEGACY_REDIRECTS = new Map([
  ["/privacy", "https://rhythmcast.craftworks.kr/privacy/"],
  ["/privacy/index.html", "https://rhythmcast.craftworks.kr/privacy/"],
  ["/privacy/en", "https://rhythmcast.craftworks.kr/privacy/en/"],
  ["/privacy/en/index.html", "https://rhythmcast.craftworks.kr/privacy/en/"],
  ["/terms", "https://rhythmcast.craftworks.kr/terms/"],
  ["/terms/index.html", "https://rhythmcast.craftworks.kr/terms/"],
  ["/terms/en", "https://rhythmcast.craftworks.kr/terms/en/"],
  ["/terms/en/index.html", "https://rhythmcast.craftworks.kr/terms/en/"],
  // 2-1. 앱 이름 폴더로 들어온 주소 (예: craftworks.kr/rhythmcast/) 는 앱 도메인 첫 화면으로
  ["/rhythmcast", "https://rhythmcast.craftworks.kr/"],
  ["/fablewith", "https://fablewith.craftworks.kr/"],
]);

// 2-2. 리듬예보 공유 딥링크 (2026-12-17 JOON 요청)
//      앱의 공유 문구에 https://rhythmcast.craftworks.kr/open/<화면> 링크가 들어간다.
//      앱이 깔린 폰은 아래 두 파일로 "이 도메인의 /open 주소는 리듬예보 앱이 연다"를 확인하고 앱을 바로 연다.
//      정적 파일 대신 워커에서 돌려주는 까닭: 확장자 없는 apple-app-site-association 도 반드시
//      Content-Type: application/json 으로, 이동(redirect) 없이 200 으로 내보내야 하기 때문.
//      2-2-1. 앱 정보
const RC_PACKAGE = "com.rhythmforecast.app";
const RC_APPLE_APP_ID = "BF552DR27K.com.rhythmforecast.app"; // Apple Team ID + 번들 ID

//      2-2-2. Android 앱 서명 인증서 SHA-256 (설치된 앱의 서명이 이 중 하나와 같아야 App Links 가 확인됨)
//             - 테스트 키: 저장소 rhythm-forecast 의 android/app/testing-signing.p12 (테스트 APK, latest-build)
//             - 업로드 키·Play 앱 서명 키: 스토어 빌드용 (Play 에서 받은 앱은 Play 앱 서명 키로 서명됨)
const RC_ANDROID_SHA256 = [
  // 테스트 키 (testing-signing.p12, alias testing)
  "5B:37:03:38:DB:E4:BC:33:E5:3C:E7:64:EA:06:00:95:A5:67:3F:88:C4:0B:FB:CE:91:5B:80:F8:55:F2:13:9B",
  // Play 앱 서명 키 (Play 스토어에서 받은 앱. 2026-12-17 Play 생성 APK 버전 코드 30에서 apksigner 로 확인)
  "66:78:F2:A8:E7:71:E9:4B:86:CB:30:64:2C:40:3F:0A:70:30:57:EF:E5:57:D7:00:93:32:AC:25:04:84:5E:43",
  // 업로드 키 (맥 JOON-2 ~/rhythm-forecast-keys/upload-keystore.jks, alias upload. 직접 설치한 스토어 빌드용)
  "81:38:63:78:E9:00:46:E8:8F:E5:0B:5C:C1:E8:42:11:5C:09:3D:71:52:EC:95:04:3B:C4:29:3B:44:03:F2:11",
];

//      2-2-3. Android: /.well-known/assetlinks.json
const RC_ASSETLINKS = [
  {
    relation: ["delegate_permission/common.handle_all_urls"],
    target: { namespace: "android_app", package_name: RC_PACKAGE, sha256_cert_fingerprints: RC_ANDROID_SHA256 },
  },
];

//      2-2-4. iOS: /.well-known/apple-app-site-association
//             components 는 iOS 13+, appID/paths 는 그보다 오래된 iOS 용 (둘 다 /open 아래만)
const RC_AASA = {
  applinks: {
    apps: [],
    details: [
      {
        appIDs: [RC_APPLE_APP_ID],
        components: [{ "/": "/open" }, { "/": "/open/*" }],
        appID: RC_APPLE_APP_ID,
        paths: ["/open", "/open/*"],
      },
    ],
  },
};

/**
 * @description
 * <pre>
 * 객체를 JSON 응답(200, application/json)으로 만든다. 캐시는 1시간.
 * </pre>
 * @Method : json
 * @author : leewonjoon <support@craftworks.kr>
 * @date : 2026.12.17
 * @param body 보낼 객체
 * @return JSON 응답
 **/
function json(body) {
  return new Response(JSON.stringify(body, null, 2), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" },
  });
}

/**
 * @description
 * <pre>
 * 공유 딥링크(/open/<화면>) 링크 미리보기 카드 문구와 그림 (2026-12-18 JOON 요청).
 * 카카오톡·메시지에 링크를 붙여 넣으면 이 페이지의 og 태그로 미리보기 카드를 만든다.
 * 화면마다 다른 카드가 뜨도록 경로 첫 칸(condition / bio / fortune)으로 고른다. 그 밖은 home.
 * 그림은 rhythmcast/og/*.jpg (1200×630, 카톡 가로 카드에 잘리지 않는 비율).
 * 그림 주소 끝의 ?v= 값은 카톡 미리보기 저장(캐시)을 새로 받게 하려고 붙인다. 그림을 바꾸면 값을 올린다.
 * </pre>
 * @Method : OG_CARDS
 * @author : leewonjoon (CRAFT Works 문의 메일)
 * @date : 2026.12.18
 **/
const OG_VERSION = "2";
const OG_CARDS = {
  home: {
    title: "친구가 리듬예보를 보냈어요",
    desc: "오늘 내 몸의 날씨, 카메라로 30초. 컨디션 · 바이오 예보 · 운세, 회원가입 없이 무료.",
  },
  condition: {
    title: "친구가 오늘의 컨디션을 보냈어요",
    desc: "내 컨디션은 맑음일까, 흐림일까? 얼굴만 비추면 30초, 회원가입 없이 무료.",
  },
  bio: {
    title: "친구가 바이오 예보를 보냈어요",
    desc: "이번 주 내 리듬 예보는? 신체 · 감성 · 지성 리듬을 날씨처럼 알려 드려요.",
  },
  fortune: {
    title: "친구가 오늘의 운세를 보냈어요",
    desc: "오늘 나의 운세, 같이 볼래요? 리듬 · 별자리 · 띠로 보는 오늘의 운세.",
  },
};

/**
 * @description
 * <pre>
 * /open 안내 페이지 HTML 의 제목·og 태그를 경로에 맞는 카드로 바꿔 준다.
 * </pre>
 * @Method : withOgCard
 * @author : leewonjoon (CRAFT Works 문의 메일)
 * @date : 2026.12.18
 * @param res 안내 페이지 응답
 * @param url 요청 주소 (/open/<화면>/...)
 * @return og 태그를 바꾼 응답
 **/
function withOgCard(res, url) {
  // 1. 경로 첫 칸으로 카드 고르기 (/open/fortune/zodiac → fortune, 모르는 값·빈 값 → home)
  const first = url.pathname.replace(/^\/open\/?/, "").split("/")[0];
  const key = Object.prototype.hasOwnProperty.call(OG_CARDS, first) ? first : "home";
  const card = OG_CARDS[key];
  const image = "https://" + url.hostname + "/og/" + key + ".jpg?v=" + OG_VERSION;
  const pageUrl = "https://" + url.hostname + url.pathname;

  // 2. 바꿀 태그: <title>, og:title, og:description, og:image, og:url (description 은 검색용 설명도 함께)
  const setContent = (value) => ({ element(el) { el.setAttribute("content", value); } });
  return new HTMLRewriter()
    .on("title", { element(el) { el.setInnerContent(card.title + " - 리듬예보"); } })
    .on('meta[property="og:title"]', setContent(card.title))
    .on('meta[property="og:description"]', setContent(card.desc))
    .on('meta[name="description"]', setContent(card.desc))
    .on('meta[property="og:image"]', setContent(image))
    .on('meta[property="og:url"]', setContent(pageUrl))
    .transform(res);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    // 3. www 는 맨 도메인으로 이동
    if (host === "www.craftworks.kr") {
      url.hostname = "craftworks.kr";
      return Response.redirect(url.toString(), 301);
    }

    // 4. 접속한 도메인으로 보여 줄 폴더를 고른다
    const sub = host.endsWith(".craftworks.kr") ? host.slice(0, -".craftworks.kr".length) : "";
    const folder = APPS.has(sub) ? sub : "company";
    const prefix = "/" + folder;

    // 4-1. 리듬예보 도메인: 공유 딥링크 확인 파일과 /open 안내 페이지
    if (folder === "rhythmcast") {
      // 4-1-1. 앱 연결 확인 파일 (끝 슬래시 없는 정확한 주소만)
      if (url.pathname === "/.well-known/assetlinks.json") return json(RC_ASSETLINKS);
      if (url.pathname === "/.well-known/apple-app-site-association" || url.pathname === "/apple-app-site-association") {
        return json(RC_AASA);
      }
      // 4-1-2. /open, /open/<화면>/... 은 모두 같은 안내 페이지 (화면 경로는 페이지 스크립트가 주소에서 읽음)
      if (url.pathname === "/open" || url.pathname.startsWith("/open/")) {
        const page = await env.ASSETS.fetch(new Request(new URL("/rhythmcast/open/", url), request));
        const h = new Headers(page.headers);
        h.set("Content-Type", "text/html; charset=utf-8");
        // 4-1-3. 링크 미리보기 카드(og 태그)를 화면별로 바꿔서 돌려줌 (2026-12-18)
        return withOgCard(new Response(page.body, { status: page.status, headers: h }), url);
      }
    }

    // 5. 회사 도메인에서만 예전 주소를 새 주소로 이동시킨다
    if (folder === "company") {
      // 5-1. 끝 슬래시를 떼서 /privacy 와 /privacy/ 를 같은 키로 맞춘다
      const key = url.pathname.replace(/\/+$/, "") || "/";
      const target = LEGACY_REDIRECTS.get(key);
      if (target) return Response.redirect(target, 301);
    }

    // 6. 고른 폴더 아래의 정적 파일을 읽는다
    const assetUrl = new URL(url);
    assetUrl.pathname = prefix + url.pathname;
    let res = await env.ASSETS.fetch(new Request(assetUrl, request));

    // 7. Pages 가 돌려준 이동 주소에서 폴더 접두어를 뺀다 (예: /company/en -> /en/)
    const loc = res.headers.get("Location");
    if (loc) {
      const l = new URL(loc, assetUrl);
      if (l.pathname.startsWith(prefix + "/") || l.pathname === prefix) {
        l.pathname = l.pathname.slice(prefix.length) || "/";
        l.hostname = url.hostname;
        const h = new Headers(res.headers);
        h.set("Location", l.pathname + l.search);
        res = new Response(res.body, { status: res.status, headers: h });
      }
    }

    // 8. 없는 주소: 404 안내 페이지 본문을 404 상태로 돌려준다.
    //    8-1. Pages 는 "/x.html" 요청을 "/x" 로 이동(308)시키므로 확장자 없이 읽어야
    //         빈 본문이 아닌 실제 404.html 내용을 받는다.
    if (res.status === 404) {
      const nf = await env.ASSETS.fetch(new Request(new URL("/company/404", url), request));
      const h = new Headers(nf.headers);
      h.set("Content-Type", "text/html; charset=utf-8");
      return new Response(nf.body, { status: 404, headers: h });
    }
    return res;
  },
};
