# craftworks-site

크래프트웍스(CRAFT Works) 웹사이트. 정적 HTML이며 빌드 과정이 없다. Cloudflare Pages 프로젝트 `craftworks` 하나가 저장소 루트를 배포하고, `_worker.js`가 접속한 도메인에 따라 폴더를 골라 보여 준다.

| 폴더 | 도메인 | 내용 |
|---|---|---|
| `company/` | craftworks.kr (www는 craftworks.kr로 이동) | 회사 소개 (`/`, `/en/`), app-ads.txt |
| `rhythmcast/` | rhythmcast.craftworks.kr | 리듬예보 안내, `/privacy/` `/privacy/en/` `/terms/` `/terms/en/`, app-ads.txt |

새 앱을 추가할 때: 폴더를 만들고, `_worker.js`의 `APPS`에 폴더 이름을 넣고, Pages 프로젝트의 Custom domains에 `<앱>.craftworks.kr`을 추가한다.

## 검색엔진(2026-12-17~)

- 폴더마다 `robots.txt`, `sitemap.xml`이 있다. 페이지를 늘리면 사이트맵에도 넣는다.
- 2026-11-30에 craftworks.kr에 잠깐 있던 `/privacy/` `/privacy/en/` `/terms/` `/terms/en/`는 `_worker.js`의 `LEGACY_REDIRECTS`로 rhythmcast.craftworks.kr에 301 이동한다(Search Console 404 대응). 주소를 옮길 때는 여기에 예전 주소를 넣는다.

joonofgod.github.io 의 기존 방침·약관 페이지는 스토어에 연결돼 있으므로 지우지 않는다. 방침을 바꿀 때는 두 곳을 같이 고친다.

## 사업자 정보 (2026-12-14~)

모든 페이지는 이 정보로 통일한다. 바뀌면 `company/` 하단, `rhythmcast/index.html` 하단, 방침·약관(원본은 rhythm-forecast 저장소 `assets/data/legal.json`)을 같이 고친다.

- 상호: 크래프트웍스(CRAFT Works), 대표 이원준(Wonjoon Lee)
- 사업자등록번호: 258-09-03254
- 주소: 인천광역시 부평구 배곶로81번길 7, 101호 (21450)
- 전화: 010-8676-7357, 문의: support@craftworks.kr
