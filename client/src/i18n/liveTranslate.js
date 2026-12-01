import { phraseTranslations } from './phraseTranslations';

// Live document translator.
//
// Most of the portal is written with English strings directly in JSX. To make
// the language switch change *all* visible text (not only the strings wired to
// t()), we translate the rendered text nodes and the common accessibility
// attributes using the phrase dictionary, and keep observing for re-renders.

const textState = new WeakMap();
const attrState = new WeakMap();
const lowerIndexCache = new WeakMap();

// Exact lookup first, then a case-insensitive index so small casing
// differences (e.g. "Real-time port availability map") still translate.
const lookupPhrase = (lang, phrase) => {
  const dictionary = phraseTranslations[lang] || {};
  const exact = dictionary[phrase];
  if (exact) return exact;

  let lower = lowerIndexCache.get(dictionary);
  if (!lower) {
    lower = new Map();
    Object.keys(dictionary).forEach((key) => {
      const normalized = key.toLowerCase();
      if (!lower.has(normalized)) lower.set(normalized, dictionary[key]);
    });
    lowerIndexCache.set(dictionary, lower);
  }
  return lower.get(phrase.toLowerCase());
};
const ATTRS = ['placeholder', 'title', 'aria-label'];
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE']);

const sourceOfText = (node) => {
  const record = textState.get(node);
  const current = node.nodeValue;
  if (record && current === record.applied) return record.source;
  return current;
};

const canTranslate = (el) => {
  if (!el) return false;
  if (SKIP_TAGS.has(el.tagName)) return false;
  if (el.closest && el.closest('[data-no-translate]')) return false;
  return true;
};

const setText = (node, lang) => {
  if (!node.nodeValue) return;
  if (!canTranslate(node.parentElement)) return;

  const source = sourceOfText(node);
  const trimmed = source.trim();
  if (!trimmed || trimmed.length > 180 && !trimmed.includes(' ')) return;

  if (lang === 'en') {
    if (node.nodeValue !== source) {
      node.nodeValue = source;
      textState.delete(node);
    }
    return;
  }

  const translated = lookupPhrase(lang, trimmed);

  if (translated) {
    const next = source.replace(trimmed, translated);
    if (node.nodeValue !== next) node.nodeValue = next;
    textState.set(node, { source, applied: next });
  } else if (node.nodeValue !== source) {
    // Phrase not translated in this language: fall back to English.
    node.nodeValue = source;
    textState.delete(node);
  }
};

const setAttrs = (el, lang) => {
  if (!canTranslate(el)) return;

  let record = attrState.get(el);
  if (!record) {
    record = {};
    attrState.set(el, record);
  }

  ATTRS.forEach((attr) => {
    const current = el.getAttribute(attr);
    if (current === null) return;

    const stored = record[attr];
    const source = stored && current === stored.applied ? stored.source : current;
    const trimmed = source.trim();
    if (!trimmed) return;

    if (lang === 'en') {
      if (current !== source) el.setAttribute(attr, source);
      delete record[attr];
      return;
    }

    const translated = lookupPhrase(lang, trimmed);

    if (translated) {
      const next = source.replace(trimmed, translated);
      if (current !== next) el.setAttribute(attr, next);
      record[attr] = { source, applied: next };
    } else if (current !== source) {
      el.setAttribute(attr, source);
      delete record[attr];
    }
  });
};

const translateDocument = (lang) => {
  if (typeof document === 'undefined' || !document.body) return;

  document.documentElement.lang = lang;

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => setText(node, lang));

  document.body.querySelectorAll('[placeholder], [title], [aria-label]').forEach((el) => {
    setAttrs(el, lang);
  });
};

export const startLiveTranslation = (lang) => {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
    return () => {};
  }

  let timer = null;
  let applying = false;

  const run = () => {
    if (applying) return;
    applying = true;
    try {
      translateDocument(lang);
    } finally {
      applying = false;
    }
  };

  // Translate right away: requestAnimationFrame is paused in background tabs,
  // so the first pass must not depend on it.
  run();
  requestAnimationFrame(run);

  const observer = new MutationObserver(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(run, 120);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });

  return () => {
    observer.disconnect();
    if (timer) clearTimeout(timer);
  };
};
