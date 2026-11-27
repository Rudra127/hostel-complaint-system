import { useState, useEffect } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

export default function Profile() {
  const { logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", roomNo: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  async function loadProfile() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/users/me");
      setProfile(res.data);
      setForm({
        name: res.data.name || "",
        phone: res.data.phone || "",
        roomNo: res.data.roomNo || "",
      });
    } catch (err) {
      setError(err.response?.data?.error || "Couldn’t load your profile.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setSaveSuccess(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaveError("");
    setFieldErrors({});
    setSaving(true);
    try {
      const res = await api.patch("/users/me", form);
      setProfile(res.data);
      setSaveSuccess(true);
    } catch (err) {
      const details = err.response?.data?.details;
      if (details && Array.isArray(details)) {
        const mapped = {};
        details.forEach((d) => (mapped[d.field] = d.message));
        setFieldErrors(mapped);
        setSaveError("Check the highlighted fields.");
      } else {
        setSaveError(err.response?.data?.error || "Couldn’t save your changes. Try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="error-text">{error}</p>;

  return (
    <div className="page profile-page">
      <div className="header-row">
        <h2>My profile</h2>
        <div className="header-actions">
          <Link to="/student">← Back to complaints</Link>
          <button onClick={logout}>Log out</button>
        </div>
      </div>

      <div className="card">
        <p>Email: {profile.email} (cannot be changed)</p>

        <form onSubmit={handleSubmit}>
          <div>
            <label>Name</label>
            <input name="name" value={form.name} onChange={handleChange} required />
            <div className="field-hint">Letters and spaces only, under 50 characters</div>
            {fieldErrors.name && <p className="error-text" style={{ margin: "0.2rem 0" }}>{fieldErrors.name}</p>}
          </div>
          <div>
            <label>Phone number</label>
            <input name="phone" value={form.phone} onChange={handleChange} />
            <div className="field-hint">10 digits, no spaces or symbols</div>
            {fieldErrors.phone && <p className="error-text" style={{ margin: "0.2rem 0" }}>{fieldErrors.phone}</p>}
          </div>
          <div>
            <label>Room number</label>
            <input name="roomNo" value={form.roomNo} onChange={handleChange} />
            <div className="field-hint">One letter + 3 digits, e.g. A303</div>
            {fieldErrors.roomNo && <p className="error-text" style={{ margin: "0.2rem 0" }}>{fieldErrors.roomNo}</p>}
          </div>
          {saveError && <p className="error-text">{saveError}</p>}
          {saveSuccess && <p className="success-text">Changes saved.</p>}
          <button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
