-- Sample content so the site doesn't look empty. Everything here is marked is_sample and can be removed
-- from Admin → Overview → "Remove all sample listings".
insert into categories (slug, name, description, icon, sort) values ('hotels-lodges','Hotels & Lodges','Camps, lodges & resorts','bed',7) on conflict (slug) do nothing;

update packages set featured = true where is_sample;
update packages set min_age = 5, languages = '{English,Swahili}', youth_price = 28500, child_price = 17500,
  extras = '[{"name":"Hot-air balloon safari","price":55000,"per":"person"},{"name":"Maasai village visit","price":2500,"per":"person"},{"name":"Private vehicle upgrade","price":15000,"per":"booking"}]',
  faqs = '[{"q":"Are park fees included?","a":"No. Maasai Mara reserve fees are paid separately and depend on the season and your residency."},{"q":"Can we start from somewhere other than Nairobi?","a":"Yes. Ask about pick-up from Naivasha or Narok when you enquire."},{"q":"What should I pack?","a":"Layers for cold mornings, a hat, sunscreen, binoculars and soft luggage."}]',
  gallery = '{https://images.unsplash.com/photo-1745526220488-6d7b179ac084?auto=format&fit=crop&w=1400&q=80,https://images.unsplash.com/photo-1791718499505-de8dadeff884?auto=format&fit=crop&w=1400&q=80,https://images.unsplash.com/photo-1791714703346-c06e7e5adb82?auto=format&fit=crop&w=1400&q=80}'
  where slug = '3-day-maasai-mara-safari-sample';
update packages set min_age = 0, languages = '{English}', child_price = 18000,
  extras = '[{"name":"Snorkelling trip to Kisite","price":6500,"per":"person"},{"name":"Sunset dhow cruise","price":4500,"per":"person"}]',
  faqs = '[{"q":"How do I get to Diani?","a":"Fly into Ukunda airstrip or Mombasa, or take the SGR train to Mombasa; the transfer is included from there."}]'
  where slug = '4-day-diani-beach-escape-sample';
update packages set min_age = 5, languages = '{English,Swahili}', youth_price = 21000, child_price = 14000 where slug = '2-day-amboseli-safari-sample';
update packages set min_age = 8, languages = '{English}' where slug = 'naivasha-hells-gate-day-trip-sample';

insert into hotels (company_id, slug, name, hotel_type, star_rating, summary, description, location_id, price_from, amenities, rooms, check_in, check_out, cover_url, status, featured, is_sample) values
((select id from companies where slug='savanna-trail-sample'),'mara-river-tented-camp-sample','Mara River Tented Camp — Sample','Tented camp',4,
 'Canvas tents on the riverbank, close to the migration crossings.','An illustrative tented camp listing: en-suite tents, a fire pit under the stars and early starts for game drives.',
 (select id from locations where slug='maasai-mara'),18500,'{Wi-Fi in main area,Restaurant,Bar,Laundry,Game drives}',
 '[{"name":"Twin tent","price":18500,"sleeps":2},{"name":"Family tent","price":32000,"sleeps":4}]','12:00','10:00',
 'https://images.unsplash.com/photo-1745526220488-6d7b179ac084?auto=format&fit=crop&w=1400&q=80','published',true,true),
((select id from companies where slug='coastal-escape-sample'),'diani-palm-beach-resort-sample','Diani Palm Beach Resort — Sample','Resort',4,
 'Beachfront rooms on Diani''s white sand.','An illustrative beach resort listing with a pool, beach bar and water sports desk.',
 (select id from locations where slug='diani'),14000,'{Pool,Beachfront,Wi-Fi,Restaurant,Airport transfers,Spa}',
 '[{"name":"Garden room","price":14000,"sleeps":2},{"name":"Ocean-view room","price":19500,"sleeps":2}]','14:00','11:00',
 'https://images.unsplash.com/photo-1691161510065-298039a5b51b?auto=format&fit=crop&w=1400&q=80','published',true,true),
