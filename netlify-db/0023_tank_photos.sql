-- عکس بهتر مخزن‌های پلی‌اتیلن (تأیید صاحب سایت در ۱۸ آذر ۱۴۰۵: «تایید عکس مخزن‌ها»).
-- چهار خانواده: مخزن عمودی، افقی پلاستونیک، عمودی بلند و عمودی کوتاه — ۳۵ محصول.
-- عکس تازه عکس اصلی می‌شود؛ عکس قبلی حذف نمی‌شود و فقط به جایگاه دوم می‌رود.
-- اجرای دوباره کاری نمی‌کند: محصولی که همین نشانی را دارد کنار گذاشته می‌شود.
CREATE TEMP TABLE _tank_photos (slug text PRIMARY KEY, url text NOT NULL, width int, height int, backdrop varchar(8)) ON COMMIT DROP;
INSERT INTO _tank_photos (slug, url, width, height, backdrop) VALUES
('tank-horizontal-1000l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-100l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-1500l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-2000l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-200l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-250l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-3000l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-300l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-4000l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-400l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-5000l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-500l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-700l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-70l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-horizontal-750l', '/images/products/maker/66ea18af3037.webp', 1254, 1254, 'dark'),
('tank-vertical-1000l-short', '/images/products/maker/04e8a5f5c062.webp', 1254, 1254, 'dark'),
('tank-vertical-1000l-tall', '/images/products/maker/b868d555c6d5.webp', 1200, 1200, 'cut'),
('tank-vertical-100l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-1500l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-1500l-tall', '/images/products/maker/b868d555c6d5.webp', 1200, 1200, 'cut'),
('tank-vertical-150l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-2000l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-2000l-tall', '/images/products/maker/b868d555c6d5.webp', 1200, 1200, 'cut'),
('tank-vertical-220l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-3000l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-3000l-tall', '/images/products/maker/b868d555c6d5.webp', 1200, 1200, 'cut'),
('tank-vertical-350l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-4000l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-5000l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-5000l-short', '/images/products/maker/04e8a5f5c062.webp', 1254, 1254, 'dark'),
('tank-vertical-500l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-550l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-6000l-short', '/images/products/maker/04e8a5f5c062.webp', 1254, 1254, 'dark'),
('tank-vertical-8000l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark'),
('tank-vertical-80l', '/images/products/maker/41d0ace34199.webp', 1254, 1254, 'dark');

CREATE TEMP TABLE _tank_target ON COMMIT DROP AS
SELECT p.id, t.url, t.width, t.height, t.backdrop
  FROM _tank_photos t
  JOIN public.products p ON p.slug = t.slug
 WHERE NOT EXISTS (
   SELECT 1 FROM public.product_images i
    WHERE i.product_id = p.id AND i.url = t.url);

UPDATE public.product_images i
   SET is_primary = false, position = i.position + 1
  FROM _tank_target t
 WHERE i.product_id = t.id;

INSERT INTO public.product_images (product_id, url, alt, position, is_primary, width, height, backdrop)
SELECT t.id, t.url, NULL, 0, true, t.width, t.height, t.backdrop FROM _tank_target t;
