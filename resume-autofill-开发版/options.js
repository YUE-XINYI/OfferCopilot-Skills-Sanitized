// ===== CONFIG STATE =====
const MODULE_ORDER_DEFAULT = ['basic', 'education', 'internship', 'job', 'skills', 'awards', 'projects', 'campus'];

let panelConfig = {
  moduleOrder: [...MODULE_ORDER_DEFAULT],
  hiddenModules: [],
  hiddenFields: [],
  customCities: [],
  customIndustries: [],
};

let resumeData = null;

const PRESET_CITIES = ['上海', '北京', '杭州', '深圳', '苏州', '广州', '成都', '武汉'];
const PRESET_INDUSTRIES = ['互联网', '人工智能', '金融', '消费', '电商', '咨询', '教育', '医疗'];

// panelConfig 从 resume-config.json 加载，保存时通过下载覆盖文件

// ===== TAB SWITCHING =====
document.querySelectorAll('.tab-item').forEach(item => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    item.classList.add('active');
    const panel = document.getElementById(`tab-${item.dataset.tab}`);
    if (panel) panel.classList.add('active');
  });
});

// ===== TAB DRAG-DROP REORDERING =====
function setupTabDragDrop() {
  const list = document.querySelector('.tab-list');
  let draggedItem = null;

  list.addEventListener('dragstart', (e) => {
    const item = e.target.closest('.tab-item');
    if (!item) return;
    draggedItem = item;
    setTimeout(() => item.classList.add('dragging'), 0);
    e.dataTransfer.effectAllowed = 'move';
  });

  list.addEventListener('dragend', () => {
    if (draggedItem) draggedItem.classList.remove('dragging');
    list.querySelectorAll('.tab-item').forEach(t => t.classList.remove('drag-over'));
    draggedItem = null;
    updateModuleOrder();
  });

  list.addEventListener('dragover', (e) => {
    e.preventDefault();
    const item = e.target.closest('.tab-item');
    if (!item || item === draggedItem) return;
    list.querySelectorAll('.tab-item').forEach(t => t.classList.remove('drag-over'));
    item.classList.add('drag-over');
  });

  list.addEventListener('drop', (e) => {
    e.preventDefault();
    const item = e.target.closest('.tab-item');
    if (!item || item === draggedItem || !draggedItem) return;
    const rect = item.getBoundingClientRect();
    if (e.clientY < rect.top + rect.height / 2) {
      list.insertBefore(draggedItem, item);
    } else {
      list.insertBefore(draggedItem, item.nextSibling);
    }
    item.classList.remove('drag-over');
  });
}

function updateModuleOrder() {
  panelConfig.moduleOrder = Array.from(document.querySelectorAll('.tab-list .tab-item'))
    .map(item => item.dataset.tab)
    .filter(Boolean);
}

// ===== MODULE EYE BUTTONS =====
function setupModuleEyeButtons() {
  document.querySelectorAll('.tab-item[data-tab]').forEach(item => {
    const moduleId = item.dataset.tab;
    const eyeBtn = document.createElement('button');
    eyeBtn.className = 'tab-eye-btn';
    eyeBtn.title = '在侧边栏显示/隐藏此模块';
    const isHidden = panelConfig.hiddenModules.includes(moduleId);
    eyeBtn.textContent = isHidden ? '🙈' : '👁';
    if (isHidden) item.classList.add('module-hidden');
    eyeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = panelConfig.hiddenModules.indexOf(moduleId);
      if (idx >= 0) {
        panelConfig.hiddenModules.splice(idx, 1);
        eyeBtn.textContent = '👁';
        item.classList.remove('module-hidden');
      } else {
        panelConfig.hiddenModules.push(moduleId);
        eyeBtn.textContent = '🙈';
        item.classList.add('module-hidden');
      }
    });
    item.appendChild(eyeBtn);
  });
}

// ===== FIELD EYE BUTTONS (basic tab) =====
function setupFieldEyeButtons() {
  document.querySelectorAll('#tab-basic .form-group[data-field-key]').forEach(group => {
    const key = group.dataset.fieldKey;
    const label = group.querySelector('label');
    if (!label) return;
    const eyeBtn = document.createElement('button');
    eyeBtn.className = 'field-eye-btn';
    eyeBtn.title = '在侧边栏显示/隐藏';
    const isHidden = panelConfig.hiddenFields.includes(key);
    eyeBtn.textContent = isHidden ? '🙈' : '👁';
    if (isHidden) group.classList.add('field-hidden');
    eyeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const idx = panelConfig.hiddenFields.indexOf(key);
      if (idx >= 0) {
        panelConfig.hiddenFields.splice(idx, 1);
        eyeBtn.textContent = '👁';
        group.classList.remove('field-hidden');
      } else {
        panelConfig.hiddenFields.push(key);
        eyeBtn.textContent = '🙈';
        group.classList.add('field-hidden');
      }
    });
    label.appendChild(eyeBtn);
  });
}

// ===== HTML 转义 =====
function escAttr(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ===== 条目拖拽排序 =====
function setupEntryDragDrop(listEl, getDataArray) {
  let draggedCard = null;
  let dragAllowed = false;

  // mousedown 时判断点击位置是否在手柄或标题行
  listEl.addEventListener('mousedown', (e) => {
    dragAllowed = !!e.target.closest('.card-drag-handle, .entry-card-header');
  });

  listEl.addEventListener('dragstart', (e) => {
    if (!dragAllowed) { e.preventDefault(); return; }
    const card = e.target.closest('.entry-card');
    if (!card || !listEl.contains(card) || card.parentElement !== listEl) return;
    draggedCard = card;
    setTimeout(() => card.classList.add('dragging'), 0);
    e.dataTransfer.effectAllowed = 'move';
  });

  listEl.addEventListener('dragend', () => {
    if (draggedCard) draggedCard.classList.remove('dragging');
    listEl.querySelectorAll(':scope > .entry-card').forEach(c => c.classList.remove('drag-over-top', 'drag-over-bottom'));
    if (draggedCard) syncEntryOrder(listEl, getDataArray());
    draggedCard = null;
  });

  listEl.addEventListener('dragover', (e) => {
    e.preventDefault();
    const card = e.target.closest('.entry-card');
    if (!card || card === draggedCard || card.parentElement !== listEl) return;
    listEl.querySelectorAll(':scope > .entry-card').forEach(c => c.classList.remove('drag-over-top', 'drag-over-bottom'));
    const rect = card.getBoundingClientRect();
    if (e.clientY < rect.top + rect.height / 2) {
      card.classList.add('drag-over-top');
    } else {
      card.classList.add('drag-over-bottom');
    }
  });

  listEl.addEventListener('drop', (e) => {
    e.preventDefault();
    const card = e.target.closest('.entry-card');
    if (!card || card === draggedCard || !draggedCard || card.parentElement !== listEl) return;
    const rect = card.getBoundingClientRect();
    if (e.clientY < rect.top + rect.height / 2) {
      listEl.insertBefore(draggedCard, card);
    } else {
      listEl.insertBefore(draggedCard, card.nextSibling);
    }
    card.classList.remove('drag-over-top', 'drag-over-bottom');
  });
}

function syncEntryOrder(listEl, dataArray) {
  const cards = Array.from(listEl.querySelectorAll(':scope > .entry-card[data-idx]'));
  const newArray = cards.map(card => dataArray[parseInt(card.dataset.idx)]);
  dataArray.length = 0;
  dataArray.push(...newArray);
  cards.forEach((card, i) => { card.dataset.idx = i; });
}

function addDragHandle(header) {
  const handle = document.createElement('span');
  handle.className = 'card-drag-handle';
  handle.textContent = '⠿';
  handle.title = '拖拽调整顺序';
  header.insertBefore(handle, header.firstChild);
}

// ===== CARD HIDE BUTTON =====
function addCardHideBtn(actions, item, card) {
  const hideBtn = document.createElement('button');
  hideBtn.className = 'btn card-hide-btn';
  hideBtn.textContent = item._hidden ? '显示' : '隐藏';
  if (item._hidden) card.classList.add('card-hidden');
  hideBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    item._hidden = !item._hidden;
    hideBtn.textContent = item._hidden ? '显示' : '隐藏';
    card.classList.toggle('card-hidden', !!item._hidden);
  });
  actions.insertBefore(hideBtn, actions.firstChild);
}