((select id from companies where slug='savanna-trail-sample'),'amboseli-kili-view-lodge-sample','Amboseli Kili View Lodge — Sample','Lodge',3,
 'Lodge rooms facing Kilimanjaro.','An illustrative lodge listing with views of Kilimanjaro on clear mornings.',
 (select id from locations where slug='amboseli'),12500,'{Pool,Restaurant,Wi-Fi,Parking}',
 '[{"name":"Standard room","price":12500,"sleeps":2}]','12:00','10:00',
 'https://images.unsplash.com/photo-1791714703346-c06e7e5adb82?auto=format&fit=crop&w=1400&q=80','published',true,true);

insert into vehicles (company_id, slug, name, vehicle_type, seats, transmission, fuel, daily_rate, with_driver, self_drive, pop_up_roof, features, description, location_id, cover_url, status, featured, is_sample) values
((select id from companies where slug='citylink-transfers-sample'),'land-cruiser-safari-sample','Toyota Land Cruiser Safari — Sample','4x4 Safari Land Cruiser',7,'Manual','Diesel',22000,true,false,true,
 '{Pop-up roof,Charging points,Fridge,Radio call}','Illustrative 4x4 safari vehicle with driver-guide, ideal for the Mara and Amboseli.',
 (select id from locations where slug='nairobi'),'https://images.unsplash.com/photo-1791718499505-de8dadeff884?auto=format&fit=crop&w=1400&q=80','published',true,true),
((select id from companies where slug='citylink-transfers-sample'),'safari-van-sample','Safari Van — Sample','Safari van',7,'Manual','Diesel',12000,true,false,true,
 '{Pop-up roof,Window seats for all}','Illustrative pop-up roof van, a budget option for park trips.',(select id from locations where slug='nairobi'),null,'published',true,true),
((select id from companies where slug='citylink-transfers-sample'),'toyota-rav4-self-drive-sample','Toyota RAV4 Self-Drive — Sample','SUV',5,'Automatic','Petrol',7500,false,true,false,
 '{Bluetooth,Air conditioning}','Illustrative self-drive SUV for city and highway trips.',(select id from locations where slug='nairobi'),null,'published',true,true);

-- Sample experts use reserved example.com addresses and no phone numbers, so no real person can be contacted by mistake.
insert into experts (name, title, bio, county_id, email, languages, specialties, popular, is_sample, sort) values
('Amani W. — Sample','Safari specialist','Illustrative profile of a Mara-based safari planner.',(select id from counties where slug='narok'),'amani.sample@example.com','{English,Swahili,Maa}','{Great Migration,Photography safaris}',true,true,1),
('Zawadi K. — Sample','Coast holiday expert','Illustrative profile of a coastal holiday consultant.',(select id from counties where slug='kwale'),'zawadi.sample@example.com','{English,Swahili,German}','{Beach holidays,Honeymoons}',true,true,2),
('Brian O. — Sample','Corporate & group travel','Illustrative profile of a Nairobi group-travel planner.',(select id from counties where slug='nairobi'),'brian.sample@example.com','{English,Swahili}','{Conferences,Team retreats}',true,true,3),
('Wanjiru M. — Sample','Mountain & trekking guide','Illustrative profile of a Mount Kenya trekking guide.',(select id from counties where slug='nyeri'),'wanjiru.sample@example.com','{English,Swahili,Kikuyu}','{Mount Kenya climbs,Hiking}',true,true,4);

-- Sample board entries (sample companies only), confirmed so the board shows how ranking works.
insert into rank_claims (company_id, scope, scope_slug, amount, status, confirmed_at) values
((select id from companies where slug='savanna-trail-sample'),'overall',null,15000,'active',now() - interval '5 days'),
((select id from companies where slug='coastal-escape-sample'),'overall',null,9000,'active',now() - interval '3 days'),
((select id from companies where slug='horizon-travel-sample'),'overall',null,5000,'active',now() - interval '1 day'),
((select id from companies where slug='rift-valley-routes-sample'),'overall',null,2500,'active',now() - interval '6 hours'),
((select id from companies where slug='savanna-trail-sample'),'category','safari-operators',6000,'active',now() - interval '4 days'),
((select id from companies where slug='savanna-trail-sample'),'county','nairobi',4000,'active',now() - interval '2 days'),
((select id from companies where slug='citylink-transfers-sample'),'county','nairobi',3000,'active',now() - interval '20 hours'),
((select id from companies where slug='coastal-escape-sample'),'county','mombasa',3500,'active',now() - interval '2 hours');
