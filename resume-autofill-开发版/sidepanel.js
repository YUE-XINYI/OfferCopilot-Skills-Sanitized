let resumeData = null;
let currentLang = localStorage.getItem('sidepanelLang') || 'zh'; // 'zh' | 'en'

// 面板配置（从 options 同步）
const MODULE_ORDER_DEFAULT = ['basic', 'education', 'internship', 'job', 'skills', 'awards', 'projects', 'campus'];
let panelConfig = {
  moduleOrder: [...MODULE_ORDER_DEFAULT],
  hiddenModules: [],
  hiddenFields: [],
};

async function loadPanelConfig() {
  const cfg = await loadConfig();
  panelConfig = Object.assign({
    moduleOrder: [...MODULE_ORDER_DEFAULT],
    hiddenModules: [],
    hiddenFields: [],
  }, cfg);
}

function copyText(text) {
  // navigator.clipboard 在 sidepanel 失焦时会被拒绝，用 fallback
  if (navigator.clipboard && document.hasFocus()) {
    return navigator.clipboard.writeText(text);
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
  return Promise.resolve();
}

function makeChip(label, value) {
  const chip = document.createElement('span');
  chip.className = 'value-chip';
  chip.title = `点击填写 · 长按/右键复制`;
  chip.textContent = value || '—';

  if (String(value).includes('\n')) {
    chip.classList.add('value-chip-multiline');
  }

  let pressTimer = null;
  let didLongPress = false;

  chip.addEventListener('pointerdown', () => {
    didLongPress = false;
    pressTimer = setTimeout(() => {
      didLongPress = true;
      copyText(String(value)).then(() => showCopyToast(chip));
    }, 500);
  });

  chip.addEventListener('pointerup', () => {
    clearTimeout(pressTimer);
    if (!didLongPress) {
      fillToPage(String(value));
    }
  });

  chip.addEventListener('pointerleave', () => {
    clearTimeout(pressTimer);
  });

  chip.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    clearTimeout(pressTimer);
    didLongPress = true;
    copyText(String(value)).then(() => showCopyToast(chip));
  });

  return chip;
}

function showCopyToast(anchor) {
  const toast = document.createElement('span');
  toast.className = 'copy-toast';
  toast.textContent = '已复制';
  document.body.appendChild(toast);
  const rect = anchor.getBoundingClientRect();
  toast.style.left = rect.left + rect.width / 2 + 'px';
  toast.style.top = rect.top - 6 + 'px';
  setTimeout(() => toast.remove(), 1200);
}

function makeRow(label, value) {
  if (!value && value !== 0) return null;
  const row = document.createElement('div');
  row.className = 'field-row';

  const lbl = document.createElement('span');
  lbl.className = 'field-label';
  lbl.textContent = label + '：';

  row.appendChild(lbl);
  row.appendChild(makeChip(label, value));
  return row;
}

function appendRow(container, label, value) {
  const row = makeRow(label, value);
  if (row) container.appendChild(row);
}

// description 类字段：占满两列，允许换行，超出可滚动
function makeDescItem(label, value) {
  if (!value) return null;
  const item = document.createElement('div');
  item.className = 'sub-chip-item';
  item.style.gridColumn = '1 / -1';

  const lbl = document.createElement('span');
  lbl.className = 'field-label';
  lbl.textContent = label + '：';

  const chip = makeChip(label, value);
  chip.style.whiteSpace = 'pre-wrap';
  chip.style.height = 'auto';
  chip.style.maxHeight = '120px';
  chip.style.maxWidth = '100%';
  chip.style.overflowY = 'auto';
  chip.style.fontSize = '12px';
  chip.style.color = '#555';
  chip.style.lineHeight = '1.5';
  chip.style.textAlign = 'left';
  chip.style.cursor = 'pointer';
  chip.style.display = 'block';

  item.appendChild(lbl);
  item.appendChild(chip);
  return item;
}

