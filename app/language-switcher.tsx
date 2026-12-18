'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Languages } from 'lucide-react';
import { fixes, glossary } from '@/lib/translation-glossary.mjs';

/**
 * English is the site's own language. Gujarati and Hindi are machine
 * translated by Google in the visitor's browser, with our own words for the
 * astrology terms Google gets wrong. Google's script is loaded only after a
 * visitor picks one of them, so English visitors send nothing to Google.
 */
export const languages = [
  { code: 'en', label: 'English' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'hi', label: 'हिंदी' },
] as const;
type Code = (typeof languages)[number]['code'];

export function savedLanguage(): Code {
  const value = document.cookie.match(/(?:^|;\s*)googtrans=([^;]*)/)?.[1] ?? '';
  const code = decodeURIComponent(value).split('/').pop();
  return languages.some((l) => l.code === code) ? (code as Code) : 'en';
}

function saveLanguage(code: Code) {
  const host = location.hostname;
  const value = code === 'en' ? '' : `/en/${code}`;
  const expires = new Date(Date.now() + (code === 'en' ? -1 : 365) * 864e5).toUTCString();
  // Google may also have written the cookie for the host's domain, so set every copy.
  for (const domain of ['', host, '.' + host])
    document.cookie =
      `googtrans=${value};expires=${expires};path=/` + (domain ? `;domain=${domain}` : '');
}

export function chooseLanguage(code: Code) {
  if (code === savedLanguage()) return;
  saveLanguage(code);
  location.reload();
}

let started = false;
/** Loads Google's translator, which reads the cookie and translates the page. */
export function startTranslation() {
  const lang = savedLanguage();
  if (started || lang === 'en') return;
  started = true;
  keepReactWorking(lang);
  const holder = document.createElement('div');
  holder.id = 'google_translate_element';
  holder.hidden = true;
  document.body.appendChild(holder);
  const w = window as any;
  w.bdTranslateInit = () => {
    new w.google.translate.TranslateElement(
      { pageLanguage: 'en', includedLanguages: 'en,gu,hi', autoDisplay: false },
      'google_translate_element',
    );
    // On its own Google waits for every image to load and then fetches the page
    // again before translating, which can take many seconds. Choosing the
    // language in its hidden picker starts the translation at once.
    const started = Date.now();
    const pick = () => {
      const box = document.querySelector('.goog-te-combo') as unknown as HTMLSelectElement | null;
      if (box && [...box.options].some((o) => o.value === lang)) {
        if (document.documentElement.lang !== lang) {
          box.value = lang;
          box.dispatchEvent(new Event('change'));
        }
      } else if (Date.now() - started < 10000) setTimeout(pick, 100);
    };
    pick();
  };
  const script = document.createElement('script');
  script.src = 'https://translate.google.com/translate_a/element.js?cb=bdTranslateInit';
  script.async = true;
  document.body.appendChild(script);
}

/**
 * Google swaps each text on the page for its own <font> element. React does not
 * expect that, so it would fail when it later moves or removes that text, or
 * write updates into text that is no longer on the page. These patches let
 * React carry on, put updated text back to be translated, and show our own
 * words for the glossary terms.
 */
