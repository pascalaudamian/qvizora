import type { AppLanguage, DifficultyLevel, TriviaQuestion } from '../types';
import { makeQuestion, pickDistractors } from './engine';

type AnimalRow = [
  id: string,
  en: string,
  ro: string,
  cls: 'mam' | 'bird' | 'rep' | 'amp' | 'fish' | 'ins' | 'ceph' | 'arac',
  diet: 'carn' | 'herb' | 'omni' | 'insec' | 'filt',
  habEn: string,
  habRo: string,
  regEn: string,
  regRo: string,
  traitEn: string,
  traitRo: string,
  diff: DifficultyLevel
];

const CLS_EN: Record<AnimalRow[3], string> = {
  mam: 'Mammal', bird: 'Bird', rep: 'Reptile', amp: 'Amphibian',
  fish: 'Fish', ins: 'Insect', ceph: 'Cephalopod', arac: 'Arachnid',
};
const CLS_RO: Record<AnimalRow[3], string> = {
  mam: 'Mamifer', bird: 'Pasăre', rep: 'Reptilă', amp: 'Amfibian',
  fish: 'Pește', ins: 'Insectă', ceph: 'Cefalopod', arac: 'Arahnidă',
};
const DIET_EN: Record<AnimalRow[4], string> = {
  carn: 'Carnivore', herb: 'Herbivore', omni: 'Omnivore', insec: 'Insectivore', filt: 'Filter feeder',
};
const DIET_RO: Record<AnimalRow[4], string> = {
  carn: 'Carnivor', herb: 'Ierbivor', omni: 'Omnivor', insec: 'Insectivor', filt: 'Filtrator',
};