function getCardPosition(card) {
  return Array.from(card.parentElement.children).filter(el => el.classList.contains('entry-card')).indexOf(card);
}

function hasNonEmptyValue(value) {
  if (Array.isArray(value)) return value.some(hasNonEmptyValue);
  if (value && typeof value === 'object') return Object.values(value).some(hasNonEmptyValue);
  return value !== undefined && value !== null && String(value).trim() !== '';
}

function hasMeaningfulEntryData(entry) {
  if (!entry || typeof entry !== 'object') return false;
  return Object.entries(entry).some(([key, value]) => {
    if (key === '_hidden') return false;
    if (key === 'extraFields') return (value || []).some(field => hasNonEmptyValue(field?.label) || hasNonEmptyValue(field?.value) || hasNonEmptyValue(field?.valueEn));
    return hasNonEmptyValue(value);
  });
}

function compactEntryArray(entries) {
  return (entries || []).filter(hasMeaningfulEntryData);
}

function normalizeEmptyPlaceholderEntries(data) {
  ['education', 'internship', 'awards', 'projects', 'campusActivities'].forEach(key => {
    data[key] = compactEntryArray(data[key]);
  });
}

// ===== CHECKBOX GROUP (城市/行业) =====
function renderCheckboxGroup(containerId, presets, customItems, selectedArr) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  [...presets, ...customItems].forEach(opt => {
    const lbl = document.createElement('label');
    lbl.className = 'checkbox-item';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = opt;
    cb.checked = selectedArr.includes(opt);
    cb.addEventListener('change', () => {
      if (cb.checked) {
        if (!selectedArr.includes(opt)) selectedArr.push(opt);
      } else {
        const i = selectedArr.indexOf(opt);
        if (i >= 0) selectedArr.splice(i, 1);
      }
    });
    lbl.appendChild(cb);
    lbl.appendChild(document.createTextNode(' ' + opt));
    if (customItems.includes(opt)) {
      const rm = document.createElement('span');
      rm.className = 'remove-custom';
      rm.textContent = '×';
      rm.addEventListener('click', (e) => {
        e.preventDefault();
        const ci = customItems.indexOf(opt);
        if (ci >= 0) customItems.splice(ci, 1);
        const si = selectedArr.indexOf(opt);
        if (si >= 0) selectedArr.splice(si, 1);
        renderCheckboxGroup(containerId, presets, customItems, selectedArr);
      });
      lbl.appendChild(rm);
    }
    container.appendChild(lbl);
  });
}

function setupCheckboxAdd(inputId, btnId, containerId, presets, customItems, selectedArr) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(btnId);
  const add = () => {
    const val = input.value.trim();
    if (val && !presets.includes(val) && !customItems.includes(val)) {
      customItems.push(val);
      if (!selectedArr.includes(val)) selectedArr.push(val);
      renderCheckboxGroup(containerId, presets, customItems, selectedArr);
    }
    input.value = '';
  };
  btn.addEventListener('click', add);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
}

// ===== 自定义字段 helper =====
function createExtraFieldRow(field, onDelete) {
  const row = document.createElement('div');
  row.className = 'extra-field-row';
  if (field.valueEn !== undefined) row.classList.add('has-en');

  const labelGroup = document.createElement('div');
  labelGroup.className = 'form-group';
  labelGroup.innerHTML = `<label>字段名</label><input type="text" class="extra-label" placeholder="如：LinkedIn" value="${escAttr(field.label)}">`;

  const valueGroup = document.createElement('div');
  valueGroup.className = 'form-group';
  valueGroup.innerHTML = `<label>字段值</label><input type="text" class="extra-value" placeholder="值" value="${escAttr(field.value)}">`;

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'btn btn-danger extra-del-btn';
  delBtn.textContent = '删除';
  delBtn.addEventListener('click', (e) => { e.stopPropagation(); onDelete(); });

  row.appendChild(labelGroup);
  row.appendChild(valueGroup);
  row.appendChild(delBtn);

  if (field.valueEn !== undefined) {
    const enGroup = document.createElement('div');
    enGroup.className = 'form-group extra-en-group';
    enGroup.innerHTML = `<label>字段值 <span class="lang-tag">EN</span></label><input type="text" class="extra-valueEn" placeholder="English value" value="${escAttr(field.valueEn)}">`;
    row.appendChild(enGroup);
  }

  return row;
}

// 自定义字段区块 helper（为所有模块条目提供统一的字段增删 UI）
function buildExtraFieldsSection(entry) {
  const section = document.createElement('div');
  section.className = 'extra-fields-section';

  const hdr = document.createElement('div');
  hdr.className = 'extra-fields-section-header';
  hdr.innerHTML = '<span>自定义字段</span>';

  const addControls = document.createElement('div');
  addControls.className = 'extra-add-controls';

  const enCheckLabel = document.createElement('label');
  enCheckLabel.className = 'extra-en-check';
  const enCheck = document.createElement('input');
  enCheck.type = 'checkbox';
  enCheck.checked = true;
  enCheck.title = '只影响下一次新增的自定义字段，不影响上方标准英文栏位';
  enCheckLabel.appendChild(enCheck);
  enCheckLabel.title = '只影响下一次新增的自定义字段，不影响上方标准英文栏位';
  enCheckLabel.appendChild(document.createTextNode(' 新增字段含英文'));

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'btn btn-small';
  addBtn.textContent = '+ 添加';

  addControls.appendChild(enCheckLabel);
  addControls.appendChild(addBtn);
  hdr.appendChild(addControls);

  const container = document.createElement('div');
  container.className = 'entry-extra-fields extra-fields-list';

  const syncFromDOM = () => {
    container.querySelectorAll('.extra-field-row').forEach((row, i) => {
      if (entry.extraFields[i]) {
        entry.extraFields[i].label = row.querySelector('.extra-label').value;
        entry.extraFields[i].value = row.querySelector('.extra-value').value;
        const enInput = row.querySelector('.extra-valueEn');
        if (enInput) entry.extraFields[i].valueEn = enInput.value;
      }
    });
  };

  const render = () => {
    syncFromDOM();
    container.innerHTML = '';
    (entry.extraFields || []).forEach((field, eidx) => {
      container.appendChild(createExtraFieldRow(field, () => {
        syncFromDOM();
        entry.extraFields.splice(eidx, 1);
        render();
      }));
    });
  };
  if (!entry.extraFields) entry.extraFields = [];
  render();

  addBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const newField = { label: '', value: '' };
    if (enCheck.checked) newField.valueEn = '';
    entry.extraFields.push(newField);
    render();
  });

  section.appendChild(hdr);
  section.appendChild(container);
  return section;
}

// collect 时从卡片 DOM 读取自定义字段
function collectExtraFields(card) {
  const container = card.querySelector('.entry-extra-fields');
  if (!container) return [];
  return Array.from(container.querySelectorAll('.extra-field-row')).map(row => {
    const f = {
      label: row.querySelector('.extra-label').value.trim(),
      value: row.querySelector('.extra-value').value.trim(),
    };
    const enInput = row.querySelector('.extra-valueEn');
    if (enInput) f.valueEn = enInput.value.trim();
    return f;
  }).filter(f => f.label);
}

// ===== 基本信息 =====
const BASIC_FIELDS = ['name', 'nameEn', 'phone', 'phoneUS', 'email', 'wechat',
  'birth', 'currentCity', 'currentCityEn', 'availableDate', 'idCard', 'postcode', 'personalSite', 'address', 'addressEn'];

function syncBasicExtraFromDOM() {
  const container = document.getElementById('basic-extra-fields');
  container.querySelectorAll('.extra-field-row').forEach((row, i) => {
    if (resumeData.basic.extraFields[i]) {
      resumeData.basic.extraFields[i].label = row.querySelector('.extra-label').value;
      resumeData.basic.extraFields[i].value = row.querySelector('.extra-value').value;
      const enInput = row.querySelector('.extra-valueEn');
      if (enInput) resumeData.basic.extraFields[i].valueEn = enInput.value;
    }
  });
}

