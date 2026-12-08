-- عکس رسمی برای ۱۷ مشعل گازسوز ایران رادیاتور (F55، F88، GMG-85/110/220، JGN 80/0..2، PGN 0/0A/0SP/1/1A/1B/1C/1SP، RAN 25).
-- منبع: سایت رسمی ایران رادیاتور (iranradiator.ir، عکس اصلی صفحهٔ هر محصول، پس‌زمینهٔ شفاف، بی‌واترمارک).
-- فقط محصولی عکس می‌گیرد که هنوز جز طرح SVG عکسی ندارد؛ عکسی که از پنل آپلود شده دست نمی‌خورد.
CREATE TEMP TABLE _iranradiator_burner_photos (slug text PRIMARY KEY, url text NOT NULL, width int, height int, backdrop varchar(8)) ON COMMIT DROP;
INSERT INTO _iranradiator_burner_photos (slug, url, width, height, backdrop) VALUES
('iranradiator-burner-f55', '/images/products/maker/6d1da1fdade4.webp', 1200, 1200, 'cut'),
('iranradiator-burner-f88', '/images/products/maker/6d1da1fdade4.webp', 1200, 1200, 'cut'),
('iranradiator-burner-gmg-110', '/images/products/maker/280a9e73d7e7.webp', 1200, 1200, 'cut'),
('iranradiator-burner-gmg-220', '/images/products/maker/812b370e16e8.webp', 1200, 1200, 'cut'),
('iranradiator-burner-gmg-85', '/images/products/maker/49e88e445978.webp', 1200, 1200, 'cut'),
('iranradiator-burner-jgn-80-0', '/images/products/maker/e7a9b60bd576.webp', 1200, 1200, 'cut'),
('iranradiator-burner-jgn-80-1', '/images/products/maker/e7a9b60bd576.webp', 1200, 1200, 'cut'),
('iranradiator-burner-jgn-80-2', '/images/products/maker/e7a9b60bd576.webp', 1200, 1200, 'cut'),
('iranradiator-burner-pgn-0', '/images/products/maker/a84795b231d5.webp', 1200, 1200, 'cut'),
('iranradiator-burner-pgn-0a', '/images/products/maker/6e8929fce89d.webp', 1200, 1200, 'cut'),
('iranradiator-burner-pgn-0sp', '/images/products/maker/223740d86f35.webp', 1200, 1200, 'cut'),
('iranradiator-burner-pgn-1', '/images/products/maker/590c83eed214.webp', 1200, 1200, 'cut'),
('iranradiator-burner-pgn-1a', '/images/products/maker/12953bb8f403.webp', 1200, 1200, 'cut'),
('iranradiator-burner-pgn-1b', '/images/products/maker/590c83eed214.webp', 1200, 1200, 'cut'),
('iranradiator-burner-pgn-1c', '/images/products/maker/f52c59b9410f.webp', 1200, 1200, 'cut'),
('iranradiator-burner-pgn-1sp', '/images/products/maker/4691b0574ddf.webp', 1200, 1200, 'cut'),
('iranradiator-burner-ran-25', '/images/products/maker/ba519d64158d.webp', 1200, 1200, 'cut');

WITH target AS (
  SELECT p.id, m.url, m.width, m.height, m.backdrop
    FROM _iranradiator_burner_photos m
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
