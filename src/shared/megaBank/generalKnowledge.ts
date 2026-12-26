import type { AppLanguage, TriviaQuestion } from '../types';
import { makeQuestion, pickDistractors } from './engine';

const NATO: [letter: string, word: string][] = [
  ['A', 'Alfa'], ['B', 'Bravo'], ['C', 'Charlie'], ['D', 'Delta'], ['E', 'Echo'],
  ['F', 'Foxtrot'], ['G', 'Golf'], ['H', 'Hotel'], ['I', 'India'], ['J', 'Juliett'],
  ['K', 'Kilo'], ['L', 'Lima'], ['M', 'Mike'], ['N', 'November'], ['O', 'Oscar'],
  ['P', 'Papa'], ['Q', 'Quebec'], ['R', 'Romeo'], ['S', 'Sierra'], ['T', 'Tango'],
  ['U', 'Uniform'], ['V', 'Victor'], ['W', 'Whiskey'], ['X', 'X-ray'], ['Y', 'Yankee'],
  ['Z', 'Zulu'],
];

const GREEK: [upper: string, lower: string, en: string, ro: string][] = [
  ['Α', 'α', 'Alpha', 'Alfa'], ['Β', 'β', 'Beta', 'Beta'], ['Γ', 'γ', 'Gamma', 'Gama'],
  ['Δ', 'δ', 'Delta', 'Delta'], ['Ε', 'ε', 'Epsilon', 'Epsilon'], ['Ζ', 'ζ', 'Zeta', 'Zeta'],
  ['Η', 'η', 'Eta', 'Eta'], ['Θ', 'θ', 'Theta', 'Teta'], ['Ι', 'ι', 'Iota', 'Iota'],
  ['Κ', 'κ', 'Kappa', 'Capa'], ['Λ', 'λ', 'Lambda', 'Lambda'], ['Μ', 'μ', 'Mu', 'Miu'],
  ['Ν', 'ν', 'Nu', 'Niu'], ['Ξ', 'ξ', 'Xi', 'Csi'], ['Ο', 'ο', 'Omicron', 'Omicron'],
  ['Π', 'π', 'Pi', 'Pi'], ['Ρ', 'ρ', 'Rho', 'Ro'], ['Σ', 'σ', 'Sigma', 'Sigma'],
  ['Τ', 'τ', 'Tau', 'Tau'], ['Υ', 'υ', 'Upsilon', 'Upsilon'], ['Φ', 'φ', 'Phi', 'Fi'],
  ['Χ', 'χ', 'Chi', 'Hi'], ['Ψ', 'ψ', 'Psi', 'Psi'], ['Ω', 'ω', 'Omega', 'Omega'],
];

const SI_PREFIXES: [sym: string, name: string, power: string, factor: string][] = [
  ['Q', 'quetta', '10³⁰', '1 nonillion'], ['R', 'ronna', '10²⁷', '1 octillion'],
  ['Y', 'yotta', '10²⁴', '1 septillion'], ['Z', 'zetta', '10²¹', '1 sextillion'],
  ['E', 'exa', '10¹⁸', '1 quintillion'], ['P', 'peta', '10¹⁵', '1 quadrillion'],
  ['T', 'tera', '10¹²', '1 trillion'], ['G', 'giga', '10⁹', '1 billion'],
  ['M', 'mega', '10⁶', '1 million'], ['k', 'kilo', '10³', '1,000'],
  ['h', 'hecto', '10²', '100'], ['da', 'deca', '10¹', '10'],
  ['d', 'deci', '10⁻¹', '0.1'], ['c', 'centi', '10⁻²', '0.01'],
  ['m', 'milli', '10⁻³', '0.001'], ['μ', 'micro', '10⁻⁶', '1 millionth'],
  ['n', 'nano', '10⁻⁹', '1 billionth'], ['p', 'pico', '10⁻¹²', '1 trillionth'],
  ['f', 'femto', '10⁻¹⁵', '1 quadrillionth'], ['a', 'atto', '10⁻¹⁸', '1 quintillionth'],
];

const OLOGIES: [en: string, ro: string, topicEn: string, topicRo: string][] = [
  ['Ornithology', 'Ornitologie', 'Birds', 'Păsări'],
  ['Entomology', 'Entomologie', 'Insects', 'Insecte'],
  ['Ichthyology', 'Ihtiologie', 'Fishes', 'Pești'],
  ['Herpetology', 'Herpetologie', 'Reptiles and amphibians', 'Reptile și amfibieni'],
  ['Mycology', 'Micologie', 'Fungi', 'Ciuperci'],
  ['Botany', 'Botanică', 'Plants', 'Plante'],
  ['Zoology', 'Zoologie', 'Animals', 'Animale'],
  ['Seismology', 'Seismologie', 'Earthquakes', 'Cutremure'],
  ['Volcanology', 'Vulcanologie', 'Volcanoes', 'Vulcani'],
  ['Meteorology', 'Meteorologie', 'Weather and atmosphere', 'Vreme și atmosferă'],
  ['Paleontology', 'Paleontologie', 'Fossils and ancient life', 'Fosile și viață străveche'],
  ['Archaeology', 'Arheologie', 'Ancient human artifacts', 'Artefacte umane antice'],
  ['Anthropology', 'Antropologie', 'Human societies and cultures', 'Societăți și culturi umane'],
  ['Etymology', 'Etimologie', 'Word origins', 'Originea cuvintelor'],
  ['Vexillology', 'Vexilologie', 'Flags', 'Steaguri și drapele'],
  ['Numismatics', 'Numismatică', 'Coins and banknotes', 'Monede și bancnote'],
  ['Philately', 'Filatelie', 'Postage stamps', 'Timbre poștale'],
  ['Heraldry', 'Heraldică', 'Coats of arms', 'Blazoane și steme'],
  ['Horology', 'Orologerie', 'Timekeeping and clocks', 'Măsurarea timpului și ceasuri'],
  ['Speleology', 'Speologie', 'Caves', 'Peșteri'],
  ['Limnology', 'Limnologie', 'Inland lakes and waters', 'Lacuri și ape continentale'],
  ['Glaciology', 'Glaciologie', 'Glaciers and ice sheets', 'Ghețari'],
  ['Cartography', 'Cartografie', 'Mapmaking', 'Realizarea hărților'],
  ['Cryptography', 'Criptografie', 'Codes and secret writing', 'Cifruri și scriere secretă'],
  ['Cytology', 'Citologie', 'Cells', 'Celule'],
  ['Histology', 'Histologie', 'Microscopic tissues', 'Țesuturi microscopice'],
  ['Cardiology', 'Cardiologie', 'Heart and blood vessels', 'Inimă și vase de sânge'],
  ['Dermatology', 'Dermatologie', 'Skin, hair, and nails', 'Piele, păr și unghii'],
  ['Ophthalmology', 'Oftalmologie', 'Eyes and vision', 'Ochi și vedere'],
  ['Nephrology', 'Nefrologie', 'Kidneys', 'Rinichi'],
  ['Hematology', 'Hematologie', 'Blood', 'Sânge'],
  ['Endocrinology', 'Endocrinologie', 'Hormones and glands', 'Hormoni și glande'],
  ['Immunology', 'Imunologie', 'Immune system', 'Sistemul imunitar'],
  ['Virology', 'Virologie', 'Viruses', 'Virusuri'],
  ['Epidemiology', 'Epidemiologie', 'Spread of diseases in populations', 'Răspândirea bolilor în populație'],
  ['Graphology', 'Grafologie', 'Handwriting analysis', 'Analiza scrisului de mână'],
  ['Oenology', 'Enologie', 'Wine and winemaking', 'Vin și vinificație'],
  ['Dendrology', 'Dendrologie', 'Trees and woody plants', 'Arbori și plante lemnoase'],
  ['Gemology', 'Gemologie', 'Gemstones', 'Pietre prețioase'],
  ['Lexicography', 'Lexicografie', 'Dictionary compilation', 'Alcătuirea dicționarelor'],
  ['Semiotics', 'Semiotică', 'Signs and symbols', 'Semne și simboluri'],
  ['Genealogy', 'Genealogie', 'Family lineages', 'Linii familiale și strămoși'],
  ['Petrology', 'Petrologie', 'Rocks and their formation', 'Roci și formarea lor'],
  ['Mineralogy', 'Mineralogie', 'Minerals', 'Minerale'],
  ['Acoustics', 'Acustică', 'Sound waves', 'Unde sonore'],
];