function renderBasicExtraFields() {
  syncBasicExtraFromDOM();
  const container = document.getElementById('basic-extra-fields');
  container.innerHTML = '';
  (resumeData.basic.extraFields || []).forEach((field, idx) => {
    container.appendChild(createExtraFieldRow(field, () => {
      syncBasicExtraFromDOM();
      resumeData.basic.extraFields.splice(idx, 1);
      renderBasicExtraFields();
    }));
  });
}

function loadBasic(data) {
  BASIC_FIELDS.forEach(key => {
    const el = document.getElementById(`basic-${key}`);
    if (el) el.value = data[key] || '';
  });
  document.querySelectorAll('input[name="gender"]').forEach(radio => {
    radio.checked = radio.value === data.gender;
  });
  renderBasicExtraFields();
}

function collectBasic() {
  const gender = document.querySelector('input[name="gender"]:checked');
  const result = { gender: gender ? gender.value : '' };
  BASIC_FIELDS.forEach(key => {
    const el = document.getElementById(`basic-${key}`);
    if (el) result[key] = el.value.trim();
  });
  // Preserve fields not in form
  if (resumeData.basic.preferCities) result.preferCities = resumeData.basic.preferCities;
  result.extraFields = Array.from(document.querySelectorAll('#basic-extra-fields .extra-field-row')).map(row => {
    const f = {
      label: row.querySelector('.extra-label').value.trim(),
      value: row.querySelector('.extra-value').value.trim(),
    };
    const enInput = row.querySelector('.extra-valueEn');
    if (enInput) f.valueEn = enInput.value.trim();
    return f;
  }).filter(f => f.label);
  return result;
}

document.getElementById('btn-add-basic-field').addEventListener('click', () => {
  if (!resumeData.basic.extraFields) resumeData.basic.extraFields = [];
  const newField = { label: '', value: '' };
  if (document.getElementById('basic-extra-en-check').checked) newField.valueEn = '';
  resumeData.basic.extraFields.push(newField);
  renderBasicExtraFields();
});

// ===== 教育背景 =====
function makeEducationCard(edu, idx) {
  const card = document.createElement('div');
  card.className = 'entry-card';
  card.dataset.idx = idx;

  const header = document.createElement('div');
  header.className = 'entry-card-header';

  const title = document.createElement('span');
  title.className = 'entry-card-title';
  title.textContent = edu.school || `教育经历 ${idx + 1}`;

  const actions = document.createElement('div');
  actions.className = 'entry-card-actions';

  const toggleBtn = document.createElement('span');
  toggleBtn.textContent = '▼';
  toggleBtn.style.cursor = 'pointer';
  toggleBtn.style.color = '#aaa';

  const delBtn = document.createElement('button');
  delBtn.className = 'btn btn-danger';
  delBtn.textContent = '删除';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resumeData.education = collectEducation();
    const currentIdx = getCardPosition(card);
    if (currentIdx >= 0) resumeData.education.splice(currentIdx, 1);
    renderEducationList();
  });

  actions.appendChild(toggleBtn);
  actions.appendChild(delBtn);
  addCardHideBtn(actions, edu, card);
  card.draggable = true;
  addDragHandle(header);
  header.appendChild(title);
  header.appendChild(actions);

  const body = document.createElement('div');
  body.className = 'entry-card-body';
  body.innerHTML = `
    <div class="form-grid">
      <div class="form-group">
        <label>学校</label>
        <input type="text" class="edu-school" value="${escAttr(edu.school)}">
      </div>
      <div class="form-group">
        <label>学校 <span class="lang-tag">EN</span></label>
        <input type="text" class="edu-schoolEn" value="${escAttr(edu.schoolEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>学院</label>
        <input type="text" class="edu-faculty" value="${escAttr(edu.faculty)}" placeholder="如：金融学院">
      </div>
      <div class="form-group">
        <label>学院 <span class="lang-tag">EN</span></label>
        <input type="text" class="edu-facultyEn" value="${escAttr(edu.facultyEn)}" placeholder="e.g. School of Economics">
      </div>
      <div class="form-group">
        <label>学位</label>
        <input type="text" class="edu-degree" list="degree-datalist" value="${escAttr(edu.degree)}" placeholder="本科/硕士/...">
      </div>
      <div class="form-group">
        <label>学位 <span class="lang-tag">EN</span></label>
        <input type="text" class="edu-degreeEn" value="${escAttr(edu.degreeEn)}" placeholder="Master/Bachelor/...">
      </div>
      <div class="form-group">
        <label>专业</label>
        <input type="text" class="edu-major" value="${escAttr(edu.major)}">
      </div>
      <div class="form-group">
        <label>专业 <span class="lang-tag">EN</span></label>
        <input type="text" class="edu-majorEn" value="${escAttr(edu.majorEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>所在地</label>
        <input type="text" class="edu-location" value="${escAttr(edu.location)}" placeholder="中国上海">
      </div>
      <div class="form-group">
        <label>所在地 <span class="lang-tag">EN</span></label>
        <input type="text" class="edu-locationEn" value="${escAttr(edu.locationEn)}" placeholder="Shanghai, China">
      </div>
      <div class="form-group">
        <label>GPA</label>
        <input type="text" class="edu-gpa" value="${escAttr(edu.gpa)}">
      </div>
      <div class="form-group">
        <label>排名</label>
        <input type="text" class="edu-rank" value="${escAttr(edu.rank)}" placeholder="前15%">
      </div>
      <div class="form-group">
        <label>开始时间</label>
        <input type="text" class="edu-start" value="${escAttr(edu.start)}" placeholder="YYYY-MM">
      </div>
      <div class="form-group">
        <label>结束时间</label>
        <input type="text" class="edu-end" value="${escAttr(edu.end)}" placeholder="YYYY-MM">
      </div>
      <div class="form-group full-width">
        <label>主修课程</label>
        <input type="text" class="edu-courses" value="${escAttr(edu.courses)}" placeholder="课程1、课程2">
      </div>
      <div class="form-group full-width">
        <label>主修课程 <span class="lang-tag">EN</span></label>
        <input type="text" class="edu-coursesEn" value="${escAttr(edu.coursesEn)}" placeholder="Course 1, Course 2">
      </div>
      <div class="form-group full-width">
        <label>在校荣誉</label>
        <input type="text" class="edu-awards" value="${escAttr(edu.awards)}" placeholder="奖学金、荣誉称号等">
      </div>
      <div class="form-group full-width">
        <label>在校荣誉 <span class="lang-tag">EN</span></label>
        <input type="text" class="edu-awardsEn" value="${escAttr(edu.awardsEn)}" placeholder="Scholarships, honors, etc.">
      </div>
    </div>
  `;

  body.appendChild(buildExtraFieldsSection(edu));

  header.addEventListener('click', () => {
    body.classList.toggle('open');
    toggleBtn.textContent = body.classList.contains('open') ? '▲' : '▼';
    title.textContent = body.querySelector('.edu-school').value || `教育经历 ${idx + 1}`;
  });

  card.appendChild(header);
  card.appendChild(body);
  return card;
}

function renderEducationList() {
  const list = document.getElementById('education-list');
  list.innerHTML = '';
  (resumeData.education || []).forEach((edu, idx) => {
    list.appendChild(makeEducationCard(edu, idx));
  });
  setupEntryDragDrop(list, () => resumeData.education);
}

