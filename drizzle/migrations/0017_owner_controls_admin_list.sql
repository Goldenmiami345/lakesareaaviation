-- Who added each role, and when.
ALTER TABLE public.user_roles ADD COLUMN created_at timestamptz;
ALTER TABLE public.user_roles ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE public.user_roles ADD COLUMN added_by uuid;

-- Close the open door.
DROP FUNCTION IF EXISTS public.claim_first_admin();

-- No direct writes to roles from the app: changes go through the owner functions below.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.user_roles FROM anon, authenticated;

-- Seed: the current admin becomes the owner (and stays an admin).
DO $$
DECLARE _uid uuid;
BEGIN
  SELECT r.user_id INTO _uid FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id
   WHERE r.role = 'admin' AND lower(u.email) = 'golden@golden.miami';
  IF _uid IS NULL AND (SELECT count(*) FROM public.user_roles WHERE role = 'admin') = 1 THEN
    SELECT user_id INTO _uid FROM public.user_roles WHERE role = 'admin';
  END IF;
  IF _uid IS NULL THEN RAISE EXCEPTION 'No admin found to make the owner'; END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'owner') ON CONFLICT (user_id, role) DO NOTHING;
END $$;

-- Exactly one owner, always, and the owner is always an admin too.
CREATE UNIQUE INDEX user_roles_one_owner ON public.user_roles (role) WHERE role = 'owner';

CREATE FUNCTION public.enforce_single_owner() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.user_roles WHERE role = 'owner') <> 1 THEN
    RAISE EXCEPTION 'The site must always have exactly one owner';
  END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles o WHERE o.role = 'owner'
             AND NOT EXISTS (SELECT 1 FROM public.user_roles a WHERE a.user_id = o.user_id AND a.role = 'admin')) THEN
    RAISE EXCEPTION 'The owner must also be an admin';
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.enforce_single_owner() FROM public, anon, authenticated;

CREATE CONSTRAINT TRIGGER user_roles_owner_guard
AFTER INSERT OR UPDATE OR DELETE ON public.user_roles
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.enforce_single_owner();

-- Pending invites: an email that gets admin access the first time it signs in.
CREATE TABLE public.admin_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  invited_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX admin_invites_email_key ON public.admin_invites (lower(email));
ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_invites FROM anon, authenticated;
GRANT SELECT ON public.admin_invites TO authenticated;
CREATE POLICY "Owner can read invites" ON public.admin_invites FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'owner')));

-- Activity log of every access change.
CREATE TABLE public.admin_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  actor_id uuid,
  actor_email text,
  target_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_audit_created_at_idx ON public.admin_audit (created_at DESC);
ALTER TABLE public.admin_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_audit FROM anon, authenticated;
GRANT SELECT ON public.admin_audit TO authenticated;
CREATE POLICY "Owner can read the access log" ON public.admin_audit FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'owner')));

-- Internal helpers (not callable from the app).
CREATE FUNCTION public.admin_require_owner() RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _uid AND role = 'owner') THEN
    RAISE EXCEPTION 'Only the site owner can manage admins' USING ERRCODE = '42501';
  END IF;
  RETURN _uid;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_require_owner() FROM public, anon, authenticated;

