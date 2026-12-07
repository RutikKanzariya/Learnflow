import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import LessonContent from "../components/LessonContent";

type Lesson = { _id: string; title: string; content: string; order: number };

export default function CourseDetails() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [courseTitle, setCourseTitle] = useState("Course");
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [generatingFlashcards, setGeneratingFlashcards] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [showNotePanel, setShowNotePanel] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCourseData = async () => {
      try {
        setLoading(true); setError("");
        const [lessonsRes, progressRes, coursesRes] = await Promise.all([
          api.get(`/lessons/course/${courseId}`),
          api.get(`/lessons/course/${courseId}/progress`),
          api.get("/courses").catch(() => null),
        ]);
        const lessonData: Lesson[] = (lessonsRes.data.lessons || lessonsRes.data || []).slice().sort((a: Lesson, b: Lesson) => a.order - b.order);
        setLessons(lessonData);
        setCompletedLessons(progressRes.data.completedLessonIds || []);
        if (lessonData.length > 0) setSelectedLesson(lessonData[0]);
        const courses = coursesRes?.data?.courses || coursesRes?.data || [];
        const found = Array.isArray(courses) ? courses.find((c: any) => c._id === courseId) : null;
        if (found?.title) setCourseTitle(found.title);
      } catch (e: any) {
        setError(e.response?.data?.message || "Failed to load course.");
      } finally { setLoading(false); }
    };
    if (courseId) fetchCourseData();
  }, [courseId]);

  useEffect(() => {
    const checkBookmark = async () => {
      if (!selectedLesson) return;
      try {
        const r = await api.get(`/bookmarks/lesson/${selectedLesson._id}`);
        setBookmarked(!!r.data.bookmarked);
      } catch { /* ignore */ }
    };
    checkBookmark();
  }, [selectedLesson]);

  const isCompleted = (id: string) => completedLessons.includes(id);
  const currentIndex = useMemo(() => selectedLesson ? lessons.findIndex((l) => l._id === selectedLesson._id) : -1, [lessons, selectedLesson]);
  const progress = lessons.length ? Math.round((completedLessons.length / lessons.length) * 100) : 0;
  const completed = selectedLesson ? isCompleted(selectedLesson._id) : false;
  const hasNext = currentIndex >= 0 && currentIndex < lessons.length - 1;
  const hasPrev = currentIndex > 0;

  const selectLesson = (lesson: Lesson) => { setSelectedLesson(lesson); setMessage(""); setError(""); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const handleComplete = async () => {
    if (!selectedLesson || completing || completed) return;
    try {
      setCompleting(true); setError(""); setMessage("");
      await api.post(`/lessons/${selectedLesson._id}/complete`);
      setCompletedLessons((p) => p.includes(selectedLesson._id) ? p : [...p, selectedLesson._id]);
      setMessage("Lesson marked as complete.");
    } catch (e: any) { setError(e.response?.data?.message || "Failed to mark lesson complete."); }
    finally { setCompleting(false); }
  };

  const handleGenerateQuiz = async () => {
    if (!selectedLesson || generatingQuiz) return;
    try {
      setGeneratingQuiz(true); setError(""); setMessage("");
      const r = await api.post("/ai/quiz", { lessonId: selectedLesson._id, topic: selectedLesson.title });
      const quiz = r.data.quiz;
      if (!quiz?._id) throw new Error("Quiz ID missing");
      navigate(`/quizzes/${quiz._id}`);
    } catch (e: any) { setError(e.response?.data?.message || "Failed to generate AI quiz."); }
    finally { setGeneratingQuiz(false); }
  };

  const handleGenerateFlashcards = async () => {
    if (!selectedLesson || generatingFlashcards) return;
    try {
      setGeneratingFlashcards(true); setError(""); setMessage("");
      await api.post("/flashcards/generate/lesson", { lessonId: selectedLesson._id });
      setMessage("Flashcards generated. Redirecting to Flashcards...");
      window.setTimeout(() => navigate("/flashcards"), 700);
    } catch (e: any) { setError(e.response?.data?.message || "Failed to generate flashcards."); }
    finally { setGeneratingFlashcards(false); }
  };

  const handleToggleBookmark = async () => {
    if (!selectedLesson || bookmarkBusy) return;
    try {
      setBookmarkBusy(true); setError(""); setMessage("");
      const r = await api.post("/bookmarks", { lessonId: selectedLesson._id });
      setBookmarked(!!r.data.bookmarked);
      setMessage(r.data.bookmarked ? "Lesson bookmarked." : "Bookmark removed.");
    } catch (e: any) { setError(e.response?.data?.message || "Failed to update bookmark."); }
    finally { setBookmarkBusy(false); }
  };

  const handleSaveNote = async () => {
    if (!selectedLesson || !noteContent.trim() || savingNote) return;
    try {
      setSavingNote(true); setError(""); setMessage("");
      await api.post("/notes", { lessonId: selectedLesson._id, title: noteTitle.trim(), content: noteContent.trim() });
      setNoteTitle(""); setNoteContent(""); setShowNotePanel(false);
      setMessage("Note saved. You can find it in My Notes.");
    } catch (e: any) { setError(e.response?.data?.message || "Failed to save note."); }
    finally { setSavingNote(false); }
  };

  if (loading) return <div className="page-shell"><div className="skeleton skeleton-hero" /><div className="skeleton" style={{height:420,borderRadius:24}} /></div>;
  if (error && lessons.length === 0) return <div className="page-shell"><div className="empty-panel"><h3>Could not load course</h3><p>{error}</p><Link className="primary-button" to="/courses">Back to courses</Link></div></div>;
  if (!selectedLesson) return <div className="page-shell"><div className="empty-panel"><h3>No lessons available</h3><p>This course does not have lessons yet.</p><Link className="primary-button" to="/courses">Browse courses</Link></div></div>;

  return (
    <div className="page-shell lesson-page">
      <div className="lesson-topbar">
        <div className="lesson-topbar-left">
          <div className="lesson-breadcrumb">
            <Link to="/courses">Courses</Link><span>/</span><span>{courseTitle}</span><span>/</span><span>Lesson {currentIndex + 1}</span>
          </div>
          <p className="page-eyebrow">LEARNING PATH</p>
          <h1 className="page-title">{courseTitle}</h1>
          <p className="page-subtitle">Work through each lesson, take notes, and test your understanding with AI-powered practice.</p>
        </div>
        <div className="lesson-topbar-right">
          <div className="lesson-progress-pill">
            <div className="lesson-progress-pill-top"><span>Course progress</span><strong>{progress}%</strong></div>
            <div className="progress-bar"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
            <p className="muted-inline" style={{marginTop:8}}>{completedLessons.length} of {lessons.length} lessons complete</p>
          </div>
        </div>
      </div>

      {message && <div className="notice-banner notice-success"><span className="notice-dot" />{message}</div>}
      {error && <div className="notice-banner notice-error"><span className="notice-dot" />{error}</div>}

      <div className="lesson-layout">
        <aside className="lesson-sidebar">
          <div className="lesson-sidebar-head">
            <h2>Lessons</h2>
            <span className="lesson-sidebar-count">{lessons.length}</span>
          </div>
          <div className="lesson-nav-list">
            {lessons.map((lesson, index) => {
              const active = selectedLesson._id === lesson._id;
              const done = isCompleted(lesson._id);
              return (
                <button type="button" key={lesson._id} className={`lesson-nav-item ${active ? "active" : ""} ${done ? "done" : ""}`} onClick={() => selectLesson(lesson)}>
                  <span className="lesson-nav-index">{done ? "✓" : index + 1}</span>
                  <span className="lesson-nav-title">{lesson.title}</span>
                  {active && <span className="lesson-nav-active-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </aside>

        <main className="lesson-main">
          <div className="lesson-main-header">
            <div className="lesson-main-header-left">
              <p className="lesson-kicker">Lesson {currentIndex + 1} of {lessons.length}</p>
              <h2 className="lesson-title">{selectedLesson.title}</h2>
              <p className="lesson-submeta">Read the lesson, save notes for revision, then generate a quiz or flashcards when you&apos;re ready.</p>
            </div>
            <div className="lesson-main-badges">
              {completed ? <span className="lesson-pill lesson-pill-done">Completed</span> : <span className="lesson-pill">In progress</span>}
            </div>
          </div>

          <article className="lesson-article">
            <LessonContent content={selectedLesson.content} />
          </article>

          <div className="lesson-divider" />

          <section className="lesson-actions-panel">
            <div className="lesson-actions-panel-head">
              <div>
                <p className="eyebrow">LESSON TOOLS</p>
                <h3>Save and organize</h3>
                <p>Bookmark this lesson for later or capture a quick note while the idea is fresh.</p>
              </div>
            </div>
            <div className="lesson-tool-row">
              <div className="lesson-tool-card">
                <div className="lesson-tool-icon lesson-tool-icon-blue">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6 4h9l3 3v13l-7.5-4L3 20V7a3 3 0 0 1 3-3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg>
                </div>
                <div className="lesson-tool-body">
                  <h4>Bookmark lesson</h4>
                  <p>Save this lesson to revisit it quickly.</p>
                  <button type="button" className={`lesson-tool-btn ${bookmarked ? "lesson-tool-btn-primary" : "lesson-tool-btn-secondary"}`} onClick={handleToggleBookmark} disabled={bookmarkBusy}>
                    {bookmarkBusy ? "Saving..." : bookmarked ? "Bookmarked" : "Bookmark"}
                  </button>
                </div>
              </div>

              <div className="lesson-tool-card">
                <div className="lesson-tool-icon lesson-tool-icon-indigo">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6 4h9l3 3v13H6V4Z" stroke="currentColor" strokeWidth="1.7"/><path d="M9 9h6M9 13h6M9 17h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
                </div>
                <div className="lesson-tool-body">
                  <h4>My notes</h4>
                  <p>Write a quick note or open your notes page.</p>
                  <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                    <button type="button" className="lesson-tool-btn lesson-tool-btn-secondary" onClick={() => setShowNotePanel((v) => !v)}>{showNotePanel ? "Close note" : "Write note"}</button>
                    <Link to="/notes" className="lesson-tool-btn lesson-tool-btn-secondary" style={{textDecoration:"none"}}>Open My Notes</Link>
                  </div>
                </div>
              </div>
            </div>

            {showNotePanel && (
              <div className="note-panel">
                <div className="note-panel-head">
                  <div>
                    <p className="eyebrow">QUICK NOTE</p>
                    <h4>Save a note for this lesson</h4>
                    <p>Notes are saved to your account and available on the My Notes page.</p>
                  </div>
                </div>
                <div className="note-panel-grid">
                  <label className="note-field">
                    <span>Title (optional)</span>
                    <input type="text" value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="e.g. Key formula, confusing concept..." maxLength={150} />
                  </label>
                  <label className="note-field">
                    <span>Note</span>
                    <textarea value={noteContent} onChange={(e) => setNoteContent(e.target.value)} placeholder="Write what you want to remember from this lesson..." rows={5} maxLength={2000} />
                  </label>
                </div>
                <div className="note-panel-actions">
                  <button type="button" className="secondary-button" onClick={() => { setShowNotePanel(false); setNoteTitle(""); setNoteContent(""); }}>Cancel</button>
                  <button type="button" className="primary-button" onClick={handleSaveNote} disabled={!noteContent.trim() || savingNote}>{savingNote ? "Saving..." : "Save note"}</button>
                </div>
              </div>
            )}
          </section>

          <div className="lesson-divider" />

          <section className="lesson-actions-panel">
            <div className="lesson-actions-panel-head">
              <div>
                <p className="eyebrow">LEARNING ACTIVITIES</p>
                <h3>Practice this lesson</h3>
                <p>Use AI to generate a quiz or flashcards based on the lesson you just studied.</p>
              </div>
            </div>

            <div className="lesson-activity-grid">
              <div className="lesson-activity-card lesson-activity-card-primary">
                <div className="lesson-activity-icon lesson-activity-icon-blue">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M9 11l2 2 4-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M7 4h7l4 4v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.7"/></svg>
                </div>
                <h4>Generate AI Quiz</h4>
                <p>Test your understanding with questions generated from this lesson.</p>
                <button type="button" className="primary-button" onClick={handleGenerateQuiz} disabled={generatingQuiz}>
                  {generatingQuiz ? <><span className="btn-spinner" />Generating quiz...</> : "Generate quiz"}
                </button>
              </div>

              <div className="lesson-activity-card lesson-activity-card-indigo">
                <div className="lesson-activity-icon lesson-activity-icon-indigo">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M7 7h10v10H7V7Z" stroke="currentColor" strokeWidth="1.7"/><path d="M4 4h10v10H4V4Z" stroke="currentColor" strokeWidth="1.7"/><path d="M14 10h6M17 7v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
                </div>
                <h4>Generate Flashcards</h4>
                <p>Turn key concepts into flashcards for quick review and active recall.</p>
                <button type="button" className="secondary-button lesson-indigo-btn" onClick={handleGenerateFlashcards} disabled={generatingFlashcards}>
                  {generatingFlashcards ? <><span className="btn-spinner btn-spinner-dark" />Generating flashcards...</> : "Generate flashcards"}
                </button>
              </div>
            </div>
          </section>

          <div className="lesson-bottom-nav">
            <button type="button" className="secondary-button" onClick={() => hasPrev && selectLesson(lessons[currentIndex - 1])} disabled={!hasPrev}>Previous lesson</button>
            <div className="lesson-bottom-nav-right">
              {!completed ? (
                <button type="button" className="primary-button" onClick={handleComplete} disabled={completing}>{completing ? "Saving..." : "Mark as complete"}</button>
              ) : (
                <span className="lesson-complete-btn is-done"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{verticalAlign:"middle",marginRight:6}}><path d="M20 6 9 17l-5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>Completed</span>
              )}
              <button type="button" className="secondary-button" onClick={() => hasNext && selectLesson(lessons[currentIndex + 1])} disabled={!hasNext}>Next lesson</button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