function collectEducation() {
  return compactEntryArray(Array.from(document.querySelectorAll('#education-list > .entry-card')).map(card => {
    const idx = parseInt(card.dataset.idx);
    const orig = resumeData.education[idx] || {};
    const v = sel => (card.querySelector(sel)?.value || '').trim();
    return {
      school: v('.edu-school'),
      schoolEn: v('.edu-schoolEn'),
      faculty: v('.edu-faculty'),
      facultyEn: v('.edu-facultyEn'),
      degree: v('.edu-degree'),
      degreeEn: v('.edu-degreeEn'),
      major: v('.edu-major'),
      majorEn: v('.edu-majorEn'),
      location: v('.edu-location'),
      locationEn: v('.edu-locationEn'),
      gpa: v('.edu-gpa'),
      rank: v('.edu-rank'),
      start: v('.edu-start'),
      end: v('.edu-end'),
      courses: v('.edu-courses'),
      coursesEn: v('.edu-coursesEn'),
      awards: v('.edu-awards'),
      awardsEn: v('.edu-awardsEn'),
      _hidden: orig._hidden || false,
      isLatest: orig.isLatest || false,
      extraFields: collectExtraFields(card),
    };
  }));
}

document.getElementById('btn-add-education').addEventListener('click', () => {
  resumeData.education = collectEducation();
  resumeData.education.push({
    school: '', schoolEn: '', degree: '本科',
    major: '', majorEn: '', start: '', end: '', gpa: ''
  });
  renderEducationList();
  const cards = document.querySelectorAll('#education-list > .entry-card');
  const last = cards[cards.length - 1];
  if (last) last.querySelector('.entry-card-body').classList.add('open');
});

// ===== 实习经历 =====
function makeInternshipCard(intern, idx) {
  const card = document.createElement('div');
  card.className = 'entry-card';
  card.dataset.idx = idx;

  const header = document.createElement('div');
  header.className = 'entry-card-header';

  const title = document.createElement('span');
  title.className = 'entry-card-title';
  title.textContent = (intern.company ? `${intern.company} · ${intern.title || ''}` : `实习经历 ${idx + 1}`);

  const actions = document.createElement('div');
  actions.className = 'entry-card-actions';

  const toggleBtn = document.createElement('span');
  toggleBtn.textContent = '▼';
  toggleBtn.style.cursor = 'pointer';
  toggleBtn.style.color = '#aaa';

  const delBtn = document.createElement('button');
  delBtn.className = 'btn btn-danger';
  delBtn.textContent = '删除';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resumeData.internship = collectInternship();
    const currentIdx = getCardPosition(card);
    if (currentIdx >= 0) resumeData.internship.splice(currentIdx, 1);
    renderInternshipList();
  });

  actions.appendChild(toggleBtn);
  actions.appendChild(delBtn);
  addCardHideBtn(actions, intern, card);
  card.draggable = true;
  addDragHandle(header);
  header.appendChild(title);
  header.appendChild(actions);

  const body = document.createElement('div');
  body.className = 'entry-card-body';
  body.innerHTML = `
    <div class="form-grid">
      <div class="form-group">
        <label>公司名称</label>
        <input type="text" class="intern-company" value="${escAttr(intern.company)}">
      </div>
      <div class="form-group">
        <label>公司 <span class="lang-tag">EN</span></label>
        <input type="text" class="intern-companyEn" value="${escAttr(intern.companyEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>部门</label>
        <input type="text" class="intern-department" value="${escAttr(intern.department)}">
      </div>
      <div class="form-group">
        <label>部门 <span class="lang-tag">EN</span></label>
        <input type="text" class="intern-departmentEn" value="${escAttr(intern.departmentEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>职位</label>
        <input type="text" class="intern-title" value="${escAttr(intern.title)}">
      </div>
      <div class="form-group">
        <label>职位 <span class="lang-tag">EN</span></label>
        <input type="text" class="intern-titleEn" value="${escAttr(intern.titleEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>工作城市</label>
        <input type="text" class="intern-city" value="${escAttr(intern.city)}">
      </div>
      <div class="form-group">
        <label>城市 <span class="lang-tag">EN</span></label>
        <input type="text" class="intern-cityEn" value="${escAttr(intern.cityEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>开始时间</label>
        <input type="text" class="intern-start" value="${escAttr(intern.start)}" placeholder="YYYY-MM">
      </div>
      <div class="form-group">
        <label>结束时间</label>
        <input type="text" class="intern-end" value="${escAttr(intern.end)}" placeholder="YYYY-MM">
      </div>
    </div>
    <div class="form-group full-width">
      <label>工作描述</label>
      <textarea class="intern-desc" rows="3">${escAttr(intern.description)}</textarea>
    </div>
    <div class="form-group full-width">
      <label>工作描述 <span class="lang-tag">EN</span></label>
      <textarea class="intern-descEn" rows="3" placeholder="English description">${escAttr(intern.descriptionEn)}</textarea>
    </div>
  `;

  body.appendChild(buildExtraFieldsSection(intern));

  header.addEventListener('click', () => {
    body.classList.toggle('open');
    toggleBtn.textContent = body.classList.contains('open') ? '▲' : '▼';
    const c = body.querySelector('.intern-company').value;
    title.textContent = (c ? `${c} · ${body.querySelector('.intern-title').value || ''}` : `实习经历 ${idx + 1}`);
  });

  card.appendChild(header);
  card.appendChild(body);
  return card;
}

function renderInternshipList() {
  const list = document.getElementById('internship-list');
  list.innerHTML = '';
  (resumeData.internship || []).forEach((intern, idx) => {
    list.appendChild(makeInternshipCard(intern, idx));
  });
  setupEntryDragDrop(list, () => resumeData.internship);
}

function collectInternship() {
  return compactEntryArray(Array.from(document.querySelectorAll('#internship-list > .entry-card')).map((card, i) => {
    const idx = parseInt(card.dataset.idx);
    const orig = resumeData.internship[idx] || {};
    const v = sel => (card.querySelector(sel)?.value || '').trim();
    return {
      company: v('.intern-company'),
      companyEn: v('.intern-companyEn'),
      department: v('.intern-department'),
      departmentEn: v('.intern-departmentEn'),
      title: v('.intern-title'),
      titleEn: v('.intern-titleEn'),
      city: v('.intern-city'),
      cityEn: v('.intern-cityEn'),
      start: v('.intern-start'),
      end: v('.intern-end'),
      description: v('.intern-desc'),
      descriptionEn: v('.intern-descEn'),
      _hidden: orig._hidden || false,
      extraFields: collectExtraFields(card),
    };
  }));
}

document.getElementById('btn-add-internship').addEventListener('click', () => {
  resumeData.internship = collectInternship();
  resumeData.internship.push({
    company: '', title: '', titleEn: '', start: '', end: '', city: '', description: ''
  });
  renderInternshipList();
  const cards = document.querySelectorAll('#internship-list > .entry-card');
  const last = cards[cards.length - 1];
  if (last) last.querySelector('.entry-card-body').classList.add('open');
});

// ===== Tag 工具 (技能用) =====
function moveArrayItem(arr, fromIndex, toIndex) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
  const [item] = arr.splice(fromIndex, 1);
  arr.splice(toIndex, 0, item);
}

function renderTags(containerId, tags, onRemove, onReorder) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  let draggedIndex = null;

  tags.forEach((tag, idx) => {
    const span = document.createElement('span');
    span.className = 'tag';
    span.draggable = true;
    span.dataset.idx = idx;
    span.title = '拖拽调整顺序';

    const dragHandle = document.createElement('span');
    dragHandle.className = 'tag-drag-handle';
    dragHandle.textContent = '⠿';
    dragHandle.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.className = 'tag-label';
    label.textContent = tag;

    const removeBtn = document.createElement('span');
    removeBtn.className = 'tag-remove';
    removeBtn.textContent = '×';
    removeBtn.draggable = false;
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onRemove(idx);
    });

    span.addEventListener('dragstart', (e) => {
      draggedIndex = idx;
      span.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(idx));
    });

    span.addEventListener('dragend', () => {
      draggedIndex = null;
      container.querySelectorAll('.tag').forEach(el => el.classList.remove('dragging', 'drag-over'));
    });

    span.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (draggedIndex === null || draggedIndex === idx) return;
      span.classList.add('drag-over');
    });

    span.addEventListener('dragleave', () => {
      span.classList.remove('drag-over');
    });

    span.addEventListener('drop', (e) => {
      e.preventDefault();
      const fromIndex = draggedIndex ?? parseInt(e.dataTransfer.getData('text/plain'), 10);
      const toIndex = idx;
      if (Number.isNaN(fromIndex) || fromIndex === toIndex) return;
      onReorder(fromIndex, toIndex);
    });

    span.appendChild(dragHandle);
    span.appendChild(label);
    span.appendChild(removeBtn);
    container.appendChild(span);
  });
}

