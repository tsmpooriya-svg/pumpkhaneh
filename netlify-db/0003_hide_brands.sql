-- =============================================================================
--  Hide brands the owner stopped selling (for now), and remove Fonte Crown
-- =============================================================================
--  Requested by the owner on 2026-12-06. Products are not deleted: they become
--  DRAFT + OUT_OF_STOCK, and the brand is set inactive, so its page 404s and it
--  drops out of the brand lists, search, sitemap and the home best-sellers.
--  Re-publishing later is a status change in the admin panel.
--
--  Fonte Crown is the exception: the owner asked for it to be deleted outright.
--  Order lines that pointed at its products keep their own copy of the name and
--  only lose the link (order_items.product_id is ON DELETE SET NULL).
-- =============================================================================

UPDATE public.products p
   SET status = 'DRAFT',
       stock_status = 'OUT_OF_STOCK',
       is_featured = false,
       updated_at = now()
  FROM public.brands b
 WHERE b.id = p.brand_id
   AND b.slug IN (
     'skf', 'anshi', 'espina', 'dab', 'hafele', 'milano', 'lora', 'jito', 'kusha',
     'infinity', 'nakayo', 'ninja', 'persica', 'rain', 'spill', 'timox', 'travis',
     'ufo', 'vincent'
   );

UPDATE public.brands
   SET is_active = false,
       is_featured = false,
       updated_at = now()
 WHERE slug IN (
     'skf', 'anshi', 'espina', 'dab', 'hafele', 'milano', 'lora', 'jito', 'kusha',
     'infinity', 'nakayo', 'ninja', 'persica', 'rain', 'spill', 'timox', 'travis',
     'ufo', 'vincent'
   );

DELETE FROM public.products
 WHERE brand_id IN (SELECT id FROM public.brands WHERE slug = 'fonte-crown');

DELETE FROM public.brands WHERE slug = 'fonte-crown';
