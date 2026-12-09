-- عکس رسمی لئو برای سه خانواده: LVB (۳۹)، ECH F (۲۳) و ECHm F (۱۹) — ۸۱ محصول.
-- منبع: فروشگاه رسمی لئو پمپ در ایران (leopump.ir)؛ سازنده برای همهٔ مدل‌های هر سری همین یک عکس را دارد.
-- فقط محصولی عکس می‌گیرد که هنوز جز طرح SVG عکسی ندارد؛ عکسی که از پنل آپلود شده دست نمی‌خورد.
CREATE TEMP TABLE _leo_photos (slug text PRIMARY KEY, url text NOT NULL, width int, height int, backdrop varchar(8)) ON COMMIT DROP;
INSERT INTO _leo_photos (slug, url, width, height, backdrop) VALUES
('leo-ech10-10-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech10-20-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech10-30-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech10-40-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech10-50-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech15-10-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech15-20-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech15-30-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech15-40-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech2-20-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech2-30-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech2-40-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech2-50-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech2-60-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech20-10-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech20-20-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech20-30-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech20-40-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech4-20-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech4-30-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech4-40-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech4-50-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-ech4-60-f-3ph', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm10-10-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm10-20-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm10-30-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm10-40-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm10-50-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm15-10-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm15-20-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm2-20-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm2-30-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm2-40-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm2-50-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm2-60-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm20-10-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm20-20-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm4-20-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm4-30-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm4-40-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm4-50-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-echm4-60-f', '/images/products/maker/a2c982010e78.webp', 1200, 1200, 'cut'),
('leo-lvb1-25-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb1-27-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb1-33-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb10-14-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb10-16-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb10-18-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb10-20-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb10-22-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb120-7-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb15-12-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb15-14-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb15-17-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb150-6-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb2-18-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb2-22-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb2-26-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb20-12-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb20-14-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb20-17-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb3-19-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb3-23-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb3-27-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb3-33-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb3-36-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb32-10-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb32-12-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb32-14-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb4-19-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb4-22-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb45-10-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb45-12-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb45-8-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb5-22-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb5-29-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb5-8-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb64-4-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb64-7-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb64-8-1-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut'),
('leo-lvb90-6-3ph', '/images/products/maker/cdbb0e6478e4.webp', 1200, 1200, 'cut');

WITH target AS (
  SELECT p.id, m.url, m.width, m.height, m.backdrop
    FROM _leo_photos m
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