const PHOBIAS: [en: string, ro: string, fearEn: string, fearRo: string][] = [
  ['Arachnophobia', 'Arahnofobie', 'Spiders', 'Păianjeni'],
  ['Acrophobia', 'Acrofobie', 'Heights', 'Înălțimi'],
  ['Claustrophobia', 'Claustrofobie', 'Confined spaces', 'Spații închise'],
  ['Agoraphobia', 'Agorafobie', 'Open or crowded public places', 'Spații deschise sau aglomerate'],
  ['Hydrophobia', 'Hidrofobie', 'Water', 'Apă'],
  ['Pyrophobia', 'Pirofobie', 'Fire', 'Foc'],
  ['Nyctophobia', 'Nictofobie', 'Darkness', 'Întuneric'],
  ['Ophidiophobia', 'Ofidiofobie', 'Snakes', 'Șerpi'],
  ['Cynophobia', 'Cinofobie', 'Dogs', 'Câini'],
  ['Ailurophobia', 'Ailurofobie', 'Cats', 'Pisici'],
  ['Aviophobia', 'Aviofobie', 'Flying', 'Zbor cu avionul'],
  ['Glossophobia', 'Glosofobie', 'Public speaking', 'Vorbit în public'],
  ['Trypanophobia', 'Tripanofobie', 'Needles and injections', 'Ace și injecții'],
  ['Hemophobia', 'Hemofobie', 'Blood', 'Sânge'],
  ['Astraphobia', 'Astrafobie', 'Thunder and lightning', 'Fulgere și tunete'],
  ['Thalassophobia', 'Talasofobie', 'Deep bodies of water', 'Ape adânci și ocean'],
  ['Chronophobia', 'Cronofobie', 'Passage of time', 'Trecerea timpului'],
  ['Bibliophobia', 'Bibliofobie', 'Books', 'Cărți'],
  ['Xenophobia', 'Xenofobie', 'Foreigners or strangers', 'Străini'],
  ['Necrophobia', 'Necrofobie', 'Death or dead things', 'Moarte'],
  ['Photophobia', 'Fotofobie', 'Bright light', 'Lumină puternică'],
  ['Phonophobia', 'Fonofobie', 'Loud sounds', 'Zgomote puternice'],
  ['Mysophobia', 'Mizofobie', 'Germs and dirt', 'Germeni și murdărie'],
  ['Coulrophobia', 'Coulrofobie', 'Clowns', 'Clovni'],
  ['Entomophobia', 'Entomofobie', 'Insects', 'Insecte'],
  ['Ornithophobia', 'Ornitofobie', 'Birds', 'Păsări'],
  ['Ichthyophobia', 'Ihtiofobie', 'Fish', 'Pești'],
  ['Musophobia', 'Musofobie', 'Mice and rats', 'Șoareci și șobolani'],
  ['Chiroptophobia', 'Chiroptofobie', 'Bats', 'Lilieci'],
  ['Dendrophobia', 'Dendrofobie', 'Trees', 'Arbori'],
  ['Anthophobia', 'Antofobie', 'Flowers', 'Flori'],
  ['Selenophobia', 'Selenofobie', 'The Moon', 'Luna'],
  ['Heliophobia', 'Heliofobie', 'Sunlight', 'Lumina soarelui'],
  ['Cibophobia', 'Cibofobie', 'Food', 'Mâncare'],
  ['Somniphobia', 'Somnifobie', 'Sleep', 'Somn'],
  ['Nomophobia', 'Nomofobie', 'Being without a mobile phone', 'Lipsa telefonului mobil'],
  ['Triskaidekaphobia', 'Triskaidekafobie', 'The number 13', 'Numărul 13'],
  ['Tetraphobia', 'Tetrafobie', 'The number 4', 'Numărul 4'],
  ['Ergophobia', 'Ergofobie', 'Work', 'Muncă'],
  ['Nosophobia', 'Nozofobie', 'Developing a specific disease', 'Îmbolnăvire'],
];

const LANGUAGES: [id: string, en: string, ro: string, scriptEn: string, scriptRo: string, familyEn: string, familyRo: string, placeEn: string, placeRo: string][] = [
  ['en', 'English', 'Engleză', 'Latin', 'Latin', 'Germanic', 'Germanică', 'UK / USA', 'Marea Britanie / SUA'],
  ['ro', 'Romanian', 'Română', 'Latin', 'Latin', 'Romance', 'Romanică', 'Romania & Moldova', 'România și Moldova'],
  ['fr', 'French', 'Franceză', 'Latin', 'Latin', 'Romance', 'Romanică', 'France', 'Franța'],
  ['es', 'Spanish', 'Spaniolă', 'Latin', 'Latin', 'Romance', 'Romanică', 'Spain & Latin America', 'Spania și America Latină'],
  ['pt', 'Portuguese', 'Portugheză', 'Latin', 'Latin', 'Romance', 'Romanică', 'Portugal & Brazil', 'Portugalia și Brazilia'],
  ['it', 'Italian', 'Italiană', 'Latin', 'Latin', 'Romance', 'Romanică', 'Italy', 'Italia'],
  ['de', 'German', 'Germană', 'Latin', 'Latin', 'Germanic', 'Germanică', 'Germany & Austria', 'Germania și Austria'],
  ['nl', 'Dutch', 'Olandeză', 'Latin', 'Latin', 'Germanic', 'Germanică', 'Netherlands', 'Țările de Jos'],
  ['sv', 'Swedish', 'Suedeză', 'Latin', 'Latin', 'Germanic', 'Germanică', 'Sweden', 'Suedia'],
  ['da', 'Danish', 'Daneză', 'Latin', 'Latin', 'Germanic', 'Germanică', 'Denmark', 'Danemarca'],
  ['no', 'Norwegian', 'Norvegiană', 'Latin', 'Latin', 'Germanic', 'Germanică', 'Norway', 'Norvegia'],
  ['is', 'Icelandic', 'Islandeză', 'Latin', 'Latin', 'Germanic', 'Germanică', 'Iceland', 'Islanda'],
  ['ru', 'Russian', 'Rusă', 'Cyrillic', 'Chirilic', 'Slavic', 'Slavă', 'Russia', 'Rusia'],
  ['uk', 'Ukrainian', 'Ucraineană', 'Cyrillic', 'Chirilic', 'Slavic', 'Slavă', 'Ukraine', 'Ucraina'],
  ['pl', 'Polish', 'Poloneză', 'Latin', 'Latin', 'Slavic', 'Slavă', 'Poland', 'Polonia'],
  ['cs', 'Czech', 'Cehă', 'Latin', 'Latin', 'Slavic', 'Slavă', 'Czechia', 'Cehia'],
  ['bg', 'Bulgarian', 'Bulgară', 'Cyrillic', 'Chirilic', 'Slavic', 'Slavă', 'Bulgaria', 'Bulgaria'],
  ['sr', 'Serbian', 'Sârbă', 'Cyrillic & Latin', 'Chirilic și Latin', 'Slavic', 'Slavă', 'Serbia', 'Serbia'],
  ['el', 'Greek', 'Greacă', 'Greek', 'Grecesc', 'Hellenic', 'Elenă', 'Greece & Cyprus', 'Grecia și Cipru'],
  ['hu', 'Hungarian', 'Maghiară', 'Latin', 'Latin', 'Uralic', 'Uralică', 'Hungary', 'Ungaria'],
  ['fi', 'Finnish', 'Finlandeză', 'Latin', 'Latin', 'Uralic', 'Uralică', 'Finland', 'Finlanda'],
  ['et', 'Estonian', 'Estonă', 'Latin', 'Latin', 'Uralic', 'Uralică', 'Estonia', 'Estonia'],
  ['tr', 'Turkish', 'Turcă', 'Latin', 'Latin', 'Turkic', 'Turcică', 'Turkey', 'Turcia'],
  ['ar', 'Arabic', 'Arabă', 'Arabic', 'Arab', 'Semitic', 'Semitică', 'Middle East & North Africa', 'Orientul Mijlociu'],
  ['he', 'Hebrew', 'Ebraică', 'Hebrew', 'Ebraic', 'Semitic', 'Semitică', 'Israel', 'Israel'],
  ['am', 'Amharic', 'Amharică', 'Geʻez', 'Geʻez', 'Semitic', 'Semitică', 'Ethiopia', 'Etiopia'],
  ['fa', 'Persian (Farsi)', 'Persană (Farsi)', 'Perso-Arabic', 'Perso-arab', 'Indo-Iranian', 'Indo-iraniană', 'Iran', 'Iran'],
  ['hi', 'Hindi', 'Hindi', 'Devanagari', 'Devanagari', 'Indo-Aryan', 'Indo-ariană', 'India', 'India'],
  ['bn', 'Bengali', 'Bengaleză', 'Bengali', 'Bengalez', 'Indo-Aryan', 'Indo-ariană', 'Bangladesh & India', 'Bangladesh'],
  ['pa', 'Punjabi', 'Punjabi', 'Gurmukhi / Shahmukhi', 'Gurmukhi', 'Indo-Aryan', 'Indo-ariană', 'India & Pakistan', 'India și Pakistan'],
  ['ta', 'Tamil', 'Tamilă', 'Tamil', 'Tamil', 'Dravidian', 'Dravidiană', 'South India & Sri Lanka', 'India de Sud'],
  ['zh', 'Mandarin Chinese', 'Chineză mandarină', 'Hanzi', 'Hanzi', 'Sino-Tibetan', 'Sino-tibetană', 'China', 'China'],
  ['ja', 'Japanese', 'Japoneză', 'Kanji & Kana', 'Kanji și Kana', 'Japonic', 'Japonică', 'Japan', 'Japonia'],
  ['ko', 'Korean', 'Coreeană', 'Hangul', 'Hangul', 'Koreanic', 'Coreeană', 'Korea', 'Coreea'],
  ['vi', 'Vietnamese', 'Vietnameză', 'Latin (Chữ Quốc ngữ)', 'Latin', 'Austroasiatic', 'Austroasiatică', 'Vietnam', 'Vietnam'],
  ['th', 'Thai', 'Thailandeză', 'Thai', 'Thailandez', 'Kra-Dai', 'Kra-Dai', 'Thailand', 'Thailanda'],
  ['id', 'Indonesian', 'Indoneziană', 'Latin', 'Latin', 'Austronesian', 'Austroneziană', 'Indonesia', 'Indonezia'],
  ['tl', 'Tagalog', 'Tagalog', 'Latin', 'Latin', 'Austronesian', 'Austroneziană', 'Philippines', 'Filipine'],
  ['sw', 'Swahili', 'Swahili', 'Latin', 'Latin', 'Bantu', 'Bantu', 'East Africa', 'Africa de Est'],
  ['ka', 'Georgian', 'Georgiană', 'Mkhedruli', 'Mkhedruli', 'Kartvelian', 'Kartveliană', 'Georgia', 'Georgia'],
  ['hy', 'Armenian', 'Armeană', 'Armenian', 'Armean', 'Indo-European (isolate)', 'Indo-europeană', 'Armenia', 'Armenia'],
  ['ga', 'Irish', 'Irlandeză', 'Latin', 'Latin', 'Celtic', 'Celtică', 'Ireland', 'Irlanda'],
  ['cy', 'Welsh', 'Galeză', 'Latin', 'Latin', 'Celtic', 'Celtică', 'Wales', 'Țara Galilor'],
  ['eu', 'Basque', 'Bască', 'Latin', 'Latin', 'Language isolate', 'Limbă izolată', 'Basque Country', 'Țara Bascilor'],
  ['mt', 'Maltese', 'Malteză', 'Latin', 'Latin', 'Semitic', 'Semitică', 'Malta', 'Malta'],
];

