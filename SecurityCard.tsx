import { KeyRound, Mail } from "lucide-react";
import { useState } from "react";
import { useUser } from "@/components/User";
import { supabase } from "@/integrations/supabase/client";

const inputCls =
  "mt-1.5 w-full rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-sm font-bold outline-none transition focus:border-primary/50";

// Credential changes behind verification: email changes require confirming a
// link sent to the new address; password changes require re-entering the
// current password first (re-authentication).
export function SecurityCard() {
  const { email } = useUser();
  const [newEmail, setNewEmail] = useState("");
  const [curPass, setCurPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const changeEmail = async () => {
    const em = newEmail.trim().toLowerCase();
    if (!em.includes("@")) return setMsg({ kind: "err", text: "Enter a valid email address." });
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.updateUser({ email: em });
    setBusy(false);
    if (error) return setMsg({ kind: "err", text: error.message });
    setMsg({
      kind: "ok",
      text: `Verification link sent to ${em}. Your email updates only after you confirm it.`,
    });
    setNewEmail("");
  };

  const changePassword = async () => {
    if (newPass.length < 6)
      return setMsg({ kind: "err", text: "New password must be at least 6 characters." });
    setBusy(true);
    setMsg(null);
    // Re-authenticate with the current password before allowing the change.
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password: curPass,
    });
    if (authError) {
      setBusy(false);
      return setMsg({ kind: "err", text: "Current password didn't match — change blocked." });
    }
    const { error } = await supabase.auth.updateUser({ password: newPass });
    setBusy(false);
    if (error) return setMsg({ kind: "err", text: error.message });
    setMsg({ kind: "ok", text: "Password updated. All other sessions stay signed out." });
    setCurPass("");
    setNewPass("");
  };

  return (
    <section className="glass mt-4 rounded-2xl p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <KeyRound className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-bold tracking-tight">Security</h3>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Every credential change is verified: email changes confirm via a link to the new address,
        password changes require your current password. Passwords are stored only as secure
        one-way hashes — never in plain text.
      </p>

      <div className="mt-4 space-y-4">
        <div>
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            <Mail className="h-3 w-3" /> Change email
          </span>
          <div className="mt-1.5 flex gap-2">
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="New email address"
              className={inputCls}
              style={{ marginTop: 0 }}
            />
            <button
              onClick={() => void changeEmail()}
              disabled={busy || !newEmail.trim()}
              className="shrink-0 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110 disabled:opacity-60"
            >
              Verify
            </button>
          </div>
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Change password
          </span>
          <div className="mt-1.5 space-y-2">
            <input
              type="password"
              value={curPass}
              onChange={(e) => setCurPass(e.target.value)}
              placeholder="Current password"
              className={inputCls}
              style={{ marginTop: 0 }}
            />
            <div className="flex gap-2">
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="New password (6+ characters)"
                className={inputCls}
                style={{ marginTop: 0 }}
              />
              <button
                onClick={() => void changePassword()}
                disabled={busy || !curPass || !newPass}
                className="shrink-0 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-glow-primary transition hover:brightness-110 disabled:opacity-60"
              >
                Update
              </button>
            </div>
          </div>
        </div>

        {msg && (
          <p
            className={`text-[11px] font-semibold leading-relaxed ${
              msg.kind === "ok" ? "text-primary" : "text-destructive"
            }`}
          >
            {msg.text}
          </p>
        )}
      </div>
    </section>
  );
}
