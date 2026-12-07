import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

type MyStats = {
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  nextLevelXp: number;
  badges: { name: string; description: string; icon: string }[];
};

type LeaderboardUser = {
  rank: number;
  name: string;
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
};

const formatXp = (n: number) => n.toLocaleString();

const Medal = ({ rank }: { rank: number }) => {
  const map: Record<number, { label: string; cls: string }> = {
    1: { label: "1", cls: "gold" },
    2: { label: "2", cls: "silver" },
    3: { label: "3", cls: "bronze" },
  };
  const m = map[rank];
  return <span className={`lb-medal lb-medal-${m.cls}`}>{m.label}</span>;
};

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "U";
}

export default function Leaderboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<MyStats | null>(null);
  const [rows, setRows] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [meRes, lbRes] = await Promise.all([api.get("/gamification"), api.get("/gamification/leaderboard")]);
        setStats(meRes.data);
        setRows(Array.isArray(lbRes.data) ? lbRes.data : []);
      } catch (e: any) {
        setError(e.response?.data?.message || "Failed to load leaderboard.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const myRank = useMemo(() => {
    if (!user) return null;
    const found = rows.find((r) => r.name === user.name);
    return found?.rank ?? null;
  }, [rows, user]);

  const top3 = rows.slice(0, 3);
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean) as LeaderboardUser[];

  if (loading) {
    return <div className="page-shell"><div className="lb-skeleton" /><div className="lb-skeleton lb-skeleton-table" /></div>;
  }
  if (error) {
    return <div className="page-shell"><div className="empty-panel"><div className="empty-panel-icon">!</div><h3>Couldn&apos;t load leaderboard</h3><p>{error}</p></div></div>;
  }

  const levelProgress = stats && stats.nextLevelXp > 0 ? Math.min(100, Math.round(((stats.xp % stats.nextLevelXp) / stats.nextLevelXp) * 100)) : 0;

  return (
    <div className="page-shell">
      <div className="page-header lb-header">
        <div className="page-header-left">
          <p className="page-eyebrow">GAMIFICATION</p>
          <h1 className="page-title">Learning Leaderboard</h1>
          <p className="page-subtitle">Compete, learn, and celebrate your progress with the LearnFlow community.</p>
        </div>
        <div className="lb-header-stats">
          <div className="lb-hstat"><span className="lb-hstat-value">{rows.length}</span><span className="lb-hstat-label">Total learners</span></div>
          <div className="lb-hstat"><span className="lb-hstat-value">{myRank ? `#${myRank}` : "—"}</span><span className="lb-hstat-label">Your rank</span></div>
          <div className="lb-hstat"><span className="lb-hstat-value">{formatXp(stats?.xp ?? 0)}</span><span className="lb-hstat-label">Your XP</span></div>
          <div className="lb-hstat"><span className="lb-hstat-value">{stats?.currentStreak ?? 0}d</span><span className="lb-hstat-label">Streak</span></div>
        </div>
      </div>

      {stats && (
        <section className="lb-me-card">
          <div className="lb-me-left">
            <div className="lb-me-avatar">{initials(user?.name || "U")}</div>
            <div>
              <p className="lb-me-name">{user?.name} <span className="lb-you-pill">You</span></p>
              <p className="lb-me-meta">Level {stats.level} · {formatXp(stats.xp)} XP · {stats.currentStreak} day streak</p>
            </div>
          </div>
          <div className="lb-me-progress">
            <div className="lb-me-progress-label"><span>Progress to Level {stats.level + 1}</span><span>{formatXp(stats.nextLevelXp - (stats.xp % stats.nextLevelXp))} XP to go</span></div>
            <div className="progress-bar"><div className="progress-fill" style={{ width: `${levelProgress}%` }} /></div>
          </div>
        </section>
      )}

      {top3.length > 0 && (
        <section className="lb-podium">
          {podiumOrder.map((p) => {
            const isFirst = p.rank === 1;
            return (
              <div key={p.rank} className={`lb-podium-card ${isFirst ? "lb-podium-first" : ""} ${p.name === user?.name ? "lb-is-me" : ""}`}>
                <div className="lb-podium-top">
                  <Medal rank={p.rank} />
                  {isFirst && <span className="lb-crown" aria-hidden="true">♛</span>}
                </div>
                <div className={`lb-podium-avatar ${isFirst ? "lb-podium-avatar-lg" : ""}`}>{initials(p.name)}</div>
                <p className="lb-podium-name">{p.name}</p>
                <p className="lb-podium-rank">Rank #{p.rank}</p>
                <div className="lb-podium-stats">
                  <span className="lb-pill">Lv {p.level}</span>
                  <span className="lb-pill lb-pill-blue">{formatXp(p.xp)} XP</span>
                  <span className="lb-pill lb-pill-amber">{p.currentStreak} day streak</span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section className="dashboard-section lb-table-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">RANKINGS</p>
            <h2>Top learners</h2>
          </div>
          <span className="lb-table-note">Showing top {Math.min(rows.length, 12)}</span>
        </div>

        {rows.length === 0 ? (
          <div className="empty-state"><h3>No learners yet</h3><p>Leaderboard will appear as learners earn XP.</p></div>
        ) : (
          <div className="lb-table-wrap">
            <table className="lb-table">
              <thead>
                <tr>
                  <th className="lb-col-rank">Rank</th>
                  <th>Learner</th>
                  <th>Level</th>
                  <th>Streak</th>
                  <th className="lb-col-xp">Total XP</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 12).map((r) => {
                  const isMe = r.name === user?.name;
                  return (
                    <tr key={`${r.rank}-${r.name}`} className={isMe ? "lb-row-me" : ""}>
                      <td className="lb-col-rank">
                        <span className={`lb-rank ${r.rank <= 3 ? "lb-rank-top" : ""}`}>{r.rank <= 3 ? <Medal rank={r.rank} /> : `#${r.rank}`}</span>
                      </td>
                      <td>
                        <div className="lb-learner">
                          <span className="lb-learner-avatar">{initials(r.name)}</span>
                          <span className="lb-learner-name">{r.name}{isMe && <span className="lb-you-pill">You</span>}</span>
                        </div>
                      </td>
                      <td><span className="lb-level-badge">Lv {r.level}</span></td>
                      <td><span className="lb-streak">{r.currentStreak} day{r.currentStreak === 1 ? "" : "s"}</span></td>
                      <td className="lb-col-xp"><span className="lb-xp">{formatXp(r.xp)} <small>XP</small></span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="lb-mobile-list">
              {rows.slice(0, 12).map((r) => {
                const isMe = r.name === user?.name;
                return (
                  <div key={`m-${r.rank}-${r.name}`} className={`lb-mobile-card ${isMe ? "lb-row-me" : ""}`}>
                    <div className="lb-mobile-top">
                      <span className="lb-rank">{r.rank <= 3 ? <Medal rank={r.rank} /> : `#${r.rank}`}</span>
                      <div className="lb-learner">
                        <span className="lb-learner-avatar">{initials(r.name)}</span>
                        <span className="lb-learner-name">{r.name}{isMe && <span className="lb-you-pill">You</span>}</span>
                      </div>
                    </div>
                    <div className="lb-mobile-stats">
                      <span className="lb-level-badge">Lv {r.level}</span>
                      <span className="lb-streak">{r.currentStreak} day streak</span>
                      <span className="lb-xp">{formatXp(r.xp)} <small>XP</small></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {stats && stats.badges.length > 0 && (
        <section className="dashboard-section">
          <div className="section-heading"><div><p className="eyebrow">ACHIEVEMENTS</p><h2>Your badges</h2></div></div>
          <div className="badge-grid">
            {stats.badges.map((b) => (
              <div className="badge-card" key={b.name}>
                <div className="badge-icon">{b.icon}</div>
                <strong>{b.name}</strong>
                <p>{b.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
