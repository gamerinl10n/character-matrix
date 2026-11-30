# Character Matrix

**게임 번역가를 위한 캐릭터 호칭표**  
An offline dialogue address matrix for game localization.

[**실행 파일 받기**](./%ED%98%B8%EC%B9%AD%ED%91%9C.html) · [버그 및 기능 제안](https://github.com/gamerinl10n/character-matrix/issues)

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

Download [the standalone HTML file](./%ED%98%B8%EC%B9%AD%ED%91%9C.html) using GitHub’s **Download raw file** button, then open it in your browser. The interface is in Korean. Enter one dialogue record or paste rows from a spreadsheet. The matrix updates immediately and preserves multiple records per speaker–listener pair. Export the matrix or detailed list as CSV, copy it to a spreadsheet, or back up the editable project as JSON.

## 소스

저장소를 내려받고 `index.html`을 열면 실행됩니다. 편집 화면은 [app.js](./app.js), 프로젝트 데이터와 내보내기 규칙은 [model.js](./model.js), 화면 스타일은 [style.css](./style.css)에 있습니다.
