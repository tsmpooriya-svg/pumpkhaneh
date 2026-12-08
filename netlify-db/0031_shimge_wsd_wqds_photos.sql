-- عکس برای ۲ پمپ شیمجه: WSD75/50 (لجن‌کش تمام‌استیل) و WQDS10-7-0.75A (لجن‌کش فلوتردار).
-- منبع: veligaa.com (نمایندهٔ فروش شیمجه در مالدیو، عکس جداگانهٔ هر مدل، بی‌واترمارک) — سازنده عکس جدا منتشر نکرده است.
-- فقط محصولی عکس می‌گیرد که هنوز جز طرح SVG عکسی ندارد؛ عکسی که از پنل آپلود شده دست نمی‌خورد.
CREATE TEMP TABLE _shimge_wsd_wqds_photos (slug text PRIMARY KEY, url text NOT NULL, width int, height int, backdrop varchar(8)) ON COMMIT DROP;
INSERT INTO _shimge_wsd_wqds_photos (slug, url, width, height, backdrop) VALUES
('shimge-wqds10-7-0-75a', '/images/products/maker/3adb854b96fb.webp', 1200, 1200, 'cut'),
('shimge-wsd75-50', '/images/products/maker/791ba25d73bd.webp', 1200, 1200, 'cut');

WITH target AS (
  SELECT p.id, m.url, m.width, m.height, m.backdrop
    FROM _shimge_wsd_wqds_photos m
    JOIN public.products p ON p.slug = m.slug
   WHERE NOT EXISTS (
     SELECT 1 FROM public.product_images i
      WHERE i.product_id = p.id AND i.url NOT LIKE '%.svg')
), dropped AS (
  DELETE FROM public.product_images i USING target t
   WHERE i.product_id = t.id AND i.url LIKE '%.svg'
)
INSERT INTO public.product_images (product_id, url, alt, position, is_primary, width, height, backdrop)
SELECT t.id, t.url, NULL, 0, true, t.width, t.height, t.backdrop FROM target t;
