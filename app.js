'use strict';

const $ = (selector) => document.querySelector(selector);
const storageKey = 'address-matrix-v1';
const stateLabels = AddressModel.statuses;
let currentPerson;
let currentPair;
let storageError = '';
let project = AddressModel.demo();

try {
  const stored = localStorage.getItem(storageKey);
  if (stored) project = AddressModel.validate(JSON.parse(stored));
} catch {
  storageError = '이전 작업을 읽을 수 없습니다. 백업 파일이 있으면 다시 열 수 있습니다.';
}

function element(tag, label, className) {
  const node = document.createElement(tag);
  if (label) node.textContent = label;
  if (className) node.className = className;
  return node;
}

function status(message) {
  $('#status').textContent = message;
}

function save(message = '이 브라우저에 저장했습니다.') {
  try {
    localStorage.setItem(storageKey, JSON.stringify(project));
    status(message);
  } catch {
    status('브라우저에 저장할 수 없습니다. 백업 저장으로 작업을 보관하세요.');
  }
}

function getEntry(from, to) {
  return project.entries.find((entry) => entry.from === from && entry.to === to);
}

function render() {
  $('#title').value = project.title;
  const { people, entries } = project;
  const confirmed = entries.filter((entry) => entry.status === 'confirmed').length;
  const pending = entries.filter((entry) => entry.status === 'draft').length;
  $('#summary').textContent = `등장인물 ${people.length}명·팀　·　확정 ${confirmed}건　·　검토 중 ${pending}건`;

  const roster = people.map((person) => {
    const item = element('li');
    const button = element('button', '', 'person');
    const group = person.kind === 'group';
    const avatar = element('span', group ? '集' : Array.from(person.name)[0], 'avatar');
    avatar.setAttribute('aria-hidden', 'true');
    const caption = element('span');
    const type = group ? '집단' : '캐릭터';
    caption.append(element('b', person.name), element('small', person.original ? `${person.original} · ${type}` : type));
    button.append(avatar, caption);
    button.addEventListener('click', () => editPerson(person));
    item.append(button);
    return item;
  });
  $('#people').replaceChildren(...roster);

  $('#copy').disabled = people.length < 2;
  $('#csv').disabled = people.length < 2;
  const container = $('#matrix');
  if (!people.length) {
    container.replaceChildren(element('p', '등장인물을 추가하면 호칭표가 만들어집니다.', 'empty'));
    return;
  }

  const table = element('table');
  table.setAttribute('aria-label', '화자와 청자별 호칭표');
  table.style.minWidth = `${145 + 126 * people.length}px`;
  const headers = table.createTHead().insertRow();
  headers.append(element('th', '화자 ↓ / 청자 →'));
  for (const listener of people) {
    const header = element('th', listener.name);
    header.scope = 'col';
    headers.append(header);
  }
  const entriesBySpeaker = new Map();
  for (const entry of entries) {
    if (!entriesBySpeaker.has(entry.from)) entriesBySpeaker.set(entry.from, new Map());
    entriesBySpeaker.get(entry.from).set(entry.to, entry);
  }
  const body = table.createTBody();
  for (const speaker of people) {
    const row = body.insertRow();
    const rowHeader = element('th', speaker.name);
    rowHeader.scope = 'row';
    row.append(rowHeader);
    for (const listener of people) {
      const cell = row.insertCell();
      if (speaker.id === listener.id) {
        cell.className = 'diagonal';
        cell.textContent = '—';
        continue;
      }
      const entry = entriesBySpeaker.get(speaker.id)?.get(listener.id);
      const button = element('button', '', `cell ${entry?.status ?? 'missing'}`);
      const label = entry?.status === 'na' ? stateLabels.na : entry?.target || entry?.source || '＋ 입력';
      button.append(element('span', label));
      if (entry && entry.status !== 'na') {
        button.append(element('small', [stateLabels[entry.status], entry.tone].filter(Boolean).join(' · ')));
      }
      button.setAttribute('aria-label', `${speaker.name} → ${listener.name} · ${label}`);
      button.addEventListener('click', () => editEntry(speaker, listener));
      cell.append(button);
    }
  }
  container.replaceChildren(table);
}

function editPerson(person) {
  currentPerson = person;
  const form = $('#person-form');
  form.reset();
  $('#person-error').textContent = '';
  $('#person-heading').textContent = person ? '등장인물 편집' : '등장인물 추가';
  $('#remove-person').hidden = !person;
  if (person) {
    for (const field of ['name', 'original', 'kind']) form.elements.namedItem(field).value = person[field];
  }
  $('#person-dialog').showModal();
}

function editEntry(speaker, listener) {
  currentPair = { from: speaker.id, to: listener.id };
  const entry = getEntry(speaker.id, listener.id);
  const form = $('#entry-form');
  form.reset();
  $('#entry-error').textContent = '';
  $('#pair').textContent = `${speaker.name} → ${listener.name}`;
  $('#remove-entry').hidden = !entry;
  if (entry) {
    for (const field of ['source', 'target', 'tone', 'note', 'status']) form.elements.namedItem(field).value = entry[field];
  }
  $('#entry-dialog').showModal();
}

