'use strict';

const $ = (selector) => document.querySelector(selector);
const labels = AddressModel.statuses;
const providers = {
  google: { label: 'Google Sheets', auth: '/auth/google', api: 'google-sheet-api' },
  feishu: { label: 'Feishu', auth: '/auth/feishu', api: 'feishu-sheet-api' },
};

function providerFor(link) {
  return link.hostname === 'docs.google.com' ? providers.google : providers.feishu;
}
let activeLink;
let activeProject;
const pageSize = 24;

function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function stage(text) {
  $('#stage').textContent = text;
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

function entryLabel(entry) {
  return entry.status === 'na' ? labels.na : entry.target || entry.source || entry.tone || (activeProject.relationshipList ? '말투 미표기' : '호칭 미입력');
}

function showRecords(speaker, listener, entries) {
  $('#detail-title').textContent = `${speaker.name} → ${listener.name}`;
  $('#records').replaceChildren(...entries.map((entry) => {
    const item = node('article');
    const details = node('dl');
    for (const [label, value] of [['원문 호칭', entry.source], ['말투', entry.tone], ['비고', entry.note], ['상태', activeProject.relationshipList ? '' : labels[entry.status]]]) {
      if (value) details.append(node('dt', label), node('dd', value));
    }
    item.append(node('h3', entryLabel(entry)), details);
    return item;
  }));
  $('#detail').showModal();
}

function showMatrix(project, link) {
  $('#matrix-title').textContent = project.title;
  $('#source-info').textContent = link
    ? `마지막으로 불러온 시각 ${new Date().toLocaleString('ko-KR')}`
    : '가상 데이터 예시';
  $('#original').hidden = !link;
  $('#refresh').hidden = !link;
  if (link) {
    $('#original').href = link.href;
    $('#original').textContent = `${providerFor(link).label} 원본 열기`;
  }
  else $('#original').removeAttribute('href');
  if (project.skippedSelf) $('#source-info').textContent += ` · 자기 호칭 ${project.skippedSelf}행 제외`;
  activeProject = project;
  $('#result .legend').hidden = !!project.relationshipList;
  renderMatrix();
  $('#result').hidden = false;
}

function visiblePeople(people, axis) {
  const query = $(`#${axis}-filter`).value.trim().normalize('NFC').toLowerCase();
  const matches = people.filter((person) => person.name.normalize('NFC').toLowerCase().includes(query));
  const select = $(`#${axis}-page`);
  const page = Number(select.value);
  select.replaceChildren(...Array.from({ length: Math.ceil(matches.length / pageSize) }, (_, index) => {
    const start = index * pageSize + 1;
    return new Option(`${start}–${Math.min(matches.length, start + pageSize - 1)} / ${matches.length}`, index);
  }));
  select.disabled = select.options.length <= 1;
  const current = Math.max(0, Math.min(page, select.options.length - 1));
  if (select.options.length) select.value = String(current);
  return matches.slice(current * pageSize, (current + 1) * pageSize);
}

function renderMatrix() {
  const project = activeProject;
  const matrix = $('#matrix');
  if (!project.entries.length) {
    matrix.replaceChildren(node('p', '호칭 입력 탭에 표시할 기록이 없습니다.', 'empty'));
    $('#result').hidden = false;
    return;
  }

  const speakers = visiblePeople(project.people, 'speaker');
  const listeners = visiblePeople(project.people, 'listener');
  if (!speakers.length || !listeners.length) {
    matrix.replaceChildren(node('p', '검색과 일치하는 화자 또는 청자가 없습니다.', 'empty'));
    return;
  }
  const groups = AddressModel.groupEntries(project.entries);
  const table = node('table');
  table.style.minWidth = `${145 + 126 * listeners.length}px`;
  table.setAttribute('aria-label', '화자와 청자별 호칭표');
  const header = table.createTHead().insertRow();
  header.append(node('th', '화자 ↓ / 청자 →'));
  for (const person of listeners) {
    const column = node('th', person.name);
    column.scope = 'col';
    header.append(column);
  }
  const body = table.createTBody();
  for (const speaker of speakers) {
    const row = body.insertRow();
    const rowHeader = node('th', speaker.name);
    rowHeader.scope = 'row';
    row.append(rowHeader);
    for (const listener of listeners) {
      const cell = row.insertCell();
      const entries = groups.get(AddressModel.pairKey(speaker.id, listener.id));
      if (!entries) {
        cell.className = 'diagonal';
        cell.textContent = '—';
        continue;
      }
      const summary = [...new Set(entries.map(entryLabel))].join(' / ');
      const multiple = entries.length > 1;
      const button = node('button', '', `cell ${multiple ? 'variants' : project.relationshipList ? 'missing' : entries[0].status}`);
      button.setAttribute('aria-label', `${speaker.name} → ${listener.name} · ${summary}`);
      button.append(node('span', summary), node('small', multiple ? `복수 기록 ${entries.length}건` : project.relationshipList ? '' : labels[entries[0].status]));
      button.addEventListener('click', () => showRecords(speaker, listener, entries));
      cell.append(button);
    }
  }
  matrix.replaceChildren(table);
}

async function readSheet(link) {
  const provider = providerFor(link);
  const apiPath = $(`meta[name="${provider.api}"]`).content;
  if (!apiPath) throw new Error(`이 사이트에는 ${provider.label} 연결이 설정되어 있지 않습니다. 예시 보기로 화면을 확인할 수 있습니다.`);
  const endpoint = new URL(apiPath, location.href);
  if (endpoint.origin !== location.origin || endpoint.username || endpoint.password) throw new Error('시트 연결 주소는 이 사이트와 같은 출처여야 합니다.');
  const response = await fetch(endpoint, {
    method: 'POST',
    credentials: 'same-origin',
    mode: 'same-origin',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: link.href }),
  });
  if (response.status === 401) {
    $('#sign-in').href = new URL(provider.auth, endpoint);
    $('#sign-in').textContent = `${provider.label} 로그인`;
    $('#sign-in').hidden = false;
    throw new Error(`${provider.label} 계정으로 로그인한 다음 링크를 다시 입력하세요.`);
  }
  if (response.status === 403) throw new Error('이 시트를 열람할 권한이 없습니다. 원본의 공유 권한을 확인하세요.');
  if (!response.ok) throw new Error('시트를 불러오지 못했습니다. 잠시 뒤 다시 시도하세요.');
  return response.json();
}

