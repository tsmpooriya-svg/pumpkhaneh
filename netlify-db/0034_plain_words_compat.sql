-- دنبالهٔ 0033: آخرین «استعلام» در دادهٔ دیدنی سایت (محصول pk-pcb-sp، برد کنترل اسپلیت).
-- «سازگاری: استعلام بر اساس مدل» ← «بسته به مدل دستگاه» — همان معنا، به زبان فروشنده.
-- فقط متن عوض می‌شود؛ ردیفی حذف یا اضافه نمی‌شود. اجرای دوباره اثری ندارد.
UPDATE public.product_specs
SET value = 'بسته به مدل دستگاه'
WHERE value = 'استعلام بر اساس مدل';

UPDATE public.products
SET short_description = replace(short_description, 'سازگاری استعلام بر اساس مدل', 'سازگاری بسته به مدل دستگاه'),
    meta_description = replace(meta_description, 'سازگاری استعلام بر اساس مدل', 'سازگاری بسته به مدل دستگاه'),
    updated_at = now()
WHERE short_description LIKE '%سازگاری استعلام بر اساس مدل%'
   OR meta_description LIKE '%سازگاری استعلام بر اساس مدل%';