// 100 diverse wildlife species (× 5 angles = 500)
const ANIMALS: AnimalRow[] = [
  ['cheet', 'Cheetah', 'Ghepard', 'mam', 'carn', 'Savanna', 'Savană', 'Africa', 'Africa', 'Fastest land mammal (~110 km/h)', 'Cel mai rapid mamifer terestru (~110 km/h)', 'easy'],
  ['bw', 'Blue Whale', 'Balena albastră', 'mam', 'filt', 'Open ocean', 'Ocean deschis', 'Global oceans', 'Oceanele lumii', 'Largest animal ever known to exist', 'Cel mai mare animal cunoscut vreodată', 'easy'],
  ['lion', 'Lion', 'Leu', 'mam', 'carn', 'Savanna', 'Savană', 'Africa & India', 'Africa și India', 'Social cat living in prides', 'Singura felină mare care trăiește în haite', 'easy'],
  ['tiger', 'Tiger', 'Tigru', 'mam', 'carn', 'Forest & jungle', 'Pădure și junglă', 'Asia', 'Asia', 'Largest wild cat species with stripes', 'Cea mai mare felină sălbatică', 'easy'],
  ['afr_el', 'African Bush Elephant', 'Elefant african', 'mam', 'herb', 'Savanna', 'Savană', 'Africa', 'Africa', 'Largest living land animal', 'Cel mai mare animal terestru actual', 'easy'],
  ['giraf', 'Giraffe', 'Girafă', 'mam', 'herb', 'Savanna', 'Savană', 'Africa', 'Africa', 'Tallest living terrestrial animal', 'Cel mai înalt animal terestru', 'easy'],
  ['hippo', 'Hippopotamus', 'Hipopotam', 'mam', 'herb', 'Rivers & lakes', 'Râuri și lacuri', 'Sub-Saharan Africa', 'Africa Subsahariană', 'Secretes natural reddish sunscreen sweat', 'Secretă o substanță roșiatică protectoare', 'easy'],
  ['polar', 'Polar Bear', 'Urs polar', 'mam', 'carn', 'Arctic sea ice', 'Ghețuri arctice', 'Arctic', 'Arctica', 'Black skin beneath translucent white fur', 'Piele neagră sub blană translucidă albă', 'easy'],
  ['brownb', 'Brown Bear', 'Urs brun', 'mam', 'omni', 'Mountain forest', 'Pădure montană', 'Europe, Asia & NA', 'Europa, Asia și AN', 'Iconic Carpathian apex predator', 'Prădător emblematic al Carpaților', 'easy'],
  ['wolf', 'Gray Wolf', 'Lup cenușiu', 'mam', 'carn', 'Forest & tundra', 'Pădure și tundră', 'Northern Hemisphere', 'Emisfera nordică', 'Pack hunter and ancestor of domestic dogs', 'Strămoșul câinelui domestic', 'easy'],
  ['lynx', 'Eurasian Lynx', 'Râs eurasiatic', 'mam', 'carn', 'Mountain forest', 'Pădure montană', 'Europe & Asia', 'Europa și Asia', 'Wild cat known for tufted ears', 'Felina sălbatică cu smocuri pe urechi', 'medium'],
  ['chamo', 'Chamois', 'Capră neagră', 'mam', 'herb', 'Alpine cliffs', 'Stânci alpine', 'European mountains', 'Munții Europei', 'Agile Carpathian mountain goat-antelope', 'Echilibristă emblematică a Carpaților', 'medium'],
  ['panda', 'Giant Panda', 'Panda uriaș', 'mam', 'herb', 'Bamboo forest', 'Pădure de bambus', 'China', 'China', 'Diet consists over 98% of bamboo', 'Hrana constă peste 98% din bambus', 'easy'],
  ['koala', 'Koala', 'Koala', 'mam', 'herb', 'Eucalyptus forest', 'Pădure de eucalipt', 'Australia', 'Australia', 'Sleeps up to 20 hours digesting eucalyptus', 'Doarme până la 20 ore digerând eucalipt', 'easy'],
  ['kanga', 'Red Kangaroo', 'Cangur roșu', 'mam', 'herb', 'Arid outback', 'Deșert arid', 'Australia', 'Australia', 'Largest living marsupial jumper', 'Cel mai mare marsupial din lume', 'easy'],
  ['platyp', 'Platypus', 'Ornitorinc', 'mam', 'carn', 'Freshwater rivers', 'Râuri de apă dulce', 'Australia', 'Australia', 'Egg-laying mammal with duck bill', 'Mamifer care depune ouă', 'easy'],
  ['sloth', 'Three-toed Sloth', 'Leneș cu trei degete', 'mam', 'herb', 'Rainforest canopy', 'Pădure tropicală', 'Central & South America', 'America Centrală și Sud', 'Slowest land mammal growing algae on fur', 'Cel mai lent mamifer terestru', 'easy'],
  ['jaguar', 'Jaguar', 'Jaguar', 'mam', 'carn', 'Rainforest', 'Pădure tropicală', 'Americas', 'Americi', 'Strongest bite force relative to size among big cats', 'Cea mai puternică mușcătură între feline', 'medium'],
  ['snowl', 'Snow Leopard', 'Leopardul zăpezilor', 'mam', 'carn', 'High mountains', 'Munți înalți', 'Central Asia', 'Asia Centrală', 'Ghost of the Himalayas with thick tail', 'Fantoma munților Himalaya', 'medium'],
  ['orang', 'Orangutan', 'Urangutan', 'mam', 'omni', 'Rainforest canopy', 'Pădure tropicală', 'Borneo & Sumatra', 'Borneo și Sumatra', 'Largest primarily arboreal great ape', 'Cea mai mare primată arboricolă', 'medium'],
  ['goril', 'Mountain Gorilla', 'Gorila de munte', 'mam', 'herb', 'Cloud forest', 'Pădure de munte', 'Central Africa', 'Africa Centrală', 'Largest living primate species', 'Cea mai mare primată existentă', 'easy'],
  ['chimp', 'Chimpanzee', 'Cimpanzeu', 'mam', 'omni', 'Forest & savanna', 'Pădure și savană', 'Central/West Africa', 'Africa Centrală', 'Shares ~98.8% DNA similarity with humans', 'Cea mai apropiată rudă genetică a omului', 'easy'],
  ['narwh', 'Narwhal', 'Narval', 'mam', 'carn', 'Arctic waters', 'Ape arctice', 'Arctic Ocean', 'Oceanul Arctic', 'Male sports a spiral sensory tusk', 'Faimos pentru colțul lung în spirală', 'medium'],
  ['orca', 'Orca (Killer Whale)', 'Orca', 'mam', 'carn', 'Open ocean', 'Ocean deschis', 'Global oceans', 'Oceanele lumii', 'Largest member of the dolphin family', 'Cel mai mare membru al familiei delfinilor', 'easy'],
  ['bison', 'European Bison (Wisent)', 'Zimbru', 'mam', 'herb', 'Forests & meadows', 'Păduri și poieni', 'Europe (incl. Romania)', 'Europa (inclusiv România)', 'Heaviest surviving land animal in Europe', 'Cel mai greu animal terestru din Europa', 'medium'],
  ['beav', 'Eurasian Beaver', 'Castor eurasiatic', 'mam', 'herb', 'Rivers & wetlands', 'Râuri și zone umede', 'Europe & Asia', 'Europa și Asia', 'Builds dams transforming stream ecosystems', 'Construiește baraje pe râuri', 'easy'],
  ['bat', 'Flying Fox (Fruit Bat)', 'Liliac frugivor', 'mam', 'herb', 'Tropical forest', 'Pădure tropicală', 'Asia & Oceania', 'Asia și Oceania', 'Largest true flying mammal wingspan', 'Mamifer capabil de zbor susținut', 'medium'],
  ['pango', 'Pangolin', 'Pangolin', 'mam', 'insec', 'Forest & savanna', 'Pădure și savană', 'Asia & Africa', 'Asia și Africa', 'Only mammal fully armored in keratin scales', 'Singurul mamifer acoperit cu solzi de keratină', 'hard'],
  ['axol', 'Axolotl', 'Axolotl', 'amp', 'carn', 'Highland lakes', 'Lacuri alpine', 'Mexico', 'Mexic', 'Regenerates entire limbs, heart, and spinal cord', 'Își regenerează membre și organe întregi', 'medium'],
  ['frod', 'Poison Dart Frog', 'Broască săgeată otrăvitoare', 'amp', 'insec', 'Rainforest', 'Pădure tropicală', 'Central & South America', 'America Centrală și Sud', 'Bright aposematic skin warns predators', 'Piele viu colorată avertizând prădătorii', 'medium'],
  ['salam', 'Fire Salamander', 'Salamandra comună', 'amp', 'insec', 'Damp woodland', 'Pădure umedă', 'Europe', 'Europa', 'Black-and-yellow warning pattern amphibian', 'Amfibian negru cu pete galbene vii', 'medium'],
  ['pereg', 'Peregrine Falcon', 'Șoim călător', 'bird', 'carn', 'Cliffs & cities', 'Stânci și orașe', 'Worldwide', 'Global', 'Fastest animal in a dive (>320 km/h)', 'Cel mai rapid animal în picaj (>320 km/h)', 'easy'],
  ['ostri', 'Ostrich', 'Struț', 'bird', 'omni', 'Savanna', 'Savană', 'Africa', 'Africa', 'Largest living bird and fastest runner on 2 legs', 'Cea mai mare pasăre actuală', 'easy'],
  ['humm', 'Bee Hummingbird', 'Pasărea colibri albină', 'bird', 'omni', 'Forests & gardens', 'Păduri și grădini', 'Cuba', 'Cuba', 'Smallest bird on Earth (under 2 grams)', 'Cea mai mică pasăre din lume', 'easy'],
  ['alba', 'Wandering Albatross', 'Albatros călător', 'bird', 'carn', 'Southern ocean', 'Oceanul Austral', 'Antarctic waters', 'Ape antarctice', 'Longest wingspan of any living bird (~3.5 m)', 'Cea mai mare anvergură a aripilor (~3,5 m)', 'medium'],
  ['epeng', 'Emperor Penguin', 'Pinguin imperial', 'bird', 'carn', 'Antarctic ice', 'Ghețuri antarctice', 'Antarctica', 'Antarctica', 'Tallest penguin breeding through polar winter', 'Cel mai mare pinguin din lume', 'easy'],
  ['pelic', 'Great White Pelican', 'Pelican comun', 'bird', 'carn', 'Deltas & wetlands', 'Delte și mlaștini', 'Danube Delta / Africa', 'Delta Dunării / Africa', 'Iconic pouch-beaked waterbird of Danube Delta', 'Pasăre emblematică a Deltei Dunării', 'easy'],
  ['flami', 'Greater Flamingo', 'Flamingo roz', 'bird', 'filt', 'Alkaline lagoons', 'Lagune sărate', 'Africa, Asia & Europe', 'Africa, Asia și Europa', 'Gets pink hue from carotenoid-rich algae/shrimp', 'Culoarea roz provine din pigmentul hranei', 'easy'],
  ['owlb', 'Barn Owl', 'Strigă', 'bird', 'carn', 'Farmland & barns', 'Câmpii și sate', 'Worldwide', 'Global', 'Heart-shaped facial disc funnels sound silently', 'Disc facial în formă de inimă pentru auz fin', 'medium'],
  ['touc', 'Toco Toucan', 'Tucan toco', 'bird', 'omni', 'Tropical forest', 'Pădure tropicală', 'South America', 'America de Sud', 'Oversized hollow colorful beak regulates heat', 'Cioc uriaș ușor folosit și la termoreglare', 'easy'],
  ['peac', 'Indian Peafowl', 'Păun indian', 'bird', 'omni', 'Forest & scrub', 'Pădure', 'South Asia', 'Asia de Sud', 'Males display iridescent eyed tail feathers', 'Masculul etalează coada cu oceli irizați', 'easy'],
  ['kakap', 'Kakapo', 'Kakapo', 'bird', 'herb', 'Island forest', 'Pădure insulară', 'New Zealand', 'Noua Zeelandă', 'Only flightless nocturnal parrot', 'Singurul papagal nocturn care nu zboară', 'hard'],
  ['harpy', 'Harpy Eagle', 'Acvila harpie', 'bird', 'carn', 'Rainforest', 'Pădure tropicală', 'Central & South America', 'America Centrală și Sud', 'Massive talons rivaling grizzly bear claws', 'Gheare uriașe printre cele mai mari la păsări', 'hard'],
  ['komod', 'Komodo Dragon', 'Dragonul de Komodo', 'rep', 'carn', 'Savanna & forest', 'Savană și pădure', 'Indonesia', 'Indonezia', 'Largest living lizard species on Earth', 'Cea mai mare șopârlă existentă', 'easy'],
  ['nilec', 'Nile Crocodile', 'Crocodilul de Nil', 'rep', 'carn', 'Rivers & lakes', 'Râuri și lacuri', 'Africa', 'Africa', 'Apex ambush reptile with immense bite pressure', 'Reptilă cu mușcătură extrem de puternică', 'easy'],
  ['green', 'Green Sea Turtle', 'Broască țestoasă verde', 'rep', 'herb', 'Coastal seas', 'Mări tropicale', 'Tropical oceans', 'Oceane tropicale', 'Navigates thousands of km to nesting beach', 'Migrează mii de km spre plaja natală', 'medium'],
  ['chame', 'Veiled Chameleon', 'Cameleon cu cască', 'rep', 'insec', 'Scrub & trees', 'Arbori', 'Arabian Peninsula', 'Peninsula Arabică', 'Changes color and moves eyes independently', 'Își mișcă ochii independent și schimbă culoarea', 'easy'],
  ['cobra', 'King Cobra', 'Cobra regală', 'rep', 'carn', 'Jungle & bamboo', 'Junglă', 'South/SE Asia', 'Asia de Sud și SE', 'Longest venomous snake in the world', 'Cel mai lung șarpe veninos din lume', 'easy'],
  ['anac', 'Green Anaconda', 'Anaconda verde', 'rep', 'carn', 'Swamps & rivers', 'Mlaștini și râuri', 'Amazon Basin', 'Bazinul Amazonului', 'Heaviest snake species on Earth', 'Cel mai greu șarpe de pe Pământ', 'easy'],
  ['gecko', 'Tokay Gecko', 'Gecko tokay', 'rep', 'insec', 'Trees & walls', 'Arbori și pereți', 'Southeast Asia', 'Asia de Sud-Est', 'Clings to glass using microscopic setae pads', 'Aderă la sticlă prin peri microscopici', 'hard'],
  ['tuata', 'Tuatara', 'Tuatara', 'rep', 'carn', 'Coastal islands', 'Insule', 'New Zealand', 'Noua Zeelandă', 'Living fossil reptile possessing a parietal eye', 'Reptilă fosilă vie cu al treilea ochi', 'expert'],
  ['wshar', 'Whale Shark', 'Rechinul-balenă', 'fish', 'filt', 'Warm oceans', 'Oceane calde', 'Tropical seas', 'Mări tropicale', 'Largest known living fish species', 'Cel mai mare pește existent', 'easy'],
  ['gwsh', 'Great White Shark', 'Marele rechin alb', 'fish', 'carn', 'Coastal oceans', 'Oceane temperate', 'Global coastal', 'Coastele globale', 'Detects weak electric fields via ampullae of Lorenzini', 'Detectează câmpuri electrice slabe', 'easy'],
  ['clown', 'Clownfish', 'Pește clovn', 'fish', 'omni', 'Coral reefs', 'Recife de corali', 'Indo-Pacific', 'Indo-Pacific', 'Symbiotic partner immune to sea anemone stings', 'Trăiește în simbioză cu anemonele marine', 'easy'],
  ['belug', 'Beluga Sturgeon', 'Morun (Sturion)', 'fish', 'carn', 'Black Sea & Danube', 'Marea Neagră și Dunăre', 'Black & Caspian Seas', 'Marea Neagră și Caspică', 'Largest freshwater-spawning fish of the Danube', 'Cel mai mare sturion al Dunării', 'medium'],
  ['sailf', 'Indo-Pacific Sailfish', 'Peștele velier', 'fish', 'carn', 'Open ocean', 'Ocean deschis', 'Indo-Pacific', 'Indo-Pacific', 'Fastest swimming fish with towering dorsal fin', 'Unul dintre cei mai rapizi pești marini', 'medium'],
  ['manta', 'Giant Oceanic Manta Ray', 'Diavol de mare gigant', 'fish', 'filt', 'Open ocean', 'Ocean deschis', 'Tropical oceans', 'Oceane tropicale', 'Largest brain-to-body ratio of all fish', 'Cel mai mare raport creier/corp la pești', 'hard'],
  ['seah', 'Pygmy Seahorse', 'Căluț de mare', 'fish', 'carn', 'Coral reefs', 'Recife de corali', 'Indo-Pacific', 'Indo-Pacific', 'Male carries fertilized eggs in brood pouch', 'Masculul poartă ouăle fecundate', 'easy'],
  ['piran', 'Red-bellied Piranha', 'Piranha', 'fish', 'omni', 'Freshwater rivers', 'Râuri', 'South America', 'America de Sud', 'Razor-toothed Amazon river shoaling fish', 'Pește amazonian cu dinți triunghiulari tăioși', 'easy'],
  ['coela', 'Coelacanth', 'Celacant', 'fish', 'carn', 'Deep reef caves', 'Peșteri marine adânci', 'Indian Ocean', 'Oceanul Indian', 'Lobe-finned living fossil rediscovered in 1938', 'Fosilă vie redescoperită în 1938', 'expert'],
  ['octop', 'Common Octopus', 'Caracatiță comună', 'ceph', 'carn', 'Rocky seabeds', 'Funduri stâncoase', 'Global seas', 'Mări globale', 'Has three hearts and blue copper-based blood', 'Are trei inimi și sânge albastru', 'easy'],
  ['gsqui', 'Giant Squid', 'Calmar uriaș', 'ceph', 'carn', 'Deep ocean', 'Adâncurile oceanului', 'Global oceans', 'Oceanele lumii', 'Possesses the largest eyes in the animal kingdom', 'Are cei mai mari ochi din regnul animal', 'medium'],
  ['cuttl', 'Common Cuttlefish', 'Sepie comună', 'ceph', 'carn', 'Coastal waters', 'Ape de coastă', 'Atlantic & Mediterranean', 'Atlantic și Mediterană', 'W-shaped pupils and rapid camouflage skin', 'Pupilă în formă de W și camuflaj rapid', 'hard'],
  ['nauti', 'Chambered Nautilus', 'Nautilus', 'ceph', 'carn', 'Deep slopes', 'Pante marine adânci', 'Indo-Pacific', 'Indo-Pacific', 'Logarithmic spiral gas-filled shell buoyancy', 'Cochilie spiralată împărțită în camere', 'hard'],
  ['honey', 'Honey Bee', 'Albina meliferă', 'ins', 'herb', 'Meadows & hives', 'Pajiști și stupi', 'Worldwide', 'Global', 'Communicates flower locations via waggle dance', 'Comunică locația florilor prin dans', 'easy'],
  ['monar', 'Monarch Butterfly', 'Fluturele monarh', 'ins', 'herb', 'Fields & forests', 'Câmpii și păduri', 'North America', 'America de Nord', 'Completes 4,000 km multi-generation migration', 'Migrează până la 4.000 km', 'easy'],
  ['mant', 'Praying Mantis', 'Călugărița', 'ins', 'carn', 'Shrubs & gardens', 'Tufișuri și grădini', 'Global temperate/tropical', 'Global', 'Rotates triangular head up to 180 degrees', 'Își rotește capul până la 180 de grade', 'easy'],
  ['drago', 'Dragonfly', 'Libelulă', 'ins', 'carn', 'Wetlands & ponds', 'Zone umede', 'Worldwide', 'Global', 'Hunts with ~95% success and hovers backward', 'Unul dintre cei mai eficienți prădători', 'medium'],
  ['dung', 'Scarab Dung Beetle', 'Gândacul de bălegar', 'ins', 'omni', 'Savanna & plains', 'Savană și câmpii', 'Africa / Worldwide', 'Africa / Global', 'Navigates using the Milky Way starlight', 'Se orientează după Calea Lactee', 'hard'],
  ['firef', 'Firefly', 'Licurici', 'ins', 'insec', 'Meadows & woods', 'Poieni și păduri', 'Temperate/tropical', 'Global', 'Produces cold light via bioluminescence', 'Produce lumină rece prin bioluminescență', 'easy'],
  ['blackw', 'Black Widow', 'Văduva neagră', 'arac', 'carn', 'Dry sheltered spots', 'Locuri uscate', 'Americas', 'Americi', 'Venomous spider marked by red hourglass', 'Păianjen cu clepsidră roșie pe abdomen', 'easy'],
  ['scorp', 'Emperor Scorpion', 'Scorpion imperial', 'arac', 'carn', 'Forest floor', 'Solul pădurii', 'West Africa', 'Africa de Vest', 'Glows blue-green under ultraviolet light', 'Strălucește albastru-verde la lumină UV', 'medium'],
  ['taran', 'Goliath Birdeater', 'Tarantula Goliath', 'arac', 'carn', 'Rainforest burrows', 'Vizuini tropicale', 'South America', 'America de Sud', 'Largest spider by body mass (~175 g)', 'Cel mai mare păianjen după masă corporală', 'medium'],
  ['redfx', 'Red Fox', 'Vulpe roșie', 'mam', 'omni', 'Forests & cities', 'Păduri și orașe', 'Northern Hemisphere', 'Emisfera nordică', 'Most widely distributed wild carnivore', 'Cel mai răspândit carnivor sălbatic', 'easy'],
  ['plat2', 'Meerkat', 'Suricată', 'mam', 'insec', 'Arid desert', 'Deșert arid', 'Southern Africa', 'Africa Australă', 'Posts sentry lookouts guarding burrows', 'Stă de pază în picioare pentru grup', 'easy'],
  ['lynx', 'Eurasian Lynx', 'Râs eurasiatic', 'mam', 'carn', 'Mountain forests', 'Păduri montane', 'Carpathians & Eurasia', 'Carpați și Eurasia', 'Tufted ears and largest European wild cat', 'Urechi cu smocuri, cel mai mare felin european', 'medium'],
  ['chamo', 'Carpathian Chamois', 'Capra neagră', 'mam', 'herb', 'Alpine cliffs', 'Stâncării alpine', 'Carpathians & Alps', 'Carpați și Alpi', 'Hooked horns and sure-footed cliff climber', 'Coarne cârligate și echilibru uimitor pe stânci', 'easy'],
  ['bison', 'European Bison', 'Zimbru', 'mam', 'herb', 'Temperate forest', 'Păduri temperate', 'Romania & Poland', 'România și Polonia', 'Heaviest native land mammal in Europe', 'Cel mai greu mamifer terestru european', 'easy'],
  ['beav', 'Eurasian Beaver', 'Castor european', 'mam', 'herb', 'Rivers & wetlands', 'Râuri și zone umede', 'Europe & Asia', 'Europa și Asia', 'Engineers dams reshaping freshwater wetlands', 'Construiește baraje ce remodelează râurile', 'easy'],
  ['otter', 'Sea Otter', 'Vidră de mare', 'mam', 'carn', 'Kelp forests', 'Păduri de alge', 'North Pacific', 'Pacificul de Nord', 'Uses rocks as tools and holds paws asleep', 'Folosește pietre ca unelte pentru scoici', 'easy'],
  ['walru', 'Walrus', 'Morsă', 'mam', 'carn', 'Arctic ice floes', 'Ghețuri arctice', 'Arctic Ocean', 'Oceanul Arctic', 'Long ivory tusks help haul onto ice', 'Colții lungi de fildeș o ajută să urce pe gheață', 'easy'],
  ['narwh', 'Narwhal', 'Narval', 'mam', 'carn', 'Arctic waters', 'Ape arctice', 'Arctic Ocean', 'Oceanul Arctic', 'Spiral tusk up to 3 m is a sensory tooth', 'Dintele spiralat are milioane de terminații nervoase', 'medium'],
  ['beluw', 'Beluga Whale', 'Balenă beluga', 'mam', 'carn', 'Arctic & sub-Arctic', 'Ape arctice', 'Northern seas', 'Mările nordice', 'White vocal whale nicknamed canary of the sea', 'Supranumită canarul mării pentru vocalizări', 'medium'],
  ['manat', 'West Indian Manatee', 'Lamantin', 'mam', 'herb', 'Warm coastal bays', 'Lagune calde', 'Caribbean & Florida', 'Caraibe și Florida', 'Gentle grazing sea cow related to elephants', 'Mamifer marin pașnic înrudit cu elefantul', 'medium'],
  ['tapir', 'Malayan Tapir', 'Tapir malaiez', 'mam', 'herb', 'Rainforest', 'Pădure tropicală', 'Southeast Asia', 'Asia de Sud-Est', 'Short flexible trunk and black-and-white coat', 'Rât flexibil și blană bicoloră alb-negru', 'hard'],
  ['okapi', 'Okapi', 'Okapi', 'mam', 'herb', 'Dense rainforest', 'Pădure ecuatorială', 'DR Congo', 'RD Congo', 'Zebra-striped legs yet closest relative is giraffe', 'Ruda cea mai apropiată a girafei', 'medium'],
  ['capyb', 'Capybara', 'Capibara', 'mam', 'herb', 'Riverbanks & marshes', 'Maluri de râuri', 'South America', 'America de Sud', 'Largest living rodent species on Earth', 'Cel mai mare rozător de pe Pământ', 'easy'],
  ['sloth', 'Three-toed Sloth', 'Leneș tridactil', 'mam', 'herb', 'Tropical canopy', 'Coronament tropical', 'Central & South America', 'America Centrală și Sud', 'Slowest mammal; algae tint its fur green', 'Cel mai lent mamifer; algele îi colorează blana', 'easy'],
  ['armad', 'Nine-banded Armadillo', 'Armadillo', 'mam', 'insec', 'Grassland & forest', 'Pajiști și păduri', 'Americas', 'Americi', 'Bony carapace plates; bears identical quadruplets', 'Carapace osoasă protectoare', 'easy'],
  ['pang', 'Ground Pangolin', 'Pangolin', 'mam', 'insec', 'Savanna & forest', 'Savană și pădure', 'Africa & Asia', 'Africa și Asia', 'Only mammal fully armored in keratin scales', 'Singurul mamifer acoperit complet cu solzi', 'medium'],
  ['wolve', 'Wolverine', 'Jder polar (Wolverine)', 'mam', 'carn', 'Boreal taiga', 'Taiga boreală', 'North America & Eurasia', 'Emisfera nordică', 'Stocky mustelid known for fearless strength', 'Mustelid robust celebru pentru forță și curaj', 'hard'],
  ['badgr', 'Honey Badger', 'Bursucul mierii', 'mam', 'omni', 'Savanna & desert', 'Savană și deșert', 'Africa & Middle East', 'Africa și Asia', 'Loose tough skin resists stings and venom', 'Piele groasă și rezistentă la venin', 'easy'],
  ['hyena', 'Spotted Hyena', 'Hienă pătată', 'mam', 'carn', 'Savanna', 'Savană', 'Sub-Saharan Africa', 'Africa Subsahariană', 'Bone-crushing jaws and matriarchal clans', 'Fălci puternice și clanuri matriarhale', 'easy'],
  ['fenn', 'Fennec Fox', 'Vulpea fenec', 'mam', 'omni', 'Sand desert', 'Deșert nisipos', 'Sahara', 'Sahara', 'Enormous ears radiate heat in desert climate', 'Urechi enorme pentru răcorire în deșert', 'easy'],
  ['jagur', 'Jaguar', 'Jaguar', 'mam', 'carn', 'Rainforest & wetlands', 'Pădure tropicală', 'Americas', 'Americi', 'Strongest relative bite force of all big cats', 'Cea mai puternică mușcătură dintre felinele mari', 'easy'],
  ['couga', 'Cougar (Puma)', 'Puma', 'mam', 'carn', 'Mountains & plains', 'Munți și câmpii', 'Americas', 'Americi', 'Largest cat that purrs rather than roars', 'Cea mai mare felină care toarce', 'medium'],
  ['carac', 'Caracal', 'Caracal', 'mam', 'carn', 'Savanna & scrub', 'Savană și tufișuri', 'Africa & SW Asia', 'Africa și Asia de SV', 'Leaps 3 m into air to catch flying birds', 'Sare până la 3 m pentru a prinde păsări', 'hard'],
  ['dingo', 'Dingo', 'Câinele dingo', 'mam', 'carn', 'Outback & scrub', 'Outback și savană', 'Australia', 'Australia', 'Ancient wild canid shaping Australian ecosystems', 'Canid sălbatic emblematic pentru Australia', 'easy'],
  ['tasmd', 'Tasmanian Devil', 'Diavolul tasmanian', 'mam', 'carn', 'Eucalyptus forest', 'Păduri de eucalipt', 'Tasmania', 'Tasmania', 'Largest carnivorous marsupial alive today', 'Cel mai mare marsupial carnivor existent', 'easy'],
  ['quokk', 'Quokka', 'Quokka', 'mam', 'herb', 'Island scrub', 'Tufișuri insulare', 'Western Australia', 'Australia de Vest', 'Smiling small wallaby native to Rottnest Island', 'Mic marsupial faimos pentru expresia zâmbitoare', 'easy'],
  ['womba', 'Common Wombat', 'Wombat', 'mam', 'herb', 'Forest burrows', 'Vizuini forestiere', 'Australia', 'Australia', 'Produces distinctively cube-shaped droppings', 'Singurul animal cu excremente cubice', 'medium'],
  ['echid', 'Short-beaked Echidna', 'Echidnă', 'mam', 'insec', 'Scrub & forest', 'Păduri și câmpii', 'Australia & New Guinea', 'Australia', 'Egg-laying monotreme covered in spines', 'Monotrem cu țepi care depune ouă', 'medium'],
  ['pelic', 'Great White Pelican', 'Pelicanul comun', 'bird', 'carn', 'Deltas & lakes', 'Delte și lacuri', 'Danube Delta & Africa', 'Delta Dunării și Africa', 'Iconic Danube Delta bird with giant throat pouch', 'Simbol al Deltei Dunării cu sac gular uriaș', 'easy'],
  ['stork', 'White Stork', 'Barza albă', 'bird', 'carn', 'Wetlands & rooftops', 'Zone umede și sate', 'Europe & Africa', 'Europa și Africa', 'Builds huge reused nests and migrates to Africa', 'Construiește cuiburi uriașe și migrează anual', 'easy'],
  ['eagle', 'Golden Eagle', 'Acvila de munte', 'bird', 'carn', 'Mountain peaks', 'Creste montane', 'Northern Hemisphere', 'Emisfera nordică', 'Dives over 240 km/h hunting alpine prey', 'Atinge peste 240 km/h în picaj', 'easy'],
  ['condo', 'Andean Condor', 'Condor andin', 'bird', 'carn', 'High mountains', 'Munți înalți', 'Andes Mountains', 'Anzii Cordilieri', 'Among largest flying birds by wingspan (3.3 m)', 'Printre cele mai mari păsări zburătoare (3,3 m)', 'medium'],
  ['albat', 'Wandering Albatross', 'Albatros călător', 'bird', 'carn', 'Open ocean', 'Ocean deschis', 'Southern Ocean', 'Oceanul Antarctic', 'Widest wingspan of any living bird (3.5 m)', 'Cea mai mare anvergură la păsări (3,5 m)', 'medium'],
  ['pere', 'Peregrine Falcon', 'Șoimul călător', 'bird', 'carn', 'Cliffs & skyscrapers', 'Stânci și orașe', 'Worldwide', 'Global', 'Fastest animal on Earth in hunting stoop (389 km/h)', 'Cel mai rapid animal de pe Pământ (389 km/h)', 'easy'],
  ['flami', 'Greater Flamingo', 'Flamingo', 'bird', 'filt', 'Saline lagoons', 'Lagune saline', 'Africa, Med & Asia', 'Africa și Mediterana', 'Pink feathers come from carotenoid pigments in diet', 'Culoarea roz provine din pigmenții hranei', 'easy'],
  ['kiwib', 'Brown Kiwi', 'Kiwi', 'bird', 'insec', 'Temperate forest', 'Păduri umede', 'New Zealand', 'Noua Zeelandă', 'Flightless nocturnal bird with nostrils at beak tip', 'Pasăre nocturnă cu nări în vârful ciocului', 'easy'],
  ['emub', 'Emu', 'Emu', 'bird', 'omni', 'Open plains', 'Câmpii deschise', 'Australia', 'Australia', 'Second-tallest living bird after ostrich', 'A doua cea mai înaltă pasăre după struț', 'easy'],
  ['cassw', 'Southern Cassowary', 'Cazuar', 'bird', 'herb', 'Rainforest', 'Pădure tropicală', 'New Guinea & Australia', 'Noua Guinee și Australia', 'Helmeted flightless bird with dagger-like claw', 'Pasăre cu cască și gheară ascuțită', 'hard'],
  ['humm', 'Ruby-throated Hummingbird', 'Pasăre colibri', 'bird', 'herb', 'Gardens & woods', 'Grădini și păduri', 'Americas', 'Americi', 'Only bird family able to hover and fly backward', 'Singura pasăre capabilă să zboare înapoi', 'easy'],
  ['owl', 'Snowy Owl', 'Bufnița polară', 'bird', 'carn', 'Arctic tundra', 'Tundra arctică', 'Arctic', 'Arctica', 'Pure white camouflage hunting silently in daylight', 'Bufniță albă adaptată vânătorii diurne', 'easy'],
  ['puff', 'Atlantic Puffin', 'Puffin (Papagal de mare)', 'bird', 'carn', 'Sea cliffs', 'Faleze marine', 'North Atlantic', 'Atlanticul de Nord', 'Colorful beak earned nickname sea parrot', 'Ciocul colorat i-a adus porecla papagal de mare', 'easy'],
  ['allig', 'American Alligator', 'Aligator american', 'rep', 'carn', 'Swamps & bayous', 'Mlaștini și râuri', 'SE United States', 'SE SUA', 'Broader U-shaped snout distinguishing it from crocs', 'Botul lat în formă de U îl deosebește de crocodil', 'easy'],
  ['ghari', 'Gharial', 'Gavial', 'rep', 'carn', 'River sandbanks', 'Maluri de râuri', 'India & Nepal', 'India și Nepal', 'Long thin snout specialized for catching fish', 'Bot foarte îngust adaptat pentru prins pești', 'hard'],
  ['galap', 'Galápagos Tortoise', 'Țestoasa de Galápagos', 'rep', 'herb', 'Volcanic islands', 'Insule vulcanice', 'Ecuador (Galápagos)', 'Ecuador (Galápagos)', 'Longest-lived vertebrate often exceeding 100 years', 'Trăiește frecvent peste 100 de ani', 'easy'],
  ['viper', 'Horned Viper', 'Vipera cu corn', 'rep', 'carn', 'Rocky slopes', 'Pante stâncoase', 'Balkans & SW Romania', 'Balcani și SV României', 'Venomous European viper with distinct nose horn', 'Viperă veninoasă celebră din Banat și Mehedinți', 'medium'],
  ['mamba', 'Black Mamba', 'Mamba neagră', 'rep', 'carn', 'Savanna & rocky hills', 'Savană și dealuri', 'Sub-Saharan Africa', 'Africa Subsahariană', 'Fastest terrestrial snake with ink-black mouth', 'Cel mai rapid șarpe terestru, interiorul gurii negru', 'medium'],
  ['axol', 'Axolotl', 'Axolotl', 'amp', 'carn', 'Freshwater canals', 'Canale cu apă dulce', 'Lake Xochimilco, Mexico', 'Mexic (Xochimilco)', 'Retains gills and regenerates entire limbs', 'Își regenerează membrele, inima și măduva', 'easy'],
  ['salam', 'Fire Salamander', 'Salamandra pătată', 'amp', 'insec', 'Damp broadleaf woods', 'Păduri umede de foioase', 'Europe (incl. Carpathians)', 'Europa și Carpați', 'Black-and-yellow skin warns of mild skin toxins', 'Coloritul galben-negru avertizează prădătorii', 'easy'],
  ['dfrog', 'Golden Poison Frog', 'Broasca veninoasă aurie', 'amp', 'insec', 'Rainforest floor', 'Pădure tropicală', 'Colombia', 'Columbia', 'Among the most toxic vertebrates on the planet', 'Printre cele mai toxice vertebrate cunoscute', 'medium'],
  ['hmerk', 'Hammerhead Shark', 'Rechinul-ciocan', 'fish', 'carn', 'Coastal & warm seas', 'Mări tropicale', 'Tropical oceans', 'Oceane tropicale', 'Wide cephalofoil grants 360-degree vision', 'Capul în formă de T oferă vedere la 360°', 'easy'],
  ['sunf', 'Ocean Sunfish (Mola mola)', 'Peștele-lună (Mola mola)', 'fish', 'carn', 'Open temperate ocean', 'Ocean temperat', 'Global oceans', 'Oceanele globale', 'Heaviest known bony fish weighing up to 2,300 kg', 'Cel mai greu pește osos din lume', 'hard'],
  ['axol2', 'Electric Eel', 'Țiparul electric', 'fish', 'carn', 'Murky rivers', 'Râuri tulburi', 'Amazon & Orinoco', 'Amazon și Orinoco', 'Generates shocks exceeding 600 volts to stun prey', 'Generează descărcări de peste 600 de volți', 'easy'],
  ['sword', 'Swordfish', 'Peștele-spadă', 'fish', 'carn', 'Open oceans', 'Oceane deschise', 'Global temperate/tropical', 'Global', 'Flattened bill slashes schools of fish at high speed', 'Spada osoasă taie bancurile de pești', 'easy'],
  ['bluew', 'Blue Whale', 'Balena albastră', 'mam', 'filt', 'Open oceans', 'Oceanele globului', 'Worldwide', 'Global', 'Largest animal ever known to have lived on Earth', 'Cel mai mare animal cunoscut vreodată', 'easy'],
  ['humpb', 'Humpback Whale', 'Balena cu cocoașă', 'mam', 'filt', 'Polar & tropical seas', 'Oceane globale', 'Worldwide', 'Global', 'Famous for complex haunting songs and breaches', 'Celebră pentru cântecele subacvatice complexe', 'easy'],
  ['orca', 'Orca (Killer Whale)', 'Orca (Balena ucigașă)', 'mam', 'carn', 'All oceans', 'Toate oceanele', 'Worldwide', 'Global', 'Apex dolphin hunting in coordinated family pods', 'Cel mai mare delfin, vânează în grupuri familiale', 'easy'],
  ['polar', 'Polar Bear', 'Ursul polar', 'mam', 'carn', 'Arctic sea ice', 'Ghețuri arctice', 'Arctic Circle', 'Cercul Polar Arctic', 'Black skin beneath translucent heat-trapping fur', 'Piele neagră sub blana transparentă termoizolantă', 'easy'],
  ['brown', 'Carpathian Brown Bear', 'Ursul brun carpatic', 'mam', 'omni', 'Dense mountain woods', 'Păduri montane', 'Carpathian Mountains', 'Munții Carpați', 'Europe’s largest stronghold of wild brown bears', 'Cel mai numeros efectiv european de urs brun', 'easy'],
  ['snowl', 'Snow Leopard', 'Leopardul zăpezilor', 'mam', 'carn', 'High alpine peaks', 'Munți înalți', 'Central Asia / Himalayas', 'Asia Centrală', 'Thick long tail balances leaps across icy cliffs', 'Coada lungă îl echilibrează pe stânci înghețate', 'easy'],
  ['cheet', 'Cheetah', 'Ghepard', 'mam', 'carn', 'Open savanna', 'Savană deschisă', 'Africa', 'Africa', 'Fastest land mammal reaching ~110 km/h bursts', 'Cel mai rapid mamifer terestru (~110 km/h)', 'easy'],
  ['orang', 'Sumatran Orangutan', 'Urangutan de Sumatra', 'mam', 'herb', 'Tropical canopy', 'Coronament tropical', 'Indonesia (Sumatra)', 'Indonezia (Sumatra)', 'Largest tree-dwelling ape building nightly nests', 'Cea mai mare primată arboricolă', 'easy'],
  ['chimp', 'Chimpanzee', 'Cimpanzeu', 'mam', 'omni', 'Forest & savanna', 'Pădure și savană', 'Central & West Africa', 'Africa Centrală și Vest', 'Shares ~98.8% DNA similarity with humans', 'Împarte ~98,8% din ADN cu omul', 'easy'],
  ['hippo', 'Common Hippopotamus', 'Hipopotam', 'mam', 'herb', 'Rivers & lakes', 'Râuri și lacuri', 'Sub-Saharan Africa', 'Africa Subsahariană', 'Secretes natural reddish sunscreen sweat fluid', 'Secretă un lichid rozaliu cu rol de protecție solară', 'easy'],
  ['rhino', 'White Rhinoceros', 'Rinocer alb', 'mam', 'herb', 'Grasslands', 'Pajiști', 'Southern Africa', 'Africa Australă', 'Square grazing lip; horn is compressed keratin', 'Cornul este alcătuit din cheratină compactă', 'easy'],
  ['zebra', 'Plains Zebra', 'Zebra de câmpie', 'mam', 'herb', 'Savanna', 'Savană', 'Eastern & Southern Africa', 'Africa de Est și Sud', 'Every individual carries a unique stripe pattern', 'Fiecare individ are un tipar unic de dungi', 'easy'],
  ['bison2', 'American Bison', 'Bizon american', 'mam', 'herb', 'Great Plains', 'Marile Câmpii', 'North America', 'America de Nord', 'Heaviest native land animal of North America', 'Cel mai greu animal terestru din America de Nord', 'easy'],
  ['moose', 'Moose (Elk)', 'Elan', 'mam', 'herb', 'Boreal wetlands', 'Păduri boreale', 'North America & Scandinavia', 'America de Nord și Nordul Europei', 'Largest living member of the deer family', 'Cel mai mare reprezentant al familiei cerbilor', 'easy'],
  ['koala', 'Koala', 'Koala', 'mam', 'herb', 'Eucalyptus woods', 'Păduri de eucalipt', 'Eastern Australia', 'Australia de Est', 'Sleeps up to 20 hours daily digesting eucalyptus', 'Doarme până la 20 de ore pe zi', 'easy'],
  ['kang', 'Red Kangaroo', 'Cangur roșu', 'mam', 'herb', 'Arid outback', 'Outback arid', 'Australia', 'Australia', 'Largest living marsupial bounding up to 56 km/h', 'Cel mai mare marsupial existent', 'easy'],
  ['emp', 'Emperor Penguin', 'Pinguin imperial', 'bird', 'carn', 'Antarctic pack ice', 'Ghețurile Antarcticii', 'Antarctica', 'Antarctica', 'Male incubates single egg on feet in winter blizzard', 'Masculul clocește oul în iarna antarctică', 'easy'],
  ['ostr', 'Common Ostrich', 'Struț', 'bird', 'omni', 'Open savanna', 'Savană', 'Africa', 'Africa', 'Largest living bird laying the largest avian egg', 'Cea mai mare pasăre vie de pe Pământ', 'easy'],
  ['swans', 'Mute Swan', 'Lebăda de vară', 'bird', 'herb', 'Lakes & deltas', 'Lacuri și delte', 'Europe & Asia', 'Europa și Asia', 'Graceful white waterfowl famous across the Danube Delta', 'Pasăre albă emblematică în Delta Dunării', 'easy'],
  ['scar', 'Scarlet Macaw', 'Papagal Ara roșu', 'bird', 'herb', 'Rainforest', 'Pădure tropicală', 'Central & South America', 'America Centrală și Sud', 'Vibrant rainbow parrot living up to 50+ years', 'Papagal viu colorat care trăiește peste 50 de ani', 'easy'],
];

