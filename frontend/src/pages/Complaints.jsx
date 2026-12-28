import { useEffect, useState } from "react";
import {
  sendComplaint,
  listMyComplaints,
  listComplaints,
  setComplaintStatus,
} from "../api";

const colors = {
  sent: "bg-slate-100 text-slate-700",
  seen: "bg-yellow-100 text-yellow-800",
  resolved: "bg-green-100 text-green-800",
};

export default function Complaints({ user }) {
  const token = localStorage.getItem("token");
  const isAdmin = user.role === "admin";
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function load() {
    const getList = isAdmin ? listComplaints : listMyComplaints;
    getList(token)
      .then(setItems)
      .catch((e) => setError(e.message));
  }

  useEffect(load, []);

  async function send(e) {
    e.preventDefault();
    setError("");
    try {
      await sendComplaint(token, message);
      setMessage("");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeStatus(id, status) {
    setError("");
    try {
      await setComplaintStatus(token, id, status);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Complaints</h1>
      {error && <p className="text-red-600">{error}</p>}

      {!isAdmin && (
        <form onSubmit={send} className="bg-white rounded-2xl shadow p-4 space-y-2">
          <textarea
            className="w-full border rounded-lg p-3"
            rows="4"
            maxLength={500}
            placeholder="Write your message to the admin"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
          />
          <p className="text-sm text-slate-500">{message.length}/500</p>
          <button className="bg-teal-600 text-white rounded-lg px-4 py-2">Send</button>
        </form>
      )}

      {items.length === 0 && <p className="text-slate-500">No complaints yet.</p>}

      {items.map((c) => (
        <div key={c.id} className="bg-white rounded-2xl shadow p-4 space-y-2">
          <span className={`inline-block rounded-full px-3 py-1 text-sm ${colors[c.status] || colors.sent}`}>
            {c.status}
          </span>
          {isAdmin && (
            <p className="font-semibold">
              {c.family_name} (resident: {c.resident_name || "not linked"})
            </p>
          )}
          <p>{c.message}</p>
          <p className="text-sm text-slate-500">
            {new Date(c.created_at + "Z").toLocaleString()}
          </p>
          {isAdmin && c.status !== "resolved" && (
            <div className="flex gap-2">
              {c.status !== "seen" && (
                <button onClick={() => changeStatus(c.id, "seen")} className="border rounded-lg px-3 py-1">
                  Mark seen
                </button>
              )}
              <button onClick={() => changeStatus(c.id, "resolved")} className="border rounded-lg px-3 py-1">
                Mark resolved
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
