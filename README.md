# 교양국어 교재 비교

2020년 이후 나온 대학생 대상용 교양국어(대학 글쓰기·사고와 표현·말하기) 교재 30종을 서점 원문 목차로 분석하고, 최대 3권을 나란히 비교하는 정적 웹사이트입니다. 빌드 과정이 없는 순수 HTML·CSS·JavaScript라서 GitHub Pages에 그대로 올리면 됩니다.

## 파일 구조

```
index.html        페이지 뼈대
assets/style.css  디자인
assets/app.js     목록·상세 분석·비교 화면
data/books.json   교재 데이터 (여기만 고치면 내용이 바뀝니다)
data/excluded.json 조사했지만 제외한 교재와 이유
.nojekyll         GitHub Pages가 파일을 그대로 쓰게 하는 빈 파일
```

## GitHub Pages로 공개하기

1. GitHub에서 새 저장소를 만듭니다.
2. 이 폴더의 파일을 모두 올립니다 (`.nojekyll` 포함).
3. 저장소의 **Settings → Pages**에서 Source를 `Deploy from a branch`, 브랜치를 `main`, 폴더를 `/ (root)`로 정하고 저장합니다.
4. 잠시 뒤 `https://<아이디>.github.io/<저장소이름>/` 주소로 열립니다.

## 내 컴퓨터에서 미리 보기

`index.html`을 더블클릭해서 열면 브라우저 보안 때문에 `data/books.json`을 못 읽습니다. 폴더에서 아래 명령을 실행한 뒤 `http://localhost:8000`을 여세요.

```
python3 -m http.server 8000
```

## 교재 추가·수정

`data/books.json`에 항목을 추가하면 됩니다. 모르는 값은 `null`로 두면 화면에 ‘미확인’으로 나옵니다.

| 필드 | 설명 |
| --- | --- |
| `id` | 영문 고유 이름. 상세 페이지 주소(`#b-id`)가 됩니다 |
| `title`, `authors`, `school`, `publisher` | 제목, 저자, 대학·소속, 출판사 |
| `date`, `pages`, `price`, `isbn`, `kind` | 출간일(`YYYY-MM-DD`), 쪽수, 정가, ISBN, 종류 |
| `ai.level` | `whole`(책 전체), `chapter`(장), `section`(절), `title`(제목), `topic`(읽기 주제), `mention`(소개 언급), `none`, `hidden`(목차 비공개) |
| `ai.note` | AI 대응 설명 |
| `areas` | `read`, `speak`, `norms`, `cite`, `academic`, `practical`: `2` 다룸, `1` 일부, `0` 목차·소개에 없음, `null` 판정 불가. 목차가 비공개면 `areas`를 `null`로, `tocHidden`을 `true`로 |
| `market` | 서점별 판매·리뷰 지표와 기준일(`asof`). `yes24`: `index` 판매지수, `reviews`·`reviewRating` 회원리뷰, `oneline`·`onelineRating` 한줄평. `aladin`: `point` 세일즈포인트, `short`·`shortRating` 100자평, `reviews` 리뷰. `kyobo`: `reviews`·`rating` Klover 리뷰. 각 `url`은 리뷰 페이지 |
| `reviewSummary` | 리뷰 본문을 읽고 의역한 요지 (있는 책만) |
| `dateNote` | 서점마다 출간일이 다를 때의 메모 |
| `areaNotes` | 영역별 근거 한 줄 |
| `summary`, `toc` | 요약, 목차(배열) |
| `fit`, `watch`, `prev` | 맞는 수업, 살펴볼 점, 판 이력 |
| `sources` | `{ "label": ..., "url": ... }` 배열 |

## 자료 기준

출판사·서점 소개, 대학 기관 저장소, 언론 기사, 학술 논문 같은 공개 자료를 2026년 12월 19일에 확인했습니다. 확인하지 못한 값은 추측으로 채우지 않았습니다. 채택 전에는 실물을 확인하세요.
