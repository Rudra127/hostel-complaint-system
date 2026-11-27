import { useState, useEffect, useRef } from "react";
import api, { fileUrl } from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function WorkerDashboard() {
  const { user, logout } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [proofFiles, setProofFiles] = useState({});
  const [toast, setToast] = useState("");

  const prevComplaintsRef = useRef({}); // { [id]: rejected boolean } from last fetch

  async function loadComplaints() {
    try {
      const res = await api.get("/complaints/assigned");
      const newComplaints = res.data;

      // detect newly-rejected complaints since last fetch
      const prev = prevComplaintsRef.current;
      const newlyRejected = newComplaints.find(
        (c) => c.rejected && prev[c.id] === false
      );
      if (newlyRejected) {
        setToast(`"${newlyRejected.title}" was rejected — please redo and resubmit.`);
        setTimeout(() => setToast(""), 6000);
      }

      // update the ref for next comparison
      const snapshot = {};
      newComplaints.forEach((c) => (snapshot[c.id] = c.rejected));
      prevComplaintsRef.current = snapshot;

      setComplaints(newComplaints);
      setError("");
    } catch (err) {
      setError(err.response?.data?.error || "Couldn’t load your assignments.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadComplaints();
    const interval = setInterval(loadComplaints, 60000); // poll every 10s
    return () => clearInterval(interval);
  }, []);

  function handleFileChange(complaintId, file) {
    setProofFiles((prev) => ({ ...prev, [complaintId]: file }));
  }

  async function handleComplete(complaintId) {
    setActionError("");
    const file = proofFiles[complaintId];
    if (!file) {
      setActionError("Add a photo of the completed work before sending it for review.");
      return;
    }

    const formData = new FormData();
    formData.append("photo", file);

    try {
      await api.patch(`/complaints/${complaintId}/complete`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      loadComplaints();
    } catch (err) {
      setActionError(err.response?.data?.error || "Couldn’t send this job for review.");
    }
  }

  return (
    <div className="page">
      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}

      <div className="header-row">
        <div>
          <h2>My work queue</h2>
          <p>Signed in as {user.name}</p>
        </div>
        <button onClick={logout}>Log out</button>
      </div>

      <div className="card">
        <h3>Assigned jobs</h3>
        {loading && <p>Loading...</p>}
        {error && <p className="error-text">{error}</p>}
        {actionError && <p className="error-text">{actionError}</p>}
        {!loading && complaints.length === 0 && <p>You have no assigned jobs yet.</p>}

        <ul className="complaint-list">
          {complaints.map((c) => (
            <li key={c.id}>
              <div className="complaint-heading">
                <strong>{c.title}</strong>
                <span>[{c.category}] — <span className="status" data-status={c.status}>{c.status}</span></span>
              </div>

              {c.rejected && (
                <p style={{ margin: "0.25rem 0", color: "#b00020", fontWeight: "bold", fontSize: "0.85rem" }}>
                  ⚠ Rejected by admin — please redo and resubmit
                </p>
              )}

              <p style={{ margin: "0.5rem 0", color: "#333" }}>{c.description}</p>
              <p style={{ margin: "0.5rem 0", fontSize: "0.9rem", color: "#555" }}>
                Student: {c.student?.name} (Room {c.student?.roomNo || "—"}, {c.student?.phone || "no phone"})
              </p>
              {c.photoUrl && (
                <img
                  src={fileUrl(c.photoUrl)} alt="complaint"
                  style={{ width: "150px", borderRadius: "6px", display: "block", marginBottom: "0.75rem" }}
                />
              )}

              {c.status === "AWAITING_APPROVAL" && (
                <p className="approval-note">
                  Photo submitted. Waiting for approval.
                </p>
              )}

              {(c.status === "ASSIGNED" || c.status === "IN_PROGRESS") && (
                <div className="complaint-actions">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(c.id, e.target.files[0])}
                  />
                  <button onClick={() => handleComplete(c.id)}>
                    Send for review
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
