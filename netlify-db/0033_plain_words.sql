-- واژه‌های ساده به‌جای اصطلاحات اداری در دادهٔ سایت (عنوان‌های سئو، توضیح‌ها، مقاله‌ها، تنظیمات)
-- همان قاعدهٔ متن کد در PR #16: «استعلام قیمت» ← «ثبت سفارش»، «سبد استعلام» ← «سبد خرید»،
-- «قلم» ← «قطعه»، «پلاک» ← «عکس خود دستگاه» / «نوشته‌های بدنهٔ موتور».
-- فقط متن عوض می‌شود؛ هیچ ردیفی حذف یا اضافه نمی‌شود. اجرای دوباره اثری ندارد.
-- ستونی که متن تازه در طولش جا نشود دست نمی‌خورد.
DO $$
DECLARE
  pairs text[][] := ARRAY[
    [' | استعلام قیمت', ' | قیمت و خرید'],
    ['و استعلام قیمت', 'و ثبت سفارش'],
    ['استعلام قیمت', 'ثبت سفارش'],
    ['سبد استعلام', 'سبد خرید'],
    ['هر قلم', 'هر قطعه'],
    ['عکس پلاک پمپ رو بفرستید', 'عکس خود دستگاه رو بفرستید'],
    ['از روی پلاک موتور قبلی بخونید', 'از روی نوشته‌های بدنهٔ موتور قبلی بخونید'],
    ['یا پلاک موتور پیدا کنید', 'یا نوشته‌های بدنهٔ موتور پیدا کنید']
  ];
  col record;
  expr text;
  i int;
BEGIN
  FOR col IN
    SELECT c.table_name, c.column_name, c.data_type, c.character_maximum_length
    FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND c.table_name IN ('products', 'categories', 'brands', 'posts', 'projects')
      AND c.data_type IN ('text', 'character varying')
      AND c.column_name NOT IN ('id', 'slug', 'sku', 'model', 'image', 'cover_image', 'storage_key')
  LOOP
    expr := format('%I', col.column_name);
    FOR i IN 1 .. array_length(pairs, 1) LOOP
      expr := format('replace(%s, %L, %L)', expr, pairs[i][1], pairs[i][2]);
    END LOOP;
    EXECUTE format(
      'UPDATE public.%I SET %I = %s WHERE %I IS DISTINCT FROM %s AND char_length(%s) <= %s',
      col.table_name, col.column_name, expr, col.column_name, expr, expr,
      coalesce(col.character_maximum_length, 1000000000)
    );
  END LOOP;

  -- تنظیمات (jsonb): فقط مقدارهای متنی سئو
  expr := 'value::text';
  FOR i IN 1 .. array_length(pairs, 1) LOOP
    expr := format('replace(%s, %L, %L)', expr, pairs[i][1], pairs[i][2]);
  END LOOP;
  EXECUTE format(
    'UPDATE public.settings SET value = (%s)::jsonb, updated_at = now() WHERE jsonb_typeof(value) = %L AND value::text IS DISTINCT FROM %s',
    expr, 'string', expr
  );
END $$;
