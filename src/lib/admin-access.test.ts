// Runs the real access migrations in an in-memory Postgres and checks the owner rules
// as the database enforces them (not just what the admin screen shows).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { confirmMatches, describeAudit } from "./admin-access";

const dir = new URL("../../drizzle/migrations/", import.meta.url);
const migration = (prefix: string) => readFileSync(new URL(readdirSync(dir).find(f => f.startsWith(prefix))!, dir), "utf8");

const OWNER = "00000000-0000-0000-0000-000000000001";
const ADMIN = "00000000-0000-0000-0000-000000000002";
const NEWBIE = "00000000-0000-0000-0000-000000000003";
const STRANGER = "00000000-0000-0000-0000-000000000004";
const UNCONFIRMED = "00000000-0000-0000-0000-000000000005";

let db: PGlite;
/** Run SQL the way the app does: as a signed-in visitor with that account id. */
async function as<T = Record<string, unknown>>(uid: string, sql: string): Promise<T[]> {
  await db.exec(`select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`);
  try { return (await db.query<T>(sql)).rows; } finally { await db.exec("reset role;"); }
}
const sys = async <T = Record<string, unknown>>(sql: string) => (await db.query<T>(sql)).rows;
const owners = async () => (await sys<{ user_id: string }>("select user_id from public.user_roles where role = 'owner'")).map(r => r.user_id);
const isAdmin = async (uid: string) => (await sys<{ ok: boolean }>(`select public.has_role('${uid}', 'admin') ok`))[0]!.ok;
/** What an admin edit does today: change a site setting. Returns how many rows the database let through. */
const tryEdit = async (uid: string) => (await as(uid, "update public.site_settings set accent_theme = 'orange' where id = 'brand' returning id")).length;

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant usage on schema public to anon, authenticated;
    insert into auth.users values
      ('${OWNER}', 'Golden@Golden.Miami', now()), ('${ADMIN}', 'cfi@lakes.test', now()),
      ('${NEWBIE}', 'New.Person@Lakes.Test', now()), ('${STRANGER}', 'stranger@else.test', now()),
      ('${UNCONFIRMED}', 'unconfirmed@lakes.test', null);
  `);
  await db.exec(migration("0000_"));
  await db.exec(migration("0001_"));
  await db.exec(`insert into public.user_roles (user_id, role) values ('${OWNER}', 'admin');`);
  await db.exec(migration("0016_"));
  await db.exec(migration("0017_"));
  await as(OWNER, "select public.add_admin_by_email('CFI@lakes.test')");
});

test("the existing admin is seeded as the one owner and keeps the admin role", async () => {
  assert.deepEqual(await owners(), [OWNER]);
  assert.equal(await isAdmin(OWNER), true);
});

test("claiming administrator access is gone", async () => {
  await assert.rejects(as(STRANGER, "select public.claim_first_admin()"), /does not exist/);
});

test("a regular admin cannot call any owner function or read the list, invites or log", async () => {
  assert.equal(await isAdmin(ADMIN), true);
  for (const call of ["list_admins()", "add_admin_by_email('x@y.test')", `remove_admin('${OWNER}')`, "cancel_admin_invite('x@y.test')", "transfer_ownership('cfi@lakes.test')"])
    await assert.rejects(as(ADMIN, `select public.${call}`), /Only the site owner/, call);
  assert.equal((await as(ADMIN, "select 1 from public.admin_audit")).length, 0);
  assert.equal((await as(ADMIN, "select 1 from public.admin_invites")).length, 0);
  assert.equal((await as(ADMIN, "select 1 from public.user_roles where user_id <> auth.uid()")).length, 0);
});

test("signed-in accounts cannot write roles directly", async () => {
  await assert.rejects(as(STRANGER, `insert into public.user_roles (user_id, role) values ('${STRANGER}', 'admin')`), /permission denied/);
  await assert.rejects(as(ADMIN, `update public.user_roles set role = 'owner' where user_id = '${ADMIN}'`), /permission denied/);
  await assert.rejects(as(ADMIN, `delete from public.user_roles where user_id = '${OWNER}'`), /permission denied/);
});

test("an invite activates the first time that email signs in, whatever the letter case", async () => {
  await sys(`delete from auth.users where id = '${NEWBIE}'`); // no account yet
  const [added] = await as<{ r: string }>(OWNER, "select public.add_admin_by_email('  NEW.person@lakes.test ') r");
  assert.equal(added!.r, "invited");
  await sys(`insert into auth.users values ('${NEWBIE}', 'New.Person@Lakes.Test', now())`); // first sign-in creates it
  assert.equal(await isAdmin(NEWBIE), false);
  assert.equal((await as<{ ok: boolean }>(STRANGER, "select public.accept_admin_invite() ok"))[0]!.ok, false);
  assert.equal(await isAdmin(STRANGER), false);
  assert.equal((await as<{ ok: boolean }>(NEWBIE, "select public.accept_admin_invite() ok"))[0]!.ok, true);
  assert.equal(await isAdmin(NEWBIE), true);
  assert.equal(await tryEdit(NEWBIE), 1);
  assert.equal((await sys("select 1 from public.admin_invites")).length, 0);
  const list = await as<{ email: string; added_by_email: string }>(OWNER, "select * from public.list_admins()");
  assert.equal(list.find(r => r.email === "New.Person@Lakes.Test")?.added_by_email, "Golden@Golden.Miami");
});

test("an account that has not confirmed its email cannot pick up an invite", async () => {
  assert.equal((await as<{ r: string }>(OWNER, "select public.add_admin_by_email('unconfirmed@lakes.test') r"))[0]!.r, "invited");
  assert.equal((await as<{ ok: boolean }>(UNCONFIRMED, "select public.accept_admin_invite() ok"))[0]!.ok, false);
  assert.equal(await isAdmin(UNCONFIRMED), false);
  await as(OWNER, "select public.cancel_admin_invite('Unconfirmed@Lakes.test')");
  assert.equal((await sys("select 1 from public.admin_invites")).length, 0);
});

test("removing an admin locks them out right away", async () => {
  assert.equal(await tryEdit(NEWBIE), 1);
  await as(OWNER, `select public.remove_admin('${NEWBIE}')`);
  assert.equal(await isAdmin(NEWBIE), false);
  assert.equal(await tryEdit(NEWBIE), 0);
  assert.equal((await as<{ ok: boolean }>(NEWBIE, "select public.accept_admin_invite() ok"))[0]!.ok, false);
});

test("the owner cannot remove themselves, and the site cannot lose its owner", async () => {
  await assert.rejects(as(OWNER, `select public.remove_admin('${OWNER}')`), /owner cannot be removed/);
  await assert.rejects(db.exec("delete from public.user_roles where role = 'owner'"), /exactly one owner/);
  await assert.rejects(db.exec(`delete from public.user_roles where user_id = '${OWNER}' and role = 'admin'`), /owner must also be an admin/);
  await assert.rejects(db.exec(`insert into public.user_roles (user_id, role) values ('${ADMIN}', 'owner')`), /user_roles_one_owner/);
  assert.deepEqual(await owners(), [OWNER]);
});

test("ownership transfer goes only to an existing admin and leaves exactly one owner", async () => {
  await assert.rejects(as(OWNER, "select public.transfer_ownership('stranger@else.test')"), /existing admin/);
  await assert.rejects(as(OWNER, "select public.transfer_ownership('golden@golden.miami')"), /already the owner/);
  await as(OWNER, "select public.transfer_ownership('CFI@Lakes.Test')");
  assert.deepEqual(await owners(), [ADMIN]);
  assert.equal(await isAdmin(OWNER), true, "old owner stays a regular admin");
  assert.equal(await tryEdit(OWNER), 1);
  await assert.rejects(as(OWNER, "select public.list_admins()"), /Only the site owner/);
  assert.equal((await as(ADMIN, "select * from public.list_admins()")).length, 2);
});

test("every change is written to the log, readable by the owner only", async () => {
  const actions = (await as<{ action: string }>(ADMIN, "select action from public.admin_audit order by created_at, action")).map(r => r.action);
  for (const a of ["admin_added", "admin_invited", "invite_accepted", "invite_cancelled", "admin_removed", "ownership_transferred"]) assert.ok(actions.includes(a), a);
  assert.equal((await as(OWNER, "select 1 from public.admin_audit")).length, 0);
});

test("transfer needs the email typed exactly (any case); log lines read plainly", () => {
  assert.equal(confirmMatches(" CFI@Lakes.test ", "cfi@lakes.test"), true);
  assert.equal(confirmMatches("cfi@lakes.tes", "cfi@lakes.test"), false);
  assert.equal(confirmMatches("", null), false);
  assert.equal(describeAudit({ action: "admin_removed", actor_email: "a@x.test", target_email: "b@x.test" }), "a@x.test removed b@x.test");
});
