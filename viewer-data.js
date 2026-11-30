const FeishuViewerData = (() => {
  const columns = ['화자', '청자', '원문 호칭', '번역 호칭', '말투', '비고', '상태'];
  const requiredColumns = columns.slice(0, 4);
  const hostPattern = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*feishu\.cn$/i;
  const pathPattern = /^\/sheets\/[A-Za-z0-9]+$/;
  const sheetPattern = /^[A-Za-z0-9_-]+$/;

  function parseLink(raw) {
    const input = typeof raw === 'string' ? raw.trim() : '';
    const match = /^https:\/\/([^/?#]+)([^?#]*)/i.exec(input);
    const error = 'https://로 시작하는 Feishu 또는 Google Sheets 링크를 입력하세요.';
    if (!match || /[\\\s\p{Cc}]/u.test(input)) {
      throw new Error(error);
    }

    if (match[1].toLowerCase() === 'docs.google.com') {
      const spreadsheet = /^\/spreadsheets\/d\/([A-Za-z0-9_-]+)(?:\/(?:edit|view|preview))?\/?$/.exec(match[2]);
      if (!spreadsheet) throw new Error('Google Sheets의 /spreadsheets/d/ 문서 링크를 입력하세요.');
      const source = new URL(input);
      const queryIds = source.searchParams.getAll('gid');
      const fragmentIds = new URLSearchParams(source.hash.slice(1)).getAll('gid');
      const ids = [...queryIds, ...fragmentIds];
      if (ids.some((id) => !/^\d+$/.test(id)) || new Set(ids).size > 1) {
        throw new Error('Google Sheets 링크의 탭 ID를 확인하세요.');
      }
      const url = new URL(`https://docs.google.com/spreadsheets/d/${spreadsheet[1]}/edit`);
      if (ids.length) url.searchParams.set('gid', ids[0]);
      return url;
    }
    if (!hostPattern.test(match[1])) throw new Error(error);
    if (!pathPattern.test(match[2])) {
      throw new Error('Feishu 스프레드시트의 /sheets/ 문서 링크를 입력하세요.');
    }

    const url = new URL(input);
    const sheets = url.searchParams.getAll('sheet');
    if (sheets.length > 1 || (sheets.length === 1 && !sheetPattern.test(sheets[0]))) {
      throw new Error('링크에 포함된 시트 탭 ID를 확인하세요.');
    }

    url.search = '';
    url.hash = '';
    if (sheets.length === 1) url.searchParams.set('sheet', sheets[0]);
    return url;
  }

  function sampleRows() {
    return [
      columns.slice(),
      ['리아', '하루', '小春', '하루야', '반말', '둘만 있을 때', '확정'],
      ['리아', '하루', '阁下', '하루 님', '존댓말', '공식 행사에서', '검토 중'],
      ['하루', '리아', '队长', '대장님', '존댓말', '업무 중', '확정'],
      ['리아', '탐사대', '诸位', '여러분', '존댓말', '단체를 부를 때', '확정'],
    ];
  }

  function toProject(rows, title) {
    if (!Array.isArray(rows) || !Array.isArray(rows[0])) {
      throw new Error('시트 응답에 머리글이 포함된 행 목록이 없습니다.');
    }

    const [header, ...data] = rows;
    const positions = columns.map(column => {
      const first = header.indexOf(column);
      if (first !== header.lastIndexOf(column)) {
        throw new Error(`시트에 ‘${column}’ 열이 여러 개 있습니다.`);
      }
      return first;
    });
    const missing = requiredColumns.filter((_, index) => positions[index] === -1);
    if (missing.length) {
      throw new Error(`시트 첫 행에 필요한 열이 없습니다. 누락된 열은 ${missing.join(', ')}입니다.`);
    }

    const project = AddressModel.empty();
    project.title = typeof title === 'string' && title.trim() ? title.trim() : 'Feishu 호칭표';

    const quote = value => /["\t\r\n]/.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value;
    const lines = data.map((row, index) => {
      if (!Array.isArray(row)) throw new Error(`시트 ${index + 2}행의 형식을 확인하세요.`);
      return positions.map((position, column) => {
        const value = position === -1 ? '' : row[position] ?? '';
        if (!['string', 'number', 'boolean'].includes(typeof value)) {
          throw new Error(`시트 ${index + 2}행의 ‘${columns[column]}’ 셀은 일반 텍스트로 입력하세요.`);
        }
        return quote(String(value));
      }).join('\t');
    });

    if (!lines.some(line => line.trim())) return project;
    let nextId = 0;
    const tsv = [columns.join('\t'), ...lines].join('\n');
    return AddressModel.importRows(project, tsv, () => `feishu-${++nextId}`).project;
  }

  return { parseLink, sampleRows, toProject };
})();
