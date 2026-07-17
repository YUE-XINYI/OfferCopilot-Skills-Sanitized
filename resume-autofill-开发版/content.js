(() => {
  // 防止重复注入
  if (window.__resumeAutofillInjected) return;
  window.__resumeAutofillInjected = true;

  console.log('[Resume Autofill] content.js 注入成功，URL：', location.href);

  let currentFocusedElement = null;

  // 可能是输入交互元素的选择器
  const FOCUSABLE_SELECTORS = [
    'input',
    'textarea',
    'select',
    '[contenteditable="true"]',
    '[contenteditable=""]',
    '[role="textbox"]',
    '[role="combobox"]',
    '[role="listbox"]',
    '[role="spinbutton"]',
    '[class*="input"]',
    '[class*="select"]',
    '[class*="picker"]',
    '[class*="dropdown"]',
    '[class*="editor"]',
    '[class*="field"]',
  ];

  function isFocusable(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toUpperCase();
    // 排除 body/html/button
    if (tag === 'BODY' || tag === 'HTML') return false;
    if (tag === 'BUTTON') return false;
    if (el.getAttribute('role') === 'button') return false;
    // 原生输入元素直接通过
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return true;
    // 匹配扩展选择器
    return FOCUSABLE_SELECTORS.some(sel => {
      try { return el.matches(sel); } catch (_) { return false; }
    });
  }

  function extractFieldLabel(el) {
    // 1. 关联 label[for]
    if (el.id) {
      const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (label?.innerText?.trim()) return label.innerText.trim();
    }
    // 2. 最近的父级 label
    const parentLabel = el.closest('label');
    if (parentLabel?.innerText?.trim()) return parentLabel.innerText.trim();

    // 3. 前一个兄弟元素（label 和 input 常为兄弟节点）
    const prev = el.previousElementSibling;
    if (prev?.innerText?.trim()) return prev.innerText.trim();

    // 4. 父元素的前一个兄弟（label 在 input 父 div 之前）
    const parentPrev = el.parentElement?.previousElementSibling;
    if (parentPrev?.innerText?.trim()) return parentPrev.innerText.trim();

    // 5. placeholder
    if (el.placeholder?.trim()) return el.placeholder.trim();

    // 6. aria-label
    if (el.getAttribute('aria-label')?.trim()) return el.getAttribute('aria-label').trim();

    // 7. aria-placeholder
    if (el.getAttribute('aria-placeholder')?.trim()) return el.getAttribute('aria-placeholder').trim();

    // 8. name 属性
    if (el.name?.trim()) return el.name.trim();

    // 9. 向上最多 3 层，取包含短文字的祖先文本
    let ancestor = el.parentElement;
    for (let i = 0; i < 3; i++) {
      if (!ancestor) break;
      const text = ancestor.innerText?.trim();
      if (text && text.length < 20) return text;
      ancestor = ancestor.parentElement;
    }

    return '未知字段';
  }

  function getFieldType(el) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'select') return 'select';
    if (tag === 'textarea') return 'textarea';
    if (tag === 'input') return el.type || 'text';
    return tag;
  }


  // 防抖：同一元素 100ms 内重复触发只发一次
  let lastEl = null;
  let debounceTimer = null;

  function handleFocus(e) {
    const el = e.target;

    if (!isFocusable(el)) return;
    if (el === lastEl) return;

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      lastEl = el;
      currentFocusedElement = el;
    }, 100);
  }

  // ===== SPA 路由监听 =====
  let lastUrl = location.href;

  function initListeners() {
    document.removeEventListener('focusin', handleFocus, true);
    document.removeEventListener('click',   handleFocus, true);
    document.addEventListener('focusin', handleFocus, true);
    document.addEventListener('click',   handleFocus, true);
    // 路由切换时重置焦点状态
    lastEl = null;
    currentFocusedElement = null;
    // ===== 修复四：注入同域 iframe =====
    injectIntoIframes();
  }

  // ===== 修复四：监听 iframe 内部表单 =====
  function injectIntoIframes() {
    document.querySelectorAll('iframe').forEach(iframe => {
      try {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!doc || !doc.body) return;
        doc.removeEventListener('focusin',   handleFocus, true);
        doc.removeEventListener('click',     handleFocus, true);
        doc.addEventListener('focusin',   handleFocus, true);
        doc.addEventListener('click',     handleFocus, true);
        doc.addEventListener('mousedown', (e) => {
          setTimeout(() => handleFocus(e), 100);
        }, true);
        // 给 iframe 内字段打 uid
        let iframeUid = 0;
        doc.querySelectorAll(FOCUSABLE_SELECTORS.join(',') + ', input, textarea, select')
          .forEach(el => {
            if (!el.dataset.autofillUid) {
              el.dataset.autofillUid = `iframe-${++iframeUid}`;
            }
          });
        console.log('[Resume Autofill] 已注入 iframe，字段数：', iframeUid);
      } catch (_) {
        // 跨域 iframe 跳过
      }
    });
  }

  function onUrlChange() {
    setTimeout(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        initListeners();
      }
    }, 500);
  }

  // 拦截 pushState / replaceState（主流 SPA 路由方式）
  const _pushState = history.pushState;
  history.pushState = function (...args) {
    _pushState.apply(this, args);
    onUrlChange();
  };

  const _replaceState = history.replaceState;
  history.replaceState = function (...args) {
    _replaceState.apply(this, args);
    onUrlChange();
  };

  // 浏览器前进 / 后退
  window.addEventListener('popstate', onUrlChange);

  // DOM 变化兜底（部分 SPA 不改变 URL）
  // document_start 时 body 可能还不存在，等 DOM 就绪后再挂
  function attachMutationObserver() {
    const target = document.body || document.documentElement;
    const observer = new MutationObserver(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        initWithRetry();
      }
      // iframe 新增时也尝试注入
      injectIntoIframes();
    });
    observer.observe(target, { childList: true, subtree: true });
  }

  if (document.body) {
    attachMutationObserver();
  } else {
    document.addEventListener('DOMContentLoaded', attachMutationObserver, { once: true });
  }

  // ===== 修复三：带重试的初始化 =====
  let retryCount = 0;

  function initWithRetry() {
    const inputs = document.querySelectorAll(
      'input, textarea, select, [contenteditable]'
    );
    if (inputs.length === 0 && retryCount < 5) {
      retryCount++;
      console.log(`[Resume Autofill] 未找到表单字段，${retryCount}秒后重试...`);
      setTimeout(initWithRetry, 1000);
      return;
    }
    retryCount = 0;
    initListeners();
    console.log(`[Resume Autofill] 监听已挂载，找到 ${inputs.length} 个字段`);
  }

  // 初始化执行一次（带重试）
  initWithRetry();

  // 填写单个原生 input/textarea/select
  function fillNativeInput(el, value) {
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
      el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype,
      'value'
    );
    if (nativeInputValueSetter && nativeInputValueSetter.set) {
      nativeInputValueSetter.set.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  function fillSelect(el, value) {
    const options = Array.from(el.options);
    const match = options.find(o => o.text === value || o.value === value);
    if (match) {
      el.value = match.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    return false;
  }

  function fillRadio(name, value) {
    const radios = document.querySelectorAll(`input[type="radio"][name="${name}"]`);
    for (const radio of radios) {
      const label = extractFieldLabel(radio);
      if (radio.value === value || label === value) {
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    }
    return false;
  }

  function fillCheckbox(selector, value) {
    const el = document.querySelector(selector);
    if (!el) return false;
    const shouldCheck = value === true || value === 'true' || value === '1';
    if (el.checked !== shouldCheck) {
      el.checked = shouldCheck;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return true;
  }

  function fillField(el, value, type) {
    try {
      if (!el) return false;
      switch (type) {
        case 'select':
          return fillSelect(el, value);
        case 'radio':
          return fillRadio(el.name, value);
        case 'checkbox':
          el.checked = !!value;
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        default:
          fillNativeInput(el, value);
          return true;
      }
    } catch (e) {
      return false;
    }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'FILL_FIELD') {
      const el = currentFocusedElement;
      if (!el) {
        sendResponse({ success: false, error: '没有焦点输入框' });
        return true;
      }
      const ok = fillField(el, message.value, getFieldType(el));
      sendResponse({ success: ok });
      return true;
    }
  });
})();
