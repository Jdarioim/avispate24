-- ============================================================================
-- 24 Puertas Vivas · Fase 3: Actualizaciones SQL, Panel /admin y Storage
-- Ejecutar en el SQL Editor de Supabase después de schema.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. RPC admin_list_calendars(p_search TEXT DEFAULT '')
-- Lista calendarios ordenados por fecha de creación para usuarios autenticados
-- e incluye el conteo de puertas personalizadas/rellenas.
-- ----------------------------------------------------------------------------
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
  IF auth.uid() IS NULL THEN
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
        'order_code', c.order_code,
        'slug', c.slug,
        'edit_token', c.edit_token,
        'recipient_name', c.recipient_name,
        'sender_name', c.sender_name,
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
    WHERE v_query = ''
      OR lower(c.order_code) LIKE '%' || v_query || '%'
      OR lower(c.recipient_name) LIKE '%' || v_query || '%'
      OR lower(c.sender_name) LIKE '%' || v_query || '%'
      OR lower(c.slug) LIKE '%' || v_query || '%'
  ) sub;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_calendars(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_calendars(text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. Mejora en get_public_calendar para vista previa del creador (?preview=token)
-- Mantiene bloqueo estricto UTC-5 para enlaces públicos y permite al creador
-- con edit_token abrir y revisar todas las puertas antes de la fecha de inicio.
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

  v_now_ec := (NOW() AT TIME ZONE 'America/Guayaquil');
  v_today_ec := v_now_ec::date;
  v_server_now_ec := to_char(v_now_ec, 'YYYY-MM-DD"T"HH24:MI:SS.MS"-05:00"');

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'day_number', d.day_number,
        'unlock_date', to_char(v_cal.start_date + (d.day_number - 1), 'YYYY-MM-DD'),
        'is_unlocked', (v_is_preview OR ((v_cal.start_date + (d.day_number - 1)) <= v_today_ec)),
        'experience_type', CASE
          WHEN v_is_preview OR ((v_cal.start_date + (d.day_number - 1)) <= v_today_ec) THEN d.experience_type
          ELSE NULL
        END,
        'payload', CASE
          WHEN v_is_preview OR ((v_cal.start_date + (d.day_number - 1)) <= v_today_ec) THEN d.payload
          ELSE NULL
        END,
        'reaction_emoji', CASE
          WHEN v_is_preview OR ((v_cal.start_date + (d.day_number - 1)) <= v_today_ec) THEN d.reaction_emoji
          ELSE NULL
        END,
        'reaction_note', CASE
          WHEN v_is_preview OR ((v_cal.start_date + (d.day_number - 1)) <= v_today_ec) THEN d.reaction_note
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

REVOKE ALL ON FUNCTION public.get_public_calendar(text, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_calendar(text, text, uuid) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Bucket público calendar-media y políticas de Supabase Storage
-- Lectura pública (SELECT) y subida controlada (INSERT / UPDATE) solo para
-- imágenes menores a 2 MB en formatos image/webp, image/jpeg, image/png.
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'calendar-media',
  'calendar-media',
  true,
  2097152, -- 2 MB
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read calendar-media" ON storage.objects;
DROP POLICY IF EXISTS "Upload calendar-media" ON storage.objects;
DROP POLICY IF EXISTS "Update calendar-media" ON storage.objects;
DROP POLICY IF EXISTS "calendar_media_public_select" ON storage.objects;
DROP POLICY IF EXISTS "calendar_media_controlled_insert" ON storage.objects;
DROP POLICY IF EXISTS "calendar_media_controlled_update" ON storage.objects;

CREATE POLICY "calendar_media_public_select"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'calendar-media');

CREATE POLICY "calendar_media_controlled_insert"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (
  bucket_id = 'calendar-media'
  AND lower(storage.extension(name)) IN ('webp', 'jpg', 'jpeg', 'png')
  AND (
    metadata IS NULL
    OR (
      COALESCE((metadata->>'size')::bigint, 0) <= 2097152
      AND (
        metadata->>'mimetype' IS NULL
        OR metadata->>'mimetype' IN ('image/webp', 'image/jpeg', 'image/png')
      )
    )
  )
);

CREATE POLICY "calendar_media_controlled_update"
ON storage.objects FOR UPDATE
TO anon, authenticated
USING (bucket_id = 'calendar-media')
WITH CHECK (
  bucket_id = 'calendar-media'
  AND lower(storage.extension(name)) IN ('webp', 'jpg', 'jpeg', 'png')
  AND (
    metadata IS NULL
    OR (
      COALESCE((metadata->>'size')::bigint, 0) <= 2097152
      AND (
        metadata->>'mimetype' IS NULL
        OR metadata->>'mimetype' IN ('image/webp', 'image/jpeg', 'image/png')
      )
    )
  )
);