CREATE FUNCTION public.admin_log(_action text, _actor uuid, _target_email text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.admin_audit (action, actor_id, actor_email, target_email)
  VALUES (_action, _actor, (SELECT email FROM auth.users WHERE id = _actor), _target_email)
$$;
REVOKE EXECUTE ON FUNCTION public.admin_log(text, uuid, text) FROM public, anon, authenticated;

-- Owner: everyone with access, plus pending invites.
CREATE FUNCTION public.list_admins()
RETURNS TABLE (kind text, user_id uuid, email text, role text, added_at timestamptz, added_by_email text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.admin_require_owner();
  RETURN QUERY
    SELECT 'member'::text, a.user_id, u.email::text,
           CASE WHEN EXISTS (SELECT 1 FROM public.user_roles o WHERE o.user_id = a.user_id AND o.role = 'owner') THEN 'owner' ELSE 'admin' END,
           a.created_at, b.email::text
      FROM public.user_roles a
      LEFT JOIN auth.users u ON u.id = a.user_id
      LEFT JOIN auth.users b ON b.id = a.added_by
     WHERE a.role = 'admin'
    UNION ALL
    SELECT 'invite'::text, NULL::uuid, i.email, 'admin'::text, i.created_at, b.email::text
      FROM public.admin_invites i
      LEFT JOIN auth.users b ON b.id = i.invited_by
    ORDER BY 1 DESC, 4 DESC, 5 NULLS FIRST;
END $$;

-- Owner: give an email admin access now, or save an invite until it first signs in.
CREATE FUNCTION public.add_admin_by_email(_email text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid := public.admin_require_owner();
        _clean text := lower(btrim(coalesce(_email, '')));
        _target uuid;
BEGIN
  IF char_length(_clean) > 320 OR _clean !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
    RAISE EXCEPTION 'Enter a valid email address';
  END IF;
  -- Only an account that has proven it owns the email gets access directly.
  SELECT id INTO _target FROM auth.users WHERE lower(email) = _clean AND email_confirmed_at IS NOT NULL LIMIT 1;
  IF _target IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _target AND role = 'admin') THEN RETURN 'already'; END IF;
    INSERT INTO public.user_roles (user_id, role, added_by) VALUES (_target, 'admin', _owner);
    DELETE FROM public.admin_invites WHERE lower(email) = _clean;
    PERFORM public.admin_log('admin_added', _owner, _clean);
    RETURN 'added';
  END IF;
  IF EXISTS (SELECT 1 FROM public.admin_invites WHERE lower(email) = _clean) THEN RETURN 'already'; END IF;
  INSERT INTO public.admin_invites (email, invited_by) VALUES (_clean, _owner);
  PERFORM public.admin_log('admin_invited', _owner, _clean);
  RETURN 'invited';
END $$;

-- Owner: take admin access away. Takes effect on the person's very next action.
CREATE FUNCTION public.remove_admin(_user_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid := public.admin_require_owner();
        _email text;
BEGIN
  IF _user_id = _owner OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'owner') THEN
    RAISE EXCEPTION 'The owner cannot be removed. Transfer ownership first.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'admin') THEN
    RAISE EXCEPTION 'That person is not an admin';
  END IF;
  SELECT email INTO _email FROM auth.users WHERE id = _user_id;
  DELETE FROM public.user_roles WHERE user_id = _user_id;
  PERFORM public.admin_log('admin_removed', _owner, _email);
END $$;

-- Owner: cancel a pending invite.
CREATE FUNCTION public.cancel_admin_invite(_email text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid := public.admin_require_owner();
        _clean text := lower(btrim(coalesce(_email, '')));
BEGIN
  DELETE FROM public.admin_invites WHERE lower(email) = _clean;
  IF NOT FOUND THEN RAISE EXCEPTION 'No pending invite for that email'; END IF;
  PERFORM public.admin_log('invite_cancelled', _owner, _clean);
END $$;

-- Owner: hand ownership to an existing admin. The old owner stays a regular admin.
CREATE FUNCTION public.transfer_ownership(_email text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid := public.admin_require_owner();
        _clean text := lower(btrim(coalesce(_email, '')));
        _target uuid;
BEGIN
  SELECT u.id INTO _target FROM auth.users u
    JOIN public.user_roles r ON r.user_id = u.id AND r.role = 'admin'
   WHERE lower(u.email) = _clean LIMIT 1;
  IF _target IS NULL THEN RAISE EXCEPTION 'Ownership can only go to an existing admin'; END IF;
  IF _target = _owner THEN RAISE EXCEPTION 'You are already the owner'; END IF;
  -- One row changes hands, so there is never a moment without an owner.
  UPDATE public.user_roles SET user_id = _target, added_by = _owner, created_at = now() WHERE role = 'owner';
  PERFORM public.admin_log('ownership_transferred', _owner, _clean);
END $$;

-- Any signed-in account: turn on a pending invite for my own confirmed email.
CREATE FUNCTION public.accept_admin_invite() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
        _email text;
        _by uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  SELECT lower(email) INTO _email FROM auth.users WHERE id = _uid AND email_confirmed_at IS NOT NULL;
  IF _email IS NULL THEN RETURN false; END IF;
  DELETE FROM public.admin_invites WHERE lower(email) = _email RETURNING invited_by INTO _by;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.user_roles (user_id, role, added_by) VALUES (_uid, 'admin', _by) ON CONFLICT (user_id, role) DO NOTHING;
  PERFORM public.admin_log('invite_accepted', _uid, _email);
  RETURN true;
END $$;

REVOKE EXECUTE ON FUNCTION public.list_admins() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.add_admin_by_email(text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.remove_admin(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.cancel_admin_invite(text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.transfer_ownership(text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.accept_admin_invite() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.list_admins() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.add_admin_by_email(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.remove_admin(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_admin_invite(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.transfer_ownership(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.accept_admin_invite() TO authenticated, service_role;