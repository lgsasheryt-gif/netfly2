import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Play, Sparkles } from "lucide-react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import AppShell from "./components/AppShell";
import { AuthProvider } from "./context/AuthProvider";
import { useAuth } from "./context/authContext";
import { ApiError } from "./lib/api";
import AdminPage from "./pages/AdminPage";
import BrowsePage from "./pages/BrowsePage";
import LibraryPage from "./pages/LibraryPage";
import PlayerPage from "./pages/PlayerPage";
import PlansPage from "./pages/PlansPage";
import ProfilesPage from "./pages/ProfilesPage";
import TitlePage from "./pages/TitlePage";
import "./App.css";

function LandingPage() {
  const { user } = useAuth();
  if (user) return <Navigate to="/browse" replace />;

  return (
    <div className="landing">
      <header className="landing__nav">
        <Link className="brand" to="/">
          NET<span>FLY</span>
        </Link>
        <div>
          <Link className="landing__login" to="/login">
            Sign in
          </Link>
          <Link className="button button--primary button--small" to="/register">
            Join now <ArrowRight size={15} />
          </Link>
        </div>
      </header>
      <section className="landing__hero">
        <div className="landing__glow landing__glow--one" />
        <div className="landing__glow landing__glow--two" />
        <div className="landing__copy">
          <span className="eyebrow"><Sparkles size={14} /> YOUR NEXT FAVORITE STORY</span>
          <h1>Stories that<br />stay with you<span>.</span></h1>
          <p>
            The films you love. The series you can’t stop watching. All in one
            place, made for your next night in.
          </p>
          <div className="landing__actions">
            <Link className="button button--primary button--large" to="/browse">
              Browse movies <ArrowRight size={18} />
            </Link>
            <Link className="button button--glass button--large" to="/login">
              <Play size={16} fill="currentColor" /> Sign in
            </Link>
          </div>
          <div className="landing__features">
            <span><Check size={15} /> Personal profiles</span>
            <span><Check size={15} /> Your watchlist, everywhere</span>
          </div>
        </div>
        <div className="landing__poster-stack" aria-hidden="true">
          <div className="poster poster--back"><span>THE<br />LONG<br />WAY</span></div>
          <div className="poster poster--middle"><span>AFTER<br />DARK</span></div>
          <div className="poster poster--front">
            <span className="poster__spark">✦</span>
            <span>BETWEEN<br />WORLDS</span>
            <small>A NETFLY ORIGINAL</small>
          </div>
        </div>
      </section>
      <section className="landing__bottom">
        <span>ONE MEMBERSHIP</span><i />
        <span>ENDLESS DISCOVERY</span><i />
        <span>MADE FOR YOUR MOMENTS</span>
      </section>
    </div>
  );
}

function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/browse" replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegister) await register(name.trim(), email.trim(), password);
      else await login(email.trim(), password);
      const next = (location.state as { from?: string } | null)?.from || "/browse";
      navigate(next, { replace: true });
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : cause instanceof Error
            ? cause.message
            : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <Link className="brand auth-page__brand" to="/">
        NET<span>FLY</span>
      </Link>
      <div className="auth-card">
        <span className="eyebrow">A WORLD OF STORIES</span>
        <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p>{isRegister ? "Your next watch starts here." : "Pick up right where you left off."}</p>
        <form onSubmit={submit}>
          {isRegister ? (
            <label>
              Your name
              <input
                autoComplete="name"
                maxLength={60}
                minLength={2}
                onChange={(event) => setName(event.target.value)}
                placeholder="Alex Morgan"
                required
                value={name}
              />
            </label>
          ) : null}
          <label>
            Email address
            <input
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            Password
            <input
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={8}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              required
              type="password"
              value={password}
            />
          </label>
          {error ? <div className="form-error" role="alert">{error}</div> : null}
          <button className="button button--primary button--full" disabled={busy} type="submit">
            {busy ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
            {!busy ? <ArrowRight size={17} /> : null}
          </button>
        </form>
        <div className="auth-card__switch">
          {isRegister ? "Already a member?" : "New to NETFLY?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </div>
        <Link className="auth-card__back" to="/">← Back to home</Link>
      </div>
      <div className="auth-page__shade" />
    </div>
  );
}

function ProtectedLayout() {
  const { user, loading, restoreError } = useAuth();
  const location = useLocation();

  if (loading) return <div className="full-loading"><span className="spinner" /> Loading your space…</div>;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return (
    <>
      {restoreError ? <div className="restore-banner" role="status">{restoreError}</div> : null}
      <Outlet />
    </>
  );
}

function DiscoveryLayout() {
  const { user, loading, restoreError } = useAuth();

  if (loading) return <div className="full-loading"><span className="spinner" /> Loading your space…</div>;
  if (user) {
    return (
      <>
        {restoreError ? <div className="restore-banner" role="status">{restoreError}</div> : null}
        <AppShell />
      </>
    );
  }

  return (
    <div className="app-shell">
      <header className="landing__nav">
        <Link className="brand" to="/">NET<span>FLY</span></Link>
        <div>
          <Link className="landing__login" to="/login">Sign in</Link>
          <Link className="button button--primary button--small" to="/register">
            Join now <ArrowRight size={15} />
          </Link>
        </div>
      </header>
      <main className="app-main"><Outlet /></main>
      <footer className="app-footer">
        <span>NETFLY</span>
        <span>Stories worth staying in for.</span>
      </footer>
    </div>
  );
}

function NotFoundPage() {
  return (
    <section className="not-found">
      <span>404</span>
      <h1>This scene isn’t in the script.</h1>
      <Link className="button button--primary" to="/browse">Back to NETFLY</Link>
    </section>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route element={<DiscoveryLayout />}>
            <Route path="/browse" element={<BrowsePage />} />
            <Route path="/title/:idOrSlug" element={<TitlePage />} />
          </Route>
          <Route element={<ProtectedLayout />}>
            <Route element={<AppShell />}>
              <Route path="/my-list" element={<LibraryPage mode="watchlist" />} />
              <Route path="/history" element={<LibraryPage mode="history" />} />
              <Route path="/plans" element={<PlansPage />} />
              <Route path="/profiles" element={<ProfilesPage />} />
              <Route path="/watch/:contentId" element={<PlayerPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