function keepReactWorking(lang: 'gu' | 'hi') {
  const words = glossary as unknown as Record<string, [string, string]>;
  const wrong = fixes[lang];
  const svg = 'http://www.w3.org/2000/svg';
  const removeChild = Node.prototype.removeChild;
  const insertBefore = Node.prototype.insertBefore;

  // What stands on the page now for a text React made.
  const shownFor = (node: Node, parent: Node) => {
    let n: any = node;
    while (n && n.parentNode !== parent && n.__shownAs) n = n.__shownAs;
    return n?.parentNode === parent ? (n as Node) : null;
  };
  /**
   * A node showing this English text: our own word when the text stands alone
   * in its element, otherwise new text for Google to translate in context.
   */
  const display = (text: string, parent: Node, alone: boolean) => {
    const word = alone ? words[text.trim()] : undefined;
    if (!word) return document.createTextNode(text);
    const own =
      (parent as Element).namespaceURI === svg
        ? document.createElementNS(svg, 'tspan')
        : document.createElement('font');
    own.setAttribute('class', 'notranslate');
    own.setAttribute('translate', 'no');
    own.textContent = text.replace(text.trim(), word[lang === 'gu' ? 0 : 1]);
    return own;
  };
  const useOwnWord = (t: Text) => {
    const parent = t.parentNode;
    const text = t.nodeValue ?? '';
    if (!parent || !words[text.trim()] || parent.textContent?.trim() !== text.trim()) return;
    const own = display(text, parent, true);
    insertBefore.call(parent, own, t);
    removeChild.call(parent, t);
    (t as any).__shownAs = own;
  };
  const fixWords = (t: Text) => {
    let text = t.nodeValue ?? '';
    // Google sometimes leaves a glossary word in English.
    const word = words[text.trim()];
    if (word) text = text.replace(text.trim(), word[lang === 'gu' ? 0 : 1]);
    for (const [bad, good] of wrong) text = text.split(bad).join(good);
    if (text !== t.nodeValue) t.nodeValue = text;
  };
  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const holder = node.parentElement;
      if (!holder || holder.closest('.notranslate, script, style')) return;
      if (holder.closest('font')) fixWords(node as Text);
      else useOwnWord(node as Text);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      if ((node as Element).closest('.notranslate, script, style')) return;
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const texts: Node[] = [];
      while (walker.nextNode()) texts.push(walker.currentNode);
      texts.forEach(visit);
    }
  };

  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) {
      const shown = shownFor(child, this);
      if (shown) removeChild.call(this, shown);
      return child;
    }
    return removeChild.call(this, child) as T;
  };
  Node.prototype.insertBefore = function <T extends Node>(
    this: Node,
    node: T,
    before: Node | null,
  ): T {
    if (before && before.parentNode !== this)
      return insertBefore.call(this, node, shownFor(before, this)) as T;
    return insertBefore.call(this, node, before) as T;
  };
  const root = document.getElementById('root') ?? document.body;
  new MutationObserver((records) => {
    for (const r of records) {
      r.removedNodes.forEach((old) => {
        if (old.nodeType !== Node.TEXT_NODE || old.isConnected) return;
        // Google inserts its translation just before the text, then removes the text.
        if (r.previousSibling?.nodeName === 'FONT') (old as any).__shownAs = r.previousSibling;
      });
      r.addedNodes.forEach((n) => n.isConnected && visit(n));
    }
  }).observe(root, { childList: true, subtree: true });
  visit(root);

  const value = Object.getOwnPropertyDescriptor(Node.prototype, 'nodeValue')!;
  Object.defineProperty(Node.prototype, 'nodeValue', {
    ...value,
    set(this: Node, text: string | null) {
      value.set!.call(this, text);
      if (this.nodeType !== Node.TEXT_NODE || this.isConnected) return;
      let shown: any = (this as any).__shownAs;
      while (shown && !shown.isConnected && shown.__shownAs) shown = shown.__shownAs;
      if (!shown?.parentNode) return;
      // Show the new text where the old translation was. A fresh text is used
      // because Google does not translate a text it has seen before.
      const fresh = display(text ?? '', shown.parentNode, shown.parentNode.childNodes.length === 1);
      shown.parentNode.replaceChild(fresh, shown);
      (this as any).__shownAs = fresh;
    },
  });
}

/** A small dropdown in the menu bar: the current language, and the others to choose from. */
export function LanguageSwitcher() {
  const [current, setCurrent] = useState<Code>('en');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => setCurrent(savedLanguage()), []);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      box.current?.querySelector<HTMLElement>('button')?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  const shown = languages.find((l) => l.code === current) ?? languages[0];
  return (
    <div className="language-menu notranslate" translate="no" ref={box}>
      <button
        type="button"
        className="language-current"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="language-list"
        aria-label={'Language: ' + shown.label}
        onClick={() => setOpen(!open)}
      >
        <Languages size={17} aria-hidden="true" />
        <span lang={shown.code}>{shown.label}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <ul id="language-list" className="language-list" hidden={!open}>
        {languages.map((l) => (
          <li key={l.code}>
            <button
              type="button"
              lang={l.code}
              aria-pressed={current === l.code}
              onClick={() => {
                setOpen(false);
                if (l.code === current) return;
                setCurrent(l.code);
                chooseLanguage(l.code);
              }}
            >
              {l.label}
              {current === l.code && <Check size={16} aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
