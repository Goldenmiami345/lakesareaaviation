// Wording and small rules for the owner-only Admins section. The database enforces access;
// this only shapes what the owner reads and types.

export type AccessRow = { kind: string; user_id: string | null; email: string | null; role: string; added_at: string | null; added_by_email: string | null };
export type AuditRow = { id: string; action: string; actor_email: string | null; target_email: string | null; created_at: string };

export const cleanEmail = (value: string) => value.trim().toLowerCase();

/** Ownership transfer is confirmed by typing the new owner's email (any letter case). */
export const confirmMatches = (typed: string, email: string | null) => Boolean(email) && cleanEmail(typed) === cleanEmail(email ?? "");

export function describeAudit(row: Pick<AuditRow, "action" | "actor_email" | "target_email">): string {
  const who = row.actor_email ?? "Someone";
  const target = row.target_email ?? "an account";
  switch (row.action) {
    case "admin_added": return `${who} added ${target} as an admin`;
    case "admin_invited": return `${who} invited ${target}`;
    case "invite_cancelled": return `${who} cancelled the invite for ${target}`;
    case "invite_accepted": return `${target} signed in and became an admin`;
    case "admin_removed": return `${who} removed ${target}`;
    case "ownership_transferred": return `${who} transferred ownership to ${target}`;
    default: return `${who}: ${row.action}`;
  }
}

export const formatDay = (iso: string | null) => iso ? new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "before tracking began";
