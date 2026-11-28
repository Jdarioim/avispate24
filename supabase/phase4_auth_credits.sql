-- ============================================================================
-- Avíspate24 · Fase 4: Cuentas de Usuario, Créditos, Límite 5 Borradores,
-- Reacciones Ilimitadas y Seguridad Admin Estricta (Idempotente)
-- Ejecutar en el SQL Editor de Supabase sobre el esquema existente.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TABLA PROFILES Y TRIGGER AUTOMÁTICO AL REGISTRARSE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  full_name text NOT NULL DEFAULT '',
  credits integer NOT NULL DEFAULT 0 CHECK (credits >= 0),
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (lower(email));

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, credits, is_admin)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    0,
    false
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = CASE
      WHEN length(trim(public.profiles.full_name)) = 0 THEN EXCLUDED.full_name
      ELSE public.profiles.full_name
    END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- Backfill de perfiles para usuarios ya existentes en auth.users
INSERT INTO public.profiles (id, email, full_name, credits, is_admin)
SELECT
  u.id,
  COALESCE(u.email, ''),
  COALESCE(u.raw_user_meta_data->>'full_name', ''),
  0,
  false
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. ACTUALIZAR TABLAS CALENDARS Y CALENDAR_DAYS
-- ============================================================================

ALTER TABLE public.calendars
  ADD COLUMN IF NOT EXISTS user_id uuid NULL REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.calendars
  ALTER COLUMN total_days SET DEFAULT 24;

CREATE INDEX IF NOT EXISTS idx_calendars_user_id ON public.calendars (user_id);

ALTER TABLE public.calendar_days
  ADD COLUMN IF NOT EXISTS reactions jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Backfill de reacciones previas hacia el nuevo arreglo reactions
UPDATE public.calendar_days
SET reactions = jsonb_build_array(
  jsonb_build_object(
    'emoji', COALESCE(reaction_emoji, '❤️'),
    'note', COALESCE(reaction_note, ''),
    'created_at', to_char(updated_at AT TIME ZONE 'America/Guayaquil', 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"')
  )
)
WHERE (reactions IS NULL OR jsonb_typeof(reactions) <> 'array' OR jsonb_array_length(reactions) = 0)
  AND (
    (reaction_emoji IS NOT NULL AND length(trim(reaction_emoji)) > 0)
    OR (reaction_note IS NOT NULL AND length(trim(reaction_note)) > 0)
  );

-- Helper interno para verificar permiso de administrador
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_admin = true
  );
$$;

