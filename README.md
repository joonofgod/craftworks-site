# craftworks-site

크래프트웍스(CRAFT Works) 웹사이트. 정적 HTML이며 빌드 과정이 없다. Cloudflare Pages 프로젝트 `craftworks` 하나가 저장소 루트를 배포하고, `_worker.js`가 접속한 도메인에 따라 폴더를 골라 보여 준다.

| 폴더 | 도메인 | 내용 |
|---|---|---|
| `company/` | craftworks.kr (www는 craftworks.kr로 이동) | 회사 소개 (`/`, `/en/`), app-ads.txt |
| `rhythmcast/` | rhythmcast.craftworks.kr | 리듬예보 안내, `/privacy/` `/privacy/en/` `/terms/` `/terms/en/`, app-ads.txt |
| `fablewith/` | fablewith.craftworks.kr | 페이블위드 안내, `/privacy/` `/terms/` `/delete-account/` |

`fablewith/`의 페이지는 직접 고치지 않는다. fablewith 저장소의 `app/assets/legal/`을 고치고 `python3 tool/site.py <이 저장소 폴더>`로 다시 만든다(앱과 웹의 글이 같아야 한다).

새 앱을 추가할 때: 폴더를 만들고, `_worker.js`의 `APPS`에 폴더 이름을 넣고, Pages 프로젝트의 Custom domains에 `<앱>.craftworks.kr`을 추가한다.

## 리듬예보 공유 딥링크 (2026-12-17~)

앱의 공유 문구에 `https://rhythmcast.craftworks.kr/open/<화면>` 링크가 들어간다(`condition`, `bio`, `fortune/rhythm|zodiac|animal`, 빈 값은 홈).

- 앱이 깔린 폰은 링크를 누르면 앱이 바로 열린다. 확인 파일 두 개는 정적 파일이 아니라 `_worker.js`가 JSON으로 돌려준다.
  - `/.well-known/assetlinks.json` (Android App Links): `RC_ANDROID_SHA256`에 테스트 키·업로드 키·Play 앱 서명 키 SHA-256
  - `/.well-known/apple-app-site-association` (iOS Universal Links): `BF552DR27K.com.rhythmforecast.app`, `/open` 아래만
- 앱이 없거나 앱 안 브라우저(카카오톡 등)라 앱이 안 열리면 `rhythmcast/open/index.html` 안내 페이지가 뜬다. 안드로이드는 intent 주소(앱 있으면 앱, 없으면 Play), 아이폰은 App Store로 한 번 자동 이동한다.
- 링크 미리보기 카드(og 태그)는 화면마다 다르다(2026-12-18): `_worker.js` 의 `OG_CARDS`(제목·설명)와 `rhythmcast/og/{home,condition,bio,fortune}.jpg`(1200×630). 그림을 바꾸면 `OG_VERSION` 을 올려 카톡 캐시를 새로 받게 한다. `/og/` 는 `/open/` 밖에 둬야 한다(`/open/*` 는 모두 안내 페이지로 응답).
- 서명 키가 바뀌거나 도메인을 바꾸면 rhythm-forecast 저장소(AndroidManifest.xml, Runner.entitlements, `AppConfig.linkHost`)도 같이 고친다.

## 검색엔진(2026-12-17~)

- 폴더마다 `robots.txt`, `sitemap.xml`이 있다. 페이지를 늘리면 사이트맵에도 넣는다.
- 2026-11-30에 craftworks.kr에 잠깐 있던 `/privacy/` `/privacy/en/` `/terms/` `/terms/en/`는 `_worker.js`의 `LEGACY_REDIRECTS`로 rhythmcast.craftworks.kr에 301 이동한다(Search Console 404 대응). 주소를 옮길 때는 여기에 예전 주소를 넣는다.

joonofgod.github.io 의 기존 방침·약관 페이지는 스토어에 연결돼 있으므로 지우지 않는다. 방침을 바꿀 때는 두 곳을 같이 고친다.

## 사업자 정보 (2026-12-14~)

모든 페이지는 이 정보로 통일한다. 바뀌면 `company/` 하단, `rhythmcast/index.html` 하단, 방침·약관(원본은 rhythm-forecast 저장소 `assets/data/legal.json`), fablewith 저장소의 `tool/site.py`를 같이 고친다.

- 상호: 크래프트웍스(CRAFT Works), 대표 이원준(Wonjoon Lee)
- 사업자등록번호: 258-09-03254
- 주소: 인천광역시 부평구 배곶로81번길 7, 101호 (21450)
- 전화: 010-8676-7357, 문의: support@craftworks.kr
