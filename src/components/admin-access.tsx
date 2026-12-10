import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Crown, Mail, ShieldCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ROW, ROW_ACTIONS, ROW_BTN } from "@/components/admin-ui";
import { confirmMatches, describeAudit, formatDay, type AccessRow, type AuditRow } from "@/lib/admin-access";
import { supabase } from "@/integrations/supabase/client";

type Ask = { type: "remove" | "cancel" | "transfer"; row: AccessRow } | null;

/** Owner only: who can open the admin. Every action is checked again in the database. */
export function AdminAccess({ onTransferred }: { onTransferred: (email: string) => void }) {
  const [rows, setRows] = useState<AccessRow[] | null>(null);
  const [log, setLog] = useState<AuditRow[]>([]);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [ask, setAsk] = useState<Ask>(null);
  const [typed, setTyped] = useState("");

  const load = useCallback(async () => {
    const [list, audit] = await Promise.all([
      supabase.rpc("list_admins"),
      supabase.from("admin_audit").select("id, action, actor_email, target_email, created_at").order("created_at", { ascending: false }).limit(50),
    ]);
    if (list.error) { setNote(list.error.message); setRows([]); return; }
    setRows(list.data ?? []); setLog(audit.data ?? []);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function add(event: FormEvent) {
    event.preventDefault(); setBusy(true); setNote("");
    const { data, error } = await supabase.rpc("add_admin_by_email", { _email: email });
    if (error) setNote(error.message);
    else {
      setNote(data === "added" ? `${email.trim()} is now an admin.` : data === "invited" ? `Invite saved. ${email.trim()} gets access the first time they sign in.` : `${email.trim()} is already on the list.`);
      setEmail(""); await load();
    }
    setBusy(false);
  }

  async function confirm() {
    if (!ask) return;
    const { type, row } = ask; const who = row.email ?? "";
    setBusy(true); setNote("");
    const { error } = type === "remove" ? await supabase.rpc("remove_admin", { _user_id: row.user_id ?? "" })
      : type === "cancel" ? await supabase.rpc("cancel_admin_invite", { _email: who })
      : await supabase.rpc("transfer_ownership", { _email: who });
    setBusy(false); setAsk(null); setTyped("");
    if (error) { setNote(error.message); return; }
    if (type === "transfer") { onTransferred(who); return; }
    setNote(type === "remove" ? `${who} no longer has access.` : `Invite for ${who} cancelled.`);
    await load();
  }

  const members = (rows ?? []).filter(r => r.kind === "member");
  const invites = (rows ?? []).filter(r => r.kind === "invite");
  const transferReady = ask?.type !== "transfer" || confirmMatches(typed, ask.row.email);

  return <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
    <form onSubmit={add} className="grid gap-2">
      <label htmlFor="new-admin-email" className="text-sm font-semibold">Add an admin by email</label>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <input id="new-admin-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" autoComplete="off" className="h-12 min-w-0 border border-input bg-background px-4 text-sm outline-none focus:border-primary" />
        <Button disabled={busy} className="h-12 rounded-none"><UserPlus className="size-4" /> Add admin</Button>
      </div>
      <p className="text-xs text-muted-foreground">If this email has no account yet, it is saved as an invite and turns on the first time that person signs in.</p>
    </form>
    {note && <p className="border border-border bg-secondary px-4 py-3 text-sm" role="status">{note}</p>}

    <section aria-labelledby="access-people">
      <h2 id="access-people" className="font-display text-xl">People with access</h2>
      {rows === null ? <p className="mt-3 text-sm text-muted-foreground">Loading…</p> : <ul className="mt-3 grid gap-px border border-border bg-border">
        {members.map(r => <li key={r.user_id} className={`${ROW} bg-background p-4`}>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold"><span className="min-w-0 break-all">{r.email ?? "Unknown account"}</span>
              <span className={`inline-flex shrink-0 items-center gap-1 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] ${r.role === "owner" ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}>{r.role === "owner" ? <Crown className="size-3" /> : <ShieldCheck className="size-3" />}{r.role === "owner" ? "Owner" : "Admin"}</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Added {formatDay(r.added_at)}{r.added_by_email ? ` by ${r.added_by_email}` : ""}</p>
          </div>
          {r.role !== "owner" && <div className={ROW_ACTIONS}>
            <Button variant="outline" size="sm" disabled={busy} className={`${ROW_BTN} rounded-none`} onClick={() => { setTyped(""); setAsk({ type: "transfer", row: r }); }}>Make owner</Button>
            <Button variant="outline" size="sm" disabled={busy} className={`${ROW_BTN} rounded-none`} onClick={() => setAsk({ type: "remove", row: r })}>Remove</Button>
          </div>}
        </li>)}
        {invites.map(r => <li key={`invite-${r.email}`} className={`${ROW} bg-background p-4`}>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold"><span className="min-w-0 break-all">{r.email}</span>
              <span className="inline-flex shrink-0 items-center gap-1 border border-border px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground"><Mail className="size-3" />Invited</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Invited {formatDay(r.added_at)}{r.added_by_email ? ` by ${r.added_by_email}` : ""}. Waiting for first sign-in.</p>
          </div>
          <div className="grid gap-2 sm:flex sm:shrink-0"><Button variant="outline" size="sm" disabled={busy} className={`${ROW_BTN} rounded-none`} onClick={() => setAsk({ type: "cancel", row: r })}>Cancel invite</Button></div>
        </li>)}
      </ul>}
    </section>

    <section aria-labelledby="access-log">
      <h2 id="access-log" className="font-display text-xl">Activity</h2>
      {log.length ? <ul className="mt-3 grid gap-px border border-border bg-border">
        {log.map(a => <li key={a.id} className="grid gap-1 bg-background px-4 py-3 text-sm sm:flex sm:items-baseline sm:justify-between sm:gap-4"><span className="min-w-0 break-words">{describeAudit(a)}</span><time dateTime={a.created_at} className="shrink-0 text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time></li>)}
      </ul> : <p className="mt-3 text-sm text-muted-foreground">No access changes yet.</p>}
    </section>

    <AlertDialog open={ask !== null} onOpenChange={open => { if (!open) { setAsk(null); setTyped(""); } }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{ask?.type === "remove" ? "Remove this admin?" : ask?.type === "cancel" ? "Cancel this invite?" : "Transfer ownership?"}</AlertDialogTitle>
          <AlertDialogDescription>
            {ask?.type === "remove" && `${ask.row.email} loses access to the admin right away. You can add them again later.`}
            {ask?.type === "cancel" && `${ask.row.email} will not get access when they sign in.`}
            {ask?.type === "transfer" && `${ask.row.email} becomes the owner and controls who has access. You stay a regular admin and will no longer see this section.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {ask?.type === "transfer" && <label className="grid gap-2 text-sm font-semibold">Type {ask.row.email} to confirm
          <input value={typed} onChange={e => setTyped(e.target.value)} type="email" autoComplete="off" className="h-12 border border-input bg-background px-4 text-sm font-normal outline-none focus:border-primary" />
        </label>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Keep as is</AlertDialogCancel>
          <AlertDialogAction disabled={busy || !transferReady} onClick={e => { e.preventDefault(); void confirm(); }}>{ask?.type === "remove" ? "Remove admin" : ask?.type === "cancel" ? "Cancel invite" : "Transfer ownership"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
