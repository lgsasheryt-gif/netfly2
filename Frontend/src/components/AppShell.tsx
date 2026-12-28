import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Bell, ChevronDown, Film, ListVideo, LogOut, Search, UserRound, X } from "lucide-react";
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { request } from "../lib/api";
import type { Profile } from "../lib/types";
import { profileId } from "../lib/types";
import { useAuth } from "../context/authContext";
import type { AppContext } from "../context/AppContext";

export default function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedId, setSelectedId] = useState(localStorage.getItem("netfly.profileId") || "");
  const selectedIdRef = useRef(selectedId);
  const [profilePin, setProfilePin] = useState(localStorage.getItem("netfly.profilePin") || "");
  const [pinDraft, setPinDraft] = useState(localStorage.getItem("netfly.profilePin") || "");
  const [profileError, setProfileError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const reloadProfiles = useCallback(async () => {
    const response = await request<Profile[]>("/profiles");
    setProfiles(response.data);
    const currentId = selectedIdRef.current;
    const found = response.data.find((profile) => profileId(profile) === currentId);
    const nextId = found ? currentId : response.data[0] ? profileId(response.data[0]) : "";
    selectedIdRef.current = nextId;
    setSelectedId(nextId);
    if (nextId) localStorage.setItem("netfly.profileId", nextId);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProfiles() {
      try {
        await reloadProfiles();
      } catch (error) {
        if (active) setProfileError(error instanceof Error ? error.message : "Could not load profiles.");
      }
    }
    void loadProfiles();
    return () => {
      active = false;
    };
  }, [reloadProfiles]);

  const activeProfile = profiles.find((profile) => profileId(profile) === selectedId);
  const profileHeaders = useMemo(
    () => ({
      ...(selectedId ? { "X-Profile-Id": selectedId } : {}),
      ...(profilePin ? { "X-Profile-Pin": profilePin } : {}),
    }),
    [selectedId, profilePin],
  );

  function chooseProfile(event: ChangeEvent<HTMLSelectElement>) {
    const nextId = event.target.value;
    selectedIdRef.current = nextId;
    setSelectedId(nextId);
    setProfilePin("");
    setPinDraft("");
    localStorage.setItem("netfly.profileId", nextId);
    localStorage.removeItem("netfly.profilePin");
  }

  function savePin() {
    setProfilePin(pinDraft);
    if (pinDraft) localStorage.setItem("netfly.profilePin", pinDraft);
    else localStorage.removeItem("netfly.profilePin");
    setProfileError("");
  }

  async function signOut() {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Could not sign out.");
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMobileSearchOpen(false);
    navigate(`/browse?search=${encodeURIComponent(search.trim())}`);
  }

  const currentType = new URLSearchParams(location.search).get("type") || "";
  const isBrowse = location.pathname === "/browse";
  const linkClass = (active: boolean) => `nav-link${active ? " nav-link--active" : ""}`;

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/browse" aria-label="NETFLY home">
          NET<span>FLY</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link className={linkClass(isBrowse && !currentType)} onClick={() => setMenuOpen(false)} to="/browse">
            Home
          </Link>
          <Link className={linkClass(isBrowse && currentType === "movie")} onClick={() => setMenuOpen(false)} to="/browse?type=movie">
            Movies
          </Link>
          <Link className={linkClass(isBrowse && currentType === "series")} onClick={() => setMenuOpen(false)} to="/browse?type=series">
            Series
          </Link>
          <Link className={linkClass(location.pathname === "/my-list")} onClick={() => setMenuOpen(false)} to="/my-list">
            My list
          </Link>
        </nav>

        <form className={`top-search${mobileSearchOpen ? " top-search--open" : ""}`} onSubmit={submitSearch}>
          <Search size={17} aria-hidden="true" />
          <input
            aria-label="Search movies and series"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search titles..."
            value={search}
          />
          {mobileSearchOpen ? (
            <button className="icon-button top-search__close" onClick={() => setMobileSearchOpen(false)} type="button">
              <X size={18} />
            </button>
          ) : null}
        </form>

        <div className="top-actions">
          <button
            aria-label="Open search"
            className="icon-button mobile-search-toggle"
            onClick={() => setMobileSearchOpen(true)}
            type="button"
          >
            <Search size={19} />
          </button>
          <Link className="icon-button notification-link" to="/plans" aria-label="Subscription plans">
            <Bell size={18} />
          </Link>
          <button
            aria-expanded={menuOpen}
            className="profile-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            <span className="avatar">{activeProfile?.name.slice(0, 1) || user?.name.slice(0, 1) || "N"}</span>
            <ChevronDown size={15} />
          </button>
        </div>

        {menuOpen ? (
          <div className="profile-menu">
            <div className="profile-menu__identity">
              <span className="avatar avatar--large">{activeProfile?.name.slice(0, 1) || user?.name.slice(0, 1) || "N"}</span>
              <div>
                <strong>{activeProfile?.name || user?.name}</strong>
                <span>{user?.email}</span>
              </div>
            </div>
            <label className="field-label" htmlFor="active-profile">
              Watching as
            </label>
            <select id="active-profile" onChange={chooseProfile} value={selectedId}>
              {profiles.map((profile) => (
                <option key={profileId(profile)} value={profileId(profile)}>
                  {profile.name}
                </option>
              ))}
            </select>
            <label className="field-label" htmlFor="profile-pin">
              Profile PIN (if enabled)
            </label>
            <input
              autoComplete="off"
              id="profile-pin"
              inputMode="numeric"
              maxLength={4}
              onChange={(event) => setPinDraft(event.target.value.replace(/\D/g, ""))}
              placeholder="4-digit PIN"
              value={pinDraft}
            />
            <button className="button button--subtle button--small" onClick={savePin} type="button">
              Save PIN
            </button>
            {profileError ? <p className="inline-error">{profileError}</p> : null}
            <div className="profile-menu__links">
              <Link onClick={() => setMenuOpen(false)} to="/profiles">
                <UserRound size={16} /> Manage profiles
              </Link>
              <Link onClick={() => setMenuOpen(false)} to="/history">
                <ListVideo size={16} /> Viewing activity
              </Link>
              {user?.role === "admin" ? (
                <Link onClick={() => setMenuOpen(false)} to="/admin">
                  <Film size={16} /> Content studio
                </Link>
              ) : null}
              <button disabled={loggingOut} onClick={signOut} type="button">
                <LogOut size={16} /> {loggingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <main className="app-main">
        <Outlet
          context={{
            activeProfileId: selectedId,
            profilePin,
            activeProfile,
            profileHeaders,
            reloadProfiles,
          } satisfies AppContext}
        />
      </main>
      <footer className="app-footer">
        <span>NETFLY</span>
        <span>Stories worth staying in for.</span>
      </footer>
    </div>
  );
}