function setupTagInput(inputId, btnId, containerId, arr, onRefresh) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(btnId);
  const add = () => {
    const val = input.value.trim();
    if (val && !arr.includes(val)) {
      arr.push(val);
      onRefresh();
      input.value = '';
    }
  };
  btn.addEventListener('click', add);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
}

// ===== 求职意向 =====
function loadJobTarget(data) {
  ['position', 'positionEn', 'type', 'typeEn', 'duration', 'salary'].forEach(key => {
    const el = document.getElementById(`job-${key}`);
    if (el) el.value = data[key] || '';
  });
  const selfIntro = document.getElementById('job-selfIntro');
  if (selfIntro) selfIntro.value = data.selfIntro || '';
  const selfIntroEn = document.getElementById('job-selfIntroEn');
  if (selfIntroEn) selfIntroEn.value = data.selfIntroEn || '';

  renderCheckboxGroup('job-cities-container', PRESET_CITIES, panelConfig.customCities, resumeData.jobTarget.cities);
  setupCheckboxAdd('job-city-custom', 'btn-add-city', 'job-cities-container',
    PRESET_CITIES, panelConfig.customCities, resumeData.jobTarget.cities);

  renderCheckboxGroup('job-industry-container', PRESET_INDUSTRIES, panelConfig.customIndustries, resumeData.jobTarget.industry);
  setupCheckboxAdd('job-industry-custom', 'btn-add-industry', 'job-industry-container',
    PRESET_INDUSTRIES, panelConfig.customIndustries, resumeData.jobTarget.industry);
}

function collectJobTarget() {
  const result = {};
  ['position', 'positionEn', 'type', 'typeEn', 'duration', 'salary'].forEach(key => {
    const el = document.getElementById(`job-${key}`);
    if (el) result[key] = el.value.trim();
  });
  const selfIntro = document.getElementById('job-selfIntro');
  result.selfIntro = selfIntro ? selfIntro.value.trim() : '';
  const selfIntroEn = document.getElementById('job-selfIntroEn');
  result.selfIntroEn = selfIntroEn ? selfIntroEn.value.trim() : '';
  result.cities = [...resumeData.jobTarget.cities];
  result.industry = [...resumeData.jobTarget.industry];
  return result;
}

// ===== 技能 =====
function loadSkills(data) {
  document.getElementById('skills-english').value = data.english || '';
  document.getElementById('skills-chinese').value = data.chinese || '';

  const refreshLangs = () => {
    renderTags('skills-languages-container', resumeData.skills.languages, (i) => {
      resumeData.skills.languages.splice(i, 1);
      refreshLangs();
    }, (from, to) => {
      moveArrayItem(resumeData.skills.languages, from, to);
      refreshLangs();
    });
  };
  refreshLangs();

  const refreshTools = () => {
    renderTags('skills-tools-container', resumeData.skills.tools, (i) => {
      resumeData.skills.tools.splice(i, 1);
      refreshTools();
    }, (from, to) => {
      moveArrayItem(resumeData.skills.tools, from, to);
      refreshTools();
    });
  };
  refreshTools();

  setupTagInput('skills-lang-input', 'btn-add-lang', 'skills-languages-container', resumeData.skills.languages, refreshLangs);
  setupTagInput('skills-tool-input', 'btn-add-tool', 'skills-tools-container', resumeData.skills.tools, refreshTools);
}

function collectSkills() {
  return {
    languages: resumeData.skills.languages,
    tools: resumeData.skills.tools,
    english: document.getElementById('skills-english').value.trim(),
    chinese: document.getElementById('skills-chinese').value.trim(),
    englishScore: resumeData.skills.englishScore || {},
  };
}

// ===== 奖项荣誉 =====
function makeAwardCard(award, idx) {
  const card = document.createElement('div');
  card.className = 'entry-card';
  card.dataset.idx = idx;

  const header = document.createElement('div');
  header.className = 'entry-card-header';

  const title = document.createElement('span');
  title.className = 'entry-card-title';
  title.textContent = award.name || `奖项 ${idx + 1}`;

  const actions = document.createElement('div');
  actions.className = 'entry-card-actions';

  const toggleBtn = document.createElement('span');
  toggleBtn.textContent = '▼';
  toggleBtn.style.cursor = 'pointer';
  toggleBtn.style.color = '#aaa';

  const delBtn = document.createElement('button');
  delBtn.className = 'btn btn-danger';
  delBtn.textContent = '删除';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resumeData.awards = collectAwards();
    const currentIdx = getCardPosition(card);
    if (currentIdx >= 0) resumeData.awards.splice(currentIdx, 1);
    renderAwardsList();
  });

  actions.appendChild(toggleBtn);
  actions.appendChild(delBtn);
  addCardHideBtn(actions, award, card);
  card.draggable = true;
  addDragHandle(header);
  header.appendChild(title);
  header.appendChild(actions);

  const body = document.createElement('div');
  body.className = 'entry-card-body';
  body.innerHTML = `
    <div class="form-grid">
      <div class="form-group">
        <label>奖项名称</label>
        <input type="text" class="award-name" value="${escAttr(award.name)}">
      </div>
      <div class="form-group">
        <label>奖项 <span class="lang-tag">EN</span></label>
        <input type="text" class="award-nameEn" value="${escAttr(award.nameEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>颁发机构</label>
        <input type="text" class="award-org" value="${escAttr(award.organization)}">
      </div>
      <div class="form-group">
        <label>颁发机构 <span class="lang-tag">EN</span></label>
        <input type="text" class="award-orgEn" value="${escAttr(award.organizationEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>获奖时间</label>
        <input type="text" class="award-date" value="${escAttr(award.date)}" placeholder="YYYY-MM">
      </div>
    </div>
    <div class="form-group full-width">
      <label>描述</label>
      <textarea class="award-desc" rows="2">${escAttr(award.description)}</textarea>
    </div>
    <div class="form-group full-width">
      <label>描述 <span class="lang-tag">EN</span></label>
      <textarea class="award-descEn" rows="2" placeholder="English description">${escAttr(award.descriptionEn)}</textarea>
    </div>
  `;

  body.appendChild(buildExtraFieldsSection(award));

  header.addEventListener('click', () => {
    body.classList.toggle('open');
    toggleBtn.textContent = body.classList.contains('open') ? '▲' : '▼';
    title.textContent = body.querySelector('.award-name').value || `奖项 ${idx + 1}`;
  });

  card.appendChild(header);
  card.appendChild(body);
  return card;
}

function renderAwardsList() {
  const list = document.getElementById('awards-list');
  list.innerHTML = '';
  (resumeData.awards || []).forEach((award, idx) => list.appendChild(makeAwardCard(award, idx)));
  setupEntryDragDrop(list, () => resumeData.awards);
}

function collectAwards() {
  return compactEntryArray(Array.from(document.querySelectorAll('#awards-list > .entry-card')).map((card, i) => {
    const idx = parseInt(card.dataset.idx);
    const orig = resumeData.awards[idx] || {};
    const v = sel => (card.querySelector(sel)?.value || '').trim();
    return {
      name: v('.award-name'),
      nameEn: v('.award-nameEn'),
      organization: v('.award-org'),
      organizationEn: v('.award-orgEn'),
      date: v('.award-date'),
      description: v('.award-desc'),
      descriptionEn: v('.award-descEn'),
      _hidden: orig._hidden || false,
      extraFields: collectExtraFields(card),
    };
  }));
}

document.getElementById('btn-add-award').addEventListener('click', () => {
  resumeData.awards = collectAwards();
  if (!resumeData.awards) resumeData.awards = [];
  resumeData.awards.push({ name: '', organization: '', date: '', description: '' });
  renderAwardsList();
  const cards = document.querySelectorAll('#awards-list > .entry-card');
  const last = cards[cards.length - 1];
  if (last) last.querySelector('.entry-card-body').classList.add('open');
});