function makeSubChipItem(label, value, options = {}) {
  if (!value && value !== 0) return null;
  const item = document.createElement('div');
  item.className = 'sub-chip-item';
  if (options.fullWidth) item.style.gridColumn = '1 / -1';

  const lbl = document.createElement('span');
  lbl.className = 'field-label';
  lbl.textContent = label + '：';

  const chip = makeChip(label, value);
  if (options.multiline || String(value).includes('\n')) {
    chip.style.whiteSpace = 'pre-wrap';
    chip.style.height = 'auto';
    chip.style.maxHeight = options.maxHeight || '80px';
    chip.style.overflowY = 'auto';
    chip.style.fontSize = '12px';
    chip.style.lineHeight = '1.5';
    chip.style.textAlign = 'left';
    chip.style.justifyContent = 'flex-start';
    chip.style.display = 'block';
  }

  item.appendChild(lbl);
  item.appendChild(chip);
  return item;
}

// 把 extraFields 渲染为 chip 行（供各模块复用）
function appendExtraFieldChips(grid, extraFields) {
  const isEn = currentLang === 'en';
  (extraFields || []).filter(f => f.label && (f.value || f.valueEn)).forEach(f => {
    const displayValue = isEn && f.valueEn ? f.valueEn : f.value;
    if (!displayValue) return;
    const item = document.createElement('div');
    item.className = 'sub-chip-item';
    const lbl = document.createElement('span');
    lbl.className = 'field-label';
    lbl.textContent = f.label + '：';
    item.appendChild(lbl);
    item.appendChild(makeChip(f.label, displayValue));
    grid.appendChild(item);
  });
}

// ===== 渲染基本信息 =====
function renderBasic(data) {
  const body = document.getElementById('body-basic');
  body.innerHTML = '';

  const isEn = currentLang === 'en';
  const fv = (key) => !panelConfig.hiddenFields.includes(key);

  const visible = [
    ['name', '姓名', isEn ? (data.nameEn || data.name) : data.name],
    ['currentCity', '现居城市', isEn ? (data.currentCityEn || data.currentCity) : data.currentCity],
    ['availableDate', '最早到岗', data.availableDate],
  ];
  visible.forEach(([key, label, value]) => {
    if (fv(key)) appendRow(body, label, value);
  });

  const moreBtn = document.createElement('button');
  moreBtn.className = 'more-btn';
  moreBtn.textContent = '更多';

  const hiddenFieldsEl = document.createElement('div');
  hiddenFieldsEl.className = 'hidden-fields';
  if (fv('phone')) appendRow(hiddenFieldsEl, isEn ? '手机（美国）' : '手机（国内）', isEn ? (data.phoneUS || data.phone) : data.phone);
  if (!isEn && fv('phoneUS') && data.phoneUS) appendRow(hiddenFieldsEl, '手机（美国）', data.phoneUS);
  if (fv('email')) appendRow(hiddenFieldsEl, '邮箱', data.email);
  if (fv('wechat')) appendRow(hiddenFieldsEl, '微信', data.wechat);
  if (fv('gender')) appendRow(hiddenFieldsEl, '性别', data.gender);
  if (fv('birth')) appendRow(hiddenFieldsEl, '出生年月', data.birth);
  if (fv('idCard')) appendRow(hiddenFieldsEl, '身份证号', data.idCard);
  if (fv('personalSite')) appendRow(hiddenFieldsEl, '个人网站', data.personalSite);
  if (fv('address')) appendRow(hiddenFieldsEl, isEn ? '住址' : '家庭住址', isEn ? (data.addressEn || data.address) : data.address);
  if (!isEn && fv('addressEn') && data.addressEn) appendRow(hiddenFieldsEl, '住址（英文）', data.addressEn);
  if (fv('postcode')) appendRow(hiddenFieldsEl, '邮政编码', data.postcode);
  (data.extraFields || []).filter(f => f.label && f.value).forEach(f => {
    appendRow(hiddenFieldsEl, f.label, f.value);
  });

  moreBtn.addEventListener('click', () => {
    hiddenFieldsEl.classList.toggle('open');
    moreBtn.textContent = hiddenFieldsEl.classList.contains('open') ? '收起' : '更多';
  });

  const moreRow = document.createElement('div');
  moreRow.className = 'field-row';
  moreRow.appendChild(moreBtn);
  body.appendChild(moreRow);
  body.appendChild(hiddenFieldsEl);
}