async function convert({ demo = false, input } = {}) {
  const controls = ['#sheet-link', '#convert', '#preview', '#relationship-preview', '#refresh'].map($);
  controls.forEach((control) => { control.disabled = true; });
  $('#error').textContent = '';
  $('#sign-in').hidden = true;
  try {
    const link = demo ? null : FeishuViewerData.parseLink(input);
    $('#progress').hidden = false;
    await stage('시트 읽는 중');
    const source = demo
      ? { rows: demo === 'relationships' ? FeishuViewerData.sampleRelationships() : FeishuViewerData.sampleRows(), title: '여명 항로' }
      : await readSheet(link);
    await stage('열 형식 확인 중');
    const project = FeishuViewerData.toProject(source.rows, source.title);
    await stage('매트릭스 만드는 중');
    showMatrix(project, link);
    activeLink = link;
    $('#stage').textContent = '매트릭스를 불러왔습니다.';
  } catch (error) {
    $('#stage').textContent = '';
    $('#error').textContent = error.name === 'TimeoutError'
      ? '시트 응답 시간이 초과됐습니다. 다시 시도하세요.'
      : error.message;
  } finally {
    $('#progress').hidden = true;
    controls.forEach((control) => { control.disabled = false; });
  }
}

$('#connect-form').addEventListener('submit', (event) => {
  event.preventDefault();
  convert({ input: $('#sheet-link').value });
});
$('#preview').addEventListener('click', () => convert({ demo: true }));
$('#relationship-preview').addEventListener('click', () => convert({ demo: 'relationships' }));
for (const axis of ['speaker', 'listener']) {
  $(`#${axis}-filter`).addEventListener('input', () => {
    $(`#${axis}-page`).selectedIndex = 0;
    renderMatrix();
  });
  $(`#${axis}-page`).addEventListener('change', renderMatrix);
}
$('#refresh').addEventListener('click', () => convert({ input: activeLink.href }));
