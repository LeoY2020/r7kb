'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '@/components/site/Icon';
import { formatDateTime, type Mistake } from '@/lib/mistakes';

type LocalFontData = { family: string; fullName: string; postscriptName: string; style: string };
type FontState = 'idle' | 'loading' | 'ready' | 'unsupported' | 'denied' | 'empty';

const CJK_FONT_HINTS = ['宋体', '黑体', '楷体', '仿宋', '微软雅黑', '思源', 'Noto', 'LXGW', '霞鹜'];

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const fontStack = (name: string, fallback: string) => {
  const clean = name.replace(/["'<>]/g, '').trim();
  return clean ? `"${clean}", ${fallback}` : fallback;
};

function FontPicker({
  label,
  value,
  onChange,
  fonts,
  fontState,
  onLoad,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  fonts: string[];
  fontState: FontState;
  onLoad: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const keyword = filter.trim().toLowerCase();
  const list = keyword
    ? fonts.filter((font) => font.toLowerCase().includes(keyword))
    : fonts;

  const openList = () => {
    setOpen(true);
    setFilter('');
    if (fonts.length === 0) onLoad();
  };

  return (
    <div ref={wrapRef}>
      <span className="text-[11.5px] text-ink-faint">{label}</span>
      <div className="relative mt-1">
        <input
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setFilter(event.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            setFilter('');
          }}
          placeholder="选择或输入字体名"
          className="h-9 w-full rounded-xl border border-line bg-surface pl-3 pr-10 text-[13px] text-ink outline-none focus:border-accent"
          style={{ fontFamily: value ? `"${value}", serif` : undefined }}
        />
        <button
          type="button"
          aria-label={`展开${label}列表`}
          aria-expanded={open}
          onClick={() => {
            if (open) setOpen(false);
            else openList();
          }}
          onMouseDown={(event) => event.preventDefault()}
          className="absolute right-1 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
        >
          <Icon name="chevronDown" size={13} className={open ? 'rotate-180' : ''} />
        </button>
      </div>

      {open ? (
        <div className="mt-1 max-h-44 overflow-y-auto rounded-xl border border-line bg-surface shadow-soft">
          {fontState === 'loading' ? (
            <p className="px-3 py-2 text-[11.5px] text-ink-faint">正在读取本机字体…</p>
          ) : null}
          {list.slice(0, 300).map((font) => (
            <button
              key={font}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(font);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-[12.5px] transition-colors hover:bg-elevated ${
                font === value ? 'text-accent' : 'text-ink'
              }`}
            >
              <span className="truncate" style={{ fontFamily: `"${font}", serif` }}>
                {font}
              </span>
              {font === value ? <Icon name="check" size={12} /> : null}
            </button>
          ))}
          {list.length === 0 && fontState !== 'loading' ? (
            <div className="px-3 py-2.5">
              <p className="text-[11.5px] text-ink-faint">
                {fonts.length === 0
                  ? '还没有读取本机字体；也可以直接在上面的输入框手写字体名。'
                  : '没有匹配的字体。'}
              </p>
              <button
                type="button"
                onClick={onLoad}
                className="btn-secondary mt-2 h-7 px-2.5 text-[11.5px]"
              >
                读取本机字体
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function buildPrintHtml({
  mistakes,
  withAnswer,
  withExplanation,
  stemFont,
  explainFont,
}: {
  mistakes: Mistake[];
  withAnswer: boolean;
  withExplanation: boolean;
  stemFont: string;
  explainFont: string;
}): string {
  const stem = fontStack(stemFont, '"Songti SC", "SimSun", serif');
  const explain = fontStack(explainFont, '"Kaiti SC", "KaiTi", serif');
  const printedAt = new Date().toLocaleString('zh-CN', { hour12: false });

  const itemHtmls = mistakes
    .map((mistake, index) => {
      const meta = [
        mistake.subject ? escapeHtml(mistake.subject) : '',
        mistake.source ? `来源：${escapeHtml(mistake.source)}` : '',
        mistake.tags?.length ? mistake.tags.map((tag) => `#${escapeHtml(tag)}`).join(' ') : '',
      ]
        .filter(Boolean)
        .join(' · ');

      const answer =
        withAnswer && mistake.answer
          ? `<div class="block"><p class="label">答案</p><p class="answer">${escapeHtml(mistake.answer)}</p></div>`
          : '';
      const explanation =
        withExplanation && mistake.explanation
          ? `<div class="block"><p class="label">解析</p><p class="explain">${escapeHtml(mistake.explanation)}</p></div>`
          : '';

      return `<section class="item">
  <p class="no">第 ${index + 1} 题${meta ? ` <span class="meta-inline">${meta}</span>` : ''}</p>
  <div class="stem">${escapeHtml(mistake.stem)}</div>
  ${answer}
  ${explanation}
</section>`;
    });

  const headerHtml = `<header>
  <h1>错题本</h1>
  <p class="sub">共 ${mistakes.length} 道 · 打印于 ${escapeHtml(printedAt)}${withAnswer ? ' · 含答案' : ''}${withExplanation ? ' · 含解析' : ''}</p>
</header>`;

  /* 标题与第一题绑在一起，避免标题单独留在上一页 */
  const bodyHtml = itemHtmls.length
    ? `<div class="lead">${headerHtml}${itemHtmls[0]}</div>${itemHtmls.slice(1).join('\n')}`
    : headerHtml;

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>错题本</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: ${stem};
    color: #16181d;
    font-size: 11.5pt;
    line-height: 1.8;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  header { margin-bottom: 12pt; padding-bottom: 9pt; border-bottom: 1.5pt solid #16181d; break-after: avoid; page-break-after: avoid; }
  .lead { break-inside: avoid; page-break-inside: avoid; }
  h1 { margin: 0; font-size: 21pt; letter-spacing: 0.02em; }
  .sub { margin-top: 5pt; font-size: 9pt; color: #666; }
  .item { break-inside: avoid; page-break-inside: avoid; padding: 11pt 0 13pt; border-bottom: 1pt dashed #d5d7db; }
  .item:last-child { border-bottom: 0; }
  .no { margin: 0 0 5pt; font-size: 10pt; font-weight: 700; color: #333; }
  .meta-inline { font-weight: 400; font-size: 9pt; color: #7a7f87; }
  .stem { font-family: ${stem}; white-space: pre-wrap; }
  .block { margin-top: 7pt; padding-left: 9pt; border-left: 2pt solid #e2e4e8; }
  .label { margin: 0 0 2pt; font-size: 8.5pt; letter-spacing: 0.14em; color: #8a8f97; }
  .answer { margin: 0; font-family: ${stem}; white-space: pre-wrap; }
  .explain { margin: 0; font-family: ${explain}; white-space: pre-wrap; color: #3c4149; }
  footer { margin-top: 16pt; padding-top: 8pt; border-top: 1pt solid #e2e4e8; font-size: 8.5pt; color: #9aa0a8; text-align: center; }
</style>
</head>
<body>
${bodyHtml}
<footer>r7kb 错题本 · 仅打印所选题目</footer>
<script>
  window.addEventListener('load', function () {
    setTimeout(function () { window.focus(); window.print(); }, 200);
  });
</script>
</body>
</html>`;
}

export function PrintDialog({ mistakes, onClose }: { mistakes: Mistake[]; onClose: () => void }) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(mistakes.map((item) => item.id)));
  const [withAnswer, setWithAnswer] = useState(true);
  const [withExplanation, setWithExplanation] = useState(true);
  const [stemFont, setStemFont] = useState('宋体');
  const [explainFont, setExplainFont] = useState('楷体');
  const [fonts, setFonts] = useState<string[]>([]);
  const [fontState, setFontState] = useState<FontState>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const allSelected = mistakes.length > 0 && selected.size === mistakes.length;

  const toggle = (id: string) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(mistakes.map((item) => item.id)));
  };

  const sortedFonts = useMemo(() => {
    const score = (name: string) => {
      const index = CJK_FONT_HINTS.findIndex((hint) => name.includes(hint));
      return index === -1 ? CJK_FONT_HINTS.length : index;
    };
    return [...new Set(fonts)].sort((a, b) => {
      const diff = score(a) - score(b);
      return diff !== 0 ? diff : a.localeCompare(b, 'zh-Hans-CN');
    });
  }, [fonts]);

  const readLocalFonts = async () => {
    const query = (window as unknown as {
      queryLocalFonts?: () => Promise<LocalFontData[]>;
    }).queryLocalFonts;
    if (!query) {
      setFontState('unsupported');
      setMessage('当前浏览器不支持读取本机字体，请用 Chrome / Edge 打开，或直接手动输入字体名。');
      return;
    }
    setFontState('loading');
    setMessage('');
    try {
      const list = await query.call(window);
      const families = list.map((item) => item.family).filter(Boolean);
      setFonts(families);
      setFontState(families.length > 0 ? 'ready' : 'empty');
      if (families.length === 0) setMessage('没有读取到字体，可以直接手动输入字体名。');
    } catch {
      setFontState('denied');
      setMessage('读取本机字体的权限被拒绝，可在浏览器地址栏重新允许，或直接手动输入字体名。');
    }
  };

  const handlePrint = () => {
    const chosen = mistakes.filter((item) => selected.has(item.id));
    if (chosen.length === 0) {
      setMessage('至少选择一道错题再打印。');
      return;
    }
    const html = buildPrintHtml({ mistakes: chosen, withAnswer, withExplanation, stemFont, explainFont });
    const win = window.open('', '_blank');
    if (!win) {
      setMessage('浏览器拦截了打印窗口，请允许本站弹出窗口后重试。');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="打印错题"
    >
      <button
        type="button"
        aria-label="关闭"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/40 backdrop-blur-md"
      />

      <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[20px] border border-line bg-surface shadow-lift">
        <div className="flex items-center gap-3 border-b border-line px-6 py-4">
          <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-accent-soft text-accent">
            <Icon name="notebook" size={16} />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold tracking-tight text-ink">打印错题</p>
            <p className="text-[12px] text-ink-faint">选择题目、答案与解析、字体，然后生成打印页</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto grid h-8 w-8 place-items-center rounded-pill text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
            aria-label="关闭打印窗口"
          >
            <Icon name="close" size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="flex items-center gap-3">
            <p className="text-[12px] font-medium text-ink">选择题目</p>
            <span className="text-[11.5px] text-ink-faint">已选 {selected.size} / {mistakes.length}</span>
            <button type="button" onClick={toggleAll} className="btn-quiet ml-auto text-[12px]">
              {allSelected ? '全不选' : '全选'}
            </button>
          </div>

          <div className="mt-2.5 max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-line bg-page/50 p-2">
            {mistakes.map((mistake, index) => {
              const checked = selected.has(mistake.id);
              return (
                <label
                  key={mistake.id}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                    checked ? 'bg-accent-soft/60' : 'hover:bg-elevated'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(mistake.id)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--accent))]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-ink">
                      {index + 1}. {mistake.stem}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-ink-faint">
                      {[mistake.subject, mistake.source, formatDateTime(mistake.createdAt)]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3.5 py-2.5 text-[13px] text-ink">
              <input
                type="checkbox"
                checked={withAnswer}
                onChange={(event) => setWithAnswer(event.target.checked)}
                className="h-4 w-4 accent-[rgb(var(--accent))]"
              />
              打印答案
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3.5 py-2.5 text-[13px] text-ink">
              <input
                type="checkbox"
                checked={withExplanation}
                onChange={(event) => setWithExplanation(event.target.checked)}
                className="h-4 w-4 accent-[rgb(var(--accent))]"
              />
              打印解析
            </label>
          </div>

          <div className="mt-5 rounded-xl border border-line p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[12px] font-medium text-ink">字体</p>
              <p className="text-[11.5px] text-ink-faint">读取这台电脑已安装的字体</p>
              <button
                type="button"
                onClick={readLocalFonts}
                className="btn-secondary ml-auto h-8 px-3 text-[12px]"
                disabled={fontState === 'loading'}
              >
                <Icon name="download" size={12} />
                {fontState === 'loading' ? '读取中…' : '读取本机字体'}
              </button>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <FontPicker
                label="题目字体"
                value={stemFont}
                onChange={setStemFont}
                fonts={sortedFonts}
                fontState={fontState}
                onLoad={readLocalFonts}
              />
              <FontPicker
                label="解析字体"
                value={explainFont}
                onChange={setExplainFont}
                fonts={sortedFonts}
                fontState={fontState}
                onLoad={readLocalFonts}
              />
            </div>

            <p className="mt-2 text-[11px] text-ink-faint">
              {fontState === 'ready'
                ? `已读取 ${sortedFonts.length} 个字体族，可直接输入筛选`
                : '支持 Chrome / Edge；其他浏览器可手动输入字体名'}
            </p>
          </div>

          {message ? (
            <p role="alert" className="mt-3 rounded-xl border border-rose/30 bg-rose/10 px-3.5 py-2 text-[12px] text-rose">
              {message}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary h-9 px-4 text-[13px]">
            取消
          </button>
          <button type="button" onClick={handlePrint} className="btn-primary h-9 px-4 text-[13px]">
            <Icon name="notebook" size={14} />
            生成打印页（{selected.size} 道）
          </button>
        </div>
      </div>
    </div>
  );
}

export default PrintDialog;