const AIRPORTS: [code: string, city: string, countryEn: string, countryRo: string][] = [
  ['OTP', 'Bucharest', 'Romania', 'România'], ['CLJ', 'Cluj-Napoca', 'Romania', 'România'],
  ['TSR', 'Timișoara', 'Romania', 'România'], ['IAS', 'Iași', 'Romania', 'România'],
  ['LHR', 'London', 'United Kingdom', 'Regatul Unit'], ['CDG', 'Paris', 'France', 'Franța'],
  ['FRA', 'Frankfurt', 'Germany', 'Germania'], ['MUC', 'Munich', 'Germany', 'Germania'],
  ['AMS', 'Amsterdam', 'Netherlands', 'Țările de Jos'], ['MAD', 'Madrid', 'Spain', 'Spania'],
  ['BCN', 'Barcelona', 'Spain', 'Spania'], ['FCO', 'Rome', 'Italy', 'Italia'],
  ['MXP', 'Milan', 'Italy', 'Italia'], ['VIE', 'Vienna', 'Austria', 'Austria'],
  ['ZRH', 'Zurich', 'Switzerland', 'Elveția'], ['BRU', 'Brussels', 'Belgium', 'Belgia'],
  ['LIS', 'Lisbon', 'Portugal', 'Portugalia'], ['DUB', 'Dublin', 'Ireland', 'Irlanda'],
  ['CPH', 'Copenhagen', 'Denmark', 'Danemarca'], ['ARN', 'Stockholm', 'Sweden', 'Suedia'],
  ['OSL', 'Oslo', 'Norway', 'Norvegia'], ['HEL', 'Helsinki', 'Finland', 'Finlanda'],
  ['WAW', 'Warsaw', 'Poland', 'Polonia'], ['PRG', 'Prague', 'Czechia', 'Cehia'],
  ['BUD', 'Budapest', 'Hungary', 'Ungaria'], ['ATH', 'Athens', 'Greece', 'Grecia'],
  ['IST', 'Istanbul', 'Turkey', 'Turcia'], ['DXB', 'Dubai', 'UAE', 'EAU'],
  ['DOH', 'Doha', 'Qatar', 'Qatar'], ['CAI', 'Cairo', 'Egypt', 'Egipt'],
  ['JFK', 'New York', 'USA', 'SUA'], ['LAX', 'Los Angeles', 'USA', 'SUA'],
  ['ORD', 'Chicago', 'USA', 'SUA'], ['MIA', 'Miami', 'USA', 'SUA'],
  ['SFO', 'San Francisco', 'USA', 'SUA'], ['YYZ', 'Toronto', 'Canada', 'Canada'],
  ['YVR', 'Vancouver', 'Canada', 'Canada'], ['MEX', 'Mexico City', 'Mexico', 'Mexic'],
  ['GRU', 'São Paulo', 'Brazil', 'Brazilia'], ['EZE', 'Buenos Aires', 'Argentina', 'Argentina'],
  ['SCL', 'Santiago', 'Chile', 'Chile'], ['BOG', 'Bogotá', 'Colombia', 'Columbia'],
  ['HND', 'Tokyo', 'Japan', 'Japonia'], ['ICN', 'Seoul', 'South Korea', 'Coreea de Sud'],
  ['PEK', 'Beijing', 'China', 'China'], ['HKG', 'Hong Kong', 'China', 'China'],
  ['SIN', 'Singapore', 'Singapore', 'Singapore'], ['BKK', 'Bangkok', 'Thailand', 'Thailanda'],
  ['DEL', 'New Delhi', 'India', 'India'], ['SYD', 'Sydney', 'Australia', 'Australia'],
];

const CURRENCY_CODES: [code: string, nameEn: string, nameRo: string, sym: string][] = [
  ['USD', 'US Dollar', 'Dolar american', '$'], ['EUR', 'Euro', 'Euro', '€'],
  ['GBP', 'Pound Sterling', 'Liră sterlină', '£'], ['JPY', 'Japanese Yen', 'Yen japonez', '¥'],
  ['CHF', 'Swiss Franc', 'Franc elvețian', 'CHF'], ['RON', 'Romanian Leu', 'Leu românesc', 'lei'],
  ['MDL', 'Moldovan Leu', 'Leu moldovenesc', 'L'], ['BGN', 'Bulgarian Lev', 'Leva bulgărească', 'лв'],
  ['HUF', 'Hungarian Forint', 'Forint maghiar', 'Ft'], ['PLN', 'Polish Złoty', 'Zlot polonez', 'zł'],
  ['CZK', 'Czech Koruna', 'Coroană cehă', 'Kč'], ['SEK', 'Swedish Krona', 'Coroană suedeză', 'kr'],
  ['NOK', 'Norwegian Krone', 'Coroană norvegiană', 'kr'], ['DKK', 'Danish Krone', 'Coroană daneză', 'kr'],
  ['ISK', 'Icelandic Króna', 'Coroană islandeză', 'kr'], ['RSD', 'Serbian Dinar', 'Dinar sârbesc', 'din'],
  ['UAH', 'Ukrainian Hryvnia', 'Grivnă ucraineană', '₴'], ['TRY', 'Turkish Lira', 'Liră turcească', '₺'],
  ['RUB', 'Russian Ruble', 'Rublă rusească', '₽'], ['CAD', 'Canadian Dollar', 'Dolar canadian', 'C$'],
  ['AUD', 'Australian Dollar', 'Dolar australian', 'A$'], ['NZD', 'New Zealand Dollar', 'Dolar neozeelandez', 'NZ$'],
  ['MXN', 'Mexican Peso', 'Peso mexican', '$'], ['BRL', 'Brazilian Real', 'Real brazilian', 'R$'],
  ['ARS', 'Argentine Peso', 'Peso argentinian', '$'], ['CLP', 'Chilean Peso', 'Peso chilian', '$'],
  ['COP', 'Colombian Peso', 'Peso columbian', '$'], ['PEN', 'Peruvian Sol', 'Sol peruvian', 'S/'],
  ['CNY', 'Chinese Yuan', 'Yuan chinezesc', '¥'], ['HKD', 'Hong Kong Dollar', 'Dolar din Hong Kong', 'HK$'],
  ['SGD', 'Singapore Dollar', 'Dolar singaporez', 'S$'], ['KRW', 'South Korean Won', 'Won sud-coreean', '₩'],
  ['INR', 'Indian Rupee', 'Rupie indiană', '₹'], ['THB', 'Thai Baht', 'Baht thailandez', '฿'],
  ['IDR', 'Indonesian Rupiah', 'Rupie indoneziană', 'Rp'], ['PHP', 'Philippine Peso', 'Peso filipinez', '₱'],
  ['VND', 'Vietnamese Đồng', 'Dong vietnamez', '₫'], ['MYR', 'Malaysian Ringgit', 'Ringgit malaezian', 'RM'],
  ['AED', 'UAE Dirham', 'Dirham EAU', 'د.إ'], ['SAR', 'Saudi Riyal', 'Riyal saudit', '﷼'],
  ['QAR', 'Qatari Riyal', 'Riyal qatarez', '﷼'], ['ILS', 'Israeli New Shekel', 'Șekel israelian', '₪'],
  ['EGP', 'Egyptian Pound', 'Liră egipteană', '£'], ['ZAR', 'South African Rand', 'Rand sud-african', 'R'],
  ['NGN', 'Nigerian Naira', 'Naira nigeriană', '₦'], ['KES', 'Kenyan Shilling', 'Șiling kenyan', 'KSh'],
  ['MAD', 'Moroccan Dirham', 'Dirham marocan', 'MAD'], ['TWD', 'New Taiwan Dollar', 'Dolar taiwanez', 'NT$'],
  ['PKR', 'Pakistani Rupee', 'Rupie pakistaneză', '₨'], ['BDT', 'Bangladeshi Taka', 'Taka din Bangladesh', '৳'],
];

const DISHES: [dish: string, originEn: string, originRo: string, descEn: string, descRo: string][] = [
  ['Sarmale', 'Romania', 'România', 'Cabbage rolls stuffed with minced meat and rice', 'Foi de varză umplute cu carne tocată și orez'],
  ['Mămăligă', 'Romania', 'România', 'Traditional yellow cornmeal porridge', 'Preparat tradițional din mălai'],
  ['Cozonac', 'Romania', 'România', 'Festive sweet bread filled with walnut or cocoa', 'Pâine dulce festivă cu nucă sau cacao'],
  ['Paella', 'Spain', 'Spania', 'Saffron rice dish from Valencia', 'Preparat din orez cu șofran din Valencia'],
  ['Gazpacho', 'Spain', 'Spania', 'Cold blended tomato soup from Andalusia', 'Supă rece de roșii din Andaluzia'],
  ['Pizza Margherita', 'Italy', 'Italia', 'Neapolitan flatbread with tomato, mozzarella & basil', 'Preparat napolitan cu roșii, mozzarella și busuioc'],
  ['Tiramisu', 'Italy', 'Italia', 'Coffee-soaked ladyfinger and mascarpone dessert', 'Desert cu pișcoturi în cafea și mascarpone'],
  ['Croissant', 'France', 'Franța', 'Flaky laminated butter pastry', 'Patiserie foietată cu unt'],
  ['Ratatouille', 'France', 'Franța', 'Provençal stewed summer vegetable dish', 'Tocăniță provensală de legume'],
  ['Fondue', 'Switzerland', 'Elveția', 'Melted cheese pot served with bread cubes', 'Brânză topită servită cu cuburi de pâine'],
  ['Goulash', 'Hungary', 'Ungaria', 'Paprika-spiced beef soup/stew', 'Supă/tocăniță picantă de vită cu boia'],
  ['Pierogi', 'Poland', 'Polonia', 'Stuffed boiled or fried dumplings', 'Colțunași umpluți fierți sau prăjiți'],
  ['Moussaka', 'Greece', 'Grecia', 'Layered eggplant and spiced meat bake', 'Preparat stratificat cu vinete și carne'],
  ['Tzatziki', 'Greece', 'Grecia', 'Yogurt, cucumber, and garlic dip', 'Sos de iaurt, castraveți și usturoi'],
  ['Baklava', 'Turkey', 'Turcia', 'Layered filo pastry with nuts and syrup', 'Desert din foi subțiri, nuci și sirop'],
  ['Borscht', 'Ukraine', 'Ucraina', 'Vibrant beetroot soup often topped with sour cream', 'Ciorbă roșie din sfeclă servită cu smântână'],
  ['Sushi', 'Japan', 'Japonia', 'Vinegared rice paired with fish or vegetables', 'Orez cu oțet asociat cu pește sau legume'],
  ['Ramen', 'Japan', 'Japonia', 'Wheat noodle soup in savory broth', 'Supă cu tăiței de grâu în bulion aromat'],
  ['Kimchi', 'South Korea', 'Coreea de Sud', 'Fermented spicy napa cabbage side dish', 'Varză chinezească fermentată picantă'],
  ['Bibimbap', 'South Korea', 'Coreea de Sud', 'Mixed rice bowl with veggies, egg & chili paste', 'Bol de orez cu legume, ou și pastă iute'],
  ['Pad Thai', 'Thailand', 'Thailanda', 'Stir-fried rice noodles with tamarind and peanuts', 'Tăiței de orez trași la tigaie cu alune'],
  ['Pho', 'Vietnam', 'Vietnam', 'Aromatic beef or chicken herb noodle soup', 'Supă aromată de tăiței cu ierburi'],
  ['Peking Duck', 'China', 'China', 'Crispy-skinned roasted duck served with pancakes', 'Rață crocantă servită cu clătite subțiri'],
  ['Butter Chicken', 'India', 'India', 'Chicken in creamy spiced tomato gravy', 'Pui în sos cremos de roșii cu condimente'],
  ['Samosa', 'India', 'India', 'Triangular fried pastry stuffed with spiced fillings', 'Patiserie triunghiulară cu umplutură picantă'],
  ['Hummus', 'Levant', 'Levant', 'Creamy chickpea, tahini, lemon, and garlic dip', 'Pastă cremoasă de năut și susan (tahini)'],
  ['Falafel', 'Egypt', 'Egipt', 'Deep-fried spiced chickpea or fava bean patties', 'Chifteluțe prăjite din năut sau bob'],
  ['Tagine', 'Morocco', 'Maroc', 'Slow-cooked savory stew in a conical clay pot', 'Tocană gătită lent în vas conic de lut'],
  ['Tacos al Pastor', 'Mexico', 'Mexic', 'Corn tortillas with spit-roasted pork and pineapple', 'Tortilla de porumb cu porc și ananas'],
  ['Guacamole', 'Mexico', 'Mexic', 'Mashed avocado dip with lime, cilantro & onion', 'Pastă de avocado cu lime și ceapă'],
  ['Ceviche', 'Peru', 'Peru', 'Raw fish cured in fresh citrus juice', 'Pește marinat în suc proaspăt de citrice'],
  ['Feijoada', 'Brazil', 'Brazilia', 'Hearty black bean and pork stew', 'Tocană consistentă de fasole neagră și porc'],
  ['Asado', 'Argentina', 'Argentina', 'Traditional open-fire grilled beef feast', 'Grătar tradițional de vită pe jar'],
  ['Poutine', 'Canada', 'Canada', 'Fries topped with cheese curds and gravy', 'Cartofi prăjiți cu caș și sos gravy'],
  ['Fish and Chips', 'United Kingdom', 'Regatul Unit', 'Battered fried white fish with thick fries', 'Pește pane cu cartofi prăjiți groși'],
  ['Haggis', 'Scotland', 'Scoția', 'Savory minced sheep offal with oats and spices', 'Preparat tradițional scoțian cu ovăz și mirodenii'],
  ['Pretzel', 'Germany', 'Germania', 'Knot-shaped baked bread crusted with salt', 'Covrig moale copt cu sare grunjoasă'],
  ['Wiener Schnitzel', 'Austria', 'Austria', 'Thin breaded pan-fried veal cutlet', 'Șnițel subțire de vițel în pesmet'],
  ['Pavlova', 'New Zealand', 'Noua Zeelandă', 'Crisp meringue cake topped with cream and fruit', 'Tort de bezea cu frișcă și fructe'],
  ['Koshary', 'Egypt', 'Egipt', 'Comfort mix of rice, pasta, lentils & tomato sauce', 'Amestec de orez, paste, linte și sos de roșii'],
  ['Jollof Rice', 'West Africa', 'Africa de Vest', 'Spiced one-pot tomato and pepper rice', 'Orez aromatizat cu roșii și ardei'],
  ['Mochi', 'Japan', 'Japonia', 'Chewy pounded glutinous rice cake', 'Prăjitură elastică din orez glutinos'],
  ['Churros', 'Spain', 'Spania', 'Ridged fried dough sticks rolled in sugar', 'Aluat prăjit striat cu zahăr și scorțișoară'],
  ['Macarons', 'France', 'Franța', 'Delicate almond meringue sandwich cookies', 'Fursecuri delicate din bezea cu migdale'],
  ['Pastel de Nata', 'Portugal', 'Portugalia', 'Caramelized Portuguese custard tart', 'Tartă portugheză cu cremă de vanilie caramelizată'],
];

