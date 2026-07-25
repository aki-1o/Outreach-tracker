import { useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5003/api/leads";

const emptyForm = {
  name: "",
  company: "",
  email: "",
  lastContact: new Date().toISOString().slice(0, 10),
  reminderDays: 7,
  notes: "",
};

function daysBetween(a, b) {
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

// Cold = plenty of time left, Warm = due within 2 days, Hot = overdue
function getTemperature(dueDate) {
  const diff = daysBetween(new Date(dueDate), new Date());
  if (diff < 0) return "hot";
  if (diff <= 2) return "warm";
  return "cold";
}

function formatDate(d) {
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function App() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  async function loadLeads() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error("Could not reach the server");
      const data = await res.json();
      setLeads(data);
    } catch (err) {
      setError(
        "Can't connect to the API. Make sure the server is running and VITE_API_URL is set correctly."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLeads();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.company.toLowerCase().includes(q)
    );
  }, [leads, search]);

  const stats = useMemo(() => {
    const overdue = leads.filter((l) => getTemperature(l.dueDate) === "hot").length;
    const dueSoon = leads.filter((l) => getTemperature(l.dueDate) === "warm").length;
    return { total: leads.length, overdue, dueSoon };
  }, [leads]);

  function openAddPanel() {
    setEditingId(null);
    setForm(emptyForm);
    setPanelOpen(true);
  }

  function openEditPanel(lead) {
    setEditingId(lead._id);
    setForm({
      name: lead.name,
      company: lead.company,
      email: lead.email || "",
      lastContact: new Date(lead.lastContact).toISOString().slice(0, 10),
      reminderDays: lead.reminderDays,
      notes: lead.notes || "",
    });
    setPanelOpen(true);
  }

  function closePanel() {
    setPanelOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function submitForm(e) {
    e.preventDefault();
    setError("");
    const payload = {
      ...form,
      reminderDays: Number(form.reminderDays) || 7,
    };
    try {
      const res = await fetch(
        editingId ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) throw new Error("Save failed");
      await loadLeads();
      closePanel();
    } catch (err) {
      setError("Couldn't save that lead. Double check the fields and try again.");
    }
  }

  async function markContacted(lead) {
    try {
      const res = await fetch(`${API_URL}/${lead._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lastContact: new Date().toISOString() }),
      });
      if (!res.ok) throw new Error();
      await loadLeads();
    } catch {
      setError("Couldn't update that lead. Try again.");
    }
  }

  async function deleteLead(id) {
    if (!confirm("Remove this lead from the ledger?")) return;
    try {
      const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setLeads((prev) => prev.filter((l) => l._id !== id));
    } catch {
      setError("Couldn't delete that lead. Try again.");
    }
  }

  return (
    <div className="app">
      <header className="desk-header">
        <p className="eyebrow">Client follow-up tracker</p>
        <h1>Outreach Ledger</h1>
        <p className="sub">
          Every lead has a temperature. Cold ones can wait, warm ones need a
          nudge soon, and hot ones are overdue — don't let them go cold for
          good.
        </p>
        <div className="stat-row">
          <div className="stat-pill">
            <span className="num">{stats.total}</span>
            <span className="label">Total leads</span>
          </div>
          <div className="stat-pill due">
            <span className="num">{stats.dueSoon}</span>
            <span className="label">Due soon</span>
          </div>
          <div className="stat-pill overdue">
            <span className="num">{stats.overdue}</span>
            <span className="label">Overdue</span>
          </div>
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <div className="controls">
        <input
          className="search-input"
          placeholder="Search by name or company…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn btn-primary" onClick={openAddPanel}>
          + Add lead
        </button>
      </div>

      {loading ? (
        <p className="loading-line">Loading the ledger…</p>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <h3>{leads.length === 0 ? "No leads yet" : "No matches"}</h3>
          <p>
            {leads.length === 0
              ? "Add your first lead to start tracking follow-ups."
              : "Try a different search."}
          </p>
        </div>
      ) : (
        <div className="card-stack">
          {filtered.map((lead) => {
            const temp = getTemperature(lead.dueDate);
            const diff = daysBetween(new Date(lead.dueDate), new Date());
            const statusLabel =
              temp === "hot"
                ? `${Math.abs(diff)}d overdue`
                : temp === "warm"
                ? diff === 0
                  ? "Due today"
                  : `Due in ${diff}d`
                : `Due in ${diff}d`;

            return (
              <div className="lead-card" key={lead._id}>
                <div className={`temp-stripe ${temp}`} />
                <div className="lead-body">
                  <div className="lead-top">
                    <div className="lead-name-row">
                      <h3 className="lead-name">{lead.name}</h3>
                      <span className="lead-company">{lead.company}</span>
                    </div>
                    <span className={`status-tag ${temp}`}>{statusLabel}</span>
                  </div>
                  <div className="lead-meta">
                    <span>
                      Last contact: <b>{formatDate(lead.lastContact)}</b>
                    </span>
                    <span>
                      Next follow-up: <b>{formatDate(lead.dueDate)}</b>
                    </span>
                    {lead.email && (
                      <span>
                        <b>{lead.email}</b>
                      </span>
                    )}
                  </div>
                  {lead.notes && <p className="lead-notes">{lead.notes}</p>}
                  <div className="lead-actions">
                    <button
                      className="btn btn-primary"
                      onClick={() => markContacted(lead)}
                    >
                      Mark contacted today
                    </button>
                    <button
                      className="btn-text"
                      onClick={() => openEditPanel(lead)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn-text"
                      onClick={() => deleteLead(lead._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {panelOpen && (
        <>
          <div className="overlay" onClick={closePanel} />
          <form className="form-panel" onSubmit={submitForm}>
            <h2>{editingId ? "Edit lead" : "Add a lead"}</h2>

            <div className="field">
              <label htmlFor="name">Contact name</label>
              <input
                id="name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="company">Company</label>
              <input
                id="company"
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="email">Email (optional)</label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="lastContact">Last contact date</label>
              <input
                id="lastContact"
                type="date"
                required
                value={form.lastContact}
                onChange={(e) =>
                  setForm({ ...form, lastContact: e.target.value })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="reminderDays">Follow up after (days)</label>
              <input
                id="reminderDays"
                type="number"
                min="1"
                required
                value={form.reminderDays}
                onChange={(e) =>
                  setForm({ ...form, reminderDays: e.target.value })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                placeholder="What's the context? What's the next step?"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editingId ? "Save changes" : "Add lead"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={closePanel}>
                Cancel
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}

export default App;