// ===== 渲染教育背景 =====
function renderEducation(educations) {
  const body = document.getElementById('body-education');
  body.innerHTML = '';

  if (!educations || educations.length === 0) {
    body.innerHTML = '<div class="empty-tip">暂无教育经历</div>';
    return;
  }

  const isEn = currentLang === 'en';

  educations.forEach((edu, idx) => {
    if (edu._hidden) return;
    const card = document.createElement('div');
    card.className = 'entry-card';

    const header = document.createElement('div');
    header.className = 'entry-card-header';

    const info = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'entry-title';
    title.textContent = (isEn ? (edu.schoolEn || edu.school) : edu.school) || '（未填写）';
    const subtitle = document.createElement('div');
    subtitle.className = 'entry-subtitle';
    subtitle.textContent = [
      isEn ? (edu.degreeEn || edu.degree) : edu.degree,
      isEn ? (edu.majorEn || edu.major) : edu.major
    ].filter(Boolean).join(' · ');
    info.appendChild(title);
    info.appendChild(subtitle);

    const toggle = document.createElement('span');
    toggle.className = 'entry-toggle';
    toggle.textContent = '▼';

    header.appendChild(info);
    header.appendChild(toggle);

    const entryBody = document.createElement('div');
    entryBody.className = 'entry-body';

    const grid = document.createElement('div');
    grid.className = 'sub-chips';

    const subFields = [
      ['学校', isEn ? (edu.schoolEn || edu.school) : edu.school],
      ['学院', isEn ? (edu.facultyEn || edu.faculty) : edu.faculty],
      ['学位', isEn ? (edu.degreeEn || edu.degree) : edu.degree],
      ['专业', isEn ? (edu.majorEn || edu.major) : edu.major],
      ['所在地', isEn ? (edu.locationEn || edu.location) : edu.location],
      ['开始时间', edu.start],
      ['结束时间', edu.end],
    ];
    if (edu.gpa) subFields.push(['GPA', edu.gpa]);

    subFields.forEach(([label, value]) => {
      if (!value) return;
      const item = document.createElement('div');
      item.className = 'sub-chip-item';
      const lbl = document.createElement('span');
      lbl.className = 'field-label';
      lbl.textContent = label + '：';
      item.appendChild(lbl);
      item.appendChild(makeChip(label, value));
      grid.appendChild(item);
    });
    appendExtraFieldChips(grid, edu.extraFields);
    entryBody.appendChild(grid);

    header.addEventListener('click', () => {
      entryBody.classList.toggle('open');
      toggle.textContent = entryBody.classList.contains('open') ? '▲' : '▼';
    });

    card.appendChild(header);
    card.appendChild(entryBody);
    body.appendChild(card);
  });
}

// ===== 渲染实习经历 =====
function renderInternship(internships) {
  const body = document.getElementById('body-internship');
  body.innerHTML = '';

  if (!internships || internships.length === 0) {
    body.innerHTML = '<div class="empty-tip">暂无实习经历</div>';
    return;
  }

  const isEn = currentLang === 'en';

  internships.forEach((intern) => {
    if (intern._hidden) return;
    const card = document.createElement('div');
    card.className = 'entry-card';

    const header = document.createElement('div');
    header.className = 'entry-card-header';

    const info = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'entry-title';
    title.textContent = (isEn ? (intern.companyEn || intern.company) : intern.company) || '（未填写）';
    const subtitle = document.createElement('div');
    subtitle.className = 'entry-subtitle';
    subtitle.textContent = isEn ? (intern.titleEn || intern.title || '') : (intern.title || '');
    info.appendChild(title);
    info.appendChild(subtitle);

    const toggle = document.createElement('span');
    toggle.className = 'entry-toggle';
    toggle.textContent = '▼';

    header.appendChild(info);
    header.appendChild(toggle);

    const entryBody = document.createElement('div');
    entryBody.className = 'entry-body';

    const grid = document.createElement('div');
    grid.className = 'sub-chips';

    const subFields = [
      ['公司', isEn ? (intern.companyEn || intern.company) : intern.company],
      ['部门', isEn ? (intern.departmentEn || intern.department) : intern.department],
      ['职位', isEn ? (intern.titleEn || intern.title) : intern.title],
      ['开始时间', intern.start],
      ['结束时间', intern.end],
      ['工作城市', isEn ? (intern.cityEn || intern.city) : intern.city],
    ];

    subFields.forEach(([label, value]) => {
      if (!value) return;
      const item = document.createElement('div');
      item.className = 'sub-chip-item';
      const lbl = document.createElement('span');
      lbl.className = 'field-label';
      lbl.textContent = label + '：';
      item.appendChild(lbl);
      item.appendChild(makeChip(label, value));
      grid.appendChild(item);
    });

    const descItem = makeDescItem('工作描述', isEn ? (intern.descriptionEn || intern.description) : intern.description);
    if (descItem) grid.appendChild(descItem);
    appendExtraFieldChips(grid, intern.extraFields);

    entryBody.appendChild(grid);

    header.addEventListener('click', () => {
      entryBody.classList.toggle('open');
      toggle.textContent = entryBody.classList.contains('open') ? '▲' : '▼';
    });

    card.appendChild(header);
    card.appendChild(entryBody);
    body.appendChild(card);
  });
}

