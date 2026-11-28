-- ============================================================================
-- 24 Puertas Vivas · Fase 2: Esquema Supabase, RLS y Funciones RPC
-- Ejecutar completo en el SQL Editor de Supabase
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TABLAS PRINCIPALES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.calendars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  edit_token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published')),
  plan_type text NOT NULL DEFAULT 'standard_24'
    CHECK (plan_type IN ('standard_12', 'standard_24', 'custom_12', 'custom_24', 'business')),
  theme text NOT NULL DEFAULT 'gala'
    CHECK (theme IN ('gala', 'regalo', 'polo')),
  door24_style text NOT NULL DEFAULT 'lazo'
    CHECK (door24_style IN ('lazo', 'dorada', 'doble')),
  recipient_name text NOT NULL,
  sender_name text NOT NULL,
  start_date date NOT NULL DEFAULT make_date(
    EXTRACT(YEAR FROM (NOW() AT TIME ZONE 'America/Guayaquil'))::int,
    12,
    1
  ),
  total_days integer NOT NULL DEFAULT 24
    CHECK (total_days IN (12, 24)),
  pin_code text NULL,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.calendar_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_id uuid NOT NULL REFERENCES public.calendars(id) ON DELETE CASCADE,
  day_number integer NOT NULL CHECK (day_number BETWEEN 1 AND 24),
  experience_type text NOT NULL DEFAULT 'envelope'
    CHECK (experience_type IN ('polaroid', 'scratch', 'vinyl', 'envelope', 'stories')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  reaction_emoji text NULL,
  reaction_note text NULL,
  updated_at timestamptz NOT NULL DEFAULT NOW(),
  CONSTRAINT calendar_days_unique_day UNIQUE (calendar_id, day_number)
);

CREATE INDEX IF NOT EXISTS idx_calendars_slug ON public.calendars (slug);
CREATE INDEX IF NOT EXISTS idx_calendars_edit_token ON public.calendars (edit_token);
CREATE INDEX IF NOT EXISTS idx_calendars_order_code ON public.calendars (order_code);
CREATE INDEX IF NOT EXISTS idx_calendar_days_calendar_day ON public.calendar_days (calendar_id, day_number);

-- ============================================================================
-- 2. SEGURIDAD (ROW LEVEL SECURITY)
-- Bloquea lectura y escritura directa para anon; todo pasa por RPC SECURITY DEFINER
-- ============================================================================

ALTER TABLE public.calendars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_days ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.calendars FROM anon, authenticated;
REVOKE ALL ON TABLE public.calendar_days FROM anon, authenticated;

