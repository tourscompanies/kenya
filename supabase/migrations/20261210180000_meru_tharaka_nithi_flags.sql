update public.counties set flag_url = '/flags/' || slug || '.webp' where slug in ('meru', 'tharaka-nithi');
