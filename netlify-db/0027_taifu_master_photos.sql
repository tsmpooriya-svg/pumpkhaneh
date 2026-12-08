-- عکس برای ۲ محصول: پمپ هوشمند سایلنت تایفو MASTER400 و MASTER600.
-- MASTER در سایت رسمی chinataifu.com نیست؛ عکس از صفحهٔ فروشندهٔ رسمی تایفو در فیلیپین
-- (Goldpeak Tools، «Taifu Master Auto Peripheral Booster Pump»، همان دو مدل ۴۰۰ و ۶۰۰ وات) است، بی‌واترمارک.
-- فقط محصولی عکس می‌گیرد که هنوز جز طرح SVG عکسی ندارد؛ عکسی که از پنل آپلود شده دست نمی‌خورد.
CREATE TEMP TABLE _taifu_master_photos (slug text PRIMARY KEY, url text NOT NULL, width int, height int, backdrop varchar(8)) ON COMMIT DROP;
INSERT INTO _taifu_master_photos (slug, url, width, height, backdrop) VALUES
('taifu-master400', '/images/products/maker/dad3469d2294.webp', 1200, 1200, 'cut'),
('taifu-master600', '/images/products/maker/dad3469d2294.webp', 1200, 1200, 'cut');

WITH target AS (
  SELECT p.id, m.url, m.width, m.height, m.backdrop
    FROM _taifu_master_photos m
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