const DIAL_CODES: [code: string, en: string, ro: string][] = [
  ['+1', 'USA / Canada', 'SUA / Canada'], ['+20', 'Egypt', 'Egipt'], ['+27', 'South Africa', 'Africa de Sud'],
  ['+30', 'Greece', 'Grecia'], ['+31', 'Netherlands', 'Țările de Jos'], ['+32', 'Belgium', 'Belgia'],
  ['+33', 'France', 'Franța'], ['+34', 'Spain', 'Spania'], ['+36', 'Hungary', 'Ungaria'],
  ['+39', 'Italy', 'Italia'], ['+40', 'Romania', 'România'], ['+41', 'Switzerland', 'Elveția'],
  ['+43', 'Austria', 'Austria'], ['+44', 'United Kingdom', 'Regatul Unit'], ['+45', 'Denmark', 'Danemarca'],
  ['+46', 'Sweden', 'Suedia'], ['+47', 'Norway', 'Norvegia'], ['+48', 'Poland', 'Polonia'],
  ['+49', 'Germany', 'Germania'], ['+52', 'Mexico', 'Mexic'], ['+54', 'Argentina', 'Argentina'],
  ['+55', 'Brazil', 'Brazilia'], ['+61', 'Australia', 'Australia'], ['+64', 'New Zealand', 'Noua Zeelandă'],
  ['+65', 'Singapore', 'Singapore'], ['+66', 'Thailand', 'Thailanda'], ['+81', 'Japan', 'Japonia'],
  ['+82', 'South Korea', 'Coreea de Sud'], ['+86', 'China', 'China'], ['+90', 'Turkey', 'Turcia'],
  ['+91', 'India', 'India'], ['+351', 'Portugal', 'Portugalia'], ['+353', 'Ireland', 'Irlanda'],
  ['+354', 'Iceland', 'Islanda'], ['+358', 'Finland', 'Finlanda'], ['+359', 'Bulgaria', 'Bulgaria'],
  ['+373', 'Moldova', 'Republica Moldova'], ['+380', 'Ukraine', 'Ucraina'], ['+381', 'Serbia', 'Serbia'],
  ['+385', 'Croatia', 'Croația'], ['+420', 'Czechia', 'Cehia'], ['+421', 'Slovakia', 'Slovacia'],
  ['+971', 'UAE', 'EAU'], ['+972', 'Israel', 'Israel'], ['+974', 'Qatar', 'Qatar'],
];

const ROMAN: [roman: string, num: string][] = [
  ['IV', '4'], ['VI', '6'], ['IX', '9'], ['XI', '11'], ['XIV', '14'], ['XV', '15'],
  ['XIX', '19'], ['XXIV', '24'], ['XXIX', '29'], ['XXXV', '35'], ['XL', '40'], ['XLII', '42'],
  ['L', '50'], ['LX', '60'], ['LXIV', '64'], ['LXXV', '75'], ['XC', '90'], ['XCIX', '99'],
  ['C', '100'], ['CXXV', '125'], ['CL', '150'], ['CC', '200'], ['CD', '400'], ['D', '500'],
  ['DC', '600'], ['CM', '900'], ['M', '1000'], ['MCDXCII', '1492'], ['MDCCLXXVI', '1776'],
  ['MDCCCLIX', '1859'], ['MCMXVIII', '1918'], ['MCMXLV', '1945'], ['MCMLXIX', '1969'],
  ['MCMLXXXIX', '1989'], ['MM', '2000'], ['MMXX', '2020'], ['MMXXV', '2025'], ['MMXXX', '2030'],
];

// Zodiac, birthstones & calendar facts (24 × 2 = 48)
const MONTHS_DATA: [mEn: string, mRo: string, stoneEn: string, stoneRo: string, days: string][] = [
  ['January', 'Ianuarie', 'Garnet', 'Granat', '31'],
  ['February', 'Februarie', 'Amethyst', 'Ametist', '28 (29 in leap years)'],
  ['March', 'Martie', 'Aquamarine', 'Acvamarin', '31'],
  ['April', 'Aprilie', 'Diamond', 'Diamant', '30'],
  ['May', 'Mai', 'Emerald', 'Smarald', '31'],
  ['June', 'Iunie', 'Pearl', 'Perlă', '30'],
  ['July', 'Iulie', 'Ruby', 'Rubin', '31'],
  ['August', 'August', 'Peridot', 'Peridot', '31'],
  ['September', 'Septembrie', 'Sapphire', 'Safir', '30'],
  ['October', 'Octombrie', 'Opal', 'Opal', '31'],
  ['November', 'Noiembrie', 'Topaz', 'Topaz', '30'],
  ['December', 'Decembrie', 'Turquoise', 'Turcoaz', '31'],
];

const WEDDING_ANNIV: [yr: string, en: string, ro: string][] = [
  ['1st', 'Paper', 'Hârtie'], ['5th', 'Wood', 'Lemn'], ['10th', 'Tin / Aluminum', 'Cositor / Aluminiu'],
  ['15th', 'Crystal', 'Cristal'], ['20th', 'China / Porcelain', 'Porțelan'], ['25th', 'Silver', 'Argint'],
  ['30th', 'Pearl', 'Perlă'], ['35th', 'Coral', 'Coral'], ['40th', 'Ruby', 'Rubin'],
  ['45th', 'Sapphire', 'Safir'], ['50th', 'Gold', 'Aur'], ['60th', 'Diamond', 'Diamant'],
  ['65th', 'Blue Sapphire', 'Safir albastru'], ['70th', 'Platinum', 'Platină'],
];

