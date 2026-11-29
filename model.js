const AddressModel = (() => {
  const statuses = Object.freeze({
    draft: '검토 중',
    confirmed: '확정',
    na: '해당 없음',
  });
  const pairKey = (from, to) => JSON.stringify([from, to]);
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
      const name = person.name.trim().normalize('NFC');
      if (names.has(name)) throw new Error('표시 이름을 서로 다르게 입력하세요.');
      names.add(name);
      ids.add(person.id);
    }

    const pairs = new Set();
    for (const [index, entry] of project.entries.entries()) {
      if (!entry || !ids.has(entry.from) || !ids.has(entry.to) || entry.from === entry.to
          || ![entry.source, entry.target, entry.tone, entry.note].every(isText)
          || !isText(entry.status) || !Object.hasOwn(statuses, entry.status)) {
        throw new Error(`${index + 1}번째 호칭의 형식 또는 화자·청자가 올바르지 않습니다.`);
      }
      const key = pairKey(entry.from, entry.to);
      if (pairs.has(key)) {
        throw new Error('같은 화자·청자 조합의 호칭 항목이 중복되었습니다.');
      }
      pairs.add(key);
    }

    return project;
  }

  function exportRows(project, mode) {
    if (mode === 'matrix') {
      const entries = new Map(project.entries.map(entry => [pairKey(entry.from, entry.to), entry]));
      return [
        ['화자 ↓ / 청자 →', ...project.people.map(person => person.name)],
        ...project.people.map(from => [
          from.name,
          ...project.people.map(to => {
            const entry = entries.get(pairKey(from.id, to.id));
            return entry?.status === 'na' ? statuses.na : entry?.target ?? '';
          }),
        ]),
      ];
    }

    if (mode !== 'list') throw new Error('지원하지 않는 표 형식입니다.');
    const names = new Map(project.people.map(person => [person.id, person.name]));

    return [
      ['화자', '청자', '원문 호칭', '번역 호칭', '말투', '비고', '상태'],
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

  return { demo, empty, validate, exportRows, serialize, statuses };
})();