-- ============================================================================
-- 3. FUNCIONES RPC (SECURITY DEFINER)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- a) create_draft_calendar
-- Genera un borrador gratuito con slug único, order_code (ej. ADV-4821)
-- e inicializa los 12 o 24 días en calendar_days.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_draft_calendar(
  p_recipient_name text,
  p_sender_name text,
  p_total_days integer DEFAULT 24,
  p_theme text DEFAULT 'gala',
  p_plan_type text DEFAULT 'standard_24'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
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
BEGIN
  IF p_recipient_name IS NULL OR length(trim(p_recipient_name)) = 0 THEN
    RAISE EXCEPTION 'RECIPIENT_REQUIRED';
  END IF;

  IF p_sender_name IS NULL OR length(trim(p_sender_name)) = 0 THEN
    RAISE EXCEPTION 'SENDER_REQUIRED';
  END IF;

  IF p_total_days NOT IN (12, 24) THEN
    RAISE EXCEPTION 'INVALID_TOTAL_DAYS';
  END IF;

  IF p_theme NOT IN ('gala', 'regalo', 'polo') THEN
    RAISE EXCEPTION 'INVALID_THEME';
  END IF;

  IF p_plan_type NOT IN ('standard_12', 'standard_24', 'custom_12', 'custom_24', 'business') THEN
    RAISE EXCEPTION 'INVALID_PLAN_TYPE';
  END IF;

  -- Base de slug limpia a partir del nombre del destinatario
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

  -- Generar slug único
  LOOP
    v_attempts := v_attempts + 1;
    v_suffix := substr(md5(gen_random_uuid()::text), 1, 5);
    v_slug := left(v_slug_base, 28) || '-' || v_suffix;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.calendars WHERE slug = v_slug);
    IF v_attempts > 20 THEN
      RAISE EXCEPTION 'SLUG_GENERATION_FAILED';
    END IF;
  END LOOP;

  -- Generar order_code corto único (ej. ADV-4821)
  v_attempts := 0;
  LOOP
    v_attempts := v_attempts + 1;
    v_order_code := 'ADV-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.calendars WHERE order_code = v_order_code);
    IF v_attempts > 30 THEN
      v_order_code := 'ADV-' || upper(substr(md5(gen_random_uuid()::text), 1, 5));
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.calendars WHERE order_code = v_order_code);
    END IF;
  END LOOP;

  INSERT INTO public.calendars (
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
    v_slug,
    v_order_code,
    'draft',
    p_plan_type,
    p_theme,
    'lazo',
    trim(p_recipient_name),
    trim(p_sender_name),
    p_total_days
  )
  RETURNING id, edit_token INTO v_calendar_id, v_edit_token;

  -- Inicializar los 12 o 24 días
  FOR v_day IN 1..p_total_days LOOP
    IF v_day = p_total_days THEN
      v_exp_type := 'stories';
      v_default_payload := jsonb_build_object(
        'headerTag', format('✨ Día %s · Gran Final', v_day),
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
      payload
    )
    VALUES (
      v_calendar_id,
      v_day,
      v_exp_type,
      v_default_payload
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
-- b) get_public_calendar
-- Valida publicación (o vista previa con p_edit_token), PIN opcional y
-- bloquea payloads futuros estrictamente con hora de Ecuador (UTC-5).
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_calendar(
  p_slug text,
  p_pin text DEFAULT NULL,
  p_edit_token uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cal public.calendars%ROWTYPE;
  v_is_preview boolean := false;
  v_now_ec timestamp;
  v_today_ec date;
  v_server_now_ec text;
  v_days jsonb;
BEGIN
  SELECT *
  INTO v_cal
  FROM public.calendars
  WHERE slug = trim(p_slug)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'found', false,
      'locked_by_pin', false
    );
  END IF;

  v_is_preview := (p_edit_token IS NOT NULL AND v_cal.edit_token = p_edit_token);

  IF v_cal.status <> 'published' AND NOT v_is_preview THEN
    RETURN jsonb_build_object(
      'found', false,
      'unpublished', true,
      'locked_by_pin', false
    );
  END IF;

  -- Validación de PIN (sin exponer datos si no coincide)
  IF v_cal.pin_code IS NOT NULL
     AND length(trim(v_cal.pin_code)) > 0
     AND NOT v_is_preview
  THEN
    IF p_pin IS NULL OR trim(p_pin) <> trim(v_cal.pin_code) THEN
      RETURN jsonb_build_object(
        'locked_by_pin', true,
        'invalid_pin', (p_pin IS NOT NULL AND length(trim(p_pin)) > 0)
      );
    END IF;
  END IF;

  -- Hora oficial de Ecuador (UTC-5, sin horario de verano)
  v_now_ec := (NOW() AT TIME ZONE 'America/Guayaquil');
  v_today_ec := v_now_ec::date;
  v_server_now_ec := to_char(v_now_ec, 'YYYY-MM-DD"T"HH24:MI:SS.MS"-05:00"');

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'day_number', d.day_number,
        'unlock_date', to_char(v_cal.start_date + (d.day_number - 1), 'YYYY-MM-DD'),
        'is_unlocked', ((v_cal.start_date + (d.day_number - 1)) <= v_today_ec),
        'experience_type', CASE
          WHEN (v_cal.start_date + (d.day_number - 1)) <= v_today_ec THEN d.experience_type
          ELSE NULL
        END,
        'payload', CASE
          WHEN (v_cal.start_date + (d.day_number - 1)) <= v_today_ec THEN d.payload
          ELSE NULL
        END,
        'reaction_emoji', CASE
          WHEN (v_cal.start_date + (d.day_number - 1)) <= v_today_ec THEN d.reaction_emoji
          ELSE NULL
        END,
        'reaction_note', CASE
          WHEN (v_cal.start_date + (d.day_number - 1)) <= v_today_ec THEN d.reaction_note
          ELSE NULL
        END,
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
    'locked_by_pin', false,
    'is_preview', v_is_preview,
    'server_now_ec', v_server_now_ec,
    'calendar', jsonb_build_object(
      'id', v_cal.id,
      'slug', v_cal.slug,
      'status', v_cal.status,
      'plan_type', v_cal.plan_type,
      'theme', v_cal.theme,
      'door24_style', v_cal.door24_style,
      'recipient_name', v_cal.recipient_name,
      'sender_name', v_cal.sender_name,
      'start_date', to_char(v_cal.start_date, 'YYYY-MM-DD'),
      'total_days', v_cal.total_days,
      'has_pin', (v_cal.pin_code IS NOT NULL AND length(trim(v_cal.pin_code)) > 0)
    ),
    'days', v_days
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- c) get_calendar_for_edit
-- Devuelve configuración completa y todos los días para el editor privado.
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
  v_cal public.calendars%ROWTYPE;
  v_now_ec timestamp;
  v_today_ec date;
  v_server_now_ec text;
  v_days jsonb;