const EXTRA_GK: [id: string, qEn: string, qRo: string, aEn: string, aRo: string, poolEn: string[], poolRo: string[], expEn: string, expRo: string][] = [
  ['col-1', 'Mixing blue and yellow pigments creates which secondary color?', 'Ce culoare secundară rezultă din amestecul albastrului cu galben?', 'Green', 'Verde', ['Orange', 'Purple', 'Brown', 'Pink'], ['Portocaliu', 'Violet', 'Maro', 'Roz'], 'Blue and yellow combine to make green.', 'Albastrul și galbenul formează verde.'],
  ['col-2', 'How many cards are in a standard deck (excluding jokers)?', 'Câte cărți are un pachet standard de joc (fără jokeri)?', '52', '52', ['48', '50', '54', '56'], ['48', '50', '54', '56'], 'Four suits of 13 cards total 52.', 'Patru suite a câte 13 cărți totalizează 52.'],
  ['col-3', 'How many squares are on a standard chessboard?', 'Câte pătrate are o tablă standard de șah?', '64', '64', ['48', '56', '72', '81'], ['48', '56', '72', '81'], 'An 8 × 8 grid has 64 squares.', 'O grilă de 8 × 8 conține 64 de pătrate.'],
  ['col-4', 'How many minutes are in one full day?', 'Câte minute are o zi întreagă?', '1,440', '1.440', ['1,200', '1,360', '1,520', '1,680'], ['1.200', '1.360', '1.520', '1.680'], '24 hours × 60 minutes = 1,440.', '24 ore × 60 minute = 1.440.'],
  ['col-5', 'How many weeks are in a standard calendar year?', 'Câte săptămâni întregi are un an calendaristic?', '52', '52', ['48', '50', '54', '56'], ['48', '50', '54', '56'], '365 days equal 52 weeks plus 1 day.', '365 de zile înseamnă 52 de săptămâni plus 1 zi.'],
  ['col-6', 'Which geometric solid has 6 square faces?', 'Ce corp geometric are 6 fețe pătrate egale?', 'Cube', 'Cub', ['Tetrahedron', 'Octahedron', 'Cylinder', 'Prism'], ['Tetraedru', 'Octaedru', 'Cilindru', 'Prismă'], 'A cube has 6 faces, 12 edges, and 8 vertices.', 'Cubul are 6 fețe, 12 muchii și 8 vârfuri.'],
  ['col-7', 'How many degrees is a right angle?', 'Câte grade măsoară un unghi drept?', '90°', '90°', ['45°', '60°', '120°', '180°'], ['45°', '60°', '120°', '180°'], 'A right angle is exactly one quarter of a circle.', 'Unghiul drept reprezintă un sfert de cerc.'],
  ['col-8', 'How many sides does a regular nonagon have?', 'Câte laturi are un enagon (nonagon)?', '9', '9', ['7', '8', '10', '12'], ['7', '8', '10', '12'], 'A nonagon (enneagon) has 9 straight sides.', 'Un nonagon are exact 9 laturi.'],
  ['col-9', 'How many sides does a dodecagon have?', 'Câte laturi are un dodecagon?', '12', '12', ['10', '11', '14', '16'], ['10', '11', '14', '16'], 'Dodeca means twelve in Greek.', 'Dodeca înseamnă doisprezece în greacă.'],
  ['col-10', 'Which color sits between yellow and blue in a rainbow?', 'Ce culoare se află între galben și albastru în curcubeu?', 'Green', 'Verde', ['Red', 'Orange', 'Indigo', 'Violet'], ['Roșu', 'Portocaliu', 'Indigo', 'Violet'], 'ROYGBIV places green between yellow and blue.', 'ROGVAIV plasează verdele între galben și albastru.'],
  ['col-11', 'How many dots are on a standard six-sided die?', 'Câte puncte sunt în total pe un zar clasic cu 6 fețe?', '21', '21', ['18', '20', '22', '24'], ['18', '20', '22', '24'], '1+2+3+4+5+6 = 21 pips.', '1+2+3+4+5+6 = 21 de puncte.'],
  ['col-12', 'Which chess piece can jump over other pieces?', 'Ce piesă de șah poate sări peste celelalte piese?', 'Knight', 'Calul', ['Rook', 'Bishop', 'Queen', 'Pawn'], ['Tura', 'Nebunul', 'Regina', 'Pionul'], 'The knight moves in an L-shape and jumps freely.', 'Calul se deplasează în formă de L.'],
  ['col-13', 'What is the boiling point of pure water at sea level?', 'La ce temperatură fierbe apa pură la nivelul mării?', '100°C', '100°C', ['90°C', '95°C', '105°C', '110°C'], ['90°C', '95°C', '105°C', '110°C'], '100°C equals 212°F at standard pressure.', '100°C echivalează cu 212°F la presiune normală.'],
  ['col-14', 'Which international distress signal uses three dots, three dashes, three dots?', 'Ce semnal SOS în cod Morse are 3 puncte, 3 linii, 3 puncte?', 'SOS', 'SOS', ['MAYDAY', 'CQD', 'PAN', 'QRT'], ['MAYDAY', 'CQD', 'PAN', 'QRT'], '... --- ... encodes SOS clearly without pauses.', '... --- ... codifică SOS în cod Morse.'],
  ['col-15', 'How many stars appear on the flag of the European Union?', 'Câte stele sunt pe steagul Uniunii Europene?', '12', '12', ['15', '20', '27', '28'], ['15', '20', '27', '28'], 'The 12 gold stars symbolize unity and harmony.', 'Cele 12 stele simbolizează unitatea și armonia.'],
  ['col-16', 'What shape is a standard international STOP road sign?', 'Ce formă are indicatorul rutier STOP?', 'Octagon', 'Octogon', ['Hexagon', 'Triangle', 'Square', 'Pentagon'], ['Hexagon', 'Triunghi', 'Pătrat', 'Pentagon'], 'The 8-sided octagon makes STOP instantly recognizable.', 'Forma cu 8 laturi face semnul ușor de recunoscut.'],
  ['col-17', 'How many players are on the board in a game of Scrabble maximum?', 'Câte litere se află pe suportul unui jucător de Scrabble?', '7', '7', ['5', '6', '8', '9'], ['5', '6', '8', '9'], 'Each player draws up to 7 letter tiles.', 'Fiecare jucător are cel mult 7 piese pe suport.'],
  ['col-18', 'Which metal stays liquid at standard room temperature?', 'Ce metal este lichid la temperatura camerei?', 'Mercury', 'Mercur', ['Gallium', 'Sodium', 'Lead', 'Tin'], ['Galiu', 'Sodiu', 'Plumb', 'Staniu'], 'Mercury melts at -38.8°C.', 'Mercurul are punctul de topire la -38,8°C.'],
  ['col-19', 'How many hours are there in a full week?', 'Câte ore sunt într-o săptămână întreagă?', '168', '168', ['144', '156', '172', '180'], ['144', '156', '172', '180'], '7 days × 24 hours = 168 hours.', '7 zile × 24 ore = 168 de ore.'],
  ['col-20', 'What does the Latin abbreviation "e.g." mean?', 'Ce înseamnă abrevierea latină „ex.” / „e.g.”?', 'For example', 'De exemplu', ['That is', 'And others', 'Compare', 'Note well'], ['Adică', 'Și alții', 'Compară', 'Notă bine'], 'Exempli gratia translates to "for example".', 'Exempli gratia se traduce prin „de exemplu”.'],
  ['col-21', 'What does the Latin abbreviation "i.e." mean?', 'Ce înseamnă abrevierea latină „i.e.”?', 'That is', 'Adică', ['For example', 'And so on', 'See above', 'With respect'], ['De exemplu', 'Și așa mai departe', 'Vezi sus', 'Cu respect'], 'Id est means "that is" or "in other words".', 'Id est înseamnă „adică”.'],
  ['col-22', 'Which language family does Romanian belong to?', 'Din ce familie lingvistică face parte limba română?', 'Romance', 'Romanică', ['Slavic', 'Germanic', 'Uralic', 'Baltic'], ['Slavă', 'Germanică', 'Uralică', 'Baltică'], 'Romanian evolved directly from Vulgar Latin.', 'Româna a evoluat direct din latina vulgară.'],
  ['col-23', 'Which calendar is used internationally today?', 'Ce calendar este folosit internațional în prezent?', 'Gregorian', 'Gregorian', ['Julian', 'Mayan', 'Lunar', 'Coptic'], ['Iulian', 'Mayaș', 'Lunar', 'Coptic'], 'Introduced by Pope Gregory XIII in 1582.', 'Introdus de Papa Grigore al XIII-lea în 1582.'],
  ['col-24', 'How many millimeters are in one meter?', 'Câți milimetri sunt într-un metru?', '1,000', '1.000', ['100', '500', '5,000', '10,000'], ['100', '500', '5.000', '10.000'], '1 m = 100 cm = 1,000 mm.', '1 m = 100 cm = 1.000 mm.'],
];