// ===== 项目经历 =====
function makeProjectCard(proj, idx) {
  const card = document.createElement('div');
  card.className = 'entry-card';
  card.dataset.idx = idx;

  const header = document.createElement('div');
  header.className = 'entry-card-header';

  const title = document.createElement('span');
  title.className = 'entry-card-title';
  title.textContent = proj.name || `项目 ${idx + 1}`;

  const actions = document.createElement('div');
  actions.className = 'entry-card-actions';

  const toggleBtn = document.createElement('span');
  toggleBtn.textContent = '▼';
  toggleBtn.style.cursor = 'pointer';
  toggleBtn.style.color = '#aaa';

  const delBtn = document.createElement('button');
  delBtn.className = 'btn btn-danger';
  delBtn.textContent = '删除';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resumeData.projects = collectProjects();
    const currentIdx = getCardPosition(card);
    if (currentIdx >= 0) resumeData.projects.splice(currentIdx, 1);
    renderProjectsList();
  });

  actions.appendChild(toggleBtn);
  actions.appendChild(delBtn);
  addCardHideBtn(actions, proj, card);
  card.draggable = true;
  addDragHandle(header);
  header.appendChild(title);
  header.appendChild(actions);

  const body = document.createElement('div');
  body.className = 'entry-card-body';
  body.innerHTML = `
    <div class="form-grid">
      <div class="form-group">
        <label>项目名称</label>
        <input type="text" class="proj-name" value="${escAttr(proj.name)}">
      </div>
      <div class="form-group">
        <label>项目名 <span class="lang-tag">EN</span></label>
        <input type="text" class="proj-nameEn" value="${escAttr(proj.nameEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>类型</label>
        <input type="text" class="proj-type" value="${escAttr(proj.type)}">
      </div>
      <div class="form-group">
        <label>角色</label>
        <input type="text" class="proj-role" value="${escAttr(proj.role)}">
      </div>
      <div class="form-group">
        <label>角色 <span class="lang-tag">EN</span></label>
        <input type="text" class="proj-roleEn" value="${escAttr(proj.roleEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>所属组织</label>
        <input type="text" class="proj-org" value="${escAttr(proj.organization)}">
      </div>
      <div class="form-group">
        <label>组织 <span class="lang-tag">EN</span></label>
        <input type="text" class="proj-orgEn" value="${escAttr(proj.organizationEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>项目链接</label>
        <input type="text" class="proj-url" value="${escAttr(proj.url)}">
      </div>
      <div class="form-group">
        <label>开始时间</label>
        <input type="text" class="proj-start" value="${escAttr(proj.start)}" placeholder="YYYY-MM">
      </div>
      <div class="form-group">
        <label>结束时间</label>
        <input type="text" class="proj-end" value="${escAttr(proj.end)}" placeholder="YYYY-MM">
      </div>
    </div>
    <div class="form-group full-width">
      <label>项目描述</label>
      <textarea class="proj-desc" rows="3">${escAttr(proj.description)}</textarea>
    </div>
    <div class="form-group full-width">
      <label>项目描述 <span class="lang-tag">EN</span></label>
      <textarea class="proj-descEn" rows="3" placeholder="English description">${escAttr(proj.descriptionEn)}</textarea>
    </div>
  `;

  body.appendChild(buildExtraFieldsSection(proj));

  header.addEventListener('click', () => {
    body.classList.toggle('open');
    toggleBtn.textContent = body.classList.contains('open') ? '▲' : '▼';
    title.textContent = body.querySelector('.proj-name').value || `项目 ${idx + 1}`;
  });

  card.appendChild(header);
  card.appendChild(body);
  return card;
}

function renderProjectsList() {
  const list = document.getElementById('projects-list');
  list.innerHTML = '';
  (resumeData.projects || []).forEach((proj, idx) => list.appendChild(makeProjectCard(proj, idx)));
  setupEntryDragDrop(list, () => resumeData.projects);
}

function collectProjects() {
  return compactEntryArray(Array.from(document.querySelectorAll('#projects-list > .entry-card')).map((card, i) => {
    const idx = parseInt(card.dataset.idx);
    const orig = resumeData.projects[idx] || {};
    const v = sel => (card.querySelector(sel)?.value || '').trim();
    return {
      name: v('.proj-name'),
      nameEn: v('.proj-nameEn'),
      type: v('.proj-type'),
      role: v('.proj-role'),
      roleEn: v('.proj-roleEn'),
      organization: v('.proj-org'),
      organizationEn: v('.proj-orgEn'),
      url: v('.proj-url'),
      start: v('.proj-start'),
      end: v('.proj-end'),
      description: v('.proj-desc'),
      descriptionEn: v('.proj-descEn'),
      _hidden: orig._hidden || false,
      extraFields: collectExtraFields(card),
    };
  }));
}

document.getElementById('btn-add-project').addEventListener('click', () => {
  resumeData.projects = collectProjects();
  if (!resumeData.projects) resumeData.projects = [];
  resumeData.projects.push({ name: '', nameEn: '', type: '', role: '', organization: '', url: '', start: '', end: '', description: '' });
  renderProjectsList();
  const cards = document.querySelectorAll('#projects-list > .entry-card');
  const last = cards[cards.length - 1];
  if (last) last.querySelector('.entry-card-body').classList.add('open');
});

// ===== 校园经历 =====
function makeCampusCard(act, idx) {
  const card = document.createElement('div');
  card.className = 'entry-card';
  card.dataset.idx = idx;

  const header = document.createElement('div');
  header.className = 'entry-card-header';

  const title = document.createElement('span');
  title.className = 'entry-card-title';
  title.textContent = act.name || `校园经历 ${idx + 1}`;

  const actions = document.createElement('div');
  actions.className = 'entry-card-actions';

  const toggleBtn = document.createElement('span');
  toggleBtn.textContent = '▼';
  toggleBtn.style.cursor = 'pointer';
  toggleBtn.style.color = '#aaa';

  const delBtn = document.createElement('button');
  delBtn.className = 'btn btn-danger';
  delBtn.textContent = '删除';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resumeData.campusActivities = collectCampus();
    const currentIdx = getCardPosition(card);
    if (currentIdx >= 0) resumeData.campusActivities.splice(currentIdx, 1);
    renderCampusList();
  });

  actions.appendChild(toggleBtn);
  actions.appendChild(delBtn);
  addCardHideBtn(actions, act, card);
  card.draggable = true;
  addDragHandle(header);
  header.appendChild(title);
  header.appendChild(actions);

  const body = document.createElement('div');
  body.className = 'entry-card-body';
  body.innerHTML = `
    <div class="form-grid">
      <div class="form-group">
        <label>活动/组织名称</label>
        <input type="text" class="campus-name" value="${escAttr(act.name)}">
      </div>
      <div class="form-group">
        <label>名称 <span class="lang-tag">EN</span></label>
        <input type="text" class="campus-nameEn" value="${escAttr(act.nameEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>职位/角色</label>
        <input type="text" class="campus-role" value="${escAttr(act.role)}">
      </div>
      <div class="form-group">
        <label>角色 <span class="lang-tag">EN</span></label>
        <input type="text" class="campus-roleEn" value="${escAttr(act.roleEn)}" placeholder="English">
      </div>
      <div class="form-group">
        <label>开始时间</label>
        <input type="text" class="campus-start" value="${escAttr(act.start)}" placeholder="YYYY-MM">
      </div>
      <div class="form-group">
        <label>结束时间</label>
        <input type="text" class="campus-end" value="${escAttr(act.end)}" placeholder="YYYY-MM">
      </div>
    </div>
    <div class="form-group full-width">
      <label>描述</label>
      <textarea class="campus-desc" rows="3">${escAttr(act.description)}</textarea>
    </div>
    <div class="form-group full-width">
      <label>描述 <span class="lang-tag">EN</span></label>
      <textarea class="campus-descEn" rows="3" placeholder="English description">${escAttr(act.descriptionEn)}</textarea>
    </div>
  `;

  body.appendChild(buildExtraFieldsSection(act));

  header.addEventListener('click', () => {
    body.classList.toggle('open');
    toggleBtn.textContent = body.classList.contains('open') ? '▲' : '▼';
    title.textContent = body.querySelector('.campus-name').value || `校园经历 ${idx + 1}`;
  });

  card.appendChild(header);
  card.appendChild(body);
  return card;
}

