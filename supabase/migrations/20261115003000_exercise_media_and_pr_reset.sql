BEGIN;

ALTER TABLE public.exercises
    ADD COLUMN IF NOT EXISTS male_alternate_image_url text,
    ADD COLUMN IF NOT EXISTS female_image_url text,
    ADD COLUMN IF NOT EXISTS female_alternate_image_url text,
    ADD COLUMN IF NOT EXISTS female_animation_url text;

DROP POLICY IF EXISTS "Users may reset their exercise records" ON public.user_exercise_records;
CREATE POLICY "Users may reset their exercise records"
    ON public.user_exercise_records
    FOR DELETE TO authenticated
    USING (user_id = (SELECT auth.uid()));

GRANT DELETE ON public.user_exercise_records TO authenticated;

COMMIT;