function commit(candidate) {
  project = AddressModel.validate(candidate);
  save();
  render();
}

$('#person-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(event.currentTarget));
  fields.name = fields.name.trim();
  fields.original = fields.original.trim();
  const person = { ...fields, id: currentPerson?.id ?? crypto.randomUUID() };
  const people = currentPerson
    ? project.people.map((item) => item.id === person.id ? person : item)
    : [...project.people, person];
  try {
    commit({ ...project, people });
    $('#person-dialog').close();
  } catch (error) {
    $('#person-error').textContent = error.message;
  }
});

$('#entry-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(event.currentTarget));
  for (const field of ['source', 'target', 'tone', 'note']) fields[field] = fields[field].trim();
  if (fields.status === 'confirmed' && !fields.target) {
    $('#entry-error').textContent = '확정하려면 번역 호칭을 입력하세요.';
    return;
  }
  if (fields.status === 'draft' && !['source', 'target', 'tone', 'note'].some((field) => fields[field])) {
    $('#entry-error').textContent = '호칭, 말투 또는 메모를 입력하세요.';
    return;
  }
  const { from, to } = currentPair;
  const entries = project.entries.filter((item) => item.from !== from || item.to !== to);
  try {
    commit({ ...project, entries: [...entries, { ...currentPair, ...fields }] });
    $('#entry-dialog').close();
  } catch (error) {
    $('#entry-error').textContent = error.message;
  }
});

$('#remove-person').addEventListener('click', () => {
  const { id, name } = currentPerson;
  if (!confirm(`‘${name}’과 연결된 호칭 기록을 삭제할까요?`)) return;
  commit({
    ...project,
    people: project.people.filter((person) => person.id !== id),
    entries: project.entries.filter((entry) => entry.from !== id && entry.to !== id),
  });
  $('#person-dialog').close();
});

$('#remove-entry').addEventListener('click', () => {
  if (!confirm('이 방향의 호칭 기록을 삭제할까요?')) return;
  const { from, to } = currentPair;
  commit({ ...project, entries: project.entries.filter((item) => item.from !== from || item.to !== to) });
  $('#entry-dialog').close();
});

for (const button of document.querySelectorAll('.close')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}
$('#add').addEventListener('click', () => editPerson());

$('#title').addEventListener('change', (event) => {
  project.title = event.currentTarget.value.trim() || AddressModel.empty().title;
  event.currentTarget.value = project.title;
  save();
});

function mayReplace() {
  return (!project.people.length && !project.entries.length && project.title === AddressModel.empty().title)
    || confirm('현재 작업을 교체할까요? 보관하려면 먼저 백업을 저장하세요.');
}

$('#new').addEventListener('click', () => {
  if (mayReplace()) commit(AddressModel.empty());
});
$('#demo').addEventListener('click', () => {
  if (mayReplace()) commit(AddressModel.demo());
});

function download(content, mime, extension) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const anchor = element('a');
  anchor.href = url;
  const filename = project.title.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_');
  anchor.download = `${filename}.${extension}`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('#backup').addEventListener('click', () => download(JSON.stringify(project, null, 2), 'application/json', 'json'));
$('#import').addEventListener('click', () => $('#file').click());
$('#file').addEventListener('change', async (event) => {
  const file = event.currentTarget.files[0];
  event.currentTarget.value = '';
  if (!file) return;
  try {
    const candidate = AddressModel.validate(JSON.parse((await file.text()).replace(/^\uFEFF/, '')));
    if (mayReplace()) commit(candidate);
  } catch (error) {
    status(`백업을 열 수 없습니다. ${error instanceof SyntaxError ? 'JSON 형식을 확인하세요.' : error.message}`);
  }
});

function exportText(delimiter) {
  return AddressModel.serialize(AddressModel.exportRows(project, $('#export-mode').value), delimiter);
}

$('#csv').addEventListener('click', () => download('\uFEFF' + exportText(','), 'text/csv;charset=utf-8', 'csv'));
$('#copy').addEventListener('click', async () => {
  const content = exportText('\t');
  try {
    await navigator.clipboard.writeText(content);
    status('표를 복사했습니다. 스프레드시트에 붙여넣으세요.');
  } catch {
    const dialog = element('dialog');
    dialog.setAttribute('aria-label', '스프레드시트에 붙여넣을 표');
    const label = element('label', '선택된 표를 Ctrl+C 또는 ⌘C로 복사하세요.');
    const field = element('textarea');
    field.rows = 8;
    field.readOnly = true;
    field.value = content;
    const close = element('button', '닫기');
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => dialog.remove());
    label.append(field);
    dialog.append(label, close);
    document.body.append(dialog);
    dialog.showModal();
    field.select();
  }
});

render();
status(storageError || '작업 내용은 이 브라우저에 자동 저장됩니다.');