-- ============================================================================
-- 3. FUNCIONES RPC PARA CLIENTES AUTENTICADOS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- a) get_my_profile()
-- Devuelve email, nombre, créditos, is_admin y conteo de calendarios creados.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_user_email text;
  v_user_name text;
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;

  IF NOT FOUND THEN
    SELECT COALESCE(email, ''), COALESCE(raw_user_meta_data->>'full_name', '')
    INTO v_user_email, v_user_name
    FROM auth.users
    WHERE id = v_uid;

    INSERT INTO public.profiles (id, email, full_name, credits, is_admin)
    VALUES (v_uid, COALESCE(v_user_email, ''), COALESCE(v_user_name, ''), 0, false)
    ON CONFLICT (id) DO NOTHING;

    SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  END IF;

  SELECT COUNT(*)::int INTO v_count
  FROM public.calendars
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'id', v_profile.id,
    'email', v_profile.email,
    'full_name', v_profile.full_name,
    'credits', v_profile.credits,
    'is_admin', v_profile.is_admin,
    'calendars_count', v_count
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- b) list_my_calendars()
-- Devuelve todos los calendarios propios con puertas rellenas y total reacciones.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.list_my_calendars()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT COALESCE(
    jsonb_agg(row_data ORDER BY created_at DESC),
    '[]'::jsonb
  )
  INTO v_result
  FROM (
    SELECT
      c.created_at,
      jsonb_build_object(
        'id', c.id,
        'slug', c.slug,
        'edit_token', c.edit_token,
        'order_code', c.order_code,
        'recipient_name', c.recipient_name,
        'sender_name', c.sender_name,
        'theme', c.theme,
        'door24_style', c.door24_style,
        'start_date', to_char(c.start_date, 'YYYY-MM-DD'),
        'total_days', c.total_days,
        'status', c.status,
        'has_pin', (c.pin_code IS NOT NULL AND length(trim(c.pin_code)) > 0),
        'created_at', c.created_at,
        'filled_days_count', (
          SELECT COUNT(*)::int
          FROM public.calendar_days d
          WHERE d.calendar_id = c.id
            AND d.day_number <= c.total_days
            AND (
              COALESCE((d.payload->>'_filled')::boolean, false) = true
              OR COALESCE(length(trim(d.payload->>'handwriting')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'prize')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'couponText')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'spotifyUrl')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'body')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'message')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'finaleMessage')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'imageUrl')), 0) > 0
              OR (jsonb_typeof(d.payload->'paragraphs') = 'array' AND jsonb_array_length(d.payload->'paragraphs') > 0)
              OR (jsonb_typeof(d.payload->'phrases') = 'array' AND jsonb_array_length(d.payload->'phrases') > 0)
              OR (jsonb_typeof(d.payload->'photos') = 'array' AND jsonb_array_length(d.payload->'photos') > 0)
              OR (jsonb_typeof(d.payload->'slides') = 'array' AND jsonb_array_length(d.payload->'slides') > 0)
            )
        ),
        'reactions_count', (
          SELECT COALESCE(
            SUM(
              CASE
                WHEN jsonb_typeof(d.reactions) = 'array' THEN jsonb_array_length(d.reactions)
                WHEN d.reaction_emoji IS NOT NULL OR d.reaction_note IS NOT NULL THEN 1
                ELSE 0
              END
            ),
            0
          )::int
          FROM public.calendar_days d
          WHERE d.calendar_id = c.id
            AND d.day_number <= c.total_days
        )
      ) AS row_data
    FROM public.calendars c
    WHERE c.user_id = v_uid
  ) sub;

  RETURN v_result;
END;
$$;

-- ----------------------------------------------------------------------------
-- c) create_draft_calendar(p_recipient_name, p_sender_name, p_theme, p_plan_type)
-- Exige usuario autenticado, límite máximo de 5 calendarios y siempre 24 días.
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.create_draft_calendar(text, text, integer, text, text);
DROP FUNCTION IF EXISTS public.create_draft_calendar(text, text, text, text);

