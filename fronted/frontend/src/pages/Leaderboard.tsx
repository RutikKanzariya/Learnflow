import { useState } from "react";

type MyStats = {
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  nextLevelXp: number;
  badges: {
    name: string;
    description: string;
    icon: string;
  }[];
};

type LeaderboardUser = {
  rank: number;
  name: string;
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
};

const RANDOM_NAMES = [
  "Aarav Sharma",
  "Mia Chen",
  "Liam O'Connor",
  "Sofia Rossi",
  "Noah Kim",
  "Emma Müller",
  "Kai Tanaka",
  "Olivia Brown",
  "Yusuf Ali",
  "Isabella Garcia",
  "Ethan Wilson",
  "Amara Okafor",
];

const BADGE_POOL = [
  { name: "XP Collector", description: "Earn 100 total XP", icon: "⭐" },
  { name: "Dedicated Learner", description: "Earn 500 total XP", icon: "🏅" },
  { name: "Master Student", description: "Earn 1000 total XP", icon: "👑" },
  { name: "First Steps", description: "Complete your first lesson", icon: "🚀" },
  { name: "Quiz Champion", description: "Attempt 10 quizzes", icon: "🏆" },
  { name: "Sharp Mind", description: "Maintain an 80% quiz average", icon: "🧠" },
  { name: "On Fire", description: "Reach a 3-day learning streak", icon: "🔥" },
  { name: "Unstoppable", description: "Reach a 7-day learning streak", icon: "⚡" },
];

const randomInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const buildLevel = (xp: number) => Math.floor(xp / 250) + 1;

const generateStats = (): MyStats => {
  const xp = randomInt(150, 3200);
  const level = buildLevel(xp);
  const nextLevelXp = level * 250;

  const badgeCount = randomInt(1, 4);
  const shuffledBadges = [...BADGE_POOL].sort(() => Math.random() - 0.5);

  return {
    xp,
    level,
    currentStreak: randomInt(0, 15),
    longestStreak: randomInt(5, 40),
    nextLevelXp,
    badges: shuffledBadges.slice(0, badgeCount),
  };
};

const generateLeaderboard = (): LeaderboardUser[] => {
  const entries = RANDOM_NAMES.map((name) => {
    const xp = randomInt(100, 6000);
    const currentStreak = randomInt(0, 30);

    return {
      rank: 0,
      name,
      xp,
      level: buildLevel(xp),
      currentStreak,
      longestStreak: Math.max(currentStreak, randomInt(1, 60)),
    };
  });

  return entries
    .sort((a, b) => b.xp - a.xp)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
};

function Leaderboard() {
  const [stats] = useState<MyStats>(generateStats);
  const [leaderboard] = useState<LeaderboardUser[]>(generateLeaderboard);

  const levelProgress =
    stats.nextLevelXp > 0
      ? Math.min(
          100,
          Math.round(
            ((stats.xp % stats.nextLevelXp) / stats.nextLevelXp) * 100
          )
        )
      : 0;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">GAMIFICATION</p>
          <h1>🏆 Leaderboard</h1>
          <p>Complete lessons and quizzes to earn XP and beat your streak.</p>
        </div>
      </header>

      <section className="stats-grid">
        <div className="stat-card">
          <h3>Total XP</h3>
          <strong>{stats.xp}</strong>
          <p>Level {stats.level}</p>

          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${levelProgress}%` }}
            />
          </div>

          <p>{stats.nextLevelXp - (stats.xp % stats.nextLevelXp)} XP to next level</p>
        </div>

        <div className="stat-card">
          <h3>Current Streak</h3>
          <strong>🔥 {stats.currentStreak} day{stats.currentStreak !== 1 ? "s" : ""}</strong>
          <p>Longest: {stats.longestStreak} day{stats.longestStreak !== 1 ? "s" : ""}</p>
        </div>

        <div className="stat-card">
          <h3>Badges Earned</h3>
          <strong>{stats.badges.length}</strong>
          <p>Keep learning to unlock more</p>
        </div>
      </section>

      {stats.badges.length > 0 && (
        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">ACHIEVEMENTS</p>
              <h2>Your badges</h2>
            </div>
          </div>

          <div className="badge-grid">
            {stats.badges.map((badge) => (
              <div className="badge-card" key={badge.name}>
                <div className="badge-icon">{badge.icon}</div>
                <strong>{badge.name}</strong>
                <p>{badge.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">TOP LEARNERS</p>
            <h2>Rankings</h2>
          </div>
        </div>

        <div className="leaderboard-list">
          {leaderboard.map((entry) => (
            <div
              className="leaderboard-row"
              key={`${entry.rank}-${entry.name}`}
            >
              <span className="leaderboard-rank">
                {entry.rank <= 3 ? ["🥇", "🥈", "🥉"][entry.rank - 1] : `#${entry.rank}`}
              </span>

              <span className="leaderboard-name">
                {entry.name}
              </span>

              <span className="leaderboard-level">Lv {entry.level}</span>

              <span className="leaderboard-streak">🔥 {entry.currentStreak}</span>

              <span className="leaderboard-xp">
                <strong>{entry.xp}</strong> XP
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Leaderboard;