// ===== 渲染求职意向 =====
function renderJobTarget(jobTarget) {
  const body = document.getElementById('body-job');
  body.innerHTML = '';

  const isEn = currentLang === 'en';
  appendRow(body, '期望岗位', isEn ? (jobTarget.positionEn || jobTarget.position) : jobTarget.position);
  appendRow(body, '实习类型', jobTarget.type);
  appendRow(body, '实习时长', jobTarget.duration);
  if (jobTarget.salary) appendRow(body, '期望薪资', jobTarget.salary);

  // 期望城市（每个城市一个 chip）
  if (jobTarget.cities && jobTarget.cities.length > 0) {
    const row = document.createElement('div');
    row.className = 'field-row';
    const lbl = document.createElement('span');
    lbl.className = 'field-label';
    lbl.textContent = '期望城市：';
    row.appendChild(lbl);
    jobTarget.cities.forEach(city => row.appendChild(makeChip('城市', city)));
    body.appendChild(row);
  }

  // 期望行业
  if (jobTarget.industry && jobTarget.industry.length > 0) {
    const row = document.createElement('div');
    row.className = 'field-row';
    const lbl = document.createElement('span');
    lbl.className = 'field-label';
    lbl.textContent = '期望行业：';
    row.appendChild(lbl);
    jobTarget.industry.forEach(ind => row.appendChild(makeChip('行业', ind)));
    body.appendChild(row);
  }
}

// ===== 渲染技能 =====
function renderSkills(skills) {
  const body = document.getElementById('body-skills');
  body.innerHTML = '';

  // 编程语言
  if (skills.languages && skills.languages.length > 0) {
    const row = document.createElement('div');
    row.className = 'field-row';
    const lbl = document.createElement('span');
    lbl.className = 'field-label';
    lbl.textContent = '编程语言：';
    row.appendChild(lbl);
    skills.languages.forEach(lang => row.appendChild(makeChip('技能', lang)));
    body.appendChild(row);
  }

  // 工具
  if (skills.tools && skills.tools.length > 0) {
    const row = document.createElement('div');
    row.className = 'field-row';
    const lbl = document.createElement('span');
    lbl.className = 'field-label';
    lbl.textContent = '常用工具：';
    row.appendChild(lbl);
    skills.tools.forEach(tool => row.appendChild(makeChip('工具', tool)));
    body.appendChild(row);
  }

  appendRow(body, '英语水平', skills.english);
  appendRow(body, '中文水平', skills.chinese);
}