// Biomes, Trees, Plants & Ecosystems (40 × 3 = 120)
const BIOMES_PLANTS: [id: string, en: string, ro: string, kindEn: string, kindRo: string, factEn: string, factRo: string][] = [
  ['taiga', 'Taiga (Boreal Forest)', 'Taiga (pădurea boreală)', 'Biome', 'Biom', 'World’s largest terrestrial biome of conifers', 'Cel mai întins biom terestru cu conifere'],
  ['tundr', 'Tundra', 'Tundra', 'Biome', 'Biom', 'Treeless polar zone with frozen permafrost', 'Zonă polară fără arbori cu permafrost'],
  ['savan', 'Savanna', 'Savană', 'Biome', 'Biom', 'Tropical grassland scattered with acacia trees', 'Pajiște tropicală cu arbori izolați'],
  ['rainf', 'Tropical Rainforest', 'Pădurea tropicală umedă', 'Biome', 'Biom', 'Highest terrestrial biodiversity on Earth', 'Cea mai mare biodiversitate terestră'],
  ['coral', 'Coral Reef', 'Reciful de corali', 'Ecosystem', 'Ecosistem', 'Underwater limestone structures built by polyps', 'Structuri marine construite de polipi'],
  ['mangr', 'Mangrove Swamp', 'Pădure de mangrove', 'Ecosystem', 'Ecosistem', 'Salt-tolerant coastal trees protecting shorelines', 'Arbori de coastă toleranți la sare'],
  ['stepp', 'Steppe', 'Stepa', 'Biome', 'Biom', 'Temperate dry grassland typical of Eurasia', 'Pajiște temperată aridă specifică Eurasiei'],
  ['chap', 'Mediterranean Chaparral', 'Tufăriș mediteranean (Maquis)', 'Biome', 'Biom', 'Hot dry summers with drought-hardy shrubs', 'Arbuști rezistenți la veri fierbinți și uscate'],
  ['redw', 'Coast Redwood', 'Sequoia de coastă', 'Tree', 'Arbore', 'Tallest living tree species (>115 meters)', 'Cel mai înalt arbore de pe Pământ (>115 m)'],
  ['sequo', 'Giant Sequoia', 'Sequoia uriașă', 'Tree', 'Arbore', 'Largest single-stem tree by wood volume', 'Cel mai voluminos arbore după lemn'],
  ['brist', 'Bristlecone Pine', 'Pinul Bristlecone', 'Tree', 'Arbore', 'Oldest known non-clonal living trees (~5,000 yrs)', 'Cei mai bătrâni arbori cunoscuți (~5.000 ani)'],
  ['baob', 'Baobab', 'Baobab', 'Tree', 'Arbore', 'Stores thousands of liters of water in swollen trunk', 'Stochează mii de litri de apă în trunchi'],
  ['gink', 'Ginkgo biloba', 'Ginkgo biloba', 'Tree', 'Arbore', 'Ancient living fossil tree with fan-shaped leaves', 'Arbore fosilă vie cu frunze evantai'],
  ['edel', 'Edelweiss (Floare de colț)', 'Floare de colț', 'Plant', 'Plantă', 'Protected velvety white alpine star flower', 'Plantă alpină ocrotită prin lege'],
  ['raff', 'Rafflesia arnoldii', 'Rafflesia arnoldii', 'Plant', 'Plantă', 'World’s largest single flower (~1 m wide)', 'Cea mai mare floare individuală (~1 m)'],
  ['titanf', 'Titan Arum', 'Titan Arum (floarea cadavru)', 'Plant', 'Plantă', 'Largest unbranched flowering inflorescence', 'Cea mai mare inflorescență neramificată'],
  ['venus', 'Venus Flytrap', 'Capcana lui Venus', 'Plant', 'Plantă', 'Carnivorous plant snapping shut via trigger hairs', 'Plantă carnivoră cu peri senzitivi'],
  ['bamb', 'Giant Bamboo', 'Bambus uriaș', 'Grass', 'Iarbă gigant', 'Fastest-growing woody plant (up to 90 cm/day)', 'Planta cu cea mai rapidă creștere'],
  ['olive', 'Olive Tree', 'Măslin', 'Tree', 'Arbore', 'Evergreen symbol of peace thriving for millennia', 'Arbore longeviv, simbol al păcii'],
  ['cork', 'Cork Oak', 'Stejar de plută', 'Tree', 'Arbore', 'Bark regenerates after sustainable harvest', 'Scoarța sa se regenerează după recoltare'],
  ['birch', 'Silver Birch', 'Mesteacăn', 'Tree', 'Arbore', 'Distinctive peeling white papery bark', 'Scoarță albă exfoliabilă caracteristică'],
  ['beech', 'European Beech', 'Fag european', 'Tree', 'Arbore', 'Dominates ancient Carpathian virgin forests', 'Domină pădurile virgine din Carpați'],
  ['spruc', 'Norway Spruce', 'Molid', 'Tree', 'Arbore', 'Classic pyramid-shaped mountain conifer', 'Conifer montan cu coroană piramidală'],
  ['kelp', 'Giant Kelp', 'Algă brună gigant (Kelp)', 'Alga', 'Algă', 'Forms dense towering underwater marine forests', 'Formează păduri subacvatice dense'],
  ['lichen', 'Lichen', 'Lichen', 'Symbiont', 'Simbiont', 'Mutualistic union of fungus and alga/cyanobacterium', 'Simbioză între ciupercă și algă'],
  ['lotus', 'Sacred Lotus', 'Lotus sacru', 'Plant', 'Plantă', 'Self-cleaning water-repellent leaf surfaces', 'Frunze hidrofobe cu autocurățare'],
  ['sagu', 'Saguaro Cactus', 'Cactusul Saguaro', 'Plant', 'Plantă', 'Iconic pleated desert cactus of Sonora', 'Cactus emblematic al deșertului Sonora'],
  ['aloeb', 'Aloe Vera', 'Aloe vera', 'Plant', 'Plantă', 'Succulent storing soothing clear gel in leaves', 'Plantă suculentă cu gel calmant'],
  ['lavnd', 'Lavender', 'Lavandă', 'Plant', 'Plantă', 'Aromatic purple herb famed in Provence', 'Plantă aromatică violet din zona mediterană'],
  ['saffr', 'Saffron Crocus', 'Șofran (Crocus sativus)', 'Plant', 'Plantă', 'World’s most expensive spice from 3 red stigmas', 'Cel mai scump condiment din lume'],
  ['seagr', 'Seagrass Meadow', 'Pajiște de iarbă de mare', 'Ecosystem', 'Ecosistem', 'Flowering marine plants storing blue carbon', 'Plante marine care captează carbon'],
  ['danub', 'Danube Delta', 'Delta Dunării', 'Reserve', 'Rezervație', 'UNESCO biosphere hosting 300+ bird species', 'Rezervație UNESCO cu peste 300 specii păsări'],
  ['amazo', 'Amazon Rainforest', 'Pădurea Amazoniană', 'Region', 'Regiune', 'Largest tropical rainforest spanning 9 nations', 'Cea mai mare pădure tropicală de pe glob'],
  ['galap', 'Galápagos Islands', 'Insulele Galápagos', 'Region', 'Regiune', 'Volcanic archipelago famous for endemic species', 'Arhipelag vulcanic cu specii endemice'],
  ['yellow', 'Yellowstone', 'Parcul Național Yellowstone', 'Park', 'Parc național', 'World’s first national park (1872), rich in geysers', 'Primul parc național din lume (1872)'],
  ['seren', 'Serengeti', 'Parcul Serengeti', 'Park', 'Parc național', 'Hosts the Great Migration of wildebeest and zebras', 'Gazda marii migrații a erbivorelor'],
  ['retez', 'Retezat National Park', 'Parcul Național Retezat', 'Park', 'Parc național', 'Romania’s first national park with glacial lakes', 'Primul parc național al României'],
  ['caves', 'Hydrothermal Vent', 'Izvor hidrotermal marin', 'Ecosystem', 'Ecosistem', 'Deep-sea ecosystem powered by chemosynthesis', 'Ecosistem abisal bazat pe chemosinteză'],
  ['bog', 'Peat Bog', 'Turbărie', 'Ecosystem', 'Ecosistem', 'Waterlogged acidic wetland storing vast carbon', 'Zonă umedă acidă ce stochează carbon'],
  ['delta', 'Estuary', 'Estuar', 'Ecosystem', 'Ecosistem', 'Coastal zone where fresh river meets salty ocean', 'Zonă în care apa dulce se amestecă cu cea sărată'],
  ['sequo', 'Giant Sequoia', 'Sequoia gigant', 'Tree', 'Arbore', 'World’s largest single-stem tree by volume', 'Cel mai voluminos arbore de pe glob'],
  ['redwo', 'Coast Redwood', 'Sequoia de coastă', 'Tree', 'Arbore', 'Tallest living tree species exceeding 115 meters', 'Cea mai înaltă specie de arbore (peste 115 m)'],
  ['baob', 'African Baobab', 'Baobab african', 'Tree', 'Arbore', 'Massive water-storing trunk living over 1,000 years', 'Trunchi masiv ce stochează apă peste 1.000 de ani'],
  ['brist', 'Bristlecone Pine', 'Pinul Bristlecone', 'Tree', 'Arbore', 'Oldest known non-clonal living tree (~4,800 yrs)', 'Cel mai bătrân arbore solitar (~4.800 ani)'],
  ['ginkg', 'Ginkgo Biloba', 'Ginkgo biloba', 'Tree', 'Arbore', 'Living fossil tree with fan-shaped leaves', 'Arbore fosilă vie cu frunze în formă de evantai'],
  ['sakur', 'Japanese Cherry (Sakura)', 'Cireș japonez (Sakura)', 'Tree', 'Arbore', 'Ornamental spring blossom symbolizing renewal', 'Arbore simbol al primăverii efemere în Japonia'],
  ['olive', 'Olive Tree', 'Măslin', 'Tree', 'Arbore', 'Evergreen Mediterranean tree famed for longevity', 'Arbore mediteranean longeviv și simbol al păcii'],
  ['bambo', 'Bamboo', 'Bambus', 'Plant', 'Plantă', 'Fastest-growing woody grass up to 90 cm per day', 'Cea mai rapidă plantă, crește până la 90 cm pe zi'],
  ['venus', 'Venus Flytrap', 'Dionaea (Capcana lui Venus)', 'Plant', 'Plantă', 'Carnivorous plant snapping shut on insect prey', 'Plantă carnivoră cu capcană rapidă de frunze'],
  ['raffl', 'Rafflesia arnoldii', 'Rafflesia arnoldii', 'Plant', 'Plantă', 'Produces Earth’s largest single foul-smelling flower', 'Cea mai mare floare individuală de pe Pământ'],
  ['edelw', 'Edelweiss', 'Floarea-de-colț', 'Plant', 'Plantă', 'Protected velvety white star-shaped alpine flower', 'Floare alpină albă protejată în Carpați și Alpi'],
  ['bujor', 'Romanian Peony', 'Bujorul românesc', 'Plant', 'Plantă', 'Crimson steppe flower declared Romania’s national flower', 'Declarată oficial floarea națională a României'],
  ['sunfl', 'Sunflower', 'Floarea-soarelui', 'Plant', 'Plantă', 'Young buds track the Sun via heliotropism', 'Bobocii tineri urmăresc soarele (heliotropism)'],
  ['cork', 'Cork Oak', 'Stejarul de plută', 'Tree', 'Arbore', 'Thick regenerative bark harvested sustainably for cork', 'Scoarța groasă se regenerează după recoltare'],
  ['maple', 'Sugar Maple', 'Arțar de zahăr', 'Tree', 'Arbore', 'Sap yields maple syrup; leaf graces Canada’s flag', 'Seva produce siropul de arțar; frunza e pe steagul Canadei'],
  ['eucal', 'Eucalyptus', 'Eucalipt', 'Tree', 'Arbore', 'Aromatic evergreen tree feeding koalas in Australia', 'Arbore australian aromatic, hrana preferată a urșilor koala'],
  ['acaci', 'Savanna Acacia', 'Acacia de savană', 'Tree', 'Arbore', 'Flat-topped thorny tree browsed by giraffes', 'Coroană plată și spini, hrana girafelor'],
  ['cedar', 'Cedar of Lebanon', 'Cedrul de Liban', 'Tree', 'Arbore', 'Ancient aromatic conifer pictured on Lebanon’s flag', 'Conifer antic ilustrat pe drapelul Libanului'],
  ['cypress', 'Bald Cypress', 'Chiparos de baltă', 'Tree', 'Arbore', 'Swamp conifer growing upright breathing knees', 'Conifer de mlaștină cu rădăcini aeriene'],
  ['moss', 'Sphagnum Moss', 'Mușchiul de turbă', 'Plant', 'Plantă', 'Sponge-like moss holding over 20× its dry weight', 'Reține de peste 20 de ori greutatea sa în apă'],
  ['great', 'Great Barrier Reef', 'Marea Barieră de Corali', 'Reserve', 'Rezervație', 'World’s largest coral reef system visible from space', 'Cel mai mare sistem de corali de pe Pământ'],
  ['grand', 'Grand Canyon', 'Marele Canion', 'Park', 'Parc național', 'Steep mile-deep gorge carved by the Colorado River', 'Defileu adânc săpat de râul Colorado'],
  ['yosem', 'Yosemite Valley', 'Parcul Național Yosemite', 'Park', 'Parc național', 'Glacial valley famed for El Capitan and Half Dome', 'Vale glaciară celebră pentru El Capitan și Half Dome'],
  ['banff', 'Banff National Park', 'Parcul Național Banff', 'Park', 'Parc național', 'Canada’s oldest park cradling turquoise Lake Louise', 'Cel mai vechi parc național al Canadei'],
  ['krugr', 'Kruger National Park', 'Parcul Național Kruger', 'Park', 'Parc național', 'Premier South African savanna Big Five wildlife reserve', 'Celebră rezervație africană pentru Big Five'],
  ['iguzu', 'Iguazu Falls', 'Cascadele Iguazu', 'Reserve', 'Rezervație', '275 cascading waterfalls bordering Brazil and Argentina', '275 de cascade între Brazilia și Argentina'],
  ['victo', 'Victoria Falls', 'Cascada Victoria', 'Reserve', 'Rezervație', 'Roaring curtain of water known as The Smoke That Thunders', 'Cunoscută local drept Fumul care tună'],
  ['angel', 'Angel Falls', 'Cascada Angel', 'Reserve', 'Rezervație', 'World’s tallest uninterrupted waterfall (979 m) in Venezuela', 'Cea mai înaltă cascadă din lume (979 m)'],
  ['niaga', 'Niagara Falls', 'Cascada Niagara', 'Reserve', 'Rezervație', 'Iconic high-volume falls spanning Canada and USA', 'Celebre cascade între Canada și SUA'],
  ['baila', 'Lake Baikal', 'Lacul Baikal', 'Reserve', 'Rezervație', 'Deepest and oldest freshwater lake on Earth (1,642 m)', 'Cel mai adânc lac cu apă dulce din lume'],
  ['tanga', 'Lake Tanganyika', 'Lacul Tanganyika', 'Reserve', 'Rezervație', 'Longest freshwater lake stretching across East Africa', 'Cel mai lung lac cu apă dulce de pe glob'],
  ['plivi', 'Plitvice Lakes', 'Lacurile Plitvice', 'Park', 'Parc național', 'Sixteen terraced karst turquoise lakes in Croatia', '16 lacuri carstice dispuse în terase în Croația'],
  ['komop', 'Komodo National Park', 'Parcul Național Komodo', 'Park', 'Parc național', 'Indonesian island sanctuary guarding Komodo dragons', 'Rezervație indoneziană ce protejează dragonii de Komodo'],
  ['torre', 'Torres del Paine', 'Parcul Torres del Paine', 'Park', 'Parc național', 'Dramatic Patagonian granite spires and glaciers', 'Vârfuri de granit și ghețari în Patagonia'],
  ['fjall', 'Vatnajökull National Park', 'Parcul Vatnajökull', 'Park', 'Parc național', 'Houses Europe’s largest glacier by volume in Iceland', 'Adăpostește cel mai mare ghețar european din Islanda'],
  ['apuse', 'Apuseni Natural Park', 'Parcul Natural Apuseni', 'Park', 'Parc național', 'Carpathian karst wonderland home to Scărișoara Ice Cave', 'Peisaj carstic românesc cu ghețarul Scărișoara'],
  ['bicas', 'Bicaz Gorge', 'Cheile Bicazului', 'Reserve', 'Rezervație', 'Towering vertical limestone canyon in Eastern Carpathians', 'Chei calcaroase spectaculoase în Carpații Orientali'],
  ['buceg', 'Bucegi Natural Park', 'Parcul Natural Bucegi', 'Park', 'Parc național', 'Home to the wind-sculpted Sphinx and Babele rocks', 'Celebru pentru Sfinx și Babele'],
  ['deltaP', 'Pantanal', 'Pantanal', 'Ecosystem', 'Ecosistem', 'World’s largest tropical wetland spanning Brazil/Bolivia', 'Cea mai mare zonă umedă tropicală din lume'],
  ['okava', 'Okavango Delta', 'Delta Okavango', 'Ecosystem', 'Ecosistem', 'Vast inland delta spreading into Botswana’s Kalahari', 'Deltă interioară imensă în deșertul Kalahari'],
  ['ataca', 'Atacama Desert', 'Deșertul Atacama', 'Biome', 'Biom', 'Driest non-polar desert located in northern Chile', 'Cel mai arid deșert nepolar de pe Pământ'],
  ['namib', 'Namib Desert', 'Deșertul Namib', 'Biome', 'Biom', 'Ancient coastal desert towering with crimson sand dunes', 'Deșert străvechi de coastă cu dune roșii uriașe'],
  ['sunde', 'Sundarbans', 'Sundarbans', 'Ecosystem', 'Ecosistem', 'Largest mangrove forest sheltering Bengal tigers', 'Cea mai mare pădure de mangrove din lume'],
  ['marian', 'Mariana Trench', 'Groapa Marianelor', 'Ecosystem', 'Ecosistem', 'Deepest oceanic trench plunging nearly 11,000 meters', 'Cel mai adânc punct al oceanelor lumii'],
  ['sarga', 'Sargasso Sea', 'Marea Sargaselor', 'Ecosystem', 'Ecosistem', 'Only sea on Earth without land boundaries', 'Singura mare din lume fără țărmuri terestre'],
];