function buildGeneralKnowledge(lang: AppLanguage): TriviaQuestion[] {
  const CAT = 'General Knowledge';
  const out: TriviaQuestion[] = [];

  // NATO (26 × 2 = 52)
  const natoWords = NATO.map((n) => n[1]);
  const natoLetters = NATO.map((n) => n[0]);
  for (const [l, w] of NATO) {
    out.push(makeQuestion({
      id: `mb-gk-nato-${l}-w-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Care este cuvântul de cod NATO pentru litera „${l}”?` : `What is the NATO phonetic code word for the letter "${l}"?`,
      correct: w, distractors: pickDistractors(w, natoWords, `gk-nato-w-${l}-${lang}`),
      explanation: lang === 'ro' ? `În alfabetul NATO, litera ${l} se transmite ca „${w}”.` : `In the NATO phonetic alphabet, ${l} is "${w}".`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-nato-${l}-l-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce literă reprezintă cuvântul NATO „${w}”?` : `Which letter corresponds to the NATO word "${w}"?`,
      correct: l, distractors: pickDistractors(l, natoLetters, `gk-nato-l-${l}-${lang}`),
      explanation: lang === 'ro' ? `„${w}” corespunde literei ${l}.` : `"${w}" stands for the letter ${l}.`,
    }));
  }

  // Greek (24 × 3 = 72)
  const gNames = GREEK.map((g) => (lang === 'ro' ? g[3] : g[2]));
  const gUppers = GREEK.map((g) => g[0]);
  const gLowers = GREEK.map((g) => g[1]);
  for (const [up, lo, en, ro] of GREEK) {
    const name = lang === 'ro' ? ro : en;
    out.push(makeQuestion({
      id: `mb-gk-gr-${en.toLowerCase()}-n-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Cum se numește litera grecească „${up} / ${lo}”?` : `What is the name of the Greek letter "${up} / ${lo}"?`,
      correct: name, distractors: pickDistractors(name, gNames, `gk-gr-n-${en}-${lang}`),
      explanation: lang === 'ro' ? `Simbolul ${up} (${lo}) se numește ${name}.` : `${up} (${lo}) is the Greek letter ${name}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-gr-${en.toLowerCase()}-u-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Care este majuscula literei grecești ${name}?` : `What is the uppercase symbol for the Greek letter ${name}?`,
      correct: up, distractors: pickDistractors(up, gUppers, `gk-gr-u-${en}-${lang}`),
      explanation: lang === 'ro' ? `Litera ${name} are majuscula ${up} și minuscula ${lo}.` : `${name} is written ${up} (uppercase) and ${lo} (lowercase).`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-gr-${en.toLowerCase()}-l-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Care este minuscula literei grecești ${name}?` : `What is the lowercase symbol for the Greek letter ${name}?`,
      correct: lo, distractors: pickDistractors(lo, gLowers, `gk-gr-l-${en}-${lang}`),
      explanation: lang === 'ro' ? `Minuscula literei ${name} este ${lo}.` : `The lowercase form of ${name} is ${lo}.`,
    }));
  }

  // SI Prefixes (20 × 3 = 60)
  const siNames = SI_PREFIXES.map((p) => p[1]);
  const siSyms = SI_PREFIXES.map((p) => p[0]);
  const siPows = SI_PREFIXES.map((p) => p[2]);
  for (const [sym, name, pow, fac] of SI_PREFIXES) {
    out.push(makeQuestion({
      id: `mb-gk-sip-${name}-p-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce putere a lui 10 reprezintă prefixul SI „${name}-”?` : `Which power of 10 corresponds to the SI prefix "${name}-"?`,
      correct: pow, distractors: pickDistractors(pow, siPows, `gk-sip-p-${name}-${lang}`),
      explanation: lang === 'ro' ? `Prefixul ${name} (${sym}) reprezintă factorul ${pow}.` : `The prefix ${name} (${sym}) denotes ${pow} (${fac}).`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-sip-${name}-s-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Care este simbolul prefixului SI „${name}-”?` : `What is the symbol for the SI prefix "${name}-"?`,
      correct: sym, distractors: pickDistractors(sym, siSyms, `gk-sip-s-${name}-${lang}`),
      explanation: lang === 'ro' ? `Prefixul ${name} (${pow}) se notează cu „${sym}”.` : `${name} (${pow}) uses the symbol "${sym}".`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-sip-${name}-n-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce prefix SI corespunde valorii ${pow}?` : `Which SI prefix denotes a factor of ${pow}?`,
      correct: name, distractors: pickDistractors(name, siNames, `gk-sip-n-${name}-${lang}`),
      explanation: lang === 'ro' ? `${pow} se exprimă prin prefixul ${name} (${sym}).` : `${pow} is represented by the SI prefix ${name} (${sym}).`,
    }));
  }

  // Ologies (45 × 2 = 90)
  const ologNames = OLOGIES.map((o) => (lang === 'ro' ? o[1] : o[0]));
  const ologTopics = OLOGIES.map((o) => (lang === 'ro' ? o[3] : o[2]));
  for (const [en, ro, tEn, tRo] of OLOGIES) {
    const name = lang === 'ro' ? ro : en;
    const topic = lang === 'ro' ? tRo : tEn;
    const key = en.toLowerCase();
    out.push(makeQuestion({
      id: `mb-gk-ol-${key}-t-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce studiază disciplina numită ${name.toLowerCase()}?` : `What does ${name.toLowerCase()} study?`,
      correct: topic, distractors: pickDistractors(topic, ologTopics, `gk-ol-t-${key}-${lang}`),
      explanation: lang === 'ro' ? `${name} este știința care studiază: ${topic.toLowerCase()}.` : `${name} is the study of ${topic.toLowerCase()}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-ol-${key}-n-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Cum se numește știința care studiază: ${topic.toLowerCase()}?` : `What is the study of ${topic.toLowerCase()} called?`,
      correct: name, distractors: pickDistractors(name, ologNames, `gk-ol-n-${key}-${lang}`),
      explanation: lang === 'ro' ? `Termenul corect pentru studiul subiectului „${topic.toLowerCase()}” este ${name}.` : `The field focused on ${topic.toLowerCase()} is ${name}.`,
    }));
  }

  // Phobias (40 × 2 = 80)
  const phoNames = PHOBIAS.map((p) => (lang === 'ro' ? p[1] : p[0]));
  const phoFears = PHOBIAS.map((p) => (lang === 'ro' ? p[3] : p[2]));
  for (const [en, ro, fEn, fRo] of PHOBIAS) {
    const name = lang === 'ro' ? ro : en;
    const fear = lang === 'ro' ? fRo : fEn;
    const key = en.toLowerCase();
    out.push(makeQuestion({
      id: `mb-gk-ph-${key}-f-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Față de ce manifestă teamă o persoană cu ${name.toLowerCase()}?` : `What is ${name.toLowerCase()} the fear of?`,
      correct: fear, distractors: pickDistractors(fear, phoFears, `gk-ph-f-${key}-${lang}`),
      explanation: lang === 'ro' ? `${name} reprezintă teama intensă de ${fear.toLowerCase()}.` : `${name} is an irrational fear of ${fear.toLowerCase()}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-ph-${key}-n-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Cum se numește teama persistentă de ${fear.toLowerCase()}?` : `What term describes the fear of ${fear.toLowerCase()}?`,
      correct: name, distractors: pickDistractors(name, phoNames, `gk-ph-n-${key}-${lang}`),
      explanation: lang === 'ro' ? `Teama de ${fear.toLowerCase()} se numește ${name}.` : `The fear of ${fear.toLowerCase()} is called ${name}.`,
    }));
  }

  // Languages (45 × 3 = 135)
  const lScripts = Array.from(new Set(LANGUAGES.map((l) => (lang === 'ro' ? l[4] : l[3]))));
  const lFams = Array.from(new Set(LANGUAGES.map((l) => (lang === 'ro' ? l[6] : l[5]))));
  const lPlaces = Array.from(new Set(LANGUAGES.map((l) => (lang === 'ro' ? l[8] : l[7]))));
  for (const [id, en, ro, sEn, sRo, fEn, fRo, pEn, pRo] of LANGUAGES) {
    const name = lang === 'ro' ? ro : en;
    const scr = lang === 'ro' ? sRo : sEn;
    const fam = lang === 'ro' ? fRo : fEn;
    const plc = lang === 'ro' ? pRo : pEn;
    out.push(makeQuestion({
      id: `mb-gk-ln-${id}-f-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Din ce familie lingvistică face parte limba ${name}?` : `Which language family does ${name} belong to?`,
      correct: fam, distractors: pickDistractors(fam, lFams, `gk-ln-f-${id}-${lang}`),
      explanation: lang === 'ro' ? `Limba ${name} (${plc}) aparține familiei ${fam}.` : `${name} (${plc}) is part of the ${fam} language family.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-ln-${id}-s-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce sistem de scriere utilizează în mod tradițional limba ${name}?` : `Which writing system is primarily used for ${name}?`,
      correct: scr, distractors: pickDistractors(scr, lScripts, `gk-ln-s-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} folosește scrierea ${scr}.` : `${name} is written using the ${scr} script.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-ln-${id}-p-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Unde este vorbită în principal limba ${name}?` : `Where is ${name} primarily spoken?`,
      correct: plc, distractors: pickDistractors(plc, lPlaces, `gk-ln-p-${id}-${lang}`),
      explanation: lang === 'ro' ? `Limba ${name} este asociată în principal cu ${plc}.` : `${name} is mainly spoken in ${plc}.`,
    }));
  }

  // Airports (50 × 2 = 100)
  const apCodes = AIRPORTS.map((a) => a[0]);
  const apCities = AIRPORTS.map((a) => a[1]);
  for (const [code, city, cEn, cRo] of AIRPORTS) {
    const country = lang === 'ro' ? cRo : cEn;
    out.push(makeQuestion({
      id: `mb-gk-ap-${code}-c-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce oraș deservește aeroportul cu codul IATA „${code}”?` : `Which city is served by the airport with IATA code "${code}"?`,
      correct: city, distractors: pickDistractors(city, apCities, `gk-ap-c-${code}-${lang}`),
      explanation: lang === 'ro' ? `Codul IATA ${code} aparține aeroportului principal din ${city} (${country}).` : `IATA code ${code} identifies the major airport in ${city}, ${country}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-ap-${code}-k-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Care este codul IATA al aeroportului principal din ${city}?` : `What is the IATA airport code for ${city}'s main hub?`,
      correct: code, distractors: pickDistractors(code, apCodes, `gk-ap-k-${code}-${lang}`),
      explanation: lang === 'ro' ? `Aeroportul din ${city} (${country}) are codul ${code}.` : `${city} (${country}) uses the IATA code ${code}.`,
    }));
  }

  // Currency codes (50 × 3 = 150)
  const cCodes = CURRENCY_CODES.map((c) => c[0]);
  const cNames = CURRENCY_CODES.map((c) => (lang === 'ro' ? c[2] : c[1]));
  const cSyms = Array.from(new Set(CURRENCY_CODES.map((c) => c[3])));
  for (const [code, nEn, nRo, sym] of CURRENCY_CODES) {
    const name = lang === 'ro' ? nRo : nEn;
    out.push(makeQuestion({
      id: `mb-gk-cr-${code}-n-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce monedă are codul ISO „${code}”?` : `Which currency uses the ISO 4217 code "${code}"?`,
      correct: name, distractors: pickDistractors(name, cNames, `gk-cr-n-${code}-${lang}`),
      explanation: lang === 'ro' ? `Codul ${code} (${sym}) desemnează moneda ${name}.` : `ISO code ${code} (${sym}) represents the ${name}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-cr-${code}-k-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Care este codul bancar ISO pentru ${name}?` : `What is the three-letter ISO code for the ${name}?`,
      correct: code, distractors: pickDistractors(code, cCodes, `gk-cr-k-${code}-${lang}`),
      explanation: lang === 'ro' ? `${name} are codul internațional ${code}.` : `The ${name} uses ISO code ${code}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-cr-${code}-s-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce simbol uzual este asociat monedei ${name} (${code})?` : `Which symbol is commonly used for the ${name} (${code})?`,
      correct: sym, distractors: pickDistractors(sym, cSyms, `gk-cr-s-${code}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${code}) folosește simbolul ${sym}.` : `${name} (${code}) uses the symbol ${sym}.`,
    }));
  }

  // Dishes (45 × 2 = 90)
  const dOrigins = Array.from(new Set(DISHES.map((d) => (lang === 'ro' ? d[2] : d[1]))));
  const dNames = DISHES.map((d) => d[0]);
  for (const [dish, oEn, oRo, descEn, descRo] of DISHES) {
    const origin = lang === 'ro' ? oRo : oEn;
    const desc = lang === 'ro' ? descRo : descEn;
    const key = dish.toLowerCase().replace(/[^a-z0-9]+/g, '');
    out.push(makeQuestion({
      id: `mb-gk-ds-${key}-o-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Cu ce țară sau regiune este asociat preparatul „${dish}”?` : `Which country or region is "${dish}" traditionally from?`,
      correct: origin, distractors: pickDistractors(origin, dOrigins, `gk-ds-o-${key}-${lang}`),
      explanation: lang === 'ro' ? `${dish} (${desc}) este specific bucătăriei din ${origin}.` : `${dish} (${desc}) originates from ${origin}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-ds-${key}-d-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce preparat tradițional din ${origin} este descris astfel: ${desc}?` : `Which traditional dish from ${origin} is described as: ${desc}?`,
      correct: dish, distractors: pickDistractors(dish, dNames, `gk-ds-d-${key}-${lang}`),
      explanation: lang === 'ro' ? `Descrierea corespunde preparatului ${dish}.` : `That description matches ${dish}.`,
    }));
  }

  // Dial codes (45 × 2 = 90)
  const dCodes = DIAL_CODES.map((d) => d[0]);
  const dCountries = DIAL_CODES.map((d) => (lang === 'ro' ? d[2] : d[1]));
  for (const [code, en, ro] of DIAL_CODES) {
    const country = lang === 'ro' ? ro : en;
    const key = code.replace('+', '');
    out.push(makeQuestion({
      id: `mb-gk-dl-${key}-c-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Cărei țări îi aparține prefixul telefonic internațional ${code}?` : `Which country uses the international dialing code ${code}?`,
      correct: country, distractors: pickDistractors(country, dCountries, `gk-dl-c-${key}-${lang}`),
      explanation: lang === 'ro' ? `Prefixul ${code} corespunde statului ${country}.` : `Dialing code ${code} belongs to ${country}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-dl-${key}-k-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Care este prefixul telefonic internațional pentru ${country}?` : `What is the international calling code for ${country}?`,
      correct: code, distractors: pickDistractors(code, dCodes, `gk-dl-k-${key}-${lang}`),
      explanation: lang === 'ro' ? `Pentru a apela ${country} se folosește prefixul ${code}.` : `Calls to ${country} use the country code ${code}.`,
    }));
  }

  // Roman numerals (38 × 2 = 76)
  const romPool = ROMAN.map((r) => r[0]);
  const numPool = ROMAN.map((r) => r[1]);
  for (const [rom, num] of ROMAN) {
    out.push(makeQuestion({
      id: `mb-gk-rm-${num}-v-${lang}`, category: CAT, difficulty: Number(num) <= 100 ? 'easy' : 'hard', language: lang,
      text: lang === 'ro' ? `Ce număr arab reprezintă cifra romană „${rom}”?` : `What Arabic number does the Roman numeral "${rom}" represent?`,
      correct: num, distractors: pickDistractors(num, numPool, `gk-rm-v-${num}-${lang}`),
      explanation: lang === 'ro' ? `Scrierea romană ${rom} este egală cu ${num}.` : `Roman numeral ${rom} equals ${num}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-rm-${num}-r-${lang}`, category: CAT, difficulty: Number(num) <= 100 ? 'medium' : 'expert', language: lang,
      text: lang === 'ro' ? `Cum se scrie numărul ${num} cu cifre romane?` : `How is ${num} written in Roman numerals?`,
      correct: rom, distractors: pickDistractors(rom, romPool, `gk-rm-r-${num}-${lang}`),
      explanation: lang === 'ro' ? `Numărul ${num} se scrie ${rom} în notație romană.` : `${num} is written as ${rom} in Roman numerals.`,
    }));
  }

  // Months & birthstones (12 × 2 = 24)
  const stonesPool = MONTHS_DATA.map((m) => (lang === 'ro' ? m[3] : m[2]));
  const monthsPool = MONTHS_DATA.map((m) => (lang === 'ro' ? m[1] : m[0]));
  for (const [mEn, mRo, sEn, sRo, days] of MONTHS_DATA) {
    const month = lang === 'ro' ? mRo : mEn;
    const stone = lang === 'ro' ? sRo : sEn;
    out.push(makeQuestion({
      id: `mb-gk-mo-${mEn.toLowerCase()}-s-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Care este piatra prețioasă tradițională a lunii ${month}?` : `What is the traditional birthstone for ${month}?`,
      correct: stone, distractors: pickDistractors(stone, stonesPool, `gk-mo-s-${mEn}-${lang}`),
      explanation: lang === 'ro' ? `${month} (${days} zile) este asociată cu ${stone.toLowerCase()}.` : `${month} (${days} days) is traditionally associated with ${stone}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-mo-${mEn.toLowerCase()}-m-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `${stone} este piatra tradițională a cărei luni?` : `${stone} is the traditional birthstone of which month?`,
      correct: month, distractors: pickDistractors(month, monthsPool, `gk-mo-m-${mEn}-${lang}`),
      explanation: lang === 'ro' ? `${stone} este piatra specifică lunii ${month}.` : `${stone} represents the month of ${month}.`,
    }));
  }

  // Anniversaries (14 × 2 = 28)
  const annMats = WEDDING_ANNIV.map((a) => (lang === 'ro' ? a[2] : a[1]));
  const annYrs = WEDDING_ANNIV.map((a) => a[0]);
  for (const [yr, mEn, mRo] of WEDDING_ANNIV) {
    const mat = lang === 'ro' ? mRo : mEn;
    const yrLabel = lang === 'ro' ? `a ${parseInt(yr, 10)}-a` : yr;
    out.push(makeQuestion({
      id: `mb-gk-an-${parseInt(yr, 10)}-m-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce simbol tradițional corespunde nunții de ${yrLabel} aniversare?` : `What traditional material marks a ${yr} wedding anniversary?`,
      correct: mat, distractors: pickDistractors(mat, annMats, `gk-an-m-${yr}-${lang}`),
      explanation: lang === 'ro' ? `Aniversarea de ${yrLabel} poartă numele de nunta de ${mat.toLowerCase()}.` : `The ${yr} anniversary is traditionally celebrated with ${mat}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gk-an-${parseInt(yr, 10)}-y-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `La câți ani de căsătorie se sărbătorește nunta de ${mat.toLowerCase()}?` : `Which wedding anniversary is traditionally symbolized by ${mat}?`,
      correct: yr, distractors: pickDistractors(yr, annYrs, `gk-an-y-${yr}-${lang}`),
      explanation: lang === 'ro' ? `Nunta de ${mat.toLowerCase()} marchează aniversarea de ${yrLabel}.` : `${mat} symbolizes the ${yr} wedding anniversary.`,
    }));
  }

  // Curated GK bonus (24)
  for (const [id, qEn, qRo, aEn, aRo, pEn, pRo, eEn, eRo] of EXTRA_GK) {
    const correct = lang === 'ro' ? aRo : aEn;
    const pool = lang === 'ro' ? pRo : pEn;
    out.push(makeQuestion({
      id: `mb-gk-ex-${id}-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? qRo : qEn,
      correct,
      distractors: pickDistractors(correct, pool, `gk-ex-${id}-${lang}`),
      explanation: lang === 'ro' ? eRo : eEn,
    }));
  }

  return out;
}

export const GENERAL_KNOWLEDGE_MEGA_EN = buildGeneralKnowledge('en');
export const GENERAL_KNOWLEDGE_MEGA_RO = buildGeneralKnowledge('ro');
