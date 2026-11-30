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

## 바로 사용하기

1. [호칭표.html](./%ED%98%B8%EC%B9%AD%ED%91%9C.html)을 열고 GitHub의 **Download raw file** 버튼으로 받은 뒤 브라우저에서 엽니다. 설치와 계정이 필요 없습니다.
2. 처음에는 **여명 항로** 예시가 표시됩니다. **새 프로젝트**를 눌러 캐릭터와 집단을 추가합니다.
3. 행과 열이 만나는 칸을 눌러 원문·번역 호칭, 말투, 출처 메모를 입력하고 **검토 중**, **확정**, **해당 없음** 중 하나를 지정합니다.
4. **표 복사**로 엑셀이나 구글 스프레드시트에 붙여넣거나 **CSV**로 받습니다. **매트릭스**는 번역 호칭을, **상세 목록**은 원문·말투·검수 상태까지 보여 줍니다.

작업은 같은 브라우저 프로필과 실행 위치에 자동 저장됩니다. 다른 기기에서 이어서 편집하려면 **백업 저장**으로 받은 JSON 파일을 **백업 열기**에서 불러오세요.

## English quick start

Download [the standalone HTML file](./%ED%98%B8%EC%B9%AD%ED%91%9C.html) using GitHub’s **Download raw file** button, then open it in your browser. The interface is in Korean. Register characters and groups, then select a cell to record how the speaker in that row addresses the listener in that column. Export the matrix or detailed list as CSV, copy it to a spreadsheet, or back up the editable project as JSON.

## 소스

저장소를 내려받고 `index.html`을 열면 실행됩니다. 편집 화면은 [app.js](./app.js), 프로젝트 데이터와 내보내기 규칙은 [model.js](./model.js), 화면 스타일은 [style.css](./style.css)에 있습니다.