// ===== 渲染奖项荣誉 =====
function renderAwards(awards) {
  const body = document.getElementById('body-awards');
  body.innerHTML = '';

  if (!awards || awards.length === 0) {
    body.innerHTML = '<div class="empty-tip">暂无奖项</div>';
    return;
  }

  const isEn = currentLang === 'en';

  awards.forEach((award) => {
    if (award._hidden) return;
    const card = document.createElement('div');
    card.className = 'entry-card';

    const header = document.createElement('div');
    header.className = 'entry-card-header';

    const info = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'entry-title';
    title.textContent = (isEn ? (award.nameEn || award.name) : award.name) || '（未填写）';
    const subtitle = document.createElement('div');
    subtitle.className = 'entry-subtitle';
    subtitle.textContent = award.date || '';
    info.appendChild(title);
    info.appendChild(subtitle);

    const toggle = document.createElement('span');
    toggle.className = 'entry-toggle';
    toggle.textContent = '▼';

    header.appendChild(info);
    header.appendChild(toggle);

    const entryBody = document.createElement('div');
    entryBody.className = 'entry-body';

    const grid = document.createElement('div');
    grid.className = 'sub-chips';
    [
      ['奖项名称', isEn ? (award.nameEn || award.name) : award.name],
      ['颁发机构', isEn ? (award.organizationEn || award.organization) : award.organization],
      ['获奖时间', award.date],
    ].forEach(([label, value]) => {
      if (!value) return;
      const item = document.createElement('div');
      item.className = 'sub-chip-item';
      const lbl = document.createElement('span');
      lbl.className = 'field-label';
      lbl.textContent = label + '：';
      item.appendChild(lbl);
      item.appendChild(makeChip(label, value));
      grid.appendChild(item);
    });

    const descItem = makeDescItem('描述', isEn ? (award.descriptionEn || award.description) : award.description);
    if (descItem) grid.appendChild(descItem);
    appendExtraFieldChips(grid, award.extraFields);

    entryBody.appendChild(grid);

    header.addEventListener('click', () => {
      entryBody.classList.toggle('open');
      toggle.textContent = entryBody.classList.contains('open') ? '▲' : '▼';
    });

    card.appendChild(header);
    card.appendChild(entryBody);
    body.appendChild(card);
  });
}

// ===== 渲染项目经历 =====
function renderProjects(projects) {
  const body = document.getElementById('body-projects');
  body.innerHTML = '';

  if (!projects || projects.length === 0) {
    body.innerHTML = '<div class="empty-tip">暂无项目经历</div>';
    return;
  }

  const isEn = currentLang === 'en';

  projects.forEach((proj) => {
    if (proj._hidden) return;
    const card = document.createElement('div');
    card.className = 'entry-card';

    const header = document.createElement('div');
    header.className = 'entry-card-header';

    const info = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'entry-title';
    title.textContent = (isEn ? (proj.nameEn || proj.name) : proj.name) || '（未填写）';
    const subtitle = document.createElement('div');
    subtitle.className = 'entry-subtitle';
    subtitle.textContent = [proj.role, proj.type].filter(Boolean).join(' · ');
    info.appendChild(title);
    info.appendChild(subtitle);

    const toggle = document.createElement('span');
    toggle.className = 'entry-toggle';
    toggle.textContent = '▼';

    header.appendChild(info);
    header.appendChild(toggle);

    const entryBody = document.createElement('div');
    entryBody.className = 'entry-body';

    const grid = document.createElement('div');
    grid.className = 'sub-chips';
    [
      ['项目名称', isEn ? (proj.nameEn || proj.name) : proj.name],
      ['类型', proj.type],
      ['角色', isEn ? (proj.roleEn || proj.role) : proj.role],
      ['所属组织', isEn ? (proj.organizationEn || proj.organization) : proj.organization],
      ['开始时间', proj.start],
      ['结束时间', proj.end],
    ].forEach(([label, value]) => {
      if (!value) return;
      const item = document.createElement('div');
      item.className = 'sub-chip-item';
      const lbl = document.createElement('span');
      lbl.className = 'field-label';
      lbl.textContent = label + '：';
      item.appendChild(lbl);
      item.appendChild(makeChip(label, value));
      grid.appendChild(item);
    });

    const urlItem = makeDescItem('项目链接', proj.url);
    if (urlItem) grid.appendChild(urlItem);
    const descItem = makeDescItem('项目描述', isEn ? (proj.descriptionEn || proj.description) : proj.description);
    if (descItem) grid.appendChild(descItem);
    appendExtraFieldChips(grid, proj.extraFields);

    entryBody.appendChild(grid);

    header.addEventListener('click', () => {
      entryBody.classList.toggle('open');
      toggle.textContent = entryBody.classList.contains('open') ? '▲' : '▼';
    });

    card.appendChild(header);
    card.appendChild(entryBody);
    body.appendChild(card);
  });
}