CREATE OR REPLACE FUNCTION public.create_draft_calendar(
  p_recipient_name text,
  p_sender_name text,
  p_theme text DEFAULT 'gala',
  p_plan_type text DEFAULT 'standard_24'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_existing_count integer;
  v_calendar_id uuid;
  v_edit_token uuid;
  v_slug_base text;
  v_slug text;
  v_order_code text;
  v_suffix text;
  v_day integer;
  v_exp_type text;
  v_default_payload jsonb;
  v_attempts integer := 0;
  v_plan text := COALESCE(NULLIF(trim(p_plan_type), ''), 'standard_24');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT COUNT(*)::int INTO v_existing_count
  FROM public.calendars
  WHERE user_id = v_uid;

  IF v_existing_count >= 5 THEN
    RAISE EXCEPTION 'Límite alcanzado: puedes tener máximo 5 calendarios en tu cuenta.';
  END IF;

  IF p_recipient_name IS NULL OR length(trim(p_recipient_name)) = 0 THEN
    RAISE EXCEPTION 'RECIPIENT_REQUIRED';
  END IF;

  IF p_sender_name IS NULL OR length(trim(p_sender_name)) = 0 THEN
    RAISE EXCEPTION 'SENDER_REQUIRED';
  END IF;

  IF p_theme NOT IN ('gala', 'regalo', 'polo') THEN
    RAISE EXCEPTION 'INVALID_THEME';
  END IF;

  IF v_plan NOT IN ('standard_24', 'custom_24', 'business') THEN
    v_plan := 'standard_24';
  END IF;

  v_slug_base := regexp_replace(
    lower(
      translate(
        trim(p_recipient_name),
        'áéíóúüñÁÉÍÓÚÜÑ',
        'aeiouunAEIOUUN'
      )
    ),
    '[^a-z0-9]+',
    '-',
    'g'
  );
  v_slug_base := trim(BOTH '-' FROM v_slug_base);
  IF v_slug_base = '' THEN
    v_slug_base := 'regalo';
  END IF;

  LOOP
    v_attempts := v_attempts + 1;
    v_suffix := substr(md5(gen_random_uuid()::text), 1, 5);
    v_slug := left(v_slug_base, 28) || '-' || v_suffix;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.calendars WHERE slug = v_slug);
    IF v_attempts > 20 THEN
      RAISE EXCEPTION 'SLUG_GENERATION_FAILED';
    END IF;
  END LOOP;

  v_attempts := 0;
  LOOP
    v_attempts := v_attempts + 1;
    v_order_code := 'AV24-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.calendars WHERE order_code = v_order_code);
    IF v_attempts > 30 THEN
      v_order_code := 'AV24-' || upper(substr(md5(gen_random_uuid()::text), 1, 5));
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.calendars WHERE order_code = v_order_code);
    END IF;
  END LOOP;

  INSERT INTO public.calendars (
    user_id,
    slug,
    order_code,
    status,
    plan_type,
    theme,
    door24_style,
    recipient_name,
    sender_name,
    total_days
  )
  VALUES (
    v_uid,
    v_slug,
    v_order_code,
    'draft',
    v_plan,
    p_theme,
    'lazo',
    trim(p_recipient_name),
    trim(p_sender_name),
    24
  )
  RETURNING id, edit_token INTO v_calendar_id, v_edit_token;

  FOR v_day IN 1..24 LOOP
    IF v_day = 24 THEN
      v_exp_type := 'stories';
      v_default_payload := jsonb_build_object(
        'headerTag', '✨ Día 24 · Gran Final',
        'title', format('¡Feliz Navidad, %s!', trim(p_recipient_name))
      );
    ELSE
      v_exp_type := CASE ((v_day - 1) % 4)
        WHEN 0 THEN 'polaroid'
        WHEN 1 THEN 'scratch'
        WHEN 2 THEN 'vinyl'
        ELSE 'envelope'
      END;
      v_default_payload := jsonb_build_object(
        'title', format('Sorpresa del Día %s', v_day),
        'subtitle', format('Preparado con cariño por %s', trim(p_sender_name))
      );
    END IF;

    INSERT INTO public.calendar_days (
      calendar_id,
      day_number,
      experience_type,
      payload,
      reactions
    )
    VALUES (
      v_calendar_id,
      v_day,
      v_exp_type,
      v_default_payload,
      '[]'::jsonb
    );
  END LOOP;

  RETURN jsonb_build_object(
    'id', v_calendar_id,
    'slug', v_slug,
    'edit_token', v_edit_token,
    'order_code', v_order_code
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- d) delete_my_draft(p_calendar_id)
-- Permite eliminar un borrador propio (solo status = 'draft') para liberar cupo.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_my_draft(
  p_calendar_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_deleted_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  DELETE FROM public.calendars
  WHERE id = p_calendar_id
    AND user_id = v_uid
    AND status = 'draft'
  RETURNING id INTO v_deleted_id;

  IF v_deleted_id IS NULL THEN
    RAISE EXCEPTION 'Solo puedes eliminar borradores propios que no estén publicados.';
  END IF;

  RETURN jsonb_build_object('deleted', true, 'id', v_deleted_id);
END;
$$;

-- ----------------------------------------------------------------------------
-- e) publish_my_calendar(p_calendar_id)
-- Transacción atómica: verifica propiedad, draft y credits >= 1; descuenta 1
-- crédito y cambia a status = 'published'.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.publish_my_calendar(
  p_calendar_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_cal public.calendars%ROWTYPE;
  v_new_credits integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  SELECT * INTO v_cal
  FROM public.calendars
  WHERE id = p_calendar_id
    AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CALENDAR_NOT_FOUND';
  END IF;

  IF v_cal.status <> 'draft' THEN
    RAISE EXCEPTION 'Este calendario ya está publicado.';
  END IF;

  IF v_profile.credits < 1 THEN
    RAISE EXCEPTION 'No tienes créditos disponibles. Adquiere un pack para publicar este calendario.';
  END IF;

  UPDATE public.profiles
  SET credits = credits - 1
  WHERE id = v_uid
  RETURNING credits INTO v_new_credits;

  UPDATE public.calendars
  SET status = 'published'
  WHERE id = p_calendar_id;

  RETURN jsonb_build_object(
    'id', v_cal.id,
    'slug', v_cal.slug,
    'status', 'published',
    'credits', v_new_credits
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- f) get_calendar_for_edit, save_calendar_day, update_calendar_meta
-- Validan propiedad (user_id = auth.uid()) o is_admin = true.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_calendar_for_edit(
  p_edit_token uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_admin boolean := public.is_current_user_admin();
  v_cal public.calendars%ROWTYPE;
  v_now_ec timestamp;
  v_today_ec date;
  v_server_now_ec text;
  v_days jsonb;
  v_user_credits integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT *
  INTO v_cal
  FROM public.calendars
  WHERE edit_token = p_edit_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  IF v_cal.user_id IS DISTINCT FROM v_uid AND NOT v_is_admin THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  SELECT COALESCE(credits, 0) INTO v_user_credits
  FROM public.profiles
  WHERE id = v_uid;

  v_now_ec := (NOW() AT TIME ZONE 'America/Guayaquil');
  v_today_ec := v_now_ec::date;
  v_server_now_ec := to_char(v_now_ec, 'YYYY-MM-DD"T"HH24:MI:SS.MS"-05:00"');

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', d.id,
        'day_number', d.day_number,
        'unlock_date', to_char(v_cal.start_date + (d.day_number - 1), 'YYYY-MM-DD'),
        'is_locked_for_edit', (
          v_cal.status = 'published'
          AND (v_cal.start_date + (d.day_number - 1)) <= v_today_ec
        ),
        'experience_type', d.experience_type,
        'payload', d.payload,
        'reaction_emoji', d.reaction_emoji,
        'reaction_note', d.reaction_note,
        'reactions', COALESCE(d.reactions, '[]'::jsonb),
        'updated_at', d.updated_at
      )
      ORDER BY d.day_number ASC
    ),
    '[]'::jsonb
  )
  INTO v_days
  FROM public.calendar_days d
  WHERE d.calendar_id = v_cal.id
    AND d.day_number <= v_cal.total_days;

  RETURN jsonb_build_object(
    'found', true,
    'server_now_ec', v_server_now_ec,
    'user_credits', COALESCE(v_user_credits, 0),
    'calendar', jsonb_build_object(
      'id', v_cal.id,
      'slug', v_cal.slug,
      'edit_token', v_cal.edit_token,
      'order_code', v_cal.order_code,
      'status', v_cal.status,
      'plan_type', v_cal.plan_type,
      'theme', v_cal.theme,
      'door24_style', v_cal.door24_style,
      'recipient_name', v_cal.recipient_name,
      'sender_name', v_cal.sender_name,
      'start_date', to_char(v_cal.start_date, 'YYYY-MM-DD'),
      'total_days', v_cal.total_days,
      'pin_code', v_cal.pin_code,
      'created_at', v_cal.created_at
    ),
    'days', v_days
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.save_calendar_day(
  p_edit_token uuid,
  p_day_number integer,
  p_experience_type text,
  p_payload jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_admin boolean := public.is_current_user_admin();
  v_cal public.calendars%ROWTYPE;
  v_today_ec date;
  v_unlock_date date;
  v_updated public.calendar_days%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT *
  INTO v_cal
  FROM public.calendars
  WHERE edit_token = p_edit_token
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CALENDAR_NOT_FOUND';
  END IF;

  IF v_cal.user_id IS DISTINCT FROM v_uid AND NOT v_is_admin THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  IF p_day_number < 1 OR p_day_number > v_cal.total_days THEN
    RAISE EXCEPTION 'INVALID_DAY_NUMBER';
  END IF;

  IF p_experience_type NOT IN ('polaroid', 'scratch', 'vinyl', 'envelope', 'stories') THEN
    RAISE EXCEPTION 'INVALID_EXPERIENCE_TYPE';
  END IF;

  v_today_ec := (NOW() AT TIME ZONE 'America/Guayaquil')::date;
  v_unlock_date := v_cal.start_date + (p_day_number - 1);

  IF v_cal.status = 'published' AND v_unlock_date <= v_today_ec THEN
    RAISE EXCEPTION 'DAY_ALREADY_UNLOCKED';
  END IF;

  INSERT INTO public.calendar_days (
    calendar_id,
    day_number,
    experience_type,
    payload,
    updated_at
  )
  VALUES (
    v_cal.id,
    p_day_number,
    p_experience_type,
    COALESCE(p_payload, '{}'::jsonb),
    NOW()
  )
  ON CONFLICT (calendar_id, day_number)
  DO UPDATE SET
    experience_type = EXCLUDED.experience_type,
    payload = EXCLUDED.payload,
    updated_at = NOW()
  RETURNING * INTO v_updated;

  RETURN jsonb_build_object(
    'id', v_updated.id,
    'day_number', v_updated.day_number,
    'experience_type', v_updated.experience_type,
    'payload', v_updated.payload,
    'updated_at', v_updated.updated_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.update_calendar_meta(
  p_edit_token uuid,
  p_recipient_name text,
  p_sender_name text,
  p_theme text,
  p_door24_style text,
  p_start_date date,
  p_pin_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_admin boolean := public.is_current_user_admin();
  v_cal public.calendars%ROWTYPE;
  v_clean_pin text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT *
  INTO v_cal
  FROM public.calendars
  WHERE edit_token = p_edit_token
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CALENDAR_NOT_FOUND';
  END IF;

  IF v_cal.user_id IS DISTINCT FROM v_uid AND NOT v_is_admin THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  IF p_recipient_name IS NULL OR length(trim(p_recipient_name)) = 0 THEN
    RAISE EXCEPTION 'RECIPIENT_REQUIRED';
  END IF;

  IF p_sender_name IS NULL OR length(trim(p_sender_name)) = 0 THEN
    RAISE EXCEPTION 'SENDER_REQUIRED';
  END IF;

  IF p_theme NOT IN ('gala', 'regalo', 'polo') THEN
    RAISE EXCEPTION 'INVALID_THEME';
  END IF;

  IF p_door24_style NOT IN ('lazo', 'dorada', 'doble') THEN
    RAISE EXCEPTION 'INVALID_DOOR24_STYLE';
  END IF;

  IF p_start_date IS NULL THEN
    RAISE EXCEPTION 'START_DATE_REQUIRED';
  END IF;

  v_clean_pin := NULLIF(trim(COALESCE(p_pin_code, '')), '');

  UPDATE public.calendars
  SET
    recipient_name = trim(p_recipient_name),
    sender_name = trim(p_sender_name),
    theme = p_theme,
    door24_style = p_door24_style,
    start_date = p_start_date,
    pin_code = v_clean_pin
  WHERE id = v_cal.id
  RETURNING * INTO v_cal;

  RETURN jsonb_build_object(
    'id', v_cal.id,
    'slug', v_cal.slug,
    'recipient_name', v_cal.recipient_name,
    'sender_name', v_cal.sender_name,
    'theme', v_cal.theme,
    'door24_style', v_cal.door24_style,
    'start_date', to_char(v_cal.start_date, 'YYYY-MM-DD'),
    'pin_code', v_cal.pin_code
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- g) react_to_day(p_slug, p_day_number, p_emoji, p_note)
-- Reacciones ilimitadas en puertas desbloqueadas, guardando historial con
-- timestamp de Ecuador (America/Guayaquil).
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.react_to_day(
  p_slug text,
  p_day_number integer,
  p_emoji text DEFAULT NULL,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cal public.calendars%ROWTYPE;
  v_now_ec timestamp;
  v_today_ec date;
  v_unlock_date date;
  v_clean_emoji text;
  v_clean_note text;
  v_entry jsonb;
  v_updated public.calendar_days%ROWTYPE;
BEGIN
  SELECT *
  INTO v_cal
  FROM public.calendars
  WHERE slug = trim(p_slug)
    AND status = 'published'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CALENDAR_NOT_FOUND';
  END IF;

  IF p_day_number < 1 OR p_day_number > v_cal.total_days THEN
    RAISE EXCEPTION 'INVALID_DAY_NUMBER';
  END IF;

  v_now_ec := (NOW() AT TIME ZONE 'America/Guayaquil');
  v_today_ec := v_now_ec::date;
  v_unlock_date := v_cal.start_date + (p_day_number - 1);

  IF v_unlock_date > v_today_ec THEN
    RAISE EXCEPTION 'DAY_NOT_UNLOCKED';
  END IF;

  v_clean_emoji := COALESCE(NULLIF(trim(COALESCE(p_emoji, '')), ''), '❤️');
  v_clean_note := left(trim(COALESCE(p_note, '')), 160);

  v_entry := jsonb_build_object(
    'emoji', v_clean_emoji,
    'note', v_clean_note,
    'created_at', to_char(v_now_ec, 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"')
  );

  UPDATE public.calendar_days
  SET
    reaction_emoji = v_clean_emoji,
    reaction_note = CASE
      WHEN length(v_clean_note) > 0 THEN v_clean_note
      ELSE reaction_note
    END,
    reactions = CASE
      WHEN jsonb_typeof(reactions) = 'array' THEN reactions || jsonb_build_array(v_entry)
      ELSE jsonb_build_array(v_entry)
    END,
    updated_at = NOW()
  WHERE calendar_id = v_cal.id
    AND day_number = p_day_number
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DAY_NOT_FOUND';
  END IF;

  RETURN jsonb_build_object(
    'day_number', v_updated.day_number,
    'reaction_emoji', v_updated.reaction_emoji,
    'reaction_note', v_updated.reaction_note,
    'reactions', v_updated.reactions,
    'updated_at', v_updated.updated_at
  );
END;
$$;

-- ============================================================================
-- 4. FUNCIONES RPC DE ADMINISTRACIÓN (RESTRINGIDAS A is_admin = true)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_list_calendars(
  p_search text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_query text := lower(trim(COALESCE(p_search, '')));
  v_result jsonb;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN_ADMIN_ONLY';
  END IF;

  SELECT COALESCE(
    jsonb_agg(row_data ORDER BY created_at DESC),
    '[]'::jsonb
  )
  INTO v_result
  FROM (
    SELECT
      c.created_at,
      jsonb_build_object(
        'id', c.id,
        'order_code', c.order_code,
        'slug', c.slug,
        'edit_token', c.edit_token,
        'recipient_name', c.recipient_name,
        'sender_name', c.sender_name,
        'user_email', COALESCE(p.email, ''),
        'plan_type', c.plan_type,
        'total_days', c.total_days,
        'status', c.status,
        'theme', c.theme,
        'start_date', to_char(c.start_date, 'YYYY-MM-DD'),
        'created_at', c.created_at,
        'filled_days_count', (
          SELECT COUNT(*)::int
          FROM public.calendar_days d
          WHERE d.calendar_id = c.id
            AND d.day_number <= c.total_days
            AND (
              COALESCE((d.payload->>'_filled')::boolean, false) = true
              OR COALESCE(length(trim(d.payload->>'handwriting')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'prize')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'couponText')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'spotifyUrl')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'body')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'message')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'finaleMessage')), 0) > 0
              OR COALESCE(length(trim(d.payload->>'imageUrl')), 0) > 0
              OR (jsonb_typeof(d.payload->'paragraphs') = 'array' AND jsonb_array_length(d.payload->'paragraphs') > 0)
              OR (jsonb_typeof(d.payload->'phrases') = 'array' AND jsonb_array_length(d.payload->'phrases') > 0)
              OR (jsonb_typeof(d.payload->'photos') = 'array' AND jsonb_array_length(d.payload->'photos') > 0)
              OR (jsonb_typeof(d.payload->'slides') = 'array' AND jsonb_array_length(d.payload->'slides') > 0)
            )
        )
      ) AS row_data
    FROM public.calendars c
    LEFT JOIN public.profiles p ON p.id = c.user_id
    WHERE v_query = ''
      OR lower(c.order_code) LIKE '%' || v_query || '%'
      OR lower(c.recipient_name) LIKE '%' || v_query || '%'
      OR lower(c.sender_name) LIKE '%' || v_query || '%'
      OR lower(c.slug) LIKE '%' || v_query || '%'
      OR lower(COALESCE(p.email, '')) LIKE '%' || v_query || '%'
  ) sub;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_status(
  p_calendar_id uuid,
  p_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cal public.calendars%ROWTYPE;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN_ADMIN_ONLY';
  END IF;

  IF p_status NOT IN ('draft', 'published') THEN
    RAISE EXCEPTION 'INVALID_STATUS';
  END IF;

  UPDATE public.calendars
  SET status = p_status
  WHERE id = p_calendar_id
  RETURNING * INTO v_cal;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CALENDAR_NOT_FOUND';
  END IF;

  RETURN jsonb_build_object(
    'id', v_cal.id,
    'slug', v_cal.slug,
    'order_code', v_cal.order_code,
    'status', v_cal.status
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_users(
  p_search text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_query text := lower(trim(COALESCE(p_search, '')));
  v_result jsonb;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN_ADMIN_ONLY';
  END IF;

  SELECT COALESCE(
    jsonb_agg(row_data ORDER BY created_at DESC),
    '[]'::jsonb
  )
  INTO v_result
  FROM (
    SELECT
      p.created_at,
      jsonb_build_object(
        'id', p.id,
        'email', p.email,
        'full_name', p.full_name,
        'credits', p.credits,
        'is_admin', p.is_admin,
        'created_at', p.created_at,
        'calendars_count', (
          SELECT COUNT(*)::int FROM public.calendars c WHERE c.user_id = p.id
        ),
        'published_count', (
          SELECT COUNT(*)::int FROM public.calendars c WHERE c.user_id = p.id AND c.status = 'published'
        )
      ) AS row_data
    FROM public.profiles p
    WHERE v_query = ''
      OR lower(p.email) LIKE '%' || v_query || '%'
      OR lower(p.full_name) LIKE '%' || v_query || '%'
  ) sub;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_adjust_credits(
  p_user_id uuid,
  p_delta integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated public.profiles%ROWTYPE;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN_ADMIN_ONLY';
  END IF;

  UPDATE public.profiles
  SET credits = GREATEST(0, credits + p_delta)
  WHERE id = p_user_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  RETURN jsonb_build_object(
    'id', v_updated.id,
    'email', v_updated.email,
    'full_name', v_updated.full_name,
    'credits', v_updated.credits
  );
END;
$$;

-- ============================================================================
-- 5. PERMISOS DE EJECUCIÓN DE RPC
-- ============================================================================

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_profile() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_my_calendars() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_draft_calendar(text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_my_draft(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.publish_my_calendar(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_calendar_for_edit(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_calendar_day(uuid, integer, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_calendar_meta(uuid, text, text, text, text, date, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.react_to_day(text, integer, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_calendars(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_status(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_users(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_adjust_credits(uuid, integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_calendars() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_draft_calendar(text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_my_draft(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.publish_my_calendar(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_calendar_for_edit(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_calendar_day(uuid, integer, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_calendar_meta(uuid, text, text, text, text, date, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.react_to_day(text, integer, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_calendars(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_status(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_users(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_adjust_credits(uuid, integer) TO authenticated;

-- ============================================================================
-- 6. ASIGNAR TU USUARIO COMO ADMINISTRADOR
-- Descomenta y ejecuta esta línea reemplazando tu correo registrado:
-- ============================================================================
-- UPDATE public.profiles SET is_admin = true WHERE email = 'tu-correo@ejemplo.com';