BEGIN
  SELECT *
  INTO v_cal
  FROM public.calendars
  WHERE edit_token = p_edit_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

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

-- ----------------------------------------------------------------------------
-- d) save_calendar_day
-- Guarda cambios de un día. Bloquea edición si ya llegó su fecha en Ecuador
-- y el calendario está publicado.
-- ----------------------------------------------------------------------------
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
  v_cal public.calendars%ROWTYPE;
  v_today_ec date;
  v_unlock_date date;
  v_updated public.calendar_days%ROWTYPE;
BEGIN
  SELECT *
  INTO v_cal
  FROM public.calendars
  WHERE edit_token = p_edit_token
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CALENDAR_NOT_FOUND';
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

-- ----------------------------------------------------------------------------
-- e) update_calendar_meta
-- Actualiza metadatos y PIN del calendario autenticado por edit_token.
-- ----------------------------------------------------------------------------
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
  v_cal public.calendars%ROWTYPE;
  v_clean_pin text;
BEGIN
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
  WHERE edit_token = p_edit_token
  RETURNING * INTO v_cal;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CALENDAR_NOT_FOUND';
  END IF;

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
-- f) react_to_day
-- Guarda la reacción (emoji y/o nota) del destinatario solo si el día
-- ya está desbloqueado en hora de Ecuador.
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
  v_today_ec date;
  v_unlock_date date;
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

  v_today_ec := (NOW() AT TIME ZONE 'America/Guayaquil')::date;
  v_unlock_date := v_cal.start_date + (p_day_number - 1);

  IF v_unlock_date > v_today_ec THEN
    RAISE EXCEPTION 'DAY_NOT_UNLOCKED';
  END IF;

  UPDATE public.calendar_days
  SET
    reaction_emoji = COALESCE(NULLIF(trim(p_emoji), ''), reaction_emoji),
    reaction_note = CASE
      WHEN p_note IS NOT NULL THEN left(trim(p_note), 160)
      ELSE reaction_note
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
    'updated_at', v_updated.updated_at
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- g) admin_set_status
-- Restringida a usuarios autenticados (auth.uid() IS NOT NULL) para activar
-- pagos desde /admin.
-- ----------------------------------------------------------------------------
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
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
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

-- ============================================================================
-- 4. PERMISOS DE EJECUCIÓN DE RPC
-- ============================================================================

REVOKE ALL ON FUNCTION public.create_draft_calendar(text, text, integer, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_public_calendar(text, text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_calendar_for_edit(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_calendar_day(uuid, integer, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_calendar_meta(uuid, text, text, text, text, date, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.react_to_day(text, integer, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_status(uuid, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_draft_calendar(text, text, integer, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_calendar(text, text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_calendar_for_edit(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_calendar_day(uuid, integer, text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_calendar_meta(uuid, text, text, text, text, date, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.react_to_day(text, integer, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_status(uuid, text) TO authenticated;

-- ============================================================================
-- 5. INSTRUCCIONES PARA SUPABASE STORAGE (BUCKET: calendar-media)
-- ============================================================================
-- 1. En el dashboard de Supabase ve a Storage -> New bucket:
--    - Name: calendar-media
--    - Public bucket: Activado (para cargar fotos Polaroid por URL pública CDN)
--    - File size limit: 5 MB
--    - Allowed MIME types: image/jpeg, image/png, image/webp
--
-- 2. O créalo directamente ejecutando estas líneas en el SQL Editor:
--
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES (
--   'calendar-media',
--   'calendar-media',
--   true,
--   5242880,
--   ARRAY['image/jpeg', 'image/png', 'image/webp']
-- )
-- ON CONFLICT (id) DO NOTHING;
--
-- -- Lectura pública de imágenes del bucket
-- CREATE POLICY "Public read calendar-media"
-- ON storage.objects FOR SELECT
-- TO public
-- USING (bucket_id = 'calendar-media');
--
-- -- Subida de imágenes organizada por carpeta <edit_token>/<dia>.webp
-- CREATE POLICY "Upload calendar-media"
-- ON storage.objects FOR INSERT
-- TO anon, authenticated
-- WITH CHECK (bucket_id = 'calendar-media');
--
-- CREATE POLICY "Update calendar-media"
-- ON storage.objects FOR UPDATE
-- TO anon, authenticated
-- USING (bucket_id = 'calendar-media');
