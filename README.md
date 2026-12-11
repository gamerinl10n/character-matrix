# Character Matrix

**한국어** · [English](README.en.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

**게임 번역가를 위한 캐릭터 호칭표**  
An offline dialogue address matrix for game localization.

[**실행 파일 받기**](./%ED%98%B8%EC%B9%AD%ED%91%9C.html) · [시트 예시 열기](https://gamerinl10n.github.io/character-matrix/feishu.html) · [버그 및 기능 제안](https://github.com/gamerinl10n/character-matrix/issues)

## 같은 두 캐릭터도 서로 다르게 부릅니다

예시 프로젝트에서 리아는 하루를 **하루야**, 하루는 리아를 **대장님**이라고 부릅니다. 행은 화자, 열은 청자입니다. 탐사대처럼 여러 명을 묶은 집단도 청자로 등록할 수 있습니다.

| 화자 ↓ / 청자 → | 리아 | 하루 | 탐사대 |
| --- | --- | --- | --- |
| 리아 | — | 하루야 · 반말 | 여러분 · 존댓말 |
| 하루 | 대장님 · 존댓말 | — | 다들 · 반말 |

## 호칭 입력하기

1. [호칭표.html](./%ED%98%B8%EC%B9%AD%ED%91%9C.html)을 열고 GitHub의 **Download raw file** 버튼으로 받은 뒤 브라우저에서 엽니다.
2. **새 프로젝트**를 누른 뒤 **호칭 입력**에서 화자와 청자를 입력합니다. 등록된 이름은 자동완성에 표시되고 처음 쓰는 이름은 등장인물에 추가됩니다. 집단은 등장인물 패널에서 유형을 지정할 수 있습니다.
3. 엑셀이나 구글 시트에서 아래 순서로 여러 행을 복사해 붙여넣으면 매트릭스가 갱신됩니다. 뒤쪽 열은 생략할 수 있고, 상태를 비우면 **검토 중**으로 저장됩니다.

| 화자 | 청자 | 원문 호칭 | 번역 호칭 | 말투 | 비고 | 상태 |
| --- | --- | --- | --- | --- | --- | --- |
| 리아 | 하루 | 小春 | 하루야 | 반말 | 둘만 있을 때 | 검토 중 |
| 리아 | 하루 | 春队员 | 하루 대원 | 존댓말 | 공식 브리핑 | 검토 중 |

같은 관계에 여러 기록이 있으면 매트릭스에 **복수 기록**이 표시됩니다. 칸을 눌러 기록마다 장면과 말투를 확인하고, 둘 다 유지하거나 개별 기록을 수정·삭제할 수 있습니다. **입력 목록**에서도 각 기록을 열 수 있습니다.

**표 복사** 또는 **CSV**로 매트릭스나 상세 목록을 내보낼 수 있습니다. 작업은 이 브라우저에 자동 저장됩니다. 다른 기기나 팀원에게 편집 가능한 프로젝트를 넘기려면 **백업 저장**으로 JSON을 받고 **백업 열기**로 불러오세요.

## English quick start

[Read the full English quick start](README.en.md).

Download [the standalone HTML file](./%ED%98%B8%EC%B9%AD%ED%91%9C.html) using GitHub’s **Download raw file** button, then open it in your browser. The interface is in Korean. Enter one dialogue record or paste rows from a spreadsheet. The matrix updates immediately and preserves multiple records per speaker–listener pair. Export the matrix or detailed list as CSV, copy it to a spreadsheet, or back up the editable project as JSON.

## 소스

저장소를 내려받고 `index.html`을 열면 실행됩니다. 편집 화면은 [app.js](./app.js), 프로젝트 데이터와 내보내기 규칙은 [model.js](./model.js), 화면 스타일은 [style.css](./style.css)에 있습니다.


## Feishu와 Google Sheets 뷰어

[시트 호칭표 뷰어](https://gamerinl10n.github.io/character-matrix/feishu.html)의 **호칭표 예시**에서 변환 진행과 읽기 전용 매트릭스를 체험할 수 있습니다. 실제 비공개 문서 열람은 승인된 서버에 연결해야 합니다.

시트 첫 행의 필수 열은 **화자**, **청자**, **원문 호칭**, **번역 호칭**입니다. **말투**, **비고**, **상태**는 선택입니다. 상태는 `검토 중`, `확정`, `해당 없음`을 사용합니다. 호칭 수정은 해당 스프레드시트 원본에서 하고 뷰어에서 새로고침합니다.

### 사내 연동 인터페이스

`feishu.html`의 `feishu-sheet-api` 메타 항목에 같은 출처의 읽기 엔드포인트 경로를 설정합니다. 기본값은 빈 문자열이며, 이때 뷰어는 링크를 전송하지 않습니다.

- 요청은 `POST` JSON `{ "url": "https://example.feishu.cn/sheets/..." }`입니다. `?sheet=` 탭 식별자는 유지됩니다.
- 성공 응답은 JSON `{ "title": "...", "rows": [["화자", "청자", "원문 호칭", "번역 호칭"], ...] }`입니다. 셀은 일반 값으로 반환하고, 응답은 캐싱하지 않도록 설정합니다.
- 세션이 없으면 `401`을 반환합니다. 뷰어는 같은 서버의 `/auth/feishu` 로그인 링크를 표시합니다. 문서 읽기 권한이 없으면 `403`을 반환합니다.
- 읽기 서버와 로그인은 배포 환경에서 별도로 구현해야 합니다. 서버에서 링크와 탭 ID를 다시 검증하고, 로그인한 사용자의 Feishu 읽기 권한으로 공식 Sheets API에 요청합니다. 시크릿과 접근 토큰은 서버에서 관리합니다.

### Google Sheets 연결

같은 입력칸에 Google Sheets 공유 링크를 붙여넣을 수 있습니다. 일반 `docs.google.com/spreadsheets/d/…/edit` 링크를 지원하며, 쿼리 또는 해시의 `gid`로 탭을 지정할 수 있습니다. Feishu와 같은 머리글 형식을 사용합니다.

같은 출처의 Google Sheets 읽기 엔드포인트를 `google-sheet-api` 메타 항목에 설정합니다. 요청과 응답 형식은 위 계약과 동일하며, `401`일 때 로그인 링크는 `/auth/google`입니다. 읽기 서버는 URL과 탭 ID를 다시 검증하고 사용자의 Google Sheets 읽기 권한으로 요청합니다. 공개 데모는 두 설정을 모두 비워 둡니다.

### 관계 DB 형식

첫 행에 화자·청자·말투와 관계 DB 메타데이터 열이 있으면 관계 목록을 자동 인식합니다. 칸에는 말투가 나오며, 시점·조건, 상태, 근거와 원본 행은 상세에서 확인할 수 있습니다. 복수 기록을 유지하며 자기 호칭 행은 제외 건수를 표시합니다. 화자와 청자는 각각 검색하고 페이지를 이동할 수 있습니다. **관계 DB 예시**로 체험할 수 있습니다.
