import { useEffect, useRef, useState } from "react";
import { getTodaysDoses } from "../api";

const LATE_AFTER_MINUTES = 30;

export default function DoseAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [soundOn, setSoundOn] = useState(false);
  const [failed, setFailed] = useState(false);
  const audio = useRef(null);
  const beeped = useRef(new Set());

  function beep() {
    const ctx = audio.current;
    const tone = ctx.createOscillator();
    tone.frequency.value = 880;
    tone.connect(ctx.destination);
    tone.start();
    tone.stop(ctx.currentTime + 0.6);
  }

  useEffect(() => {
    async function check() {
      try {
        const doses = await getTodaysDoses(localStorage.getItem("token"));
        const now = Date.now();
        const due = doses
          .filter((d) => d.status === "pending" && new Date(d.scheduled_for) <= now)
          .map((d) => ({
            ...d,
            late: now - new Date(d.scheduled_for) >= LATE_AFTER_MINUTES * 60000,
          }));
        setAlerts(due);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    }
    check();
    const timer = setInterval(check, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!soundOn) return;
    const fresh = alerts.filter((a) => !beeped.current.has(`${a.id}-${a.late}`));
    fresh.forEach((a) => beeped.current.add(`${a.id}-${a.late}`));
    if (fresh.length) beep();
  }, [alerts, soundOn]);

  function turnOnSound() {
    audio.current = new AudioContext();
    setSoundOn(true);
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 max-h-[70vh] overflow-y-auto space-y-2">
      {!soundOn && (
        <button onClick={turnOnSound} className="w-full rounded-lg bg-teal-700 text-white px-4 py-2 shadow">
          Turn on alert sound
        </button>
      )}
      {failed && (
        <div className="rounded-lg bg-red-600 text-white p-3 shadow">
          Cannot check doses. Alerts are not working.
        </div>
      )}
      {alerts.map((a) => (
        <div
          key={a.id}
          className={`rounded-lg border p-3 shadow ${a.late ? "bg-red-50 border-red-600" : "bg-amber-50 border-amber-500"}`}
        >
          <p className="font-bold">{a.late ? "Dose overdue" : "Dose due"}</p>
          <p>{a.resident_name}: {a.medicine_name}, {a.dosage}</p>
          <p className="text-sm text-slate-600">
            {new Date(a.scheduled_for).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
      ))}
    </div>
  );
}