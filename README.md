# hwaranlee.github.io

GitHub Pages가 자동으로 만드는 한 페이지 홈페이지입니다. 플러그인과 별도 배포 스크립트가 없습니다.

## 어디를 고치나요

| 고칠 내용 | 파일 |
|---|---|
| 논문 | 구글 시트 `Homepage Publications` |
| 소개글, 직함, 링크, Short bio | `index.html` |
| News | `_data/news.yml` |
| Teaching | `_data/teaching.yml` |
| Service | `_data/service.yml` |
| 논문별 태그 | 구글 시트의 `topics` 열 (새 이름을 적으면 새 태그가 됩니다) |
| 태그의 색과 순서, 소개글의 연구 주제 | `_data/topics.yml` |
| 공저자 홈페이지 | `_data/people.yml` |
| 논문 종류 메뉴의 이름과 순서 | `assets/main.js`의 `TYPES` |
| 색, 글씨 크기 | `assets/style.css` (색은 맨 위, Publications 글씨는 맨 아래) |
| 구글 시트 ID, CV 파일, 보이는 News 개수, 먼저 보이는 논문 연수 | `_config.yml` |
| 사진 | `assets/img/profile.jpg` |

## 알아둘 점

- 구글 시트는 `링크가 있는 모든 사용자: 뷰어`로 공유해야 합니다.
- 시트를 읽지 못하면 `_data/publications.csv`가 대신 나옵니다. 가끔 시트를 CSV로 내려받아 바꿔 넣으세요.
- 배포: 저장소의 Settings > Pages에서 `Deploy from a branch`, `main`, `/ (root)`를 고릅니다.
- `publications/`와 `assets/pdf/`의 PDF는 예전 주소로 연결된 곳이 있으므로 옮기지 마세요.