// ===== 渲染校园经历 =====
function renderCampus(activities) {
  const body = document.getElementById('body-campus');
  body.innerHTML = '';

  if (!activities || activities.length === 0) {
    body.innerHTML = '<div class="empty-tip">暂无校园经历</div>';
    return;
  }

  const isEn = currentLang === 'en';

  activities.forEach((act) => {
    if (act._hidden) return;
    const card = document.createElement('div');
    card.className = 'entry-card';

    const header = document.createElement('div');
    header.className = 'entry-card-header';

    const info = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'entry-title';
    title.textContent = (isEn ? (act.nameEn || act.name) : act.name) || '（未填写）';
    const subtitle = document.createElement('div');
    subtitle.className = 'entry-subtitle';
    const role = isEn ? (act.roleEn || act.role) : act.role;
    subtitle.textContent = [role, act.start && act.end ? `${act.start} ~ ${act.end}` : ''].filter(Boolean).join(' · ');
    info.appendChild(title);
    info.appendChild(subtitle);

    const toggle = document.createElement('span');
    toggle.className = 'entry-toggle';
    toggle.textContent = '▼';

    header.appendChild(info);
    header.appendChild(toggle);

    const entryBody = document.createElement('div');
    entryBody.className = 'entry-body';

    const grid = document.createElement('div');
    grid.className = 'sub-chips';
    [
      ['活动名称', isEn ? (act.nameEn || act.name) : act.name],
      ['职位/角色', isEn ? (act.roleEn || act.role) : act.role],
      ['开始时间', act.start],
      ['结束时间', act.end],
    ].forEach(([label, value]) => {
      if (!value) return;
      const item = document.createElement('div');
      item.className = 'sub-chip-item';
      const lbl = document.createElement('span');
      lbl.className = 'field-label';
      lbl.textContent = label + '：';
      item.appendChild(lbl);
      item.appendChild(makeChip(label, value));
      grid.appendChild(item);
    });
    const descItem = makeDescItem('描述', isEn ? (act.descriptionEn || act.description) : act.description);
    if (descItem) grid.appendChild(descItem);
    appendExtraFieldChips(grid, act.extraFields);

    entryBody.appendChild(grid);

    header.addEventListener('click', () => {
      entryBody.classList.toggle('open');
      toggle.textContent = entryBody.classList.contains('open') ? '▲' : '▼';
    });

    card.appendChild(header);
    card.appendChild(entryBody);
    body.appendChild(card);
  });
}

