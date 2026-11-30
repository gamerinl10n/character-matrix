const AddressModel = (() => {
  const statuses = Object.freeze({
    draft: '검토 중',
    confirmed: '확정',
    na: '해당 없음',
  });
  const listHeader = ['화자', '청자', '원문 호칭', '번역 호칭', '말투', '비고', '상태'];
  const pairKey = (from, to) => JSON.stringify([from, to]);
  const entryKey = ({ from, to, source, target, tone, note, status }) =>
    JSON.stringify([from, to, source, target, tone, note, status]);
  const nameKey = name => name.trim().normalize('NFC');
  const isText = value => typeof value === 'string';
  const hasText = value => isText(value) && value.trim().length > 0;
  const spreadsheetFormula = /^[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u;

  function empty() {
    return { version: 1, title: '새 프로젝트', people: [], entries: [] };
  }

  function demo() {
    const people = [
      { id: 'lia', name: '리아', original: '莉娅', kind: 'person' },
      { id: 'haru', name: '하루', original: '春', kind: 'person' },
      { id: 'sen', name: '센', original: '森', kind: 'person' },
      { id: 'mira', name: '미라', original: '米拉', kind: 'person' },
      { id: 'crew', name: '탐사대', original: '勘探队', kind: 'group' },
    ];
    const sample = [
      ['lia', 'haru', '小春', '하루야', '반말', '둘만 있을 때 쓰는 호칭.', 'confirmed'],
      ['haru', 'lia', '队长', '대장님', '존댓말', '임무 중 기본 호칭.', 'confirmed'],
      ['lia', 'sen', '森医生', '센 선생님', '존댓말', '', 'confirmed'],
      ['sen', 'lia', '莉娅', '리아', '반말', '', 'confirmed'],
      ['haru', 'sen', '森老师', '센 선생님', '존댓말', '의무실 장면에서 확인 필요.', 'draft'],
      ['lia', 'mira', '米拉', '미라', '반말', '', 'confirmed'],
      ['mira', 'lia', '长官', '지휘관님', '존댓말', '', 'confirmed'],
      ['mira', 'sen', '', '', '', '직접 대화하는 장면 없음.', 'na'],
      ['lia', 'crew', '各位', '여러분', '존댓말', '탐사대 전체를 향한 연설.', 'confirmed'],
      ['haru', 'crew', '大家', '다들', '반말', '', 'draft'],
      ['sen', 'crew', '诸位', '여러분', '존댓말', '', 'confirmed'],
    ];
    const entries = sample.map(([from, to, source, target, tone, note, status]) => ({
      from, to, source, target, tone, note, status,
    }));
    return { version: 1, title: '여명 항로', people, entries };
  }

  function validate(project) {
    if (!project || project.version !== 1 || !hasText(project.title)
        || !Array.isArray(project.people) || !Array.isArray(project.entries)) {
      throw new Error('호칭표 프로젝트 JSON 형식이 올바르지 않습니다.');
    }

    const ids = new Set();
    const names = new Set();
    for (const [index, person] of project.people.entries()) {
      if (!person || !hasText(person.id) || !hasText(person.name) || !isText(person.original)
          || !['person', 'group'].includes(person.kind)) {
        throw new Error(`${index + 1}번째 인물 또는 그룹의 형식이 올바르지 않습니다.`);
      }
      if (ids.has(person.id)) {
        throw new Error('프로젝트에 중복된 인물 또는 그룹 ID가 있습니다.');
      }
      const name = nameKey(person.name);
      if (names.has(name)) throw new Error('표시 이름을 서로 다르게 입력하세요.');
      names.add(name);
      ids.add(person.id);
    }

    for (const [index, entry] of project.entries.entries()) {
      if (!entry || !ids.has(entry.from) || !ids.has(entry.to) || entry.from === entry.to
          || ![entry.source, entry.target, entry.tone, entry.note].every(isText)
          || !isText(entry.status) || !Object.hasOwn(statuses, entry.status)) {
        throw new Error(`${index + 1}번째 호칭의 형식 또는 화자·청자가 올바르지 않습니다.`);
      }
    }

    return project;
  }

  function groupEntries(entries) {
    const groups = new Map();
    for (const entry of entries) {
      const key = pairKey(entry.from, entry.to);
      const variants = groups.get(key) ?? [];
      variants.push(entry);
      groups.set(key, variants);
    }
    return groups;
  }

  function parseTsv(text) {
    const rows = [];
    let fields = [];
    let field = '';
    let state = 'unquoted';
    let line = 1;
    let rowLine = 1;

    const endField = () => {
      fields.push(field);
      field = '';
      state = 'unquoted';
    };
    const endRow = () => {
      endField();
      if (fields.some(hasText)) rows.push({ line: rowLine, fields });
      fields = [];
    };

    for (let i = text.startsWith('\uFEFF') ? 1 : 0; i < text.length; i += 1) {
      const character = text[i];
      const newline = character === '\r' || character === '\n';

      if (newline) {
        line += 1;
        const length = character === '\r' && text[i + 1] === '\n' ? 2 : 1;
        if (state === 'quoted') {
          field += text.slice(i, i + length);
        } else {
          endRow();
          rowLine = line;
        }
        i += length - 1;
      } else if (state === 'quoted') {
        if (character !== '"') {
          field += character;
        } else if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          state = 'closed';
        }
      } else if (character === '\t') {
        endField();
      } else if (state === 'closed') {
        throw new Error(`${line}번째 줄의 닫는 큰따옴표 뒤에는 탭이나 줄바꿈이 와야 합니다.`);
      } else if (character === '"' && field === '') {
        state = 'quoted';
      } else {
        field += character;
      }
    }

    if (state === 'quoted') throw new Error(`${rowLine}번째 줄에서 시작한 큰따옴표가 닫히지 않았습니다.`);
    endRow();
    return rows;
  }

  function importRows(project, text, makeId) {
    validate(project);
    const rows = parseTsv(text);
    const first = rows[0]?.fields;
    if (first && first.length >= 2 && first.every((field, index) => field === listHeader[index])) {
      rows.shift();
    }
    if (!rows.length) throw new Error('가져올 호칭 행이 없습니다.');

    const people = [...project.people];
    const entries = [...project.entries];
    const peopleByName = new Map(people.map(person => [nameKey(person.name), person]));
    const peopleByOriginal = new Map();
    for (const person of people) {
      if (!hasText(person.original)) continue;
      const key = nameKey(person.original);
      peopleByOriginal.set(key, peopleByOriginal.has(key) ? null : person);
    }

    const resolvePerson = (value, line) => {
      const key = nameKey(value);
      if (!key) throw new Error(`${line}번째 줄에 화자와 청자를 모두 입력하세요.`);
      const exact = peopleByName.get(key);
      if (exact) return exact.id;
      const original = peopleByOriginal.get(key);
      if (original === null) {
        throw new Error(`${line}번째 줄의 원문 이름 ‘${value}’에 해당하는 인물이 여러 명입니다. 표시 이름을 사용하세요.`);
      }
      if (original) return original.id;

      const person = { id: makeId(), name: value.trim(), original: '', kind: 'person' };
      people.push(person);
      peopleByName.set(key, person);
      return person.id;
    };

    const statusesByLabel = new Map(Object.entries(statuses).map(([key, label]) => [label, key]));
    const knownEntries = new Set(entries.map(entryKey));
    let skipped = 0;

    for (const { line, fields } of rows) {
      if (fields.length < 2 || fields.length > listHeader.length) {
        throw new Error(`${line}번째 줄의 열 수가 올바르지 않습니다. 탭으로 구분된 2~7개 열을 사용하세요.`);
      }
      const [speaker, listener, source = '', target = '', tone = '', note = '', rawStatus = ''] = fields;
      const label = rawStatus.trim();
      const status = label ? statusesByLabel.get(label) ?? label : 'draft';
      if (!Object.hasOwn(statuses, status)) throw new Error(`${line}번째 줄의 상태 ‘${label}’를 확인하세요.`);

      if (status === 'confirmed' && !hasText(target)) {
        throw new Error(`${line}번째 줄을 확정하려면 번역 호칭을 입력하세요.`);
      }
      if (status === 'draft' && ![source, target, tone, note].some(hasText)) {
        throw new Error(`${line}번째 줄에 호칭, 말투 또는 비고를 입력하세요.`);
      }

      const from = resolvePerson(speaker, line);
      const to = resolvePerson(listener, line);
      if (from === to) throw new Error(`${line}번째 줄의 화자와 청자가 같습니다.`);

      const entry = { from, to, source, target, tone, note, status };
      const key = entryKey(entry);
      if (knownEntries.has(key)) {
        skipped += 1;
      } else {
        knownEntries.add(key);
        entries.push(entry);
      }
    }

    return {
      project: validate({ ...project, people, entries }),
      added: rows.length - skipped,
      skipped,
    };
  }

  function exportRows(project, mode) {
    if (mode === 'matrix') {
      const groups = groupEntries(project.entries);
      return [
        ['화자 ↓ / 청자 →', ...project.people.map(person => person.name)],
        ...project.people.map(from => [
          from.name,
          ...project.people.map(to => {
            const variants = groups.get(pairKey(from.id, to.id)) ?? [];
            const targets = variants.map(entry => entry.status === 'na' ? statuses.na : entry.target);
            return [...new Set(targets.filter(hasText))].join('\n');
          }),
        ]),
      ];
    }

    if (mode !== 'list') throw new Error('지원하지 않는 표 형식입니다.');
    const names = new Map(project.people.map(person => [person.id, person.name]));

    return [
      listHeader.slice(),
      ...project.entries.map(entry => [
        names.get(entry.from), names.get(entry.to), entry.source, entry.target, entry.tone,
        entry.note, statuses[entry.status],
      ]),
    ];
  }

  function serialize(rows, delimiter) {
    return rows.map(row => row.map(value => {
      const safe = spreadsheetFormula.test(value) ? "'" + value : value;
      return /["\r\n]/.test(safe) || safe.includes(delimiter)
        ? '"' + safe.replaceAll('"', '""') + '"'
        : safe;
    }).join(delimiter)).join('\r\n');
  }

  return { demo, empty, validate, importRows, exportRows, serialize, statuses, groupEntries, pairKey };
})();