function renderCampusList() {
  const list = document.getElementById('campus-list');
  list.innerHTML = '';
  (resumeData.campusActivities || []).forEach((act, idx) => list.appendChild(makeCampusCard(act, idx)));
  setupEntryDragDrop(list, () => resumeData.campusActivities);
}

function collectCampus() {
  return compactEntryArray(Array.from(document.querySelectorAll('#campus-list > .entry-card')).map((card, i) => {
    const idx = parseInt(card.dataset.idx);
    const orig = resumeData.campusActivities[idx] || {};
    const v = sel => (card.querySelector(sel)?.value || '').trim();
    return {
      name: v('.campus-name'),
      nameEn: v('.campus-nameEn'),
      role: v('.campus-role'),
      roleEn: v('.campus-roleEn'),
      start: v('.campus-start'),
      end: v('.campus-end'),
      description: v('.campus-desc'),
      descriptionEn: v('.campus-descEn'),
      _hidden: orig._hidden || false,
      extraFields: collectExtraFields(card),
    };
  }));
}

document.getElementById('btn-add-campus').addEventListener('click', () => {
  resumeData.campusActivities = collectCampus();
  if (!resumeData.campusActivities) resumeData.campusActivities = [];
  resumeData.campusActivities.push({ name: '', role: '', start: '', end: '', description: '' });
  renderCampusList();
  const cards = document.querySelectorAll('#campus-list > .entry-card');
  const last = cards[cards.length - 1];
  if (last) last.querySelector('.entry-card-body').classList.add('open');
});

// ===== 自定义模块 =====
function makeCustomEntryCard(entry, eIdx, allEntries, onRerender) {
  const card = document.createElement('div');
  card.className = 'entry-card';

  const header = document.createElement('div');
  header.className = 'entry-card-header';

  const titleSpan = document.createElement('span');
  titleSpan.className = 'entry-card-title';
  titleSpan.textContent = entry.name || `条目 ${eIdx + 1}`;

  const actions = document.createElement('div');
  actions.className = 'entry-card-actions';

  const toggleBtn = document.createElement('span');
  toggleBtn.textContent = '▼';
  toggleBtn.style.cursor = 'pointer';
  toggleBtn.style.color = '#aaa';

  const delBtn = document.createElement('button');
  delBtn.className = 'btn btn-danger';
  delBtn.textContent = '删除';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    allEntries.splice(eIdx, 1);
    onRerender();
  });

  actions.appendChild(toggleBtn);
  actions.appendChild(delBtn);
  addCardHideBtn(actions, entry, card);
  card.draggable = true;
  addDragHandle(header);
  header.appendChild(titleSpan);
  header.appendChild(actions);

  const body = document.createElement('div');
  body.className = 'entry-card-body';

  const nameGroup = document.createElement('div');
  nameGroup.className = 'form-group full-width';
  nameGroup.style.marginBottom = '12px';
  nameGroup.innerHTML = '<label>分类名称</label>';
  const entryNameInput = document.createElement('input');
  entryNameInput.type = 'text';
  entryNameInput.className = 'custom-entry-name';
  entryNameInput.placeholder = '如：机器学习项目、志愿服务经历';
  entryNameInput.value = entry.name || '';
  entryNameInput.addEventListener('input', () => {
    entry.name = entryNameInput.value;
    titleSpan.textContent = entryNameInput.value || `条目 ${eIdx + 1}`;
  });
  nameGroup.appendChild(entryNameInput);
  body.appendChild(nameGroup);

  const fieldsContainer = document.createElement('div');
  fieldsContainer.className = 'custom-fields';

  const renderEntryFields = () => {
    fieldsContainer.innerHTML = '';
    (entry.fields || []).forEach((field, fIdx) => {
      const row = document.createElement('div');
      row.className = 'custom-field-row';
      row.style.cssText = 'display:flex;gap:8px;margin-bottom:8px;align-items:flex-start;';

      const keyInput = document.createElement('input');
      keyInput.type = 'text';
      keyInput.className = 'custom-field-key';
      keyInput.value = field.key || '';
      keyInput.placeholder = '字段名';
      keyInput.style.cssText = 'flex:1;padding:7px 10px;border:1.5px solid #e0e0e0;border-radius:7px;font-family:inherit;font-size:13px;min-width:0;';

      const valInput = document.createElement('textarea');
      valInput.className = 'custom-field-value';
      valInput.value = field.value || '';
      valInput.placeholder = '字段值';
      valInput.rows = 2;
      valInput.style.cssText = 'flex:2;padding:7px 10px;border:1.5px solid #e0e0e0;border-radius:7px;font-family:inherit;font-size:13px;resize:vertical;min-width:0;line-height:1.5;';

      keyInput.addEventListener('input', () => { entry.fields[fIdx].key = keyInput.value; });
      valInput.addEventListener('input', () => { entry.fields[fIdx].value = valInput.value; });

      const delFieldBtn = document.createElement('button');
      delFieldBtn.className = 'btn btn-danger';
      delFieldBtn.textContent = '×';
      delFieldBtn.style.padding = '6px 10px';
      delFieldBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        entry.fields.splice(fIdx, 1);
        renderEntryFields();
      });

      row.appendChild(keyInput);
      row.appendChild(valInput);
      row.appendChild(delFieldBtn);
      fieldsContainer.appendChild(row);
    });
  };

  if (!entry.fields) entry.fields = [];
  renderEntryFields();
  body.appendChild(fieldsContainer);

  const addFieldBtn = document.createElement('button');
  addFieldBtn.className = 'btn btn-add';
  addFieldBtn.style.marginTop = '4px';
  addFieldBtn.textContent = '+ 添加字段';
  addFieldBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    entry.fields.push({ key: '', value: '' });
    renderEntryFields();
  });
  body.appendChild(addFieldBtn);

  header.addEventListener('click', () => {
    body.classList.toggle('open');
    toggleBtn.textContent = body.classList.contains('open') ? '▲' : '▼';
    titleSpan.textContent = entry.name || `条目 ${eIdx + 1}`;
  });

  card.appendChild(header);
  card.appendChild(body);
  return card;
}

function makeCustomModuleCard(mod, idx) {
  // 迁移旧格式：fields[] → entries[{fields[]}]
  if (mod.fields && !mod.entries) {
    mod.entries = [{ _hidden: false, fields: mod.fields }];
    delete mod.fields;
  }
  if (!mod.entries) mod.entries = [];

  const card = document.createElement('div');
  card.className = 'entry-card';
  card.dataset.idx = idx;

  const header = document.createElement('div');
  header.className = 'entry-card-header';

  const title = document.createElement('span');
  title.className = 'entry-card-title';
  title.textContent = mod.name || `自定义模块 ${idx + 1}`;

  const actions = document.createElement('div');
  actions.className = 'entry-card-actions';

  const toggleBtn = document.createElement('span');
  toggleBtn.textContent = '▼';
  toggleBtn.style.cursor = 'pointer';
  toggleBtn.style.color = '#aaa';

  const delBtn = document.createElement('button');
  delBtn.className = 'btn btn-danger';
  delBtn.textContent = '删除';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resumeData.custom = collectCustom();
    const currentIdx = getCardPosition(card);
    if (currentIdx >= 0) resumeData.custom.splice(currentIdx, 1);
    renderCustomList();
  });

  actions.appendChild(toggleBtn);
  actions.appendChild(delBtn);
  header.appendChild(title);
  header.appendChild(actions);

  const body = document.createElement('div');
  body.className = 'entry-card-body';

  const nameGroup = document.createElement('div');
  nameGroup.className = 'form-group full-width';
  nameGroup.style.marginBottom = '14px';
  nameGroup.innerHTML = '<label>模块名称</label>';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'custom-mod-name';
  nameInput.placeholder = '如：科研经历、志愿服务';
  nameInput.value = mod.name || '';
  nameInput.addEventListener('input', () => {
    mod.name = nameInput.value;
    title.textContent = nameInput.value || `自定义模块 ${idx + 1}`;
  });
  nameGroup.appendChild(nameInput);
  body.appendChild(nameGroup);

  const entriesList = document.createElement('div');
  entriesList.className = 'entry-list custom-entries-list';
  body.appendChild(entriesList);

  const renderEntries = () => {
    entriesList.innerHTML = '';
    mod.entries.forEach((entry, eIdx) => {
      entriesList.appendChild(makeCustomEntryCard(entry, eIdx, mod.entries, renderEntries));
    });
  };
  renderEntries();

  const addEntryBtn = document.createElement('button');
  addEntryBtn.className = 'btn btn-add';
  addEntryBtn.textContent = '+ 新增条目';
  addEntryBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    mod.entries.push({ name: '', _hidden: false, fields: [] });
    renderEntries();
    const cards = entriesList.querySelectorAll('.entry-card');
    if (cards.length > 0) {
      cards[cards.length - 1].querySelector('.entry-card-body').classList.add('open');
    }
  });
  body.appendChild(addEntryBtn);

  header.addEventListener('click', () => {
    body.classList.toggle('open');
    toggleBtn.textContent = body.classList.contains('open') ? '▲' : '▼';
  });

  card.appendChild(header);
  card.appendChild(body);
  return card;
}

