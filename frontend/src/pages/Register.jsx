import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    roomNo: "",
    phone: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/auth/register", { ...form, role: "STUDENT" });
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.error || "Couldn’t create your account. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="public-page">
     <main className="card auth-card">
      <h2>Create a student account</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Full name</label>
          <input name="name" value={form.name} onChange={handleChange} required />
        </div>
        <div>
          <label>Email address</label>
          <input type="email" name="email" value={form.email} onChange={handleChange} required />
        </div>
        <div>
          <label>Password</label>
          <input type="password" name="password" value={form.password} onChange={handleChange} required />
        </div>
        <div>
          <label>Room number</label>
          <input name="roomNo" value={form.roomNo} onChange={handleChange} />
        </div>
        <div>
          <label>Phone number</label>
          <input name="phone" value={form.phone} onChange={handleChange} />
        </div>
        {error && <p className="error-text">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p>
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </main>
  </div>
  );
}
