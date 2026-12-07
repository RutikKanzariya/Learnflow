import { useEffect, useMemo, useRef, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

type Role = "user" | "assistant";
type Mode = "general" | "document";
type Msg = { id: string; role: Role; content: string; sources?: number; mode?: Mode; error?: boolean; };
type DocMeta = { id: string; name: string; size: number; status: "uploading" | "ready" | "error"; message?: string; };
type Conversation = { id: string; title: string; messages: Msg[]; docs: DocMeta[]; mode: Mode; createdAt: number; updatedAt: number; };

const uid = () => Math.random().toString(36).slice(2, 10);
const SUGGESTIONS = [
  "Explain Machine Learning.",
  "Teach me Python.",
  "Help me understand DSA.",
  "Explain Neural Networks.",
  "Summarize my uploaded PDF.",
];

const IconSpark = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2l1.9 4.8L18.8 8l-4.1 3.8 1.1 5.2L12 14.2 8.2 17l1.1-5.2L5.2 8l4.9-1.2L12 2Z" fill="currentColor" fillOpacity=".95"/>
    <path d="M19 15l.8 2 .2.5.5.2 2 .8-2 .8-.5.2-.2.5-.8 2-.8-2-.2-.5-.5-.2-2-.8 2-.8.5-.2.2-.5.8-2Z" fill="currentColor" fillOpacity=".75"/>
  </svg>
);
const IconClose = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>);
const IconPlus = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>);
const IconSend = () => (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>);
const IconClip = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>);
const IconExpand = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>);
const IconShrink = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>);
const IconTrash = () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>);
const IconDoc = () => (<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>);
const IconCopy = () => (<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>);
const IconHistory = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>);

