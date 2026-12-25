// src/components/WriteForUsClient.tsx
'use client';

import Link from 'next/link';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { unstable_rethrow } from 'next/navigation';
import CategoryPicker from '@/components/write/CategoryPicker';
import InspirationQuote from '@/components/write/InspirationQuote';
import WriterHero from '@/components/write/WriterHero';
import styles from '@/components/write/write.module.css';
import { ARTICLE_HTML_STYLES } from '@/lib/article-styles';
import { categoryForFandom, categoryMood } from '@/lib/editor-categories';
import { sanitizeArticleHtml } from '@/lib/sanitize';
import { MAX_DESCRIPTION, describeArticle } from '@/lib/short-description';
import { uploadImage } from '@/lib/upload-image';
import { getEmbedVideoUrl } from '@/lib/video';
import type { Post, WriterProfile } from '@/lib/types';

export type SubmitResult = { error?: string; submitted?: 'draft' | 'review'; checking?: boolean };

interface WriteForUsPortalProps {
  initialPost?: Post | null;
  /** Set in the writer portal, which greets the writer. Admin has its own heading. */
  writer?: WriterProfile;
  /** Whether "published" puts the article live, instead of in the review queue. */
  canPublish?: boolean;
  /** Called for "Write another article", after one was sent. */
  onStartNew?: () => void;
  onSubmitAction?: (formData: FormData) => Promise<SubmitResult | void>;
}

type CustomBulletEmoji = '❤️' | '💀' | '🦇' | '★';

const CUSTOM_BULLETS: { emoji: CustomBulletEmoji; label: string }[] = [
  { emoji: '❤️', label: 'Heart' },
  { emoji: '💀', label: 'Skull' },
  { emoji: '🦇', label: 'Bat' },
  { emoji: '★', label: 'Star' },
];

const ENDING_TAG = '#behappy ✌️';

function hasEndingTag(htmlOrText: string): boolean {
  const plain = htmlOrText
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .trim();
  return /#behappy\s*✌️\s*$/i.test(plain);
}

function appendEndingHtmlOnce(html: string): string {
  const cleaned = html.trimEnd();
  const endingBlock = `<p data-ending-tag="true" style="color:#b5ff42;font-weight:700;margin-top:1.5rem;">${ENDING_TAG}</p>`;
  if (!cleaned) {
    return endingBlock;
  }
  if (hasEndingTag(cleaned)) {
    return cleaned;
  }
  return `${cleaned}${endingBlock}`;
}

function stripEndingTagFromEditorHtml(html: string): string {
  return html
    .replace(/<p[^>]*data-ending-tag="true"[\s\S]*?<\/p>/gi, '')
    .replace(/<p[^>]*>\s*#behappy\s*✌️\s*<\/p>/gi, '')
    .trim();
}

type Formats = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  heading: boolean;
  align: 'left' | 'center' | 'right';
};

const NO_FORMATS: Formats = {
  bold: false,
  italic: false,
  underline: false,
  heading: false,
  align: 'left',
};

const MENU = 'absolute mt-1 bg-[#1b1b1b] border border-zinc-700 rounded-xl shadow-xl py-1 z-30';
const MENU_ITEM =
  'w-full text-left px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800 cursor-pointer';
const TABLE_BUTTON =
  'cursor-pointer rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs transition hover:bg-zinc-800';
const PANEL = 'rounded-2xl border border-zinc-800 bg-[#121212] p-4';
const FIELD =
  'w-full rounded-xl border border-zinc-700 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 transition focus:border-(--accent) focus:outline-none';

const toolClass = (isOn: boolean) =>
  `rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
    isOn ? 'bg-[#b5ff42] text-black' : 'text-zinc-200 hover:bg-zinc-800'
  }`;

const subscribeToNothing = () => () => {};

function ToolbarDivider() {
  return <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-zinc-700" />;
}

function placeCaretAtEnd(el: HTMLElement) {
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  sel.removeAllRanges();
  sel.addRange(range);
}

