-- The 47 counties of Kenya (official county codes). Featured ones appear on the homepage.
insert into public.counties (code, slug, name, featured, sort, description) values
(1,'mombasa','Mombasa',true,4,'Old Town, Fort Jesus and the beaches of the north and south coast.'),
(2,'kwale','Kwale',true,5,'Diani Beach, Shimba Hills and the reefs of Kisite-Mpunguti.'),
(3,'kilifi','Kilifi',true,7,'Malindi, Watamu and the Arabuko-Sokoke forest.'),
(4,'tana-river','Tana River',false,100,null),
(5,'lamu','Lamu',true,8,'A UNESCO-listed Swahili old town, dhows and quiet islands.'),
(6,'taita-taveta','Taita-Taveta',true,9,'Tsavo East and Tsavo West, home of red elephants.'),
(7,'garissa','Garissa',false,100,null),
(8,'wajir','Wajir',false,100,null),
(9,'mandera','Mandera',false,100,null),
(10,'marsabit','Marsabit',false,100,null),
(11,'isiolo','Isiolo',false,100,null),
(12,'meru','Meru',false,100,null),
(13,'tharaka-nithi','Tharaka-Nithi',false,100,null),
(14,'embu','Embu',false,100,null),
(15,'kitui','Kitui',false,100,null),
(16,'machakos','Machakos',false,100,null),
(17,'makueni','Makueni',false,100,null),
(18,'nyandarua','Nyandarua',false,100,null),
(19,'nyeri','Nyeri',false,100,null),
(20,'kirinyaga','Kirinyaga',false,100,null),
(21,'muranga','Murang''a',false,100,null),
(22,'kiambu','Kiambu',false,100,null),
(23,'turkana','Turkana',false,100,null),
(24,'west-pokot','West Pokot',false,100,null),
(25,'samburu','Samburu',true,10,'Samburu reserve and the special five of the north.'),
(26,'trans-nzoia','Trans Nzoia',false,100,null),
(27,'uasin-gishu','Uasin Gishu',false,100,null),
(28,'elgeyo-marakwet','Elgeyo-Marakwet',false,100,null),
(29,'nandi','Nandi',false,100,null),
(30,'baringo','Baringo',false,100,null),
(31,'laikipia','Laikipia',true,11,'Ol Pejeta, conservancies and views of Mount Kenya.'),
(32,'nakuru','Nakuru',true,6,'Lake Nakuru, Naivasha and Hell''s Gate.'),
(33,'narok','Narok',true,2,'The Maasai Mara and the Great Migration.'),
(34,'kajiado','Kajiado',true,3,'Amboseli''s elephants beneath Kilimanjaro.'),
(35,'kericho','Kericho',false,100,null),
(36,'bomet','Bomet',false,100,null),
(37,'kakamega','Kakamega',false,100,null),
(38,'vihiga','Vihiga',false,100,null),
(39,'bungoma','Bungoma',false,100,null),
(40,'busia','Busia',false,100,null),
(41,'siaya','Siaya',false,100,null),
(42,'kisumu','Kisumu',true,12,'Lake Victoria sunsets and western Kenya.'),
(43,'homa-bay','Homa Bay',false,100,null),
(44,'migori','Migori',false,100,null),
(45,'kisii','Kisii',false,100,null),
(46,'nyamira','Nyamira',false,100,null),
(47,'nairobi','Nairobi',true,1,'The capital, Nairobi National Park and the gateway to every safari.');

update public.counties set image_url = 'https://images.unsplash.com/photo-1745526220488-6d7b179ac084?auto=format&fit=crop&w=900&q=80' where slug = 'narok';
update public.counties set image_url = 'https://images.unsplash.com/photo-1791714703346-c06e7e5adb82?auto=format&fit=crop&w=900&q=80' where slug = 'kajiado';
update public.counties set image_url = 'https://images.unsplash.com/photo-1691161510065-298039a5b51b?auto=format&fit=crop&w=900&q=80' where slug = 'kwale';

-- More destinations
insert into public.locations (slug, name, county, kind, geom, sort) values
('lamu','Lamu','Lamu','destination',st_setsrid(st_makepoint(40.9020,-2.2717),4326)::geography,24),
('watamu','Watamu','Kilifi','destination',st_setsrid(st_makepoint(40.0240,-3.3540),4326)::geography,25),
('nanyuki','Nanyuki','Laikipia','town',st_setsrid(st_makepoint(37.0722,0.0167),4326)::geography,9),
('lake-nakuru','Lake Nakuru','Nakuru','destination',st_setsrid(st_makepoint(36.0833,-0.3667),4326)::geography,26),
('mount-kenya','Mount Kenya','Nyeri','destination',st_setsrid(st_makepoint(37.3084,-0.1521),4326)::geography,27),
('ol-pejeta','Ol Pejeta','Laikipia','destination',st_setsrid(st_makepoint(36.9600,0.0035),4326)::geography,28)
on conflict (slug) do nothing;

update public.locations l set county_id = c.id from public.counties c where c.name = l.county;