function formatBytes(bytes: number) { if (bytes < 1024) return `${bytes} B`; if (bytes < 1024*1024) return `${(bytes/1024).toFixed(1)} KB`; return `${(bytes/(1024*1024)).toFixed(1)} MB`; }
function escapeHtml(s: string) { return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function renderMarkdown(text: string) {
  const blocks: string[] = [];
  let t = text.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    const i = blocks.length; blocks.push(`<pre class="ai-code"><div class="ai-code-lang">${escapeHtml(lang||"code")}</div><code>${escapeHtml(code.trim())}</code></pre>`); return `%%CB${i}%%`;
  });
  t = escapeHtml(t);
  t = t.replace(/`([^`]+)`/g,'<code class="ai-inline-code">$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
  t = t.replace(/^### (.+)$/gm,'<h4>$1</h4>').replace(/^## (.+)$/gm,'<h3>$1</h3>').replace(/^# (.+)$/gm,'<h3>$1</h3>');
  t = t.replace(/^\- (.+)$/gm,'<li>$1</li>').replace(/^\* (.+)$/gm,'<li>$1</li>');
  t = t.replace(/(<li>.*<\/li>)/gs,(m)=>`<ul>${m}</ul>`).replace(/<\/ul>\s*<ul>/g,'');
  t = t.replace(/\n{2,}/g,'</p><p>').replace(/\n/g,'<br/>');
  t = `<p>${t}</p>`.replace(/<p>\s*(<h3>|<h4>|<ul>|<pre)/g,'$1').replace(/(<\/h3>|<\/h4>|<\/ul>|<\/pre>)\s*<\/p>/g,'$1').replace(/<p>\s*<\/p>/g,'');
  t = t.replace(/%%CB(\d+)%%/g,(_,i)=>blocks[Number(i)]||"");
  return t;
}
function makeConvo(mode: Mode = "general"): Conversation { return { id: uid(), title: "New chat", messages: [], docs: [], mode, createdAt: Date.now(), updatedAt: Date.now() }; }
function loadConvos(key: string): Conversation[] { try { const raw = localStorage.getItem(key); if (!raw) return []; const p = JSON.parse(raw); return Array.isArray(p)?p:[]; } catch { return []; } }
function saveConvos(key: string, convos: Conversation[]) { try { localStorage.setItem(key, JSON.stringify(convos.slice(0,30))); } catch {} }
export default function AiAssistant() {
  const { user } = useAuth();
  const storageKey = useMemo(() => `learnflow_ai_${user?._id || "anon"}`, [user?._id]);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [convos, setConvos] = useState<Conversation[]>(() => {
    const saved = loadConvos(storageKey);
    return saved.length ? saved : [makeConvo("general")];
  });
  const [activeId, setActiveId] = useState<string>(() => (loadConvos(storageKey)[0]?.id || ""));
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = loadConvos(storageKey);
    const next = saved.length ? saved : [makeConvo("general")];
    setConvos(next);
    setActiveId(next[0].id);
  }, [storageKey]);

  useEffect(() => { saveConvos(storageKey, convos); }, [convos, storageKey]);
  useEffect(() => { if (!activeId && convos[0]) setActiveId(convos[0].id); }, [activeId, convos]);

  const active = convos.find((c) => c.id === activeId) || convos[0];
  const mode = active?.mode || "general";

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [active?.messages.length, loading, open]);

  const patchActive = (patch: Partial<Conversation>) => {
    setConvos((prev) => prev.map((c) => c.id === active?.id ? { ...c, ...patch, updatedAt: Date.now() } : c));
  };
  const setMessages = (updater: (msgs: Msg[]) => Msg[]) => {
    setConvos((prev) => prev.map((c) => c.id === active?.id ? { ...c, messages: updater(c.messages), updatedAt: Date.now() } : c));
  };

  const newChat = () => {
    const c = makeConvo(mode);
    setConvos((prev) => [c, ...prev]);
    setActiveId(c.id);
    setShowHistory(false);
    setInput("");
  };

  const deleteConvo = (id: string) => {
    setConvos((prev) => {
      const next = prev.filter((c) => c.id !== id);
      const final = next.length ? next : [makeConvo("general")];
      if (activeId === id) setActiveId(final[0].id);
      return final;
    });
  };

  const setMode = (m: Mode) => { if (active) patchActive({ mode: m }); };

  const handleUploadFile = async (file: File) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      const doc: DocMeta = { id: uid(), name: file.name, size: file.size, status: "error", message: "Only PDF files are supported." };
      patchActive({ docs: [...(active?.docs || []), doc], mode: "document" });
      return;
    }
    const docId = uid();
    const doc: DocMeta = { id: docId, name: file.name, size: file.size, status: "uploading" };
    setConvos((prev) => prev.map((c) => c.id === active?.id ? { ...c, docs: [...c.docs, doc], mode: "document", updatedAt: Date.now() } : c));

    try {
      const form = new FormData();
      form.append("file", file);
      const res = await api.post("/ai/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
      const msg = res.data?.message || "PDF processed successfully.";
      setConvos((prev) => prev.map((c) => c.id === active?.id ? { ...c, docs: c.docs.map((d) => d.id === docId ? { ...d, status: "ready", message: msg } : d) } : c));
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.response?.data?.message || "Upload failed.";
      setConvos((prev) => prev.map((c) => c.id === active?.id ? { ...c, docs: c.docs.map((d) => d.id === docId ? { ...d, status: "error", message: msg } : d) } : c));
    }
  };

  const onFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) await handleUploadFile(f);
    e.target.value = "";
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const files = Array.from(e.dataTransfer.files || []);
    for (const f of files) await handleUploadFile(f);
  };

  const removeDoc = (docId: string) => { patchActive({ docs: (active?.docs || []).filter((d) => d.id !== docId) }); };

  const send = async (text?: string) => {
    const question = (text ?? input).trim();
    if (!question || loading || !active) return;
    if (mode === "document" && !(active.docs || []).some((d) => d.status === "ready")) {
      setMessages((prev) => [...prev, { id: uid(), role: "assistant", content: "Upload a PDF first to use Document AI, or switch to General AI mode.", mode, error: true }]);
      return;
    }
    const userMsg: Msg = { id: uid(), role: "user", content: question, mode };
    const nextTitle = active.messages.length === 0 ? question.slice(0, 42) + (question.length > 42 ? "…" : "") : active.title;
    setConvos((prev) => prev.map((c) => c.id === active.id ? { ...c, title: nextTitle, messages: [...c.messages, userMsg], updatedAt: Date.now() } : c));
    setInput("");
    setLoading(true);
    try {
      const res = await api.post("/ai/tutor", { question, mode });
      const answer = res.data?.answer || "No answer returned.";
      const sources = typeof res.data?.sources === "number" ? res.data.sources : undefined;
      const assistantMsg: Msg = { id: uid(), role: "assistant", content: answer, sources, mode };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.response?.data?.message || "Something went wrong. Please try again.";
      setMessages((prev) => [...prev, { id: uid(), role: "assistant", content: msg, mode, error: true }]);
    } finally {
      setLoading(false);
    }
  };

  const regenerate = () => {
    if (!active || loading) return;
    const lastUser = [...active.messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    // remove trailing assistant error/answer
    setConvos((prev) => prev.map((c) => {
      if (c.id !== active.id) return c;
      const msgs = [...c.messages];
      if (msgs.length && msgs[msgs.length - 1].role === "assistant") msgs.pop();
      return { ...c, messages: msgs, updatedAt: Date.now() };
    }));
    setTimeout(() => send(lastUser.content), 0);
  };

  const copyMsg = async (m: Msg) => {
    try { await navigator.clipboard.writeText(m.content); } catch {
      const ta = document.createElement("textarea"); ta.value = m.content; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
    }
    setCopiedId(m.id); setTimeout(() => setCopiedId(null), 1200);
  };

  const readyDocs = (active?.docs || []).filter((d) => d.status === "ready");
  const hasMessages = (active?.messages || []).length > 0;

  return (
    <>
      {open && (
        <div className={`ai-float-panel ${expanded ? "ai-float-panel-expanded" : ""} ${dragOver ? "ai-dragover" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          role="dialog" aria-label="LearnFlow AI assistant">
          <div className="ai-float-header">
            <div className="ai-float-head-left">
              <div className="ai-float-logo"><IconSpark size={18} /></div>
              <div>
                <div className="ai-float-title">LearnFlow AI</div>
                <div className="ai-float-status"><span className="ai-status-dot" />Online · Ready to help</div>
              </div>
            </div>
            <div className="ai-float-head-actions">
              <button type="button" className="ai-icon-btn" title="New chat" onClick={newChat}><IconPlus /></button>
              <button type="button" className="ai-icon-btn" title="History" onClick={() => setShowHistory((v) => !v)}><IconHistory /></button>
              <button type="button" className="ai-icon-btn" title={expanded ? "Collapse" : "Expand"} onClick={() => setExpanded((v) => !v)}>{expanded ? <IconShrink /> : <IconExpand />}</button>
              <button type="button" className="ai-icon-btn" title="Close" onClick={() => setOpen(false)}><IconClose /></button>
            </div>
          </div>

          <div className="ai-float-body">
            {showHistory && (
              <aside className="ai-history">
                <div className="ai-history-head">
                  <span>Conversations</span>
                  <button type="button" className="ai-history-new" onClick={newChat}>+ New</button>
                </div>
                <div className="ai-history-list">
                  {convos.map((c) => (
                    <div key={c.id} className={`ai-history-item ${c.id === active?.id ? "active" : ""}`}>
                      <button type="button" className="ai-history-select" onClick={() => { setActiveId(c.id); setShowHistory(false); }}>
                        <span className="ai-history-title">{c.title || "New chat"}</span>
                        <span className="ai-history-meta">{c.mode === "document" ? "Document AI" : "General AI"}</span>
                      </button>
                      <button type="button" className="ai-history-del" title="Delete" onClick={() => deleteConvo(c.id)}><IconTrash /></button>
                    </div>
                  ))}
                </div>
                <div className="ai-history-docs">
                  <div className="ai-history-docs-title">Documents (this chat)</div>
                  {(active?.docs || []).length === 0 ? <div className="ai-history-empty">No PDFs uploaded</div> : (active?.docs || []).map((d) => (
                    <div className="ai-doc-pill" key={d.id}>
                      <span className="ai-doc-pill-icon"><IconDoc /></span>
                      <span className="ai-doc-pill-name" title={d.name}>{d.name}</span>
                      <span className={`ai-doc-pill-status ${d.status}`}>{d.status === "uploading" ? "…" : d.status === "ready" ? "Ready" : "Error"}</span>
                      <button type="button" className="ai-doc-pill-del" onClick={() => removeDoc(d.id)} aria-label="Remove document">×</button>
                    </div>
                  ))}
                </div>
              </aside>
            )}

            <div className="ai-main">
              <div className="ai-mode-row">
                <div className="ai-mode-toggle">
                  <button type="button" className={`ai-mode-btn ${mode === "general" ? "active" : ""}`} onClick={() => setMode("general")}>General AI</button>
                  <button type="button" className={`ai-mode-btn ${mode === "document" ? "active" : ""}`} onClick={() => setMode("document")}>Ask My Documents</button>
                </div>
                <div className="ai-mode-hint">{mode === "document" ? (readyDocs.length ? `${readyDocs.length} PDF${readyDocs.length>1?"s":""} ready` : "Upload a PDF to use RAG") : "Answers from AI knowledge"}</div>
              </div>

              <div className="ai-messages" ref={listRef}>
                {!hasMessages && (
                  <div className="ai-welcome">
                    <div className="ai-welcome-icon"><IconSpark size={26} /></div>
                    <h3>Hey! Welcome to LearnFlow AI <span aria-hidden="true">👋</span></h3>
                    <p>Your personal AI learning companion. Ask questions, understand concepts, or learn directly from your PDF documents.</p>
                    <div className="ai-suggestions">
                      {SUGGESTIONS.map((s) => (
                        <button type="button" key={s} className="ai-suggestion" onClick={() => { if (s.toLowerCase().includes("pdf")) setMode("document"); setInput(s); }}>{s}</button>
                      ))}
                    </div>
                  </div>
                )}

                {(active?.messages || []).map((m) => (
                  <div key={m.id} className={`ai-msg ${m.role === "user" ? "ai-msg-user" : "ai-msg-assistant"} ${m.error ? "ai-msg-error" : ""}`}>
                    {m.role === "assistant" && <div className="ai-msg-avatar"><IconSpark size={14} /></div>}
                    <div className="ai-msg-bubble">
                      {m.role === "assistant" ? (
                        <div className="ai-msg-content" dangerouslySetInnerHTML={{ __html: renderMarkdown(m.content) }} />
                      ) : (
                        <div className="ai-msg-content"><p>{m.content}</p></div>
                      )}
                      {m.role === "assistant" && (
                        <div className="ai-msg-actions">
                          {typeof m.sources === "number" && m.mode === "document" && <span className="ai-msg-meta">{m.sources} source{m.sources === 1 ? "" : "s"} used</span>}
                          <button type="button" className="ai-msg-action" onClick={() => copyMsg(m)}><IconCopy /><span>{copiedId === m.id ? "Copied" : "Copy"}</span></button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="ai-msg ai-msg-assistant">
                    <div className="ai-msg-avatar"><IconSpark size={14} /></div>
                    <div className="ai-msg-bubble"><div className="ai-typing"><span /><span /><span /></div></div>
                  </div>
                )}
              </div>

              {(active?.docs || []).length > 0 && (
                <div className="ai-doc-strip">
                  {(active?.docs || []).map((d) => (
                    <div key={d.id} className={`ai-doc-chip ${d.status}`}>
                      <IconDoc />
                      <span className="ai-doc-chip-name">{d.name}</span>
                      <span className="ai-doc-chip-size">{d.status === "uploading" ? "Processing..." : d.status === "error" ? "Failed" : formatBytes(d.size)}</span>
                      <button type="button" className="ai-doc-chip-x" onClick={() => removeDoc(d.id)} aria-label="Remove">×</button>
                    </div>
                  ))}
                </div>
              )}

              <div className="ai-input-wrap">
                {dragOver && <div className="ai-drop-overlay">Drop PDF to upload</div>}
                <div className="ai-input-row">
                  <button type="button" className="ai-icon-btn ai-attach-btn" title="Upload PDF" onClick={() => fileRef.current?.click()}><IconClip /></button>
                  <input ref={fileRef} type="file" accept=".pdf,application/pdf" multiple hidden onChange={onFileInput} />
                  <textarea
                    className="ai-input"
                    rows={1}
                    placeholder={mode === "document" ? "Ask about your documents..." : "Ask LearnFlow AI anything..."}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                  />
                  <button type="button" className="ai-send-btn" onClick={() => send()} disabled={loading || !input.trim()} aria-label="Send"><IconSend /></button>
                </div>
                <div className="ai-input-footer">
                  <span>{mode === "document" ? "Document AI (RAG)" : "General AI"} · Enter to send</span>
                  {hasMessages && !loading && <button type="button" className="ai-regen-btn" onClick={regenerate}>Regenerate</button>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        className={`ai-fab ${open ? "ai-fab-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close LearnFlow AI" : "Open LearnFlow AI"}
        aria-expanded={open}
      >
        <span className="ai-fab-icon"><IconSpark size={20} /></span>
        <span className="ai-fab-text">Ask LearnFlow AI</span>
      </button>
    </>
  );
}
