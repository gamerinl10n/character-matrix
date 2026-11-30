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

  function sampleRelationships() {
    return [
      ['화자', '청자', '말투', '시점·조건 헤더', '부가 정보', '원본 행', '원본 관계 문구', '상태', '최종 호칭표 셀', '최종 호칭표 규칙', '말투 적용 근거'],
      ['리아', '하루', '반말', '둘만 있을 때', '', '12', '', '최종 호칭표', '', '', '대화 예시'],
      ['리아', '하루', '존댓말', '공식 브리핑', '', '15', '', '검토', '', '', '장면별 규칙'],
      ['하루', '리아', '존댓말', '', '', '16', '', '최종 호칭표', '', '', ''],
    ];
  }

  function normalizeRelationships(rows) {
    const [header, ...data] = rows;
    const fields = ['시점·조건 헤더', '부가 정보', '원본 행', '원본 관계 문구', '상태', '최종 호칭표 셀', '최종 호칭표 규칙', '말투 적용 근거'];
    for (const field of ['화자', '청자', '말투', ...fields]) {
      if (header.indexOf(field) !== header.lastIndexOf(field)) {
        throw new Error(`시트에 ‘${field}’ 열이 여러 개 있습니다.`);
      }
    }
    const positions = new Map(header.map((label, index) => [label, index]));
    const normalized = [columns];
    let skippedSelf = 0;
    data.forEach((row, index) => {
      if (!Array.isArray(row)) throw new Error(`시트 ${index + 2}행의 형식을 확인하세요.`);
      const value = (field) => {
        const cell = row[positions.get(field)] ?? '';
        if (!['string', 'number', 'boolean'].includes(typeof cell)) {
          throw new Error(`시트 ${index + 2}행의 ‘${field}’ 셀을 확인하세요.`);
        }
        return String(cell).trim();
      };
      const from = value('화자');
      const to = value('청자');
      if (!row.some((cell) => cell !== null && cell !== undefined && String(cell).trim())) {
        normalized.push([]);
        return;
      }
      if (from && from.normalize('NFC') === to.normalize('NFC')) {
        skippedSelf++;
        normalized.push([]);
        return;
      }
      const note = fields.flatMap((field) => {
        const cell = value(field);
        return cell ? [`${field} · ${cell}`] : [];
      });
      note.push(`시트 행 · ${index + 2}`);
      normalized.push([from, to, '', '', value('말투'), note.join('\n'), '검토 중']);
    });
    return { rows: normalized, skippedSelf };
  }

  function toProject(rows, title) {
    if (!Array.isArray(rows) || !Array.isArray(rows[0])) {
      throw new Error('시트 응답에 머리글이 포함된 행 목록이 없습니다.');
    }

    const sourceHeader = rows[0];
    if (['화자', '청자', '말투'].every((field) => sourceHeader.includes(field))
        && ['시점·조건 헤더', '원본 관계 문구', '최종 호칭표 규칙'].some((field) => sourceHeader.includes(field))
        && !sourceHeader.includes('번역 호칭')) {
      const normalized = normalizeRelationships(rows);
      return { ...toProject(normalized.rows, title), relationshipList: true, skippedSelf: normalized.skippedSelf };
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

  return { parseLink, sampleRows, sampleRelationships, toProject };
})();
