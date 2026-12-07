import React from "react";

type Block =
  | { type: "h1" | "h2" | "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "code"; lang: string; code: string }
  | { type: "quote"; text: string };

function normalize(text: string) {
  return (text || "").replace(/\r\n/g, "\n").replace(/\t/g, "  ").trim();
}

function splitIntoBlocks(raw: string): string[] {
  const t = normalize(raw);
  if (!t) return [];
  // If content already has blank lines / markdown structure, split by blank lines but keep code fences.
  if (t.includes("```") || /\n\s*\n/.test(t) || /^#{1,3}\s/m.test(t) || /^\s*[-*]\s/m.test(t) || /^\s*\d+\.\s/m.test(t)) {
    const blocks: string[] = [];
    const lines = t.split("\n");
    let buf: string[] = [];
    let inCode = false;
    const flush = () => { const s = buf.join("\n").trim(); if (s) blocks.push(s); buf = []; };
    for (const line of lines) {
      if (line.trim().startsWith("```")) {
        if (!inCode) { flush(); inCode = true; buf.push(line); }
        else { buf.push(line); flush(); inCode = false; }
        continue;
      }
      if (inCode) { buf.push(line); continue; }
      if (line.trim() === "") { flush(); continue; }
      // headings / list items start new logical blocks when buffer has different type
      const isHeading = /^#{1,3}\s/.test(line.trim());
      const isList = /^\s*([-*]|\d+\.)\s+/.test(line);
      const bufIsList = buf.length > 0 && /^\s*([-*]|\d+\.)\s+/.test(buf[0]);
      const bufIsHeading = buf.length > 0 && /^#{1,3}\s/.test(buf[0].trim());
      if (isHeading) { flush(); buf.push(line); flush(); continue; }
      if (isList && !bufIsList && buf.length > 0) { flush(); }
      if (!isList && bufIsList) { flush(); }
      if (bufIsHeading) { flush(); }
      buf.push(line);
    }
    flush();
    return blocks;
  }
  // Plain text blob: try to create readable structure heuristically (safe, no invented content).
  // Split into sentences/chunks and group into paragraphs; also detect "Label:" or "Label —" style headings.
  const labeled = t
    .replace(/\s+(?=(Why |Applications? |How |What |Important |Key |Example|Step \d|Installing |Your First |Basic |Python ))/g, "\n\n")
    .replace(/\s+(?=[A-Z][A-Za-z0-9 ()\/-]{2,60}:\s)/g, "\n\n")
    .replace(/\s+(?=[A-Z][A-Za-z0-9 ()\/-]{2,60}\s—\s)/g, "\n");
  return labeled.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
}

function parseBlocks(raw: string): Block[] {
  const chunks = splitIntoBlocks(raw);
  const out: Block[] = [];
  for (const chunk of chunks) {
    const lines = chunk.split("\n");
    const first = lines[0].trim();
    if (first.startsWith("```")) {
      const lang = first.replace(/^```/, "").trim();
      const codeLines = lines.slice(1);
      if (codeLines.length && codeLines[codeLines.length - 1].trim() === "```") codeLines.pop();
      out.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }
    const h = first.match(/^(#{1,3})\s+(.*)$/);
    if (h) { out.push({ type: (["h1","h2","h3"] as const)[h[1].length-1], text: h[2].trim() }); continue; }
    if (/^>\s?/.test(first)) {
      out.push({ type: "quote", text: lines.map((l) => l.replace(/^>\s?/, "")).join("\n").trim() });
      continue;
    }
    const isUl = lines.every((l) => /^\s*[-*]\s+/.test(l));
    const isOl = lines.every((l) => /^\s*\d+\.\s+/.test(l));
    if (isUl && lines.length > 0) { out.push({ type: "ul", items: lines.map((l) => l.replace(/^\s*[-*]\s+/, "").trim()) }); continue; }
    if (isOl && lines.length > 0) { out.push({ type: "ol", items: lines.map((l) => l.replace(/^\s*\d+\.\s+/, "").trim()) }); continue; }
    // Single short line that looks like a section label -> heading
    if (
      lines.length === 1 &&
      first.length <= 70 &&
      /^[A-Z]/.test(first) &&
      !/[.!?]$/.test(first) &&
      first.split(/\s+/).length <= 8 &&
      !/\s[—-]\s/.test(first) &&
      !/^([A-Z][a-z]+\s+){4,}/.test(first)
    ) {
      out.push({ type: "h2", text: first.replace(/:$/, "").trim() });
      continue;
    }
    // If a block contains inline "Label: value" pairs or " - " bullets in one line, split nicely.
    if (lines.length === 1 && first.includes(" - ") && first.length > 80) {
      const parts = first.split(/\s+-\s+(?=[A-Z])/).map((s) => s.trim()).filter(Boolean);
      if (parts.length >= 3) {
        out.push({ type: "ul", items: parts });
        continue;
      }
    }
    out.push({ type: "p", text: lines.join("\n").trim() });
  }
  return out;
}

function renderInline(text: string): React.ReactNode[] {
  // inline code, bold, italic (simple/safe)
  const parts: React.ReactNode[] = [];
  let rest = text;
  let key = 0;
  const pushText = (s: string) => { if (s) parts.push(<React.Fragment key={key++}>{s}</React.Fragment>); };
  while (rest.length) {
    const code = rest.match(/`([^`]+)`/);
    const bold = rest.match(/\*\*([^*]+)\*\*/);
    const italic = rest.match(/(?<!\*)\*([^*]+)\*(?!\*)/);
    const matches = [
      code ? { type: "code", m: code } : null,
      bold ? { type: "bold", m: bold } : null,
      italic ? { type: "italic", m: italic } : null,
    ].filter(Boolean).sort((a: any, b: any) => (a.m.index! - b.m.index!)) as any[];
    if (matches.length === 0) { pushText(rest); break; }
    const { type, m } = matches[0];
    const idx = m.index as number;
    if (idx > 0) pushText(rest.slice(0, idx));
    const val = m[1];
    if (type === "code") parts.push(<code className="lc-inline-code" key={key++}>{val}</code>);
    else if (type === "bold") parts.push(<strong key={key++}>{val}</strong>);
    else parts.push(<em key={key++}>{val}</em>);
    rest = rest.slice(idx + m[0].length);
  }
  return parts;
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); } catch {
      const ta = document.createElement("textarea"); ta.value = code; ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
    }
    setCopied(true); window.setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div className="lc-codeblock">
      <div className="lc-codeblock-bar">
        <span className="lc-code-lang">{lang || "code"}</span>
        <button type="button" className="lc-code-copy" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
      </div>
      <pre className="lc-pre"><code>{code}</code></pre>
    </div>
  );
}

export default function LessonContent({ content }: { content: string }) {
  const blocks = React.useMemo(() => parseBlocks(content), [content]);
  if (!content || !content.trim()) {
    return <div className="lc-empty">No lesson content available for this lesson yet.</div>;
  }
  return (
    <div className="lc-root">
      {blocks.map((b, i) => {
        if (b.type === "h1") return <h1 className="lc-h1" key={i}>{renderInline(b.text)}</h1>;
        if (b.type === "h2") return <h2 className="lc-h2" key={i}>{renderInline(b.text)}</h2>;
        if (b.type === "h3") return <h3 className="lc-h3" key={i}>{renderInline(b.text)}</h3>;
        if (b.type === "ul") return <ul className="lc-ul" key={i}>{b.items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}</ul>;
        if (b.type === "ol") return <ol className="lc-ol" key={i}>{b.items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}</ol>;
        if (b.type === "quote") return <blockquote className="lc-quote" key={i}>{renderInline(b.text)}</blockquote>;
        if (b.type === "code") return <CodeBlock key={i} code={b.code} lang={b.lang} />;
        // split long paragraphs into readable chunks on sentence boundaries when very long
        const text = b.text;
        if (text.length > 420 && !text.includes("\n")) {
          const sentences = text.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g)?.map(s=>s.trim()).filter(Boolean) || [text];
          const paras: string[] = [];
          let cur = "";
          for (const s of sentences) {
            if ((cur + " " + s).trim().length > 320 && cur) { paras.push(cur.trim()); cur = s; }
            else cur = (cur ? cur + " " : "") + s;
          }
          if (cur.trim()) paras.push(cur.trim());
          if (paras.length > 1) return <div key={i} className="lc-para-group">{paras.map((p, k) => <p className="lc-p" key={k}>{renderInline(p)}</p>)}</div>;
        }
        return <p className="lc-p" key={i}>{text.split("\n").map((line, k, arr) => <React.Fragment key={k}>{renderInline(line)}{k < arr.length - 1 ? <br /> : null}</React.Fragment>)}</p>;
      })}
    </div>
  );
}