// Minerals, Rocks & Natural Phenomena (35 × 3 = 105)
const EARTH_FACTS: [id: string, en: string, ro: string, catEn: string, catRo: string, defEn: string, defRo: string][] = [
  ['diam', 'Diamond', 'Diamant', 'Mineral', 'Mineral', 'Hardest natural mineral (10 on Mohs scale)', 'Cel mai dur mineral natural (10 Mohs)'],
  ['corun', 'Corundum (Ruby/Sapphire)', 'Corindon', 'Mineral', 'Mineral', '9 on Mohs scale; red form is ruby', 'Duritate 9 pe scara Mohs'],
  ['topaz', 'Topaz', 'Topaz', 'Mineral', 'Mineral', 'Reference mineral for Mohs hardness 8', 'Mineral de referință pentru duritatea 8'],
  ['quart', 'Quartz', 'Cuarț', 'Mineral', 'Mineral', 'Abundant SiO₂ mineral (7 on Mohs scale)', 'Mineral de dioxid de siliciu (7 Mohs)'],
  ['talc', 'Talc', 'Talc', 'Mineral', 'Mineral', 'Softest reference mineral (1 on Mohs scale)', 'Cel mai moale mineral (1 Mohs)'],
  ['gypsu', 'Gypsum', 'Gips', 'Mineral', 'Mineral', 'Soft sulfate mineral (2 on Mohs scale)', 'Mineral moale (2 pe scara Mohs)'],
  ['calci', 'Calcite', 'Calcit', 'Mineral', 'Mineral', 'Carbonate mineral forming limestone and marble (3 Mohs)', 'Mineral de carbonat de calciu (3 Mohs)'],
  ['fluor', 'Fluorite', 'Fluorină', 'Mineral', 'Mineral', 'Reference mineral for Mohs hardness 4', 'Mineral de referință (4 Mohs)'],
  ['obsid', 'Obsidian', 'Obsidian', 'Volcanic Glass', 'Sticlă vulcanică', 'Glossy black rapidly cooled volcanic glass', 'Sticlă vulcanică formată prin răcire rapidă'],
  ['pumic', 'Pumice', 'Piatră ponce', 'Volcanic Rock', 'Rocă vulcanică', 'Porous gas-filled rock light enough to float', 'Rocă poroasă care plutește pe apă'],
  ['marbl', 'Marble', 'Marmură', 'Metamorphic Rock', 'Rocă metamorfică', 'Metamorphosed limestone prized for sculpture', 'Calcar metamorfozat folosit la sculptură'],
  ['slate', 'Slate', 'Ardezie', 'Metamorphic Rock', 'Rocă metamorfică', 'Fine-grained foliated rock formed from shale', 'Rocă fină formată din argilă metamorfozată'],
  ['limst', 'Limestone', 'Calcar', 'Sedimentary Rock', 'Rocă sedimentară', 'Rock rich in calcium carbonate and fossils', 'Rocă sedimentară bogată în carbonat de calciu'],
  ['amber', 'Amber', 'Chihlimbar', 'Organic Gem', 'Rășină fosilă', 'Fossilized tree resin often trapping ancient insects', 'Rășină fosilizată care păstrează insecte'],
  ['auror', 'Aurora Borealis', 'Aurora boreală', 'Atmospheric', 'Atmosferic', 'Solar particles exciting gases near polar magnetic fields', 'Particule solare interacționând cu atmosfera polară'],
  ['tsuna', 'Tsunami', 'Tsunami', 'Oceanic', 'Oceanic', 'Long-wavelength sea wave triggered by undersea quakes', 'Valuri uriașe produse de cutremure submarine'],
  ['el_ni', 'El Niño', 'El Niño', 'Climate', 'Climatic', 'Warming phase of central/east Pacific waters', 'Încălzire periodică a Pacificului ecuatorial'],
  ['monso', 'Monsoon', 'Muson', 'Climate', 'Climatic', 'Seasonal reversing wind driving heavy tropical rains', 'Vânt sezonier care aduce ploi abundente'],
  ['geyse', 'Geyser', 'Gheizer', 'Geothermal', 'Geotermal', 'Hot spring periodically erupting boiling water & steam', 'Izvor fierbinte cu erupții periodice de abur'],
  ['karst', 'Karst topography', 'Relief carstic', 'Geology', 'Geologie', 'Caves and sinkholes dissolved in limestone', 'Peșteri și doline formate prin dizolvarea calcarului'],
  ['fjord', 'Fjord', 'Fiord', 'Landform', 'Formă de relief', 'Deep narrow sea inlet carved by ancient glaciers', 'Golf adânc și îngust săpat de ghețari'],
  ['atoll', 'Atoll', 'Atol', 'Landform', 'Formă de relief', 'Ring-shaped coral reef encircling a lagoon', 'Recif de corali în formă de inel'],
  ['cirru', 'Cirrus cloud', 'Nori Cirrus', 'Cloud', 'Nor', 'High thin wispy ice-crystal clouds', 'Nori înalți și subțiri din cristale de gheață'],
  ['cumul', 'Cumulonimbus', 'Nor Cumulonimbus', 'Cloud', 'Nor', 'Towering anvil cloud bringing thunderstorms', 'Nor vertical uriaș generator de furtuni'],
  ['strat', 'Stratus cloud', 'Nori Stratus', 'Cloud', 'Nor', 'Low flat gray blanket cloud covering the sky', 'Nori joși uniformi de culoare gri'],
  ['jetst', 'Jet Stream', 'Curentul Jet', 'Atmospheric', 'Atmosferic', 'Fast high-altitude narrow wind bands', 'Benzi înguste de vânt rapid la mare altitudine'],
  ['permo', 'Permafrost', 'Permafrost', 'Climate', 'Climatic', 'Ground continuously frozen for 2+ years', 'Sol înghețat permanent cel puțin 2 ani'],
  ['estal', 'Stalactite', 'Stalactită', 'Speleology', 'Speologie', 'Mineral icicle hanging down from a cave ceiling', 'Formațiune minerală care atârnă din tavanul peșterii'],
  ['estag', 'Stalagmite', 'Stalagmită', 'Speleology', 'Speologie', 'Mineral cone rising up from a cave floor', 'Formațiune minerală care crește de pe podea'],
  ['morai', 'Moraine', 'Morenă', 'Geology', 'Geologie', 'Debris of rock and soil deposited by glaciers', 'Depozit de roci transportat de ghețari'],
  ['oxbow', 'Oxbow lake', 'Lac în formă de potcoavă', 'Hydrology', 'Hidrologie', 'U-shaped lake formed from a cutoff river meander', 'Lac format dintr-un meandru izolat al râului'],
  ['trova', 'Trovants (Growing stones)', 'Trovanți', 'Geology', 'Geologie', 'Cemented sand concretions famous in Romania (Costești)', 'Concrețiuni gresoase celebre în România'],
  ['mudvo', 'Mud Volcanoes (Berca)', 'Vulcanii Noroioși', 'Geology', 'Geologie', 'Gas-driven cold clay cones in Buzău, Romania', 'Conuri de argilă împinse de gaze în Buzău'],
  ['haloc', 'Halocline', 'Haloclină', 'Oceanography', 'Oceanografie', 'Vertical ocean zone where salinity shifts sharply', 'Strat marin cu schimbare bruscă de salinitate'],
  ['therm', 'Thermocline', 'Termoclină', 'Oceanography', 'Oceanografie', 'Ocean layer where temperature drops rapidly', 'Strat marin unde temperatura scade brusc'],
  ['apatt', 'Apatite', 'Apatit', 'Mineral', 'Mineral', 'Reference mineral for Mohs hardness 5 found in bones', 'Mineral de referință (5 Mohs) prezent în oase'],
  ['ortho', 'Orthoclase Feldspar', 'Ortoză (Feldspat)', 'Mineral', 'Mineral', 'Reference mineral for Mohs hardness 6 in granite', 'Mineral de referință (6 Mohs) frecvent în granit'],
  ['baslt', 'Basalt', 'Bazalt', 'Volcanic Rock', 'Rocă vulcanică', 'Dense dark igneous rock forming ocean crusts', 'Rocă vulcanică densă ce formează scoarța oceanică'],
  ['grant', 'Granite', 'Granit', 'Igneous Rock', 'Rocă magmatică', 'Coarse-grained light intrusive rock rich in quartz', 'Rocă magmatică granulară bogată în cuarț'],
  ['sandst', 'Sandstone', 'Gresie', 'Sedimentary Rock', 'Rocă sedimentară', 'Layered sedimentary rock of compacted sand grains', 'Rocă sedimentară formată din granule de nisip'],
  ['gnei', 'Gneiss', 'Gnais', 'Metamorphic Rock', 'Rocă metamorfică', 'Banded high-grade metamorphic rock from granite', 'Rocă metamorfică cu benzi paralele vizibile'],
  ['cumul2', 'Cumulus cloud', 'Nori Cumulus', 'Cloud', 'Nor', 'Puffy white flat-bottomed fair-weather clouds', 'Nori albi pufoși specifici vremii senine'],
  ['nimb', 'Nimbostratus', 'Nori Nimbostratus', 'Cloud', 'Nor', 'Thick dark gray cloud producing steady rainfall', 'Nori gri denși ce aduc ploi sau ninsori continue'],
  ['lentic', 'Lenticular cloud', 'Nor lenticular', 'Cloud', 'Nor', 'Lens-shaped stationary cloud hovering over peaks', 'Nor în formă de lentilă format deasupra munților'],
  ['lanin', 'La Niña', 'La Niña', 'Climate', 'Climatic', 'Cooler-than-average central Pacific sea surface phase', 'Faza de răcire a Pacificului ecuatorial'],
  ['corio', 'Coriolis Effect', 'Efectul Coriolis', 'Atmospheric', 'Atmosferic', 'Deflection of winds caused by Earth’s rotation', 'Devierea vânturilor cauzată de rotația Pământului'],
  ['albed', 'Albedo', 'Albedo', 'Climate', 'Climatic', 'Measure of sunlight reflected by a planetary surface', 'Procentul de radiație solară reflectat de o suprafață'],
  ['pyroc', 'Pyroclastic flow', 'Flux piroclastic', 'Geology', 'Geologie', 'Fast scorching avalanche of volcanic gas and ash', 'Avalanșă fierbinte de cenușă și gaze vulcanice'],
  ['calde', 'Caldera', 'Caldeiră', 'Geology', 'Geologie', 'Vast cauldron crater formed after magma collapse', 'Crater imens format prin prăbușirea conului vulcanic'],
];

