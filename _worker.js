/**
 * @description
 * <pre>
 * Cloudflare Pages 프로젝트 하나로 여러 도메인을 서비스하는 라우팅 워커.
 *   - craftworks.kr / *.pages.dev        -> company/ 폴더
 *   - www.craftworks.kr                  -> craftworks.kr 로 301 이동
 *   - <app>.craftworks.kr                -> <app>/ 폴더 (예: rhythmcast)
 * 그 밖에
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
const APPS = new Set(["rhythmcast"]);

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
]);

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