function renderCustomList() {
  const list = document.getElementById('custom-list');
  list.innerHTML = '';
  (resumeData.custom || []).forEach((mod, idx) => {
    list.appendChild(makeCustomModuleCard(mod, idx));
  });
  setupEntryDragDrop(list, () => resumeData.custom);
}

function collectCustom() {
  return Array.from(document.querySelectorAll('#custom-list > .entry-card[data-idx]')).map(card => {
    const idx = parseInt(card.dataset.idx);
    const mod = resumeData.custom[idx];
    const entryCards = Array.from(card.querySelectorAll('.custom-entries-list > .entry-card'));
    return {
      name: card.querySelector('.custom-mod-name').value.trim(),
      entries: entryCards.map((entryCard, entryIdx) => {
        const orig = mod?.entries?.[entryIdx] || {};
        return {
          name: entryCard.querySelector('.custom-entry-name')?.value.trim() || '',
          _hidden: orig._hidden || false,
          fields: Array.from(entryCard.querySelectorAll('.custom-field-row')).map(row => ({
            key: row.querySelector('.custom-field-key')?.value.trim() || '',
            value: row.querySelector('.custom-field-value')?.value.trim() || '',
          })).filter(field => field.key || field.value),
        };
      }),
    };
  });
}

function collectAllData() {
  const data = JSON.parse(JSON.stringify(resumeData));
  data.basic = collectBasic();
  data.education = collectEducation();
  data.internship = collectInternship();
  data.jobTarget = collectJobTarget();
  data.skills = collectSkills();
  data.awards = collectAwards();
  data.projects = collectProjects();
  data.campusActivities = collectCampus();
  data.custom = collectCustom();
  return data;
}

document.getElementById('btn-add-custom').addEventListener('click', () => {
  resumeData.custom = collectCustom();
  if (!resumeData.custom) resumeData.custom = [];
  resumeData.custom.push({ name: '', entries: [] });
  renderCustomList();
  const cards = document.querySelectorAll('#custom-list > .entry-card[data-idx]');
  const last = cards[cards.length - 1];
  if (last) last.querySelector('.entry-card-body').classList.add('open');
});

// ===== 下载 JSON 文件 =====
function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ===== 悬浮操作提示 =====
function showSaveToast() {
  const existing = document.getElementById('save-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'save-toast';
  toast.innerHTML = `
    <div class="toast-header">
      <span class="toast-icon">📥</span>
      <span class="toast-title">文件已下载，需要手动覆盖</span>
      <span class="toast-close" id="toast-close">×</span>
    </div>
    <div class="toast-steps">
      <div class="toast-step">
        <span class="step-num">1</span>
        <span class="step-text">
          打开下载目录，找到
          <code>resume-data.json</code> 和
          <code>resume-config.json</code>
        </span>
      </div>
      <div class="toast-step">
        <span class="step-num">2</span>
        <span class="step-text">
          将两个文件拖入插件目录覆盖：<br>
          <code>~/job-search/resume-autofill/</code>
        </span>
      </div>
      <div class="toast-step">
        <span class="step-num">3</span>
        <span class="step-text">
          前往 <code>chrome://extensions/</code>
          点击插件的刷新按钮 🔄
        </span>
      </div>
    </div>
    <div class="toast-tip">
      ⚡ 完成后数据永久保存，重装插件也不会丢失
    </div>
  `;
  document.body.appendChild(toast);
  document.getElementById('toast-close').onclick = () => toast.remove();
}

// ===== 保存 =====
document.getElementById('btn-save').addEventListener('click', () => {
  const data = collectAllData();
  resumeData = data;

  // 同步更新 moduleOrder（来自当前 tab DOM 顺序）
  panelConfig.moduleOrder = Array.from(document.querySelectorAll('.tab-list .tab-item'))
    .map(item => item.dataset.tab).filter(Boolean);

  downloadJSON(data, 'resume-data.json');
  downloadJSON(panelConfig, 'resume-config.json');
  showSaveToast();
});

// ===== 初始化 =====
// 将 sidebar tab 按 panelConfig.moduleOrder 重排
function applyTabOrder() {
  const list = document.querySelector('.tab-list');
  panelConfig.moduleOrder.forEach(id => {
    const tab = list.querySelector(`.tab-item[data-tab="${id}"]`);
    if (tab) list.appendChild(tab);
  });
}

async function init() {
  const cfg = await loadConfig();
  panelConfig = Object.assign({
    moduleOrder: [...MODULE_ORDER_DEFAULT],
    hiddenModules: [],
    hiddenFields: [],
    customCities: [],
    customIndustries: [],
  }, cfg);

  applyTabOrder();

  resumeData = await loadResumeData();
  normalizeEmptyPlaceholderEntries(resumeData);

  setupTabDragDrop();
  setupModuleEyeButtons();
  setupFieldEyeButtons();

  loadBasic(resumeData.basic);
  renderEducationList();
  renderInternshipList();
  loadJobTarget(resumeData.jobTarget);
  loadSkills(resumeData.skills);
  renderAwardsList();
  renderProjectsList();
  renderCampusList();
  renderCustomList();
}

// ===== 中文字段修改时提示更新英文 =====
function setupEnSyncReminder() {
  let debounceMap = new WeakMap();

  document.addEventListener('input', (e) => {
    const input = e.target;
    if (!input.matches('input, textarea')) return;

    const group = input.closest('.form-group');
    if (!group) return;

    // 如果自身是 EN 字段，不处理
    if (group.querySelector('.lang-tag')) return;

    // 找下一个兄弟 form-group 是否是 EN 字段
    const nextGroup = group.nextElementSibling;
    if (!nextGroup || !nextGroup.querySelector('.lang-tag')) return;

    const enInput = nextGroup.querySelector('input, textarea');
    if (!enInput) return;

    // 防抖：同一个 input 1 秒内只提示一次
    clearTimeout(debounceMap.get(input));
    debounceMap.set(input, setTimeout(() => {
      // 移除已有提示
      const old = nextGroup.querySelector('.en-sync-hint');
      if (old) old.remove();

      const hint = document.createElement('div');
      hint.className = 'en-sync-hint';
      hint.textContent = '中文已修改，请同步更新英文';
      nextGroup.appendChild(hint);

      // 编辑 EN 字段后自动消失
      const dismiss = () => {
        hint.remove();
        enInput.removeEventListener('input', dismiss);
      };
      enInput.addEventListener('input', dismiss);

      // 8 秒后自动消失
      setTimeout(() => hint.remove(), 8000);
    }, 600));
  });
}

document.addEventListener('DOMContentLoaded', () => {
  init().then(() => setupEnSyncReminder());
});