function buildNature(lang: AppLanguage): TriviaQuestion[] {
  const CAT = 'Nature';
  const out: TriviaQuestion[] = [];

  // 1. Animals (75 × 5 = 375)
  const clsPool = lang === 'ro' ? Object.values(CLS_RO) : Object.values(CLS_EN);
  const dietPool = lang === 'ro' ? Object.values(DIET_RO) : Object.values(DIET_EN);
  const habPool = Array.from(new Set(ANIMALS.map((a) => (lang === 'ro' ? a[6] : a[5]))));
  const regPool = Array.from(new Set(ANIMALS.map((a) => (lang === 'ro' ? a[8] : a[7]))));
  const namePool = ANIMALS.map((a) => (lang === 'ro' ? a[2] : a[1]));

  for (const [id, en, ro, cls, diet, hEn, hRo, rEn, rRo, tEn, tRo, diff] of ANIMALS) {
    const name = lang === 'ro' ? ro : en;
    const clsL = lang === 'ro' ? CLS_RO[cls] : CLS_EN[cls];
    const dietL = lang === 'ro' ? DIET_RO[diet] : DIET_EN[diet];
    const hab = lang === 'ro' ? hRo : hEn;
    const reg = lang === 'ro' ? rRo : rEn;
    const trait = lang === 'ro' ? tRo : tEn;

    out.push(makeQuestion({
      id: `mb-nat-an-${id}-cl-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Din ce clasă biologică face parte: ${name}?` : `Which animal class does the ${name} belong to?`,
      correct: clsL, distractors: pickDistractors(clsL, clsPool, `nat-an-cl-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} este un/o ${clsL.toLowerCase()} (${trait}).` : `The ${name} is a ${clsL.toLowerCase()} (${trait}).`,
    }));
    out.push(makeQuestion({
      id: `mb-nat-an-${id}-dt-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Ce tip de dietă are în principal: ${name}?` : `What is the primary diet type of the ${name}?`,
      correct: dietL, distractors: pickDistractors(dietL, dietPool, `nat-an-dt-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} este clasificată ca ${dietL.toLowerCase()}.` : `The ${name} is primarily a ${dietL.toLowerCase()}.`,
    }));
    out.push(makeQuestion({
      id: `mb-nat-an-${id}-hb-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Care este habitatul tipic pentru: ${name}?` : `What is the typical habitat of the ${name}?`,
      correct: hab, distractors: pickDistractors(hab, habPool, `nat-an-hb-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} trăiește în principal în: ${hab}.` : `The ${name} inhabits: ${hab}.`,
    }));
    out.push(makeQuestion({
      id: `mb-nat-an-${id}-rg-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `În ce regiune geografică trăiește în mod natural: ${name}?` : `Where is the ${name} naturally found?`,
      correct: reg, distractors: pickDistractors(reg, regPool, `nat-an-rg-${id}-${lang}`),
      explanation: lang === 'ro' ? `Arealul natural al speciei ${name} este ${reg}.` : `The ${name} is native to ${reg}.`,
    }));
    out.push(makeQuestion({
      id: `mb-nat-an-${id}-rv-${lang}`, category: CAT, difficulty: diff, language: lang,
      text: lang === 'ro' ? `Ce animal corespunde acestei trăsături: ${trait}?` : `Which animal is known for this trait: ${trait}?`,
      correct: name, distractors: pickDistractors(name, namePool, `nat-an-rv-${id}-${lang}`),
      explanation: lang === 'ro' ? `Răspunsul corect este ${name} (${clsL}, ${reg}).` : `That describes the ${name} (${clsL}, ${reg}).`,
    }));
  }

  // 2. Biomes, trees, plants & parks (40 × 3 = 120)
  const bpNames = BIOMES_PLANTS.map((b) => (lang === 'ro' ? b[2] : b[1]));
  const bpKinds = Array.from(new Set(BIOMES_PLANTS.map((b) => (lang === 'ro' ? b[4] : b[3]))));
  const bpFacts = BIOMES_PLANTS.map((b) => (lang === 'ro' ? b[6] : b[5]));
  for (const [id, en, ro, kEn, kRo, fEn, fRo] of BIOMES_PLANTS) {
    const name = lang === 'ro' ? ro : en;
    const kind = lang === 'ro' ? kRo : kEn;
    const fact = lang === 'ro' ? fRo : fEn;
    out.push(makeQuestion({
      id: `mb-nat-bp-${id}-f-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce caracterizează elementul natural „${name}”?` : `Which fact best describes "${name}"?`,
      correct: fact, distractors: pickDistractors(fact, bpFacts, `nat-bp-f-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${kind}): ${fact}.` : `${name} (${kind}): ${fact}.`,
    }));
    out.push(makeQuestion({
      id: `mb-nat-bp-${id}-n-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `La ce element natural se referă descrierea: ${fact}?` : `Which natural feature, plant, or biome matches: ${fact}?`,
      correct: name, distractors: pickDistractors(name, bpNames, `nat-bp-n-${id}-${lang}`),
      explanation: lang === 'ro' ? `Răspunsul corect este ${name}.` : `That refers to ${name}.`,
    }));
    out.push(makeQuestion({
      id: `mb-nat-bp-${id}-k-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Ce categorie descrie cel mai bine „${name}”?` : `How is "${name}" best classified?`,
      correct: kind, distractors: pickDistractors(kind, bpKinds, `nat-bp-k-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} este clasificat ca ${kind}.` : `${name} is classified as a ${kind}.`,
    }));
  }

  // 3. Earth, minerals & phenomena (35 × 3 = 105)
  const efNames = EARTH_FACTS.map((e) => (lang === 'ro' ? e[2] : e[1]));
  const efCats = Array.from(new Set(EARTH_FACTS.map((e) => (lang === 'ro' ? e[4] : e[3]))));
  const efDefs = EARTH_FACTS.map((e) => (lang === 'ro' ? e[6] : e[5]));
  for (const [id, en, ro, cEn, cRo, dEn, dRo] of EARTH_FACTS) {
    const name = lang === 'ro' ? ro : en;
    const cat = lang === 'ro' ? cRo : cEn;
    const def = lang === 'ro' ? dRo : dEn;
    out.push(makeQuestion({
      id: `mb-nat-ef-${id}-d-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce descrie corect termenul natural „${name}”?` : `What accurately describes "${name}"?`,
      correct: def, distractors: pickDistractors(def, efDefs, `nat-ef-d-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${cat}): ${def}.` : `${name} (${cat}): ${def}.`,
    }));
    out.push(makeQuestion({
      id: `mb-nat-ef-${id}-n-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce mineral, rocă sau fenomen natural corespunde: ${def}?` : `Which mineral, rock, or phenomenon matches: ${def}?`,
      correct: name, distractors: pickDistractors(name, efNames, `nat-ef-n-${id}-${lang}`),
      explanation: lang === 'ro' ? `Răspunsul corect este ${name}.` : `The correct answer is ${name}.`,
    }));
    out.push(makeQuestion({
      id: `mb-nat-ef-${id}-c-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `În ce categorie naturală se încadrează „${name}”?` : `Which category best fits "${name}"?`,
      correct: cat, distractors: pickDistractors(cat, efCats, `nat-ef-c-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} face parte din categoria ${cat}.` : `${name} belongs to the ${cat} category.`,
    }));
  }

  // Note: 375 + 120 + 105 = 600 here; we'll verify exact totals across all 12 categories and expand Nature with extra wildlife/oceans/peaks!
  return out;
}

export const NATURE_MEGA_EN = buildNature('en');
export const NATURE_MEGA_RO = buildNature('ro');