// ===== 渲染自定义模块（每个模块独立显示） =====
function renderCustomModules(content, customData) {
  // 清除上次渲染的自定义模块 div
  content.querySelectorAll('[data-custom-module]').forEach(el => el.remove());

  (customData || []).forEach((mod, idx) => {
    if (!mod.name) return;

    const moduleEl = document.createElement('div');
    moduleEl.className = 'module';
    moduleEl.dataset.customModule = idx;

    const headerEl = document.createElement('div');
    headerEl.className = 'module-header';
    headerEl.textContent = mod.name;

    const bodyEl = document.createElement('div');
    bodyEl.className = 'module-body';

    moduleEl.appendChild(headerEl);
    moduleEl.appendChild(bodyEl);
    content.appendChild(moduleEl);

    // 兼容旧格式
    const entries = mod.entries || (mod.fields ? [{ fields: mod.fields }] : []);
    const visibleEntries = entries.filter(e => !e._hidden);

    if (visibleEntries.length === 0) {
      bodyEl.innerHTML = '<div class="empty-tip">暂无内容</div>';
      return;
    }

    const moduleGrid = document.createElement('div');
    moduleGrid.className = 'sub-chips';
    const moduleNameItem = makeSubChipItem('模块名称', mod.name, { fullWidth: true });
    if (moduleNameItem) moduleGrid.appendChild(moduleNameItem);
    bodyEl.appendChild(moduleGrid);

    visibleEntries.forEach((entry) => {
      const card = document.createElement('div');
      card.className = 'entry-card';

      const header = document.createElement('div');
      header.className = 'entry-card-header';

      const info = document.createElement('div');
      const titleEl = document.createElement('div');
      titleEl.className = 'entry-title';
      titleEl.textContent = entry.name || '（未命名）';
      info.appendChild(titleEl);

      const toggle = document.createElement('span');
      toggle.className = 'entry-toggle';
      toggle.textContent = '▼';

      header.appendChild(info);
      header.appendChild(toggle);

      const entryBody = document.createElement('div');
      entryBody.className = 'entry-body';

      const grid = document.createElement('div');
      grid.className = 'sub-chips';

      const nameItem = makeSubChipItem('分类名称', entry.name, { fullWidth: true });
      if (nameItem) grid.appendChild(nameItem);

      (entry.fields || []).forEach(({ key, value }) => {
        const item = makeSubChipItem(key || '字段', value, { fullWidth: String(value || '').includes('\n') });
        if (item) grid.appendChild(item);
      });

      entryBody.appendChild(grid);

      header.addEventListener('click', () => {
        entryBody.classList.toggle('open');
        toggle.textContent = entryBody.classList.contains('open') ? '▲' : '▼';
      });

      card.appendChild(header);
      card.appendChild(entryBody);
      bodyEl.appendChild(card);
    });
  });
}

// ===== 渲染全部 =====
function renderAll(data) {
  if (!data) return;

  // 应用模块排序
  const content = document.getElementById('content');
  panelConfig.moduleOrder.forEach(id => {
    const el = document.getElementById(`module-${id}`);
    if (el) content.appendChild(el);
  });

  // 应用模块可见性
  MODULE_ORDER_DEFAULT.forEach(id => {
    const el = document.getElementById(`module-${id}`);
    if (el) el.style.display = panelConfig.hiddenModules.includes(id) ? 'none' : '';
  });

  const hm = panelConfig.hiddenModules;
  if (!hm.includes('basic') && data.basic)       renderBasic(data.basic);
  if (!hm.includes('education') && data.education) renderEducation(data.education);
  if (!hm.includes('internship') && data.internship) renderInternship(data.internship);
  if (!hm.includes('job') && data.jobTarget)      renderJobTarget(data.jobTarget);
  if (!hm.includes('skills') && data.skills)      renderSkills(data.skills);
  if (!hm.includes('awards'))  renderAwards(data.awards || []);
  if (!hm.includes('projects')) renderProjects(data.projects || []);
  if (!hm.includes('campus'))  renderCampus(data.campusActivities || []);
  renderCustomModules(content, data.custom || []);
}


// ===== 点击填写到页面 =====
async function fillToPage(value) {
  try {
    const [tab] = await new Promise(r => chrome.tabs.query({ active: true, currentWindow: true }, r));
    if (!tab) return;
    chrome.tabs.sendMessage(tab.id, { type: 'FILL_FIELD', value }).catch(() => {});
  } catch {}
}

// ===== 中英文切换 =====
function setupLangToggle() {
  const btnZh = document.getElementById('btn-lang-zh');
  const btnEn = document.getElementById('btn-lang-en');

  // 恢复保存的语言
  if (currentLang === 'en') {
    btnZh.classList.remove('active');
    btnEn.classList.add('active');
  }

  function switchLang(lang) {
    currentLang = lang;
    localStorage.setItem('sidepanelLang', lang);
    btnZh.classList.toggle('active', lang === 'zh');
    btnEn.classList.toggle('active', lang === 'en');
    renderAll(resumeData);
  }

  btnZh.addEventListener('click', () => switchLang('zh'));
  btnEn.addEventListener('click', () => switchLang('en'));
}

// ===== 初始化 =====
async function init() {
  await loadPanelConfig();
  resumeData = await loadResumeData();
  renderAll(resumeData);

  setupLangToggle();

  // 按钮事件
  document.getElementById('btn-options').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
}


document.addEventListener('DOMContentLoaded', init);
