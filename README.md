# craftworks-site

크래프트웍스(CRAFT Works) 웹사이트. 정적 HTML이며 빌드 과정이 없다. Cloudflare Pages 프로젝트 `craftworks` 하나가 저장소 루트를 배포하고, `_worker.js`가 접속한 도메인에 따라 폴더를 골라 보여 준다.

| 폴더 | 도메인 | 내용 |
|---|---|---|
| `company/` | craftworks.kr (www는 craftworks.kr로 이동) | 회사 소개 (`/`, `/en/`), app-ads.txt |
| `rhythmcast/` | rhythmcast.craftworks.kr | 리듬예보 안내, `/privacy/` `/privacy/en/` `/terms/` `/terms/en/`, app-ads.txt |

새 앱을 추가할 때: 폴더를 만들고, `_worker.js`의 `APPS`에 폴더 이름을 넣고, Pages 프로젝트의 Custom domains에 `<앱>.craftworks.kr`을 추가한다.

joonofgod.github.io 의 기존 방침·약관 페이지는 스토어에 연결돼 있으므로 지우지 않는다. 방침을 바꿀 때는 두 곳을 같이 고친다.
