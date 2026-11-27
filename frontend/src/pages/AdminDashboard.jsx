import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import StatsView from "../components/StatsView";
import api, { fileUrl } from "../api/axios";

const STATUSES = ["PENDING", "ASSIGNED", "IN_PROGRESS", "AWAITING_APPROVAL", "COMPLETED"];
const CATEGORIES = ["Electrical", "Plumbing", "Wifi/Internet", "Furniture", "Cleanliness", "Other"];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "WORKER", phone: "" });
  const [createUserError, setCreateUserError] = useState("");
  const [createUserSuccess, setCreateUserSuccess] = useState("");
  const [creatingUser, setCreatingUser] = useState(false);

  async function loadComplaints() {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (categoryFilter) params.category = categoryFilter;

      const res = await api.get("/complaints", { params });
      setComplaints(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load complaints");
    } finally {
      setLoading(false);
    }
  }

  async function loadWorkers() {
    try {
      const res = await api.get("/users", { params: { role: "WORKER" } });
      setWorkers(res.data);
    } catch (err) {
      console.error("Failed to load workers", err);
    }
  }

  useEffect(() => {
    loadWorkers();
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [statusFilter, categoryFilter]);

  async function handleAssign(complaintId, workerId) {
    if (!workerId) return;
    setActionError("");
    try {
      await api.patch(`/complaints/${complaintId}/assign`, { workerId: Number(workerId) });
      loadComplaints();
    } catch (err) {
      setActionError(err.response?.data?.error || "Failed to assign worker");
    }
  }

  async function handleStatusChange(complaintId, status) {
    setActionError("");
    try {
      await api.patch(`/complaints/${complaintId}/status`, { status });
      loadComplaints();
    } catch (err) {
      setActionError(err.response?.data?.error || "Failed to update status");
    }
  }

  async function handleApprove(complaintId) {
    setActionError("");
    try {
      await api.patch(`/complaints/${complaintId}/approve`);
      loadComplaints();
    } catch (err) {
      setActionError(err.response?.data?.error || "Failed to approve");
    }
  }

  async function handleReject(complaintId) {
    setActionError("");
    try {
      await api.patch(`/complaints/${complaintId}/reject`);
      loadComplaints();
    } catch (err) {
      setActionError(err.response?.data?.error || "Failed to reject");
    }
  }

  function handleNewUserChange(e) {
    setNewUser({ ...newUser, [e.target.name]: e.target.value });
    setCreateUserSuccess("");
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    setCreateUserError("");
    setCreateUserSuccess("");
    setCreatingUser(true);
    try {
      const res = await api.post("/users", newUser);
      setCreateUserSuccess(`Created ${res.data.role} account: ${res.data.email}`);
      setNewUser({ name: "", email: "", password: "", role: "WORKER", phone: "" });
      loadWorkers();
    } catch (err) {
      setCreateUserError(err.response?.data?.error || "Failed to create user");
    } finally {
      setCreatingUser(false);
    }
  }

  return (
    <div className="page admin-page">
      <div className="header-row">
        <div>
          <h2>Manage hostel complaints</h2>
          <p>Signed in as {user.name}</p>
        </div>
        <button onClick={logout}>Log out</button>
      </div>

      <div className="card">
        <StatsView />
      </div>

      <div className="card account-card">
        <h3>Add a staff account</h3>
        <form onSubmit={handleCreateUser}>
          <div>
            <label>Name</label>
            <input name="name" value={newUser.name} onChange={handleNewUserChange} required />
          </div>
          <div>
            <label>Email</label>
            <input type="email" name="email" value={newUser.email} onChange={handleNewUserChange} required />
          </div>
          <div>
            <label>Password</label>
            <input type="password" name="password" value={newUser.password} onChange={handleNewUserChange} required />
          </div>
          <div>
            <label>Role</label>
            <select name="role" value={newUser.role} onChange={handleNewUserChange}>
              <option value="WORKER">Worker</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <div>
            <label>Phone number</label>
            <input name="phone" value={newUser.phone} onChange={handleNewUserChange} />
          </div>
          {createUserError && <p className="error-text">{createUserError}</p>}
          {createUserSuccess && <p className="success-text">{createUserSuccess}</p>}
          <button type="submit" disabled={creatingUser}>
            {creatingUser ? "Creating…" : "Create account"}
          </button>
        </form>
      </div>

      <div className="card admin-complaints">
        <h3>All complaints</h3>
        <div className="complaint-filters">
          <label htmlFor="status-filter">Status: </label>
          <select id="status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <label htmlFor="category-filter">Category: </label>
          <select id="category-filter" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {loading && <p>Loading...</p>}
        {error && <p className="error-text">{error}</p>}
        {actionError && <p className="error-text">{actionError}</p>}
        {!loading && complaints.length === 0 && <p>No complaints match these filters.</p>}

        <div className="table-scroll" role="region" aria-label="All complaints" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Issue</th>
              <th>Category</th>
              <th>Student</th>
              <th>Room</th>
              <th>Status</th>
              <th>Worker</th>
              <th>Proof photo</th>
              <th>Created</th>
              <th>Assign</th>
              <th>Update status</th>
            </tr>
          </thead>
          <tbody>
            {complaints.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.title}</td>
                <td>{c.category}</td>
                <td>{c.student?.name}</td>
                <td>{c.student?.roomNo || "—"}</td>
                <td><span className="status" data-status={c.status}>{c.status}</span></td>
                <td>{c.worker?.name || "—"}</td>
                <td>
                  {c.status === "AWAITING_APPROVAL" && c.proofPhotoUrl ? (
                    <div>
                      <img
                        src={fileUrl(c.proofPhotoUrl)}
                        alt="proof"
                        style={{ width: "100px", borderRadius: "4px", display: "block", marginBottom: "0.4rem" }}
                      />
                      <button onClick={() => handleApprove(c.id)} style={{ marginRight: "0.4rem" }}>
                        Approve
                      </button>
                      <button onClick={() => handleReject(c.id)}>Reject</button>
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
                <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                <td>
                  <select defaultValue="" onChange={(e) => handleAssign(c.id, e.target.value)}>
                    <option value="" disabled>Assign...</option>
                    {workers.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <select value={c.status} onChange={(e) => handleStatusChange(c.id, e.target.value)}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
