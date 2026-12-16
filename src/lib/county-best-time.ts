/**
 * Best time to visit each county, from its own rain pattern.
 * Kenya broadly has long rains (March to May) and short rains (November to December); the coast's
 * heaviest rain is April to June, and the Lake Victoria region gets showers through much of the year.
 */
export const COUNTY_BEST_TIME: Record<string, string> = {
  // Safari heartland and southern Rift
  narok: "July to October for the wildebeest migration; January to February is dry and quieter",
  kajiado: "June to October and January to February; early mornings give the clearest Kilimanjaro views",
  nakuru: "June to October and January to March, when park roads are dry and flamingos gather on the lakes",
  baringo: "June to October and December to March; birdlife at Lakes Baringo and Bogoria is good all year",
  laikipia: "June to October and December to March, the dry seasons for game viewing in the conservancies",
  // Nairobi and the central highlands
  nairobi: "June to October and January to February; July and August are cool and dry",
  kiambu: "January to February and June to September, when tea farms and forest trails are driest",
  muranga: "January to February and July to September, the dry spells between the rains",
  nyeri: "January to February and July to October, the best weather for the Aberdares and Mount Kenya",
  kirinyaga: "January to February and August to September, the best months to climb Mount Kenya",
  embu: "January to February and July to October, the dry seasons on Mount Kenya’s eastern slopes",
  meru: "January to February and June to October, good for Meru National Park and Mount Kenya",
  "tharaka-nithi": "January to February and June to October, when roads and trails are driest",
  nyandarua: "December to February and June to September; nights are cold all year, so pack warm",
  // Eastern lowlands
  machakos: "June to October and January to February, the warm dry months",
  makueni: "June to October and January to February, the dry seasons for Chyulu Hills and Tsavo West",
  kitui: "June to October and January to February; it is hot and dry, and roads are best outside the rains",
  "taita-taveta": "June to October and January to February, the dry seasons in Tsavo when animals gather at water",
  // The coast
  mombasa: "December to March and July to October; April to June is the main rainy season",
  kwale: "December to March for calm seas and diving, and July to October; April to June is wettest",
  kilifi: "December to March and July to October for beaches and snorkelling; avoid April to June rains",
  lamu: "December to March for calm seas and dhow trips, and July to October; May and June are wettest",
  "tana-river": "June to October and January to February, when roads are passable and the river is lower",
  // North and north-east
  samburu: "June to October and December to March, when animals gather along the Ewaso Nyiro River",
  isiolo: "June to October and December to March, the dry seasons for Samburu, Buffalo Springs and Shaba",
  marsabit: "June to September and December to February; roads are hardest during the April and November rains",
  turkana: "June to September is a little cooler; it is very hot all year, so plan for early starts",
  wajir: "June to September is a little cooler; it is hot and dry most of the year",
  mandera: "June to September is a little cooler; check road and travel advice before you go",
  garissa: "June to September and December to February, the cooler dry months",
  // North Rift and highlands of the west
  "west-pokot": "December to March and July to September, the drier months for hiking and roads",
  "elgeyo-marakwet": "December to March and June to September for the Kerio Valley escarpment and running camps",
  "uasin-gishu": "December to February and June to August, the drier, cooler months in Eldoret",
  "trans-nzoia": "December to February and June to August, the best months for Mount Elgon",
  nandi: "December to February, the driest months; the tea hills are green and showery much of the year",
  kericho: "December to February, the driest months; afternoon rain is common through the rest of the year",
  bomet: "December to February and June to August, the drier months",
  // Western and Lake Victoria
  kakamega: "December to February and June to September for birding in Kakamega Forest",
  vihiga: "December to February and June to August, the drier months",
  bungoma: "December to February and June to August, the drier months for Mount Elgon",
  busia: "December to February and June to August, the drier months by the lake",
  kisumu: "December to February and June to September, the drier months on Lake Victoria",
  siaya: "December to February and June to September, the drier months by the lake",
  "homa-bay": "December to February and June to September for Ruma National Park and the islands",
  migori: "December to February and June to September, the drier months",
  kisii: "December to February and June to August; the hills get rain much of the year",
  nyamira: "December to February and June to August; the hills get rain much of the year",
};

export const DEFAULT_BEST_TIME = "Late June to October, and January to February (the dry seasons)";
