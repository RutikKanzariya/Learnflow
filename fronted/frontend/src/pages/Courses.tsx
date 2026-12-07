import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

type Course = {
  _id: string;
  title: string;
  description: string;
  topics: string[];
  createdBy?: { name?: string; email?: string } | string;
};

const IconSearch = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
);
const IconBook = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
);
const IconArrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
);
const IconLayers = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m12 2 10 6-10 6L2 8Z"/><path d="m22 12-10 6-10-6"/></svg>
);
const IconClock = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
);

function hashHue(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return Math.abs(h) % 360;
}

function courseGradient(title: string) {
  const h = hashHue(title);
  const h2 = (h + 40) % 360;
  return `linear-gradient(135deg, hsl(${h} 70% 58%) 0%, hsl(${h2} 75% 52%) 100%)`;
}

function courseInitials(title: string) {
  return title
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

function estimateDuration(topicsCount: number) {
  if (!topicsCount) return "Self-paced";
  const mins = topicsCount * 45;
  if (mins < 60) return `${mins} min`;
  const hrs = Math.round((mins / 60) * 10) / 10;
  return `${hrs} hr${hrs === 1 ? "" : "s"}`;
}

function Courses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await api.get("/courses");
        const courseData = Array.isArray(response.data)
          ? response.data
          : response.data.courses;
        if (!Array.isArray(courseData)) throw new Error("Invalid courses response");
        setCourses(courseData);
      } catch (err: any) {
        setError(err.response?.data?.message || err.message || "Failed to load courses");
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    courses.forEach((c) => (c.topics || []).forEach((t) => t && set.add(t)));
    return Array.from(set).slice(0, 12);
  }, [courses]);

  const filtered = useMemo(() => {
    let list = [...courses];
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((c) => {
        const hay = `${c.title} ${c.description} ${(c.topics || []).join(" ")}`.toLowerCase();
        return hay.includes(q);
      });
    }
    if (category !== "all") {
      list = list.filter((c) => (c.topics || []).includes(category));
    }
    if (sort === "az") list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "za") list.sort((a, b) => b.title.localeCompare(a.title));
    if (sort === "topics") list.sort((a, b) => (b.topics?.length || 0) - (a.topics?.length || 0));
    // "newest" keeps API order (already sorted by createdAt desc)
    return list;
  }, [courses, query, category, sort]);

  if (loading) {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div className="page-header-left">
            <p className="page-eyebrow">LEARNING LIBRARY</p>
            <h1 className="page-title">Explore Your Courses</h1>
            <p className="page-subtitle">Discover courses, build skills, and continue your learning journey.</p>
          </div>
        </div>
        <div className="courses-grid">
          {[1, 2, 3].map((n) => (
            <div className="course-card course-card-skeleton" key={n}>
              <div className="course-card-media skel" />
              <div className="course-card-body">
                <div className="skel skel-line" style={{ width: "40%" }} />
                <div className="skel skel-line" style={{ width: "80%", height: 20 }} />
                <div className="skel skel-line" />
                <div className="skel skel-line" style={{ width: "70%" }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <p className="page-eyebrow">LEARNING LIBRARY</p>
            <h1 className="page-title">Explore Your Courses</h1>
          </div>
        </div>
        <div className="empty-panel">
          <div className="empty-panel-icon">!</div>
          <h3>Couldn&apos;t load courses</h3>
          <p>{error}</p>
          <button className="btn-primary" onClick={() => window.location.reload()}>Try again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header courses-hero">
        <div className="page-header-left">
          <p className="page-eyebrow">LEARNING LIBRARY</p>
          <h1 className="page-title">Explore Your Courses</h1>
          <p className="page-subtitle">
            Discover courses, build skills, and continue your learning journey with a personalized, AI-powered experience.
          </p>
        </div>
        <div className="courses-hero-stat">
          <span className="courses-hero-stat-value">{courses.length}</span>
          <span className="courses-hero-stat-label">{courses.length === 1 ? "Course available" : "Courses available"}</span>
        </div>
      </div>

      <div className="courses-toolbar">
        <div className="search-input-wrap">
          <span className="search-input-icon"><IconSearch /></span>
          <input
            className="search-input"
            type="text"
            placeholder="Search courses, topics..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search courses"
          />
        </div>

        <div className="courses-toolbar-right">
          <label className="filter-select-wrap">
            <span className="filter-label">Category</span>
            <select className="filter-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All topics</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>

          <label className="filter-select-wrap">
            <span className="filter-label">Sort by</span>
            <select className="filter-select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="az">Title (A–Z)</option>
              <option value="za">Title (Z–A)</option>
              <option value="topics">Most topics</option>
            </select>
          </label>
        </div>
      </div>

      <div className="courses-results-bar">
        <span className="courses-results-count">
          Showing <strong>{filtered.length}</strong> {filtered.length === 1 ? "course" : "courses"}
        </span>
        {(query || category !== "all") && (
          <button className="link-reset" onClick={() => { setQuery(""); setCategory("all"); }}>
            Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-panel">
          <div className="empty-panel-icon"><IconBook /></div>
          <h3>{courses.length === 0 ? "No courses yet" : "No matching courses"}</h3>
          <p>
            {courses.length === 0
              ? "Courses will appear here once they’re published. Check back soon."
              : "Try adjusting your search or filters to find what you’re looking for."}
          </p>
          {courses.length > 0 && (
            <button className="btn-secondary" onClick={() => { setQuery(""); setCategory("all"); }}>Clear filters</button>
          )}
        </div>
      ) : (
        <div className="courses-grid">
          {filtered.map((course) => {
            const topics = course.topics || [];
            const creatorName = typeof course.createdBy === "object" ? course.createdBy?.name : undefined;
            return (
              <article className="course-card" key={course._id} onClick={() => navigate(`/courses/${course._id}`)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") navigate(`/courses/${course._id}`); }}>
                <div className="course-card-media" style={{ background: courseGradient(course.title) }}>
                  <div className="course-card-media-inner">
                    <span className="course-card-initials">{courseInitials(course.title)}</span>
                  </div>
                  <div className="course-card-media-top">
                    <span className="course-badge course-badge-level">All levels</span>
                  </div>
                </div>

                <div className="course-card-body">
                  <div className="course-card-meta">
                    <span className="course-meta-item"><IconLayers /> {topics.length} {topics.length === 1 ? "topic" : "topics"}</span>
                    <span className="course-meta-item"><IconClock /> {estimateDuration(topics.length)}</span>
                  </div>

                  <h2 className="course-card-title">{course.title}</h2>
                  <p className="course-card-desc">{course.description}</p>

                  {topics.length > 0 && (
                    <div className="course-card-tags">
                      {topics.slice(0, 3).map((t) => (
                        <span className="course-tag" key={t}>{t}</span>
                      ))}
                      {topics.length > 3 && <span className="course-tag course-tag-muted">+{topics.length - 3}</span>}
                    </div>
                  )}

                  <div className="course-card-footer">
                    <div className="course-card-author">
                      <span className="course-author-avatar">{(creatorName || "L")[0].toUpperCase()}</span>
                      <span className="course-author-name">{creatorName || "LearnFlow"}</span>
                    </div>
                    <button
                      type="button"
                      className="course-card-cta"
                      onClick={(e) => { e.stopPropagation(); navigate(`/courses/${course._id}`); }}
                    >
                      <span>View course</span>
                      <IconArrow />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Courses;
