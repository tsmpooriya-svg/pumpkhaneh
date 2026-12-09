-- عکس رسمی شیمجه برای خانوادهٔ QDX K — ۴ محصول (QDX1.5-17/25/32 و QDX10-16، نسخهٔ F با فلوتر).
-- منبع: کاتالوگ رسمی «SHIMGE-SUBMERSIBLE SEWAGE PUMP 50HZ-20260124»، صفحهٔ ۶ (سری Q(D)X-K3).
-- فقط محصولی عکس می‌گیرد که هنوز جز طرح SVG عکسی ندارد؛ عکسی که از پنل آپلود شده دست نمی‌خورد.
CREATE TEMP TABLE _qdxk_photos (slug text PRIMARY KEY, url text NOT NULL, width int, height int, backdrop varchar(8)) ON COMMIT DROP;
INSERT INTO _qdxk_photos (slug, url, width, height, backdrop) VALUES
('shimge-qdx1-5-17-0-37k-f', '/images/products/maker/09df40daf0c5.webp', 1200, 1200, 'cut'),
('shimge-qdx1-5-25-0-55k-f', '/images/products/maker/09df40daf0c5.webp', 1200, 1200, 'cut'),
('shimge-qdx1-5-32-0-75k-f', '/images/products/maker/09df40daf0c5.webp', 1200, 1200, 'cut'),
('shimge-qdx10-16-0-75k-f', '/images/products/maker/09df40daf0c5.webp', 1200, 1200, 'cut');

WITH target AS (
  SELECT p.id, m.url, m.width, m.height, m.backdrop
    FROM _qdxk_photos m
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