export default function WriteForUsPortal({
  initialPost,
  writer,
  canPublish = true,
  onStartNew,
  onSubmitAction,
}: WriteForUsPortalProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const collageInputRef = useRef<HTMLInputElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  const seedContent = initialPost?.content || '';

  const initialHtml = (() => {
    const raw = /<[a-z][\s\S]*>/i.test(seedContent)
      ? seedContent
      : seedContent
          .split(/\n{2,}/)
          .map((block: string) => block.trim())
          .filter(Boolean)
          .map((block: string) => `<p>${block.replace(/\n/g, '<br />')}</p>`)
          .join('');
    return stripEndingTagFromEditorHtml(raw);
  })();

  const [postTitle, setPostTitle] = useState<string>(initialPost?.title || '');
  const [postContent, setPostContent] = useState<string>(initialHtml);
  const [wordCount, setWordCount] = useState<number>(() => {
    const plain = initialHtml.replace(/<[^>]+>/g, ' ').trim();
    return plain ? plain.split(/\s+/).length : 0;
  });
  const profileCategory = categoryForFandom(writer?.fandom);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialPost?.category || profileCategory
  );
  const [imageCredit, setImageCredit] = useState<string>(initialPost?.image_credit || '');

  // The writer's own short description, or null to go on using the automatic one.
  const [ownDescription, setOwnDescription] = useState<string | null>(
    initialPost?.short_description || null
  );
  // One that was filled in automatically goes on following the article after it is reopened.
  const savedDescription = initialPost?.short_description;
  const savedWasAuto = useMemo(
    () =>
      Boolean(savedDescription) &&
      describeArticle(initialPost?.title ?? '', initialHtml) === savedDescription,
    [savedDescription, initialPost?.title, initialHtml]
  );
  const summary = useMemo(() => describeArticle(postTitle, postContent), [postTitle, postContent]);
  // The server can't read the article's HTML, so it starts out empty there.
  const autoDescription = useSyncExternalStore(
    subscribeToNothing,
    () => summary,
    () => ''
  );
  const isAutoDescription = useSyncExternalStore(
    subscribeToNothing,
    () => ownDescription === null || (savedWasAuto && ownDescription === savedDescription),
    () => ownDescription === null
  );
  const description = isAutoDescription ? autoDescription : (ownDescription ?? '');

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>(initialPost?.image_url || '');
  const [uploadedUrl, setUploadedUrl] = useState<string>(initialPost?.image_url || '');
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // Trailer / Video link
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [showVideoInput, setShowVideoInput] = useState<boolean>(false);

  // Collage images (up to 7)
  const [collageImages, setCollageImages] = useState<string[]>([]);
  const [isUploadingCollage, setIsUploadingCollage] = useState<boolean>(false);

  // Link insertion state ("Link - reddit")
  const [showLinkBox, setShowLinkBox] = useState<boolean>(false);
  const [linkUrlInput, setLinkUrlInput] = useState<string>('https://');
  const [linkLabel, setLinkLabel] = useState<string>('reddit');

  // Table builder state
  const [showTableBar, setShowTableBar] = useState<boolean>(false);
  const [tableRows, setTableRows] = useState<number>(3);
  const [tableCols, setTableCols] = useState<number>(3);
  const [hasTableHeader, setHasTableHeader] = useState<boolean>(true);

  // Dropdown menus
  const [styleMenuOpen, setStyleMenuOpen] = useState<boolean>(false);
  const [bulletMenuOpen, setBulletMenuOpen] = useState<boolean>(false);
  const [customBulletPickerOpen, setCustomBulletPickerOpen] = useState<boolean>(false);
  const [insertMenuOpen, setInsertMenuOpen] = useState<boolean>(false);

  const [formats, setFormats] = useState<Formats>(NO_FORMATS);
  const [activeCustomEmoji, setActiveCustomEmoji] = useState<CustomBulletEmoji>('❤️');

  const [notice, setNotice] = useState<string>('');
  const [isSent, setIsSent] = useState(false);
  const [isBeingChecked, setIsBeingChecked] = useState(false);
  const [isDraftSaved, setIsDraftSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  // Set at once, unlike state, so a double click can't save the article twice.
  const submittingRef = useRef(false);
  const [isEditorExpanded, setIsEditorExpanded] = useState<boolean>(false);

  const closeAllDropdowns = () => {
    setStyleMenuOpen(false);
    setBulletMenuOpen(false);
    setCustomBulletPickerOpen(false);
    setInsertMenuOpen(false);
  };

  useEffect(() => {
    const safeHtml = sanitizeArticleHtml(initialHtml);
    if (editorRef.current && editorRef.current.innerHTML !== safeHtml) {
      editorRef.current.innerHTML = safeHtml;
    }
  }, [initialHtml]);

  useEffect(() => {
    const handleOutsideMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (toolbarRef.current && !toolbarRef.current.contains(target)) {
        closeAllDropdowns();
      }
    };
    document.addEventListener('mousedown', handleOutsideMouseDown);
    return () => document.removeEventListener('mousedown', handleOutsideMouseDown);
  }, []);

  // Keeps the toolbar and the remembered selection right however the caret moved.
  const trackSelection = useCallback(() => {
    const sel = window.getSelection();
    const editor = editorRef.current;
    if (!sel?.rangeCount || !editor?.contains(sel.anchorNode)) return;
    savedRangeRef.current = sel.getRangeAt(0).cloneRange();

    const node = sel.anchorNode as Node;
    const el = node instanceof Element ? node : node.parentElement;
    const align = el ? getComputedStyle(el).textAlign : '';
    setFormats({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      heading: Boolean(el?.closest('h1, h2, h3, h4')),
      align: align === 'center' || align === 'right' ? align : 'left',
    });
  }, []);

  useEffect(() => {
    document.addEventListener('selectionchange', trackSelection);
    return () => document.removeEventListener('selectionchange', trackSelection);
  }, [trackSelection]);

  useEffect(() => {
    if (!isEditorExpanded) return;
    const collapseOnEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsEditorExpanded(false);
    };
    document.addEventListener('keydown', collapseOnEscape);
    return () => document.removeEventListener('keydown', collapseOnEscape);
  }, [isEditorExpanded]);

  const restoreSelection = () => {
    const range = savedRangeRef.current;
    if (!range) return;
    const sel = window.getSelection();
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(range);
    }
  };

  const syncEditorState = () => {
    if (!editorRef.current) return;
    const html = stripEndingTagFromEditorHtml(editorRef.current.innerHTML);
    const plain = (editorRef.current.innerText || '').trim();
    setPostContent(html);
    setWordCount(plain ? plain.split(/\s+/).length : 0);
  };

  const getClosestBlockElement = (): HTMLElement | null => {
    const sel = window.getSelection();
    const node = sel && sel.rangeCount > 0 ? sel.anchorNode : savedRangeRef.current?.startContainer;
    if (!node || !editorRef.current) return null;
    const baseEl = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
    if (!baseEl || !editorRef.current.contains(baseEl)) return null;
    return baseEl.closest('p, h1, h2, h3, h4, blockquote, div, li') as HTMLElement | null;
  };

  // Puts a list, table or box between paragraphs, never inside one: browsers break
  // such nesting apart when the article is loaded again.
  const insertBlock = (el: HTMLElement) => {
    const editor = editorRef.current;
    if (!editor) return;

    const sel = window.getSelection();
    if (sel?.rangeCount && editor.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();

      let top: Node = range.startContainer;
      if (top === editor) {
        editor.insertBefore(el, editor.childNodes[range.startOffset] ?? null);
      } else {
        while (top.parentNode && top.parentNode !== editor) top = top.parentNode;

        if (top instanceof Text) {
          top.splitText(range.startOffset).before(el);
        } else if (top instanceof HTMLElement && top.matches('p, h1, h2, h3, h4')) {
          range.setEnd(top, top.childNodes.length);
          const tail = range.extractContents();
          top.after(el);
          if (tail.textContent?.trim()) {
            const rest = top.cloneNode(false) as HTMLElement;
            rest.append(tail);
            el.after(rest);
          }
          if (!top.textContent?.trim() && !top.querySelector('img')) top.remove();
        } else {
          (top as ChildNode).after(el);
        }
      }
    } else {
      editor.appendChild(el);
    }

    // Somewhere to go on writing, below the block.
    const next = el.nextElementSibling;
    if (!next || !next.matches('p')) {
      const p = document.createElement('p');
      p.innerHTML = '<br />';
      el.after(p);
    }
  };

  const getCurrentCustomBulletLi = (): HTMLLIElement | null => {
    const sel = window.getSelection();
    const node = sel && sel.rangeCount > 0 ? sel.anchorNode : null;
    if (!node || !editorRef.current) return null;
    const baseEl = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
    if (!baseEl || !editorRef.current.contains(baseEl)) return null;
    const li = baseEl.closest('li') as HTMLLIElement | null;
    if (!li) return null;
    const ul = li.parentElement;
    if (ul && ul.getAttribute('data-custom-bullet') === 'true') {
      return li;
    }
    return null;
  };

  const applyHeadingOrText = (mode: 'heading' | 'text') => {
    closeAllDropdowns();
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand('formatBlock', false, mode === 'heading' ? 'H2' : 'P');
    trackSelection();
    syncEditorState();
  };

  const applyInlineCommand = (command: 'bold' | 'italic' | 'underline') => {
    closeAllDropdowns();
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false);
    trackSelection();
    syncEditorState();
  };

  const applyAlignment = (align: 'left' | 'center' | 'right') => {
    closeAllDropdowns();
    editorRef.current?.focus();
    restoreSelection();

    const block = getClosestBlockElement();
    if (block && block !== editorRef.current) {
      block.style.textAlign = align;
    } else {
      document.execCommand(
        align === 'center' ? 'justifyCenter' : align === 'right' ? 'justifyRight' : 'justifyLeft',
        false
      );
    }

    trackSelection();
    syncEditorState();
  };

  const applyBulletStyle = (
    styleType: 'disc' | 'decimal' | 'sub' | 'alpha',
    customEmoji?: CustomBulletEmoji
  ) => {
    closeAllDropdowns();
    editorRef.current?.focus();
    restoreSelection();

    const sel = window.getSelection();
    const selectedText = sel && !sel.isCollapsed ? sel.toString().trim() : '';

    if (styleType === 'sub') {
      const chosenEmoji = customEmoji || activeCustomEmoji;
      setActiveCustomEmoji(chosenEmoji);

      const listEl = document.createElement('ul');
      listEl.setAttribute('data-custom-bullet', 'true');
      listEl.setAttribute('data-bullet-emoji', chosenEmoji);
      listEl.style.listStyleType = 'none';
      listEl.style.marginLeft = '1rem';
      listEl.style.paddingLeft = '0.25rem';
      listEl.style.marginTop = '0.75rem';
      listEl.style.marginBottom = '0.75rem';

      const lines = selectedText
        ? selectedText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
        : [''];

      let lastLi: HTMLLIElement | null = null;
      lines.forEach((lineText) => {
        const li = document.createElement('li');
        li.style.marginBottom = '0.35rem';
        li.textContent = lineText ? `${chosenEmoji} ${lineText}` : `${chosenEmoji} `;
        listEl.appendChild(li);
        lastLi = li;
      });

      insertBlock(listEl);

      if (lastLi) {
        placeCaretAtEnd(lastLi);
      }

      trackSelection();
      syncEditorState();
      return;
    }

    const items = selectedText
      ? selectedText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
      : [''];

    const isOrdered = styleType === 'decimal' || styleType === 'alpha';
    const listEl = document.createElement(isOrdered ? 'ol' : 'ul');

    if (styleType === 'decimal') {
      listEl.style.listStyleType = 'decimal';
    } else if (styleType === 'alpha') {
      listEl.style.listStyleType = 'lower-alpha';
    } else {
      listEl.style.listStyleType = 'disc';
    }

    listEl.style.paddingLeft = '1.5rem';
    listEl.style.margin = '0.75rem 0';

    let lastLi: HTMLLIElement | null = null;
    items.forEach((itemText) => {
      const li = document.createElement('li');
      li.style.marginBottom = '0.35rem';
      li.textContent = itemText;
      listEl.appendChild(li);
      lastLi = li;
    });

    insertBlock(listEl);

    if (lastLi) {
      placeCaretAtEnd(lastLi);
    }

    trackSelection();
    syncEditorState();
  };

  const applyNeonQuoteBlock = () => {
    closeAllDropdowns();
    editorRef.current?.focus();
    restoreSelection();

    const sel = window.getSelection();
    const selectedText =
      sel && !sel.isCollapsed
        ? sel.toString().trim()
        : '“Hard work is worthless for those that don’t believe in themselves.” — Naruto Uzumaki';

    const quoteBox = document.createElement('div');
    quoteBox.setAttribute('data-neon-quote', 'true');
    quoteBox.style.borderLeft = '4px solid #b5ff42';
    quoteBox.style.borderRight = '4px solid #b5ff42';
    quoteBox.style.background =
      'linear-gradient(90deg, rgba(181,255,66,0.08), rgba(20,20,20,0.95), rgba(181,255,66,0.08))';
    quoteBox.style.padding = '1rem 1.25rem';
    quoteBox.style.margin = '1.25rem 0';
    quoteBox.style.borderRadius = '0.75rem';
    quoteBox.style.color = '#f4f4f5';
    quoteBox.style.fontStyle = 'italic';
    quoteBox.style.fontWeight = '600';
    quoteBox.textContent = selectedText;

    insertBlock(quoteBox);
    placeCaretAtEnd(quoteBox);

    trackSelection();
    syncEditorState();
  };

  const applySpoilerWarningBlock = () => {
    closeAllDropdowns();
    editorRef.current?.focus();
    restoreSelection();

    const sel = window.getSelection();
    const spoilerText =
      sel && !sel.isCollapsed
        ? sel.toString().trim()
        : 'Major plot details from the latest episode/chapter follow below. Proceed at your own risk!';

    const spoilerBox = document.createElement('div');
    spoilerBox.setAttribute('data-spoiler-box', 'true');
    spoilerBox.style.border = '1px solid rgba(251, 146, 60, 0.45)';
    spoilerBox.style.borderLeft = '4px solid #fb923c';
    spoilerBox.style.background = 'rgba(251, 146, 60, 0.08)';
    spoilerBox.style.padding = '0.9rem 1.15rem';
    spoilerBox.style.margin = '1.25rem 0';
    spoilerBox.style.borderRadius = '0.75rem';

    const headerDiv = document.createElement('div');
    headerDiv.style.color = '#fb923c';
    headerDiv.style.fontSize = '0.75rem';
    headerDiv.style.fontWeight = '800';
    headerDiv.style.letterSpacing = '0.08em';
    headerDiv.style.textTransform = 'uppercase';
    headerDiv.style.marginBottom = '0.35rem';
    headerDiv.textContent = '⚠️ SPOILER WARNING';

    const bodyDiv = document.createElement('div');
    bodyDiv.style.color = '#e4e4e7';
    bodyDiv.style.fontSize = '0.875rem';
    bodyDiv.textContent = spoilerText;

    spoilerBox.appendChild(headerDiv);
    spoilerBox.appendChild(bodyDiv);

    insertBlock(spoilerBox);
    placeCaretAtEnd(bodyDiv);

    trackSelection();
    syncEditorState();
  };

  const openLinkModalForSelection = () => {
    closeAllDropdowns();
    trackSelection();
    const sel = window.getSelection();
    const selected = sel && !sel.isCollapsed ? sel.toString().trim() : '';
    setLinkLabel(selected || 'reddit');
    setLinkUrlInput('https://');
    setShowLinkBox(true);
  };

  const confirmLinkInsert = () => {
    const cleanUrl = linkUrlInput.trim();
    const labelText = linkLabel.trim() || 'reddit';
    if (!cleanUrl || cleanUrl === 'https://') {
      setNotice('Paste a web address for the link first.');
      return;
    }
    setNotice('');

    const formattedUrl = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
    setShowLinkBox(false);
    editorRef.current?.focus();
    restoreSelection();

    const container = document.createElement('span');

    const prefixSpan = document.createElement('span');
    prefixSpan.style.color = '#ffffff';
    prefixSpan.style.fontStyle = 'normal';
    prefixSpan.textContent = 'Link - ';

    const anchor = document.createElement('a');
    anchor.href = formattedUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.style.color = '#fb923c';
    anchor.style.fontStyle = 'italic';
    anchor.style.textDecoration = 'underline';
    anchor.style.fontWeight = '600';
    anchor.textContent = labelText;

    container.appendChild(prefixSpan);
    container.appendChild(anchor);

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(container);

      const afterSpace = document.createTextNode(' ');
      container.after(afterSpace);
      range.setStartAfter(afterSpace);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else if (editorRef.current) {
      editorRef.current.appendChild(container);
    }

    trackSelection();
    syncEditorState();
  };

  const confirmLinkOnEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      confirmLinkInsert();
    }
  };

  const insertTableAtCursor = () => {
    const rows = Math.max(1, Math.min(12, tableRows));
    const cols = Math.max(1, Math.min(8, tableCols));

    const table = document.createElement('table');
    table.className =
      'my-4 w-full border-collapse border border-zinc-700 text-xs text-zinc-200 bg-[#141414] rounded-xl overflow-hidden';

    let startRowIdx = 0;

    if (hasTableHeader) {
      const thead = document.createElement('thead');
      const tr = document.createElement('tr');
      tr.className = 'bg-[#1f2912] text-[#b5ff42] font-bold';
      for (let c = 0; c < cols; c++) {
        const th = document.createElement('th');
        th.className = 'border border-zinc-700 px-3 py-2 text-left font-bold';
        th.textContent = `Header ${c + 1}`;
        tr.appendChild(th);
      }
      thead.appendChild(tr);
      table.appendChild(thead);
      startRowIdx = 1;
    }

    const tbody = document.createElement('tbody');
    for (let r = startRowIdx; r < rows; r++) {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-zinc-900/70 transition';
      for (let c = 0; c < cols; c++) {
        const td = document.createElement('td');
        td.className = 'border border-zinc-800 px-3 py-2 text-zinc-200';
        td.textContent = `Row ${r - startRowIdx + 1}, Col ${c + 1}`;
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);

    setShowTableBar(false);
    closeAllDropdowns();
    editorRef.current?.focus();
    restoreSelection();

    insertBlock(table);
    const firstCell = table.rows[0]?.cells[0];
    if (firstCell) placeCaretAtEnd(firstCell);

    trackSelection();
    syncEditorState();
  };

  const getActiveTable = (): HTMLTableElement | null => {
    const sel = window.getSelection();
    const anchor = sel && sel.rangeCount > 0 ? sel.anchorNode : savedRangeRef.current?.startContainer;
    if (!anchor) return null;
    const el = anchor.nodeType === Node.ELEMENT_NODE ? (anchor as Element) : anchor.parentElement;
    return el ? el.closest('table') : null;
  };

  const addTableRow = () => {
    const table = getActiveTable() || editorRef.current?.querySelector('table');
    if (!table) return;

    const colCount = table.rows[0]?.cells.length || Math.max(1, tableCols);
    const tbody = table.tBodies[0] || table.createTBody();
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-zinc-900/70 transition';

    for (let c = 0; c < colCount; c++) {
      const td = document.createElement('td');
      td.className = 'border border-zinc-800 px-3 py-2 text-zinc-200';
      td.textContent = `Cell ${c + 1}`;
      tr.appendChild(td);
    }

    tbody.appendChild(tr);
    syncEditorState();
  };

  const addTableColumn = () => {
    const table = getActiveTable() || editorRef.current?.querySelector('table');
    if (!table) return;

    Array.from(table.rows).forEach((row, rIdx) => {
      const isHeaderRow = row.parentElement?.tagName === 'THEAD';
      const cell = document.createElement(isHeaderRow ? 'th' : 'td');
      cell.className = isHeaderRow
        ? 'border border-zinc-700 px-3 py-2 text-left font-bold'
        : 'border border-zinc-800 px-3 py-2 text-zinc-200';
      cell.textContent = isHeaderRow
        ? `Header ${row.cells.length + 1}`
        : `Row ${rIdx + (table.tHead ? 0 : 1)}, Col ${row.cells.length + 1}`;
      row.appendChild(cell);
    });

    syncEditorState();
  };

  const deleteLastTableRow = () => {
    const table = getActiveTable() || editorRef.current?.querySelector('table');
    if (!table || !table.tBodies[0] || table.tBodies[0].rows.length === 0) return;
    table.tBodies[0].deleteRow(table.tBodies[0].rows.length - 1);
    syncEditorState();
  };

  const deleteLastTableColumn = () => {
    const table = getActiveTable() || editorRef.current?.querySelector('table');
    if (!table) return;
    Array.from(table.rows).forEach((row) => {
      if (row.cells.length > 1) {
        row.deleteCell(row.cells.length - 1);
      }
    });
    syncEditorState();
  };

  const uploadSingleFile = async (file: File): Promise<string | null> => {
    const { url, error } = await uploadImage(file);
    if (url) return url;
    setNotice(error ?? 'The image could not be uploaded.');
    return null;
  };

  const uploadFile = async (file: File): Promise<string | null> => {
    setIsUploading(true);
    setNotice('');
    try {
      const url = await uploadSingleFile(file);
      if (url) {
        setUploadedUrl(url);
        setImagePreview(url);
        return url;
      }
      return null;
    } catch (err) {
      console.error(err);
      setNotice('The image could not be uploaded. Please try again.');
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const localUrl = URL.createObjectURL(file);
      setImagePreview(localUrl);
      setUploadedUrl('');
      await uploadFile(file);
    }
  };

  const handleUploadClick = async () => {
    if (!imageFile) return;
    await uploadFile(imageFile);
  };

  const handleCollageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    closeAllDropdowns();
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = 7 - collageImages.length;
    if (remaining <= 0) {
      setNotice('You can add up to 7 images in a collage.');
      e.target.value = '';
      return;
    }

    const selectedFiles = files.slice(0, remaining);
    setNotice(
      files.length > remaining ? 'Only the first 7 images were added to the collage.' : ''
    );
    setIsUploadingCollage(true);
    try {
      const added: string[] = [];
      for (const file of selectedFiles) {
        const uploaded = await uploadSingleFile(file);
        if (uploaded) added.push(uploaded);
      }
      setCollageImages((prev) => [...prev, ...added]);
    } finally {
      setIsUploadingCollage(false);
      e.target.value = '';
    }
  };

  const removeCollageImage = (idx: number) => {
    setCollageImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleEditorFocus = () => {
    closeAllDropdowns();
    // Chrome starts new lines with <div> unless told otherwise.
    document.execCommand('defaultParagraphSeparator', false, 'p');
  };

  const handleEditorInput = () => {
    // The first line typed is bare text, which would lose its spacing as an article.
    const first = editorRef.current?.firstChild;
    if (first instanceof Text && window.getSelection()?.anchorNode === first) {
      document.execCommand('formatBlock', false, 'P');
    }
    syncEditorState();
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      const customLi = getCurrentCustomBulletLi();
      if (customLi) {
        e.preventDefault();
        const ul = customLi.parentElement as HTMLUListElement;
        const emoji =
          (ul?.getAttribute('data-bullet-emoji') as CustomBulletEmoji) || activeCustomEmoji;
        const rawText = (customLi.textContent || '').replace(/\u00a0/g, ' ').trim();
        const textWithoutEmoji = rawText.replace(
          new RegExp(`^(?:${emoji}|❤️|💀|🦇|★)\\s*`),
          ''
        ).trim();

        // Second Enter on an empty bullet exits the custom bullet list
        if (!textWithoutEmoji) {
          const nextSibling = customLi.nextElementSibling;
          customLi.remove();

          const exitP = document.createElement('p');
          exitP.innerHTML = '<br />';

          if (ul && ul.children.length === 0) {
            ul.replaceWith(exitP);
          } else if (ul) {
            if (nextSibling) {
              ul.parentElement?.insertBefore(exitP, nextSibling);
            } else {
              ul.after(exitP);
            }
          }

          placeCaretAtEnd(exitP);
          trackSelection();
          syncEditorState();
          return;
        }

        const newLi = document.createElement('li');
        newLi.style.marginBottom = '0.35rem';
        newLi.textContent = `${emoji} `;
        customLi.after(newLi);
        placeCaretAtEnd(newLi);
        trackSelection();
        syncEditorState();
        return;
      }
    }

    const mod = e.metaKey || e.ctrlKey;
    if (!mod) return;

    const k = e.key.toLowerCase();
    if (k === 'b') {
      e.preventDefault();
      applyInlineCommand('bold');
    } else if (k === 'i') {
      e.preventDefault();
      applyInlineCommand('italic');
    } else if (k === 'u') {
      e.preventDefault();
      applyInlineCommand('underline');
    } else if (k === 'k') {
      e.preventDefault();
      openLinkModalForSelection();
    }
  };

  // The posts table has no video or collage columns, so keep them in the article body.
  const buildMediaHtml = (): string => {
    const wrapper = document.createElement('div');
    if (collageImages.length > 0) {
      const collage = document.createElement('div');
      collage.setAttribute('data-collage', 'true');
      collageImages.forEach((src, i) => {
        const img = document.createElement('img');
        img.src = src;
        img.alt = `Collage image ${i + 1}`;
        collage.appendChild(img);
      });
      wrapper.appendChild(collage);
    }
    if (getEmbedVideoUrl(videoUrl)) {
      const p = document.createElement('p');
      const link = document.createElement('a');
      link.href = videoUrl.trim();
      link.textContent = 'Watch the video';
      p.appendChild(link);
      wrapper.appendChild(p);
    }
    return wrapper.innerHTML;
  };

  const buildFinalHtml = (mediaHtml = ''): string => {
    const currentHtml = stripEndingTagFromEditorHtml(
      editorRef.current ? editorRef.current.innerHTML : postContent
    );
    return appendEndingHtmlOnce(currentHtml + mediaHtml);
  };

  const handleOpenFullPreview = () => {
    const finalizedHtml = buildFinalHtml();

    const payload = {
      title: postTitle || 'Untitled Article',
      content: finalizedHtml,
      category: selectedCategory || 'General',
      imageUrl: uploadedUrl || imagePreview || '',
      imageCredit,
      videoUrl,
      collageImages,
      createdAt: new Date().toISOString(),
    };

    const raw = JSON.stringify(payload);
    try {
      sessionStorage.setItem('comicspell_preview_post', raw);
      localStorage.setItem('comicspell_preview_post', raw);
    } catch {
      // ignore storage quota errors
    }

    const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(raw))));
    window.open(`/write-for-us/preview#data=${encoded}`, '_blank');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current) return;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const isDraft = submitter?.value === 'draft';
    setIsDraftSaved(false);
    // An unfinished draft is fine, but it needs a title to be found again.
    const missing = checklist.find(
      (item) => item.required && !item.done && (!isDraft || item.label === 'Title')
    );
    if (missing) {
      setNotice(missing.ask);
      return;
    }
    if (videoUrl.trim() && !embedSrc) {
      setNotice('The video link must be from YouTube or Vimeo. Change it or remove it.');
      return;
    }

    setNotice('');

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      await submitArticle(e);
    } catch (error) {
      // A successful save in Admin ends in a redirect, which Next.js throws.
      unstable_rethrow(error);
      console.error('Failed to save the article:', error);
      setNotice('Your article was not saved. Check your connection, then try again.');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const submitArticle = async (e: React.FormEvent<HTMLFormElement>) => {
    // Read the form before any await: React clears currentTarget afterwards. The
    // submitter says whether "Save as Draft" or "Publish" was clicked.
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(e.currentTarget, submitter);

    const finalHtml = buildFinalHtml(buildMediaHtml());

    let finalImageUrl = uploadedUrl || initialPost?.image_url || '';
    if (!finalImageUrl && imageFile) {
      const uploaded = await uploadFile(imageFile);
      if (uploaded) finalImageUrl = uploaded;
    }

    if (onSubmitAction) {
      if (initialPost?.id) formData.append('postId', String(initialPost.id));
      formData.append('title', postTitle);
      formData.append('content', finalHtml);
      formData.append('short_description', description.trim() || autoDescription);
      formData.append('category', selectedCategory);
      formData.append('image_url', finalImageUrl);
      formData.append('image_credit', imageCredit);

      const result = await onSubmitAction(formData);
      if (result?.error) {
        setNotice(result.error);
      } else if (result?.submitted === 'draft') {
        setIsDraftSaved(true);
      } else if (result?.submitted) {
        setPostTitle('');
        setPostContent('');
        setWordCount(0);
        setImageFile(null);
        setImagePreview('');
        setUploadedUrl('');
        setImageCredit('');
        setOwnDescription(null);
        setVideoUrl('');
        setShowVideoInput(false);
        setCollageImages([]);
        setIsEditorExpanded(false);
        savedRangeRef.current = null;
        setIsBeingChecked(Boolean(result.checking));
        setIsSent(true);
      }
    }
  };

  const getCollageLayoutClass = (count: number) => {
    if (count === 1) return 'grid-cols-1';
    if (count === 2) return 'grid-cols-2';
    if (count === 4) return 'grid-cols-2';
    return 'grid-cols-2 sm:grid-cols-3';
  };

  const embedSrc = getEmbedVideoUrl(videoUrl);

  const checklist = [
    {
      label: 'Title',
      done: Boolean(postTitle.trim()),
      required: true,
      ask: 'Add a title for your article.',
    },
    {
      label: 'Article text',
      done: wordCount > 0,
      required: true,
      ask: 'Write your article before you send it.',
    },
    {
      label: 'Content category',
      done: Boolean(selectedCategory),
      required: true,
      ask: 'Choose a content category.',
    },
    { label: 'Featured image', done: Boolean(uploadedUrl), required: false, ask: '' },
    { label: 'Image credit', done: Boolean(imageCredit.trim()), required: false, ask: '' },
  ];
  const doneCount = checklist.filter((item) => item.done).length;

  return (
    <div
      className={`${styles.page} ${writer ? 'mx-auto w-full max-w-6xl p-4 sm:p-6' : 'w-full'}`}
      style={{ '--accent': categoryMood(selectedCategory).color } as React.CSSProperties}
    >
      {isSent ? (
        <div className="flex flex-col items-center gap-5 py-10 text-center">
          <div className={`${styles.burst} flex h-56 w-56 items-center justify-center`}>
            <span className={`${styles.comic} -rotate-6 text-6xl text-black`}>Sent!</span>
          </div>
          <h2 className="text-2xl font-extrabold text-white">{isBeingChecked ? 'Your article is being checked' : 'Your article is with our editors'}</h2>
          <p className="max-w-md text-sm leading-relaxed text-zinc-300">
            {isBeingChecked
              ? 'An automatic check is reading it now, which takes a few minutes. We will email you the result. If it is good, it goes live. If not, we tell you what to improve.'
              : 'They will check it for original writing and our rules. Once approved, it goes live and shows on your profile.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIsSent(false);
                onStartNew?.();
              }}
              className="cursor-pointer rounded-xl bg-[#b5ff42] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#a2ef2d]"
            >
              Write another article
            </button>
            <Link
              href="/write-for-us/my-articles"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-zinc-800"
            >
              My articles
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          onInput={() => setIsDraftSaved(false)}
          noValidate
          className="space-y-6"
        >
          {writer ? (
            <WriterHero writer={writer} category={selectedCategory} />
          ) : (
            <div className="pb-5 pr-2">
              <InspirationQuote category={selectedCategory} />
            </div>
          )}

          <div
            className={`flex flex-col gap-5 ${
              writer ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start' : ''
            }`}
          >
            <div className="flex min-w-0 flex-col gap-5">
              <label className="block space-y-2">
                <span className="text-sm font-bold text-white">Title</span>
                <input
                  type="text"
                  placeholder="Give your story a headline"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className={`${FIELD} text-lg font-bold`}
                />
              </label>

              {isEditorExpanded && (
                <div
                  aria-hidden="true"
                  onClick={() => setIsEditorExpanded(false)}
                  className="fixed inset-0 z-40 bg-black/80"
                />
              )}
              <div
                className={`flex flex-col rounded-2xl border bg-[#121212] transition-colors ${
                  isEditorExpanded
                    ? 'fixed inset-2 sm:inset-4 z-50 border-zinc-700'
                    : 'border-zinc-800 focus-within:border-(--accent)'
                }`}
              >
                <div
                  ref={toolbarRef}
                  role="toolbar"
                  aria-label="Text formatting"
                  // Keeps the caret in the article while a button is pressed.
                  onMouseDown={(e) => e.preventDefault()}
                  className={`flex flex-wrap items-center gap-1 rounded-t-2xl border-b border-zinc-800 bg-[#1a1a1a] px-3 py-2 text-xs shrink-0 select-none ${
                    writer && !isEditorExpanded ? 'sticky top-0 z-20' : ''
                  }`}
                >
                  <div className="relative">
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={styleMenuOpen}
                      onClick={() => {
                        const wasOpen = styleMenuOpen;
                        closeAllDropdowns();
                        setStyleMenuOpen(!wasOpen);
                      }}
                      className={`${toolClass(false)} font-bold`}
                    >
                      {formats.heading ? 'Heading' : 'Text'} ▾
                    </button>
                    {styleMenuOpen && (
                      <div className={`${MENU} left-0 w-36`}>
                        <button
                          type="button"
                          onClick={() => applyHeadingOrText('heading')}
                          className={`${MENU_ITEM} font-extrabold`}
                        >
                          Heading
                        </button>
                        <button
                          type="button"
                          onClick={() => applyHeadingOrText('text')}
                          className={MENU_ITEM}
                        >
                          Text
                        </button>
                      </div>
                    )}
                  </div>

                  <ToolbarDivider />

                  <button
                    type="button"
                    title="Bold (Ctrl/Cmd + B)"
                    aria-label="Bold"
                    aria-pressed={formats.bold}
                    onClick={() => applyInlineCommand('bold')}
                    className={`${toolClass(formats.bold)} font-bold`}
                  >
                    B
                  </button>
                  <button
                    type="button"
                    title="Italic (Ctrl/Cmd + I)"
                    aria-label="Italic"
                    aria-pressed={formats.italic}
                    onClick={() => applyInlineCommand('italic')}
                    className={`${toolClass(formats.italic)} italic`}
                  >
                    I
                  </button>
                  <button
                    type="button"
                    title="Underline (Ctrl/Cmd + U)"
                    aria-label="Underline"
                    aria-pressed={formats.underline}
                    onClick={() => applyInlineCommand('underline')}
                    className={`${toolClass(formats.underline)} underline`}
                  >
                    U
                  </button>

                  <ToolbarDivider />

                  {(['left', 'center', 'right'] as const).map((align) => (
                    <button
                      key={align}
                      type="button"
                      title={`Align ${align}`}
                      aria-label={`Align ${align}`}
                      aria-pressed={formats.align === align}
                      onClick={() => applyAlignment(align)}
                      className={`${toolClass(formats.align === align)} capitalize`}
                    >
                      {align}
                    </button>
                  ))}

                  <ToolbarDivider />

                  <div className="relative">
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={bulletMenuOpen || customBulletPickerOpen}
                      onClick={() => {
                        const wasOpen = bulletMenuOpen || customBulletPickerOpen;
                        closeAllDropdowns();
                        setBulletMenuOpen(!wasOpen);
                      }}
                      className={`${toolClass(false)} font-semibold`}
                    >
                      Bullets ▾
                    </button>

                    {bulletMenuOpen && (
                      <div className={`${MENU} left-0 w-48`}>
                        <button
                          type="button"
                          onClick={() => applyBulletStyle('disc')}
                          className={MENU_ITEM}
                        >
                          • Bullet list
                        </button>
                        <button
                          type="button"
                          onClick={() => applyBulletStyle('decimal')}
                          className={MENU_ITEM}
                        >
                          1. Numbered list
                        </button>
                        <button
                          type="button"
                          onClick={() => applyBulletStyle('alpha')}
                          className={MENU_ITEM}
                        >
                          a. Alphabet list
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBulletMenuOpen(false);
                            setCustomBulletPickerOpen(true);
                          }}
                          className={MENU_ITEM}
                        >
                          {activeCustomEmoji} Custom bullets ›
                        </button>
                      </div>
                    )}

                    {customBulletPickerOpen && (
                      <div className={`${MENU} left-0 w-48`}>
                        {CUSTOM_BULLETS.map((bullet) => (
                          <button
                            key={bullet.emoji}
                            type="button"
                            onClick={() => applyBulletStyle('sub', bullet.emoji)}
                            className={MENU_ITEM}
                          >
                            {bullet.emoji} {bullet.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    title="Add link (Ctrl/Cmd + K)"
                    aria-pressed={showLinkBox}
                    onClick={openLinkModalForSelection}
                    className={`${toolClass(showLinkBox)} font-semibold`}
                  >
                    Link
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      disabled={isUploadingCollage}
                      aria-haspopup="menu"
                      aria-expanded={insertMenuOpen}
                      onClick={() => {
                        const wasOpen = insertMenuOpen;
                        closeAllDropdowns();
                        setInsertMenuOpen(!wasOpen);
                      }}
                      className={`${toolClass(false)} font-semibold`}
                    >
                      {isUploadingCollage ? 'Uploading…' : 'Insert ▾'}
                    </button>

                    {insertMenuOpen && (
                      <div className={`${MENU} right-0 sm:right-auto sm:left-0 w-44`}>
                        <button
                          type="button"
                          onClick={() => {
                            closeAllDropdowns();
                            collageInputRef.current?.click();
                          }}
                          className={MENU_ITEM}
                        >
                          Images
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            closeAllDropdowns();
                            setShowTableBar(true);
                          }}
                          className={MENU_ITEM}
                        >
                          Table
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            closeAllDropdowns();
                            setShowVideoInput(true);
                          }}
                          className={MENU_ITEM}
                        >
                          Video
                        </button>
                        <button type="button" onClick={applyNeonQuoteBlock} className={MENU_ITEM}>
                          Neon quote
                        </button>
                        <button
                          type="button"
                          onClick={applySpoilerWarningBlock}
                          className={MENU_ITEM}
                        >
                          Spoiler warning
                        </button>
                      </div>
                    )}
                  </div>

                  <input
                    ref={collageInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    aria-label="Collage images"
                    onChange={handleCollageUpload}
                    className="hidden"
                  />

                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleOpenFullPreview}
                      className={`${toolClass(false)} font-bold`}
                    >
                      Preview ↗
                    </button>
                    <button
                      type="button"
                      title={isEditorExpanded ? 'Shrink the editor (Esc)' : 'Expand the editor'}
                      aria-label={isEditorExpanded ? 'Shrink the editor' : 'Expand the editor'}
                      onClick={() => {
                        closeAllDropdowns();
                        setIsEditorExpanded(!isEditorExpanded);
                      }}
                      className={toolClass(isEditorExpanded)}
                    >
                      <svg aria-hidden="true" className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                        <path
                          d={
                            isEditorExpanded
                              ? 'M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z'
                              : 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z'
                          }
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                {showLinkBox && (
                  <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 bg-[#1a1a1a] px-3 py-2.5">
                    <input
                      type="text"
                      aria-label="Link text"
                      value={linkLabel}
                      onChange={(e) => setLinkLabel(e.target.value)}
                      onKeyDown={confirmLinkOnEnter}
                      placeholder="Link text"
                      className={`${FIELD} sm:w-40`}
                    />
                    <input
                      type="url"
                      aria-label="Web address"
                      autoFocus
                      value={linkUrlInput}
                      onChange={(e) => setLinkUrlInput(e.target.value)}
                      onKeyDown={confirmLinkOnEnter}
                      placeholder="https://"
                      className={`${FIELD} sm:w-auto sm:flex-1`}
                    />
                    <button
                      type="button"
                      onClick={confirmLinkInsert}
                      className="cursor-pointer rounded-lg bg-[#b5ff42] px-4 py-2 text-sm font-bold text-black transition hover:bg-[#a2ef2d]"
                    >
                      Insert link
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowLinkBox(false);
                        setNotice('');
                      }}
                      className="cursor-pointer px-3 py-2 text-sm text-zinc-300 hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {showTableBar && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-zinc-800 bg-[#1a1a1a] px-3 py-2.5 text-sm text-zinc-200">
                    <label className="flex items-center gap-2">
                      Rows
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={tableRows}
                        onChange={(e) => setTableRows(Number(e.target.value) || 1)}
                        className="w-16 rounded-lg border border-zinc-700 bg-black px-2 py-1.5"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      Columns
                      <input
                        type="number"
                        min={1}
                        max={8}
                        value={tableCols}
                        onChange={(e) => setTableCols(Number(e.target.value) || 1)}
                        className="w-16 rounded-lg border border-zinc-700 bg-black px-2 py-1.5"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 select-none">
                      <input
                        type="checkbox"
                        checked={hasTableHeader}
                        onChange={(e) => setHasTableHeader(e.target.checked)}
                        className="accent-[#b5ff42]"
                      />
                      Header row
                    </label>
                    <button
                      type="button"
                      onClick={insertTableAtCursor}
                      className="cursor-pointer rounded-lg bg-[#b5ff42] px-4 py-1.5 font-bold text-black transition hover:bg-[#a2ef2d]"
                    >
                      Insert table
                    </button>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={addTableRow} className={TABLE_BUTTON}>
                        + Row
                      </button>
                      <button type="button" onClick={deleteLastTableRow} className={TABLE_BUTTON}>
                        − Row
                      </button>
                      <button type="button" onClick={addTableColumn} className={TABLE_BUTTON}>
                        + Column
                      </button>
                      <button type="button" onClick={deleteLastTableColumn} className={TABLE_BUTTON}>
                        − Column
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTableBar(false)}
                      className="ml-auto cursor-pointer px-2 py-1.5 text-zinc-300 hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                )}

                <div className={`flex-1 p-5 ${isEditorExpanded ? 'min-h-0 overflow-y-auto' : ''}`}>
                  <div
                    ref={editorRef}
                    id="main-editor-editor"
                    role="textbox"
                    aria-multiline="true"
                    aria-label="Article text"
                    data-placeholder="Once upon a panel…"
                    contentEditable
                    suppressContentEditableWarning
                    onFocus={handleEditorFocus}
                    onInput={handleEditorInput}
                    onKeyDown={handleEditorKeyDown}
                    className={`min-h-[340px] w-full overflow-x-auto text-base leading-relaxed text-zinc-200 focus:outline-none space-y-4 empty:before:text-zinc-500 empty:before:content-[attr(data-placeholder)] ${ARTICLE_HTML_STYLES}`}
                  />
                </div>

                {collageImages.length > 0 && (
                  <div className="space-y-2 border-t border-zinc-800 px-4 py-3">
                    <p className="text-sm font-bold text-white">
                      Collage ({collageImages.length} of 7)
                    </p>
                    <div className={`grid ${getCollageLayoutClass(collageImages.length)} gap-2.5`}>
                      {collageImages.map((src, i) => (
                        <div
                          key={src}
                          className="relative aspect-video overflow-hidden rounded-xl border border-zinc-800 bg-black"
                        >
                          <img
                            src={src}
                            alt={`Collage image ${i + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeCollageImage(i)}
                            aria-label={`Remove collage image ${i + 1}`}
                            className="absolute right-1.5 top-1.5 h-7 w-7 cursor-pointer rounded-full bg-black/80 text-xs text-white hover:text-red-400"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {showVideoInput && (
                  <div className="space-y-2.5 border-t border-zinc-800 px-4 py-3">
                    <div className="flex items-center justify-between">
                      <label htmlFor="video-link" className="text-sm font-bold text-white">
                        Video link
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowVideoInput(false);
                          setVideoUrl('');
                        }}
                        className="cursor-pointer text-sm text-zinc-300 hover:text-white"
                      >
                        Remove video
                      </button>
                    </div>
                    <input
                      id="video-link"
                      type="url"
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder="Paste a YouTube or Vimeo link"
                      className={FIELD}
                    />
                    {videoUrl.trim() && !embedSrc && (
                      <p className="text-sm text-orange-400">
                        This isn&apos;t a YouTube or Vimeo video link.
                      </p>
                    )}
                    {embedSrc && (
                      <div className="aspect-video w-full max-w-lg overflow-hidden rounded-xl border border-zinc-800 bg-black">
                        <iframe
                          src={embedSrc}
                          title="Video preview"
                          className="h-full w-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="flex shrink-0 items-center justify-between rounded-b-2xl border-t border-zinc-800 px-4 py-2 text-xs">
                  <span className="font-semibold text-[#b5ff42]">{ENDING_TAG}</span>
                  <span className="text-zinc-400 tabular-nums">
                    {wordCount} {wordCount === 1 ? 'word' : 'words'}
                  </span>
                </div>
              </div>
            </div>

            <div className={writer ? 'contents lg:block lg:space-y-5' : 'contents'}>
              <div className={`${PANEL} ${writer ? 'order-first' : ''} relative z-10`}>
                <CategoryPicker
                  value={selectedCategory}
                  onChange={setSelectedCategory}
                  hint={
                    profileCategory && selectedCategory === profileCategory && !initialPost
                      ? 'Matches the fandom on your profile. You can change it for this article.'
                      : undefined
                  }
                />
              </div>

              <div className={`${PANEL} space-y-2`}>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="short-description" className="font-bold text-white">
                    Short description
                  </label>
                  <span className="text-xs text-zinc-400 tabular-nums">
                    {description.length} of {MAX_DESCRIPTION}
                  </span>
                </div>
                <textarea
                  id="short-description"
                  rows={5}
                  maxLength={MAX_DESCRIPTION}
                  value={description}
                  onChange={(e) => setOwnDescription(e.target.value)}
                  aria-describedby="short-description-help"
                  placeholder="Fills in by itself as you write"
                  className={`${FIELD} resize-none leading-relaxed`}
                />
                <p id="short-description-help" className="text-xs text-zinc-400">
                  {isAutoDescription
                    ? 'Shown on the article cards and in search results. Made from your article, and you can change it.'
                    : 'Shown on the article cards and in search results. This is your own version.'}
                </p>
                {!isAutoDescription && (
                  <button
                    type="button"
                    onClick={() => setOwnDescription(null)}
                    className="cursor-pointer text-sm font-semibold text-(--accent) underline underline-offset-2 hover:text-white"
                  >
                    Make it from the article
                  </button>
                )}
              </div>

              <div className={`${PANEL} space-y-3`}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-white">Featured image</span>
                  {isUploading ? (
                    <span className="text-zinc-300">Uploading…</span>
                  ) : uploadedUrl ? (
                    <span className="font-semibold text-[#b5ff42]">✓ Uploaded</span>
                  ) : null}
                </div>

                <label className="relative flex aspect-video max-w-md cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-zinc-700 bg-black text-center transition hover:border-(--accent) focus-within:border-(--accent)">
                  {imagePreview ? (
                    <>
                      <img
                        src={imagePreview}
                        alt="Featured image"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-2 right-2 rounded-lg bg-black/80 px-3 py-1.5 text-xs font-bold text-white">
                        Change image
                      </span>
                    </>
                  ) : (
                    <span className="px-4 text-sm text-zinc-300">
                      <span className="block font-bold text-(--accent)">Choose an image</span>
                      JPG, PNG, WebP, GIF or AVIF, up to 5 MB
                    </span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="Featured image"
                    onChange={handleImageChange}
                    className="sr-only"
                  />
                </label>

                {imageFile && !uploadedUrl && !isUploading && (
                  <button
                    type="button"
                    onClick={handleUploadClick}
                    className="w-full cursor-pointer rounded-lg bg-[#b5ff42] px-4 py-2 text-sm font-bold text-black transition hover:bg-[#a2ef2d]"
                  >
                    Try the upload again
                  </button>
                )}

                <label className="block space-y-2">
                  <span className="text-sm font-bold text-white">Image credit</span>
                  <input
                    type="text"
                    value={imageCredit}
                    onChange={(e) => setImageCredit(e.target.value)}
                    placeholder="Who made or owns the image"
                    className={FIELD}
                  />
                </label>
              </div>

              <div className={`${PANEL} space-y-3`}>
                <p className="text-sm font-bold text-white">
                  {doneCount === checklist.length
                    ? 'Full power. Ready to send!'
                    : `Story power: ${doneCount} of ${checklist.length}`}
                </p>
                <div className="flex gap-1" aria-hidden="true">
                  {checklist.map((item, i) => (
                    <span
                      key={item.label}
                      className={`h-2.5 flex-1 -skew-x-12 rounded-sm transition-colors duration-500 ${
                        i < doneCount ? 'bg-(--accent)' : 'bg-zinc-800'
                      }`}
                    />
                  ))}
                </div>
                <ul className="space-y-1.5 text-sm">
                  {checklist.map((item) => (
                    <li key={item.label} className="flex items-center gap-2.5">
                      <span
                        key={String(item.done)}
                        aria-hidden="true"
                        className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-black ${
                          item.done
                            ? `${styles.tick} bg-(--accent) text-black`
                            : 'border border-zinc-600'
                        }`}
                      >
                        {item.done && '✓'}
                      </span>
                      <span className={item.done ? 'text-white' : 'text-zinc-300'}>
                        {item.label}
                        {!item.required && ' (optional)'}
                        <span className="sr-only">{item.done ? ', done' : ', to do'}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div
            className={`sticky bottom-0 z-30 -mx-1 flex flex-wrap items-center justify-end gap-3 border-t border-zinc-800 px-1 py-3 ${
              writer ? 'bg-black' : 'bg-[#0d0d0d]'
            }`}
          >
            {notice && (
              <p role="alert" className="w-full text-sm font-semibold text-orange-400 sm:w-auto sm:flex-1">
                {notice}
              </p>
            )}
            {isDraftSaved && (
              <p role="status" className="w-full text-sm font-semibold text-[#b5ff42] sm:w-auto sm:flex-1">
                ✓ Draft saved.{' '}
                {writer && (
                  <Link href="/write-for-us/my-articles" className="underline underline-offset-2">
                    Find it in My articles
                  </Link>
                )}
              </p>
            )}
            <button
              type="submit"
              name="status"
              value="draft"
              disabled={isSubmitting || isUploading || isUploadingCollage}
              className="cursor-pointer rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-zinc-800 disabled:opacity-60"
            >
              Save as draft
            </button>
            <button
              type="submit"
              name="status"
              value="published"
              disabled={isSubmitting || isUploading || isUploadingCollage}
              className="cursor-pointer rounded-xl bg-[#b5ff42] px-5 py-2.5 text-sm font-black text-black transition hover:-translate-y-0.5 hover:bg-[#a2ef2d] active:translate-y-0 disabled:opacity-60"
            >
              {isSubmitting ? 'Saving…' : canPublish ? 'Publish' : 'Send for review'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
