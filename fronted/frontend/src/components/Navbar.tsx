import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user } = useAuth();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">LearnFlow</Link>
      </div>

<div className="navbar-links">
  <Link to="/">Courses</Link>

  <Link to="/dashboard">
    Dashboard
  </Link>

  <Link to="/ai-tutor">
    AI Tutor
  </Link>
  <Link to="/document-chat">My Documents</Link>

  <Link to="/leaderboard">Leaderboard</Link>

  <Link to="/reviews">Reviews</Link>

  <Link to="/flashcards">Flashcards</Link>

  <Link to="/study-rooms">Study Rooms</Link>

  <Link to="/notes">Notes</Link>

  {user?.role === "admin" && (
    <Link to="/admin">Admin</Link>
  )}

  <span>
    👋 {user?.name}
  </span>
</div>
    </nav>
  );
}

export default Navbar;