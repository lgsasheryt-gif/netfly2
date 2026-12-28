import { useEffect, useState, type FormEvent } from "react";
import { Check, Plus, Shield, Trash2, UserRound } from "lucide-react";
import { request } from "../lib/api";
import { profileId, type Profile } from "../lib/types";
import { useAppContext } from "../context/AppContext";

export default function ProfilesPage() {
  const { activeProfileId, reloadProfiles } = useAppContext();
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const loading = profiles === null && !error;
  const profileItems = profiles || [];

  async function loadProfiles() {
    const response = await request<Profile[]>("/profiles");
    setProfiles(response.data);
  }

  useEffect(() => {
    let active = true;
    async function fetchProfiles() {
      try {
        const response = await request<Profile[]>("/profiles");
        if (active) setProfiles(response.data);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load profiles.");
      }
    }
    void fetchProfiles();
    return () => {
      active = false;
    };
  }, []);

  async function createProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<Profile>("/profiles", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), ...(pin ? { pin } : {}) }),
      });
      setName("");
      setPin("");
      await Promise.all([loadProfiles(), reloadProfiles()]);
      setNotice("Your new profile is ready.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create profile.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteProfile(profile: Profile) {
    const id = profileId(profile);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request(`/profiles/${encodeURIComponent(id)}`, { method: "DELETE" });
      await Promise.all([loadProfiles(), reloadProfiles()]);
      setNotice(`${profile.name} profile removed.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove profile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="profiles-page page-container">
      <div className="page-intro">
        <span className="eyebrow">ONE ACCOUNT, YOUR WAY</span>
        <h1>Who’s watching?</h1>
        <p>Give everyone a little space of their own.</p>
      </div>
      {error ? <div className="page-error" role="alert">{error}</div> : null}
      {notice ? <div className="success-note" role="status">{notice}</div> : null}
      {loading ? <div className="loading-panel"><span className="spinner" /> Loading profiles…</div> : (
        <div className="profile-grid">
          {profileItems.map((profile) => {
            const id = profileId(profile);
            return (
              <article className={`profile-card${id === activeProfileId ? " profile-card--active" : ""}`} key={id}>
                <div className="profile-card__avatar" style={profile.avatarUrl ? { backgroundImage: `url("${profile.avatarUrl}")` } : undefined}>
                  {!profile.avatarUrl ? <span>{profile.name.slice(0, 1).toUpperCase()}</span> : null}
                  {profile.isKids ? <span className="kids-badge">KIDS</span> : null}
                </div>
                <div className="profile-card__body">
                  <div className="profile-card__title">
                    <div><h2>{profile.name}</h2><span>{profile.maturityRating} maturity</span></div>
                    {id === activeProfileId ? <span className="profile-current"><Check size={13} /> ACTIVE</span> : null}
                  </div>
                  <div className="profile-card__foot">
                    <span>{profile.isKids ? "Kids experience" : "Personal recommendations"}</span>
                    <button
                      aria-label={`Delete ${profile.name} profile`}
                      className="icon-button icon-button--danger"
                      disabled={busy || profileItems.length <= 1}
                      onClick={() => void deleteProfile(profile)}
                      title={profileItems.length <= 1 ? "At least one profile is required" : "Delete profile"}
                      type="button"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <form className="create-profile" onSubmit={createProfile}>
        <div className="create-profile__heading">
          <div className="create-profile__icon"><UserRound size={19} /></div>
          <div><h2>Add a profile</h2><p>Personalize another space on your account.</p></div>
        </div>
        <label className="field-label" htmlFor="profile-name">Profile name</label>
        <input
          id="profile-name"
          maxLength={32}
          minLength={1}
          onChange={(event) => setName(event.target.value)}
          placeholder="A name they’ll love"
          required
          value={name}
        />
        <label className="field-label" htmlFor="profile-create-pin">Optional 4-digit PIN</label>
        <input
          id="profile-create-pin"
          inputMode="numeric"
          maxLength={4}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
          pattern="[0-9]{4}"
          placeholder="Keep this profile private"
          value={pin}
        />
        <button className="button button--primary" disabled={busy} type="submit">
          <Plus size={16} /> {busy ? "Creating…" : "Create profile"}
        </button>
        <div className="profile-pin-note"><Shield size={15} /> PINs are securely hashed and never shown again.</div>
      </form>
    </section>
  );
}
