import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";

type Flashcard = { _id: string; front: string; back: string };
type FlashcardSet = {
  _id: string;
  title: string;
  source: string;
  lesson?: { _id: string; title: string } | null;
  cards: Flashcard[];
  createdAt: string;
};

function Flashcards() {
  const [sets, setSets] = useState<FlashcardSet[]>([]);
  const [activeSet, setActiveSet] = useState<FlashcardSet | null>(null);
  const [practiceCards, setPracticeCards] = useState<Flashcard[]>([]);
  const [view, setView] = useState<"list" | "practice">("list");
  const [topic, setTopic] = useState("");
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchSets = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("/flashcards");
      setSets(Array.isArray(response.data) ? response.data : []);
    } catch (e: any) {
      setError(e.response?.data?.message || "Failed to load flashcards.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSets(); }, [fetchSets]);

  const totalCards = useMemo(() => sets.reduce((s, d) => s + (d.cards?.length || 0), 0), [sets]);

  const openPractice = async (setId: string) => {
    try {
      setError("");
      const response = await api.get(`/flashcards/${setId}`);
      const set: FlashcardSet = response.data;
      setActiveSet(set);
      setPracticeCards(set.cards || []);
      setIndex(0);
      setFlipped(false);
      setView("practice");
    } catch (e: any) {
      setError(e.response?.data?.message || "Failed to open flashcard set.");
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim() || generating) return;
    setGenerating(true); setError(""); setMessage("");
    try {
      const response = await api.post("/flashcards/generate/topic", { topic: topic.trim() });
      const set = response.data.set;
      if (set) setSets((prev) => [set, ...prev]);
      setTopic("");
      setMessage("Flashcard deck generated successfully.");
    } catch (e: any) {
      setError(e.response?.data?.message || "Failed to generate flashcards.");
    } finally { setGenerating(false); }
  };

  const handleDelete = async (setId: string) => {
    const ok = window.confirm("Delete this flashcard deck?");
    if (!ok) return;
    try {
      await api.delete(`/flashcards/${setId}`);
      setSets((prev) => prev.filter((s) => s._id !== setId));
      if (activeSet?._id === setId) { setView("list"); setActiveSet(null); }
    } catch (e: any) {
      setError(e.response?.data?.message || "Failed to delete flashcard set.");
    }
  };

  const shuffle = () => {
    setPracticeCards((prev) => {
      const arr = [...prev];
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
      return arr;
    });
    setIndex(0); setFlipped(false);
  };

  const card = practiceCards[index];
  const progress = practiceCards.length ? Math.round(((index + 1) / practiceCards.length) * 100) : 0;

  if (loading) return <div className="page-shell"><div className="skeleton skeleton-hero" /><div className="courses-grid">{[1,2,3].map(i=><div key={i} className="skeleton skeleton-card" />)}</div></div>;

  if (view === "practice" && activeSet) {
    return (
      <div className="page-shell fc-practice">
        <div className="fc-practice-top">
          <div>
            <button type="button" className="ghost-link-btn" onClick={() => setView("list")}>← Back to decks</button>
            <p className="page-eyebrow">PRACTICE MODE</p>
            <h1 className="page-title fc-practice-title">{activeSet.title}</h1>
            <p className="page-subtitle">Card {Math.min(index + 1, practiceCards.length)} of {practiceCards.length}</p>
          </div>
          <div className="fc-practice-actions">
            <button type="button" className="secondary-button" onClick={shuffle} disabled={practiceCards.length < 2}>Shuffle</button>
            <button type="button" className="ghost-button" onClick={() => { setView("list"); setActiveSet(null); }}>Finish</button>
          </div>
        </div>

        <div className="fc-progress">
          <div className="fc-progress-meta"><span>Progress</span><span>{progress}%</span></div>
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
        </div>

        {card ? (
          <div className="fc-stage">
            <button type="button" className="fc-nav-btn" aria-label="Previous card" disabled={index === 0} onClick={() => { setIndex(index - 1); setFlipped(false); }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>

            <button type="button" className={`fc-card ${flipped ? "is-flipped" : ""}`} onClick={() => setFlipped((v) => !v)} aria-label={flipped ? "Show question" : "Show answer"}>
              <div className="fc-card-inner">
                <div className="fc-card-face fc-card-front">
                  <span className="fc-face-label">QUESTION</span>
                  <p className="fc-card-text">{card.front}</p>
                  <span className="fc-flip-hint">Click to reveal answer</span>
                </div>
                <div className="fc-card-face fc-card-back">
                  <span className="fc-face-label fc-face-label-answer">ANSWER</span>
                  <p className="fc-card-text">{card.back}</p>
                  <span className="fc-flip-hint">Click to see question</span>
                </div>
              </div>
            </button>

            <button type="button" className="fc-nav-btn" aria-label="Next card" disabled={index >= practiceCards.length - 1} onClick={() => { setIndex(index + 1); setFlipped(false); }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
          </div>
        ) : (
          <div className="empty-panel"><h3>No cards in this deck</h3></div>
        )}

        <div className="fc-controls">
          <button type="button" className="secondary-button" disabled={index === 0} onClick={() => { setIndex(index - 1); setFlipped(false); }}>Previous</button>
          <button type="button" className="primary-button" onClick={() => setFlipped((v) => !v)}>{flipped ? "Show question" : "Reveal answer"}</button>
          <button type="button" className="secondary-button" disabled={index >= practiceCards.length - 1} onClick={() => { setIndex(index + 1); setFlipped(false); }}>Next</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-left">
          <p className="page-eyebrow">STUDY TOOLS</p>
          <h1 className="page-title">Flashcards</h1>
          <p className="page-subtitle">Turn any topic into interactive learning cards and practice with active recall.</p>
        </div>
        <div className="lb-header-stats">
          <div className="lb-hstat"><span className="lb-hstat-value">{sets.length}</span><span className="lb-hstat-label">Decks</span></div>
          <div className="lb-hstat"><span className="lb-hstat-value">{totalCards}</span><span className="lb-hstat-label">Total cards</span></div>
        </div>
      </div>

      {message && <div className="notice-banner notice-success"><span className="notice-dot" />{message}</div>}
      {error && <div className="notice-banner notice-error"><span className="notice-dot" />{error}</div>}

      <section className="fc-generate-card">
        <div className="fc-generate-copy">
          <div className="fc-generate-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M7 7h10v10H7V7Z" stroke="currentColor" strokeWidth="1.7"/><path d="M4 4h10v10H4V4Z" stroke="currentColor" strokeWidth="1.7"/><path d="M14 10h6M17 7v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
          </div>
          <div>
            <p className="eyebrow">AI FLASHCARD GENERATOR</p>
            <h2>Generate a new deck</h2>
            <p>Enter a topic and LearnFlow will create practice-ready question/answer cards.</p>
          </div>
        </div>
        <div className="fc-generate-form">
          <label className="fc-label" htmlFor="fc-topic">Topic</label>
          <div className="fc-generate-row">
            <input id="fc-topic" type="text" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Neural Networks, React Hooks, SQL Joins" maxLength={200} onKeyDown={(e)=>{ if(e.key==='Enter') handleGenerate(); }} />
            <button type="button" className="primary-button" onClick={handleGenerate} disabled={!topic.trim() || generating}>
              {generating ? <><span className="btn-spinner" />Generating...</> : "Generate flashcards"}
            </button>
          </div>
          <p className="fc-hint">Tip: use a specific topic for better cards.</p>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div><p className="eyebrow">YOUR DECKS</p><h2>Flashcard sets</h2></div>
          <span className="muted-inline">{sets.length} deck{sets.length === 1 ? "" : "s"}</span>
        </div>

        {sets.length === 0 ? (
          <div className="empty-panel">
            <div className="empty-panel-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M7 7h10v10H7V7Z" stroke="currentColor" strokeWidth="1.7"/><path d="M4 4h10v10H4V4Z" stroke="currentColor" strokeWidth="1.7"/></svg>
            </div>
            <h3>No flashcard decks yet</h3>
            <p>Generate your first deck from a topic above to start practicing.</p>
          </div>
        ) : (
          <div className="fc-deck-grid">
            {sets.map((set) => (
              <article className="fc-deck-card" key={set._id}>
                <div className="fc-deck-top">
                  <div className="fc-deck-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M7 7h10v10H7V7Z" stroke="currentColor" strokeWidth="1.7"/><path d="M4 4h10v10H4V4Z" stroke="currentColor" strokeWidth="1.7"/></svg>
                  </div>
                  <span className="fc-source-pill">{set.source === "lesson" ? "Lesson" : "Topic"}</span>
                </div>
                <h3 className="fc-deck-title">{set.title}</h3>
                <p className="fc-deck-meta">{set.cards?.length || 0} cards{set.lesson?.title ? ` · ${set.lesson.title}` : ""}</p>
                <p className="fc-deck-date">{set.createdAt ? new Date(set.createdAt).toLocaleDateString() : "Saved deck"}</p>
                <div className="fc-deck-actions">
                  <button type="button" className="primary-button fc-deck-practice" onClick={() => openPractice(set._id)}>Practice</button>
                  <button type="button" className="danger-ghost-btn" onClick={() => handleDelete(set._id)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Flashcards;
