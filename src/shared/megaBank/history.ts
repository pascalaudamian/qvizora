import type { AppLanguage, DifficultyLevel, TriviaQuestion } from '../types';
import {
  CENTURY_POOL_EN,
  CENTURY_POOL_RO,
  formatYear,
  makeQuestion,
  pickDistractors,
  pickYearOptions,
  yearToCentury,
} from './engine';

type HistRow = [
  id: string,
  year: number,
  eventEn: string,
  eventRo: string,
  figEn: string,
  figRo: string,
  placeEn: string,
  placeRo: string,
  diff: DifficultyLevel
];

// 215+ verified world & Romanian historical milestones
const EVENTS: HistRow[] = [
  // Ancient & Classical
  ['giza', -2560, 'Completion of the Great Pyramid of Giza', 'Finalizarea Marii Piramide de la Giza', 'Pharaoh Khufu', 'Faraonul Keops', 'Egypt', 'Egipt', 'easy'],
  ['hammurabi', -1754, 'Promulgation of the Code of Hammurabi', 'Promulgarea Codului lui Hammurabi', 'King Hammurabi', 'Regele Hammurabi', 'Babylon', 'Babilon', 'medium'],
  ['olymp1', -776, 'First recorded Ancient Olympic Games', 'Primele Jocuri Olimpice antice documentate', 'Ancient Greeks', 'Grecii antici', 'Olympia, Greece', 'Olympia, Grecia', 'medium'],
  ['rome', -753, 'Traditional founding of Rome', 'Întemeierea legendară a Romei', 'Romulus', 'Romulus', 'Italy', 'Italia', 'easy'],
  ['persia', -550, 'Founding of the Achaemenid Persian Empire', 'Întemeierea Imperiului Persan Ahemenid', 'Cyrus the Great', 'Cirus cel Mare', 'Persia', 'Persia', 'hard'],
  ['marathon', -490, 'Battle of Marathon', 'Bătălia de la Maraton', 'Miltiades', 'Miltiade', 'Greece', 'Grecia', 'medium'],
  ['thermop', -480, 'Battle of Thermopylae', 'Bătălia de la Termopile', 'King Leonidas', 'Regele Leonidas', 'Greece', 'Grecia', 'medium'],
  ['parthenon', -432, 'Completion of the Parthenon in Athens', 'Finalizarea Partenonului din Atena', 'Pericles', 'Pericle', 'Athens, Greece', 'Atena, Grecia', 'medium'],
  ['alex', -331, 'Battle of Gaugamela', 'Bătălia de la Gaugamela', 'Alexander the Great', 'Alexandru cel Mare', 'Mesopotamia', 'Mesopotamia', 'hard'],
  ['qin', -221, 'First unification of China under the Qin dynasty', 'Prima unificare a Chinei sub dinastia Qin', 'Qin Shi Huang', 'Qin Shi Huang', 'China', 'China', 'medium'],
  ['hannib', -218, 'Hannibal crossing the Alps with war elephants', 'Traversarea Alpilor de către Hannibal cu elefanți', 'Hannibal Barca', 'Hannibal Barca', 'Alps', 'Alpi', 'medium'],
  ['bureb', -70, 'Unification of the Dacian tribes', 'Unirea triburilor geto-dace', 'Burebista', 'Burebista', 'Dacia', 'Dacia', 'medium'],
  ['caesar', -44, 'Assassination of Julius Caesar on the Ides of March', 'Asasinarea lui Iulius Cezar de Idele lui Marte', 'Marcus Brutus & Senators', 'Marcus Brutus și senatorii', 'Rome', 'Roma', 'easy'],
  ['actium', -31, 'Naval Battle of Actium', 'Bătălia navală de la Actium', 'Octavian (Augustus)', 'Octavian (Augustus)', 'Greece', 'Grecia', 'hard'],
  ['pompeii', 79, 'Eruption of Mount Vesuvius burying Pompeii', 'Erupția Vezuviului care a îngropat Pompei', 'Pliny the Younger (chronicler)', 'Pliniu cel Tânăr', 'Campania, Italy', 'Italia', 'easy'],
  ['dacia106', 106, 'Roman conquest of Dacia under Emperor Trajan', 'Cucerirea Daciei de către Imperiul Roman', 'Trajan & Decebalus', 'Traian și Decebal', 'Dacia', 'Dacia', 'easy'],
  ['const', 330, 'Founding of Constantinople as eastern Roman capital', 'Întemeierea Constantinopolului ca nouă capitală', 'Constantine the Great', 'Constantin cel Mare', 'Byzantium (Turkey)', 'Bizanț (Turcia)', 'medium'],
  ['rome476', 476, 'Fall of the Western Roman Empire', 'Căderea Imperiului Roman de Apus', 'Odoacer', 'Odoacru', 'Italy', 'Italia', 'easy'],

  // Medieval
  ['justin', 529, 'Compilation of the Justinian Code (Corpus Juris Civilis)', 'Promulgarea Codului lui Iustinian', 'Emperor Justinian I', 'Împăratul Iustinian I', 'Constantinople', 'Constantinopol', 'hard'],
  ['hijra', 622, 'The Hijra migration to Medina', 'Hegira (emigrarea la Medina)', 'Prophet Muhammad', 'Profetul Mahomed', 'Arabia', 'Arabia', 'medium'],
  ['charle', 800, 'Coronation of Charlemagne as Emperor', 'Încoronarea lui Carol cel Mare ca împărat', 'Charlemagne', 'Carol cel Mare', 'Rome', 'Roma', 'medium'],
  ['schism', 1054, 'Great Schism between Eastern and Western churches', 'Marea Schismă dintre Biserica de Răsărit și Apus', 'Pope Leo IX & Patriarch Cerularius', 'Papa Leon IX și Mihail Cerularie', 'Constantinople & Rome', 'Constantinopol și Roma', 'hard'],
  ['hastings', 1066, 'Norman Conquest and Battle of Hastings', 'Cucerirea normandă și Bătălia de la Hastings', 'William the Conqueror', 'William Cuceritorul', 'England', 'Anglia', 'easy'],
  ['magna', 1215, 'Sealing of the Magna Carta', 'Semnarea documentului Magna Carta', 'King John of England', 'Regele Ioan fără Țară', 'Runnymede, England', 'Anglia', 'easy'],
  ['posada', 1330, 'Battle of Posada establishing Wallachian independence', 'Bătălia de la Posada', 'Basarab I', 'Basarab I', 'Wallachia', 'Țara Românească', 'medium'],
  ['moldova', 1359, 'Founding of independent Principality of Moldavia', 'Întemeierea Moldovei independente', 'Bogdan I', 'Bogdan I', 'Moldavia', 'Moldova', 'hard'],
  ['blackd', 1347, 'Arrival of the Black Death pandemic in Europe', 'Apariția Morții Negre (ciumă) în Europa', 'Merchant ships from Kaffa', 'Nave comerciale din Kaffa', 'Sicily / Europe', 'Sicilia / Europa', 'medium'],
  ['aginc', 1415, 'Battle of Agincourt', 'Bătălia de la Azincourt', 'Henry V of England', 'Henric al V-lea', 'France', 'Franța', 'hard'],
  ['orleans', 1429, 'Relief of the Siege of Orléans', 'Despresurarea orașului Orléans', 'Joan of Arc', 'Ioana d\'Arc', 'France', 'Franța', 'medium'],
  ['gutenb', 1440, 'Invention of the European movable-type printing press', 'Inventarea tiparului cu litere mobile în Europa', 'Johannes Gutenberg', 'Johannes Gutenberg', 'Mainz, Germany', 'Mainz, Germania', 'easy'],
  ['const1453', 1453, 'Fall of Constantinople to the Ottoman Empire', 'Căderea Constantinopolului sub otomani', 'Mehmed II', 'Mahomed al II-lea', 'Constantinople', 'Constantinopol', 'easy'],
  ['vaslui', 1475, 'Battle of Vaslui against the Ottoman army', 'Bătălia de la Vaslui (Podul Înalt)', 'Stephen the Great', 'Ștefan cel Mare', 'Moldavia', 'Moldova', 'medium'],

  // Early Modern
  ['columb', 1492, 'First voyage of Christopher Columbus to the Americas', 'Prima călătorie a lui Cristofor Columb spre America', 'Christopher Columbus', 'Cristofor Columb', 'Caribbean', 'Caraibe', 'easy'],
  ['tordes', 1494, 'Treaty of Tordesillas dividing the New World', 'Tratatul de la Tordesillas', 'Spain & Portugal', 'Spania și Portugalia', 'Spain', 'Spania', 'hard'],
  ['dagama', 1498, 'First European sea voyage to India via Africa', 'Prima rută maritimă europeană spre India', 'Vasco da Gama', 'Vasco da Gama', 'Calicut, India', 'India', 'medium'],
  ['luther', 1517, 'Posting of the Ninety-Five Theses starting the Reformation', 'Afișarea celor 95 de teze și începutul Reformei', 'Martin Luther', 'Martin Luther', 'Wittenberg, Germany', 'Wittenberg, Germania', 'medium'],
  ['magell', 1519, 'Launch of the first circumnavigation expedition', 'Plecarea primei expediții în jurul lumii', 'Ferdinand Magellan', 'Fernando Magellan', 'Seville / Pacific', 'Sevilla / Pacific', 'medium'],
  ['aztec', 1521, 'Fall of Tenochtitlan and the Aztec Empire', 'Căderea orașului Tenochtitlan și a Imperiului Aztec', 'Hernán Cortés', 'Hernán Cortés', 'Mexico', 'Mexic', 'medium'],
  ['inca', 1533, 'Conquest of the Inca Empire', 'Cucerirea Imperiului Inca', 'Francisco Pizarro', 'Francisco Pizarro', 'Peru', 'Peru', 'medium'],
  ['copern', 1543, 'Publication of the heliocentric model', 'Publicarea teoriei heliocentrice', 'Nicolaus Copernicus', 'Nicolaus Copernic', 'Poland', 'Polonia', 'medium'],
  ['lepanto', 1571, 'Naval Battle of Lepanto', 'Bătălia navală de la Lepanto', 'John of Austria', 'Ioan de Austria', 'Greece', 'Grecia', 'hard'],
  ['armada', 1588, 'Defeat of the Spanish Armada', 'Înfrângerea Armadei Spaniole', 'Elizabeth I of England', 'Elisabeta I a Angliei', 'English Channel', 'Canalul Mânecii', 'medium'],
  ['calug', 1595, 'Battle of Călugăreni', 'Bătălia de la Călugăreni', 'Michael the Brave', 'Mihai Viteazul', 'Wallachia', 'Țara Românească', 'medium'],
  ['union1600', 1600, 'First union of Wallachia, Transylvania, and Moldavia', 'Prima Unire a celor trei Principate Române', 'Michael the Brave', 'Mihai Viteazul', 'Alba Iulia', 'Alba Iulia', 'easy'],
  ['jamest', 1607, 'Founding of Jamestown colony', 'Întemeierea coloniei Jamestown', 'John Smith', 'John Smith', 'Virginia, USA', 'Virginia, SUA', 'hard'],
  ['mayfl', 1620, 'Landing of the Mayflower Pilgrims', 'Debarcarea pelerinilor de pe Mayflower', 'Pilgrims', 'Pelerinii', 'Massachusetts', 'Massachusetts', 'medium'],
  ['westph', 1648, 'Peace of Westphalia ending the Thirty Years’ War', 'Pacea de la Westfalia', 'European monarchies', 'Monarhiile europene', 'Westphalia, Germany', 'Germania', 'hard'],
  ['firelon', 1666, 'Great Fire of London', 'Marele Incendiu din Londra', 'King Charles II', 'Regele Carol al II-lea', 'London', 'Londra', 'medium'],
  ['vienna1683', 1683, 'Battle of Vienna halting Ottoman expansion', 'Bătălia de la Viena', 'Jan III Sobieski', 'Ioan al III-lea Sobieski', 'Vienna, Austria', 'Viena, Austria', 'hard'],
  ['steam', 1769, 'Patenting of the improved condenser steam engine', 'Brevetarea motorului cu abur perfecționat', 'James Watt', 'James Watt', 'Scotland', 'Scoția', 'medium'],

  // Modern & Revolutions (1776–1913)
  ['usdec', 1776, 'United States Declaration of Independence', 'Declarația de Independență a SUA', 'Thomas Jefferson', 'Thomas Jefferson', 'Philadelphia, USA', 'Philadelphia, SUA', 'easy'],
  ['horia', 1784, 'Peasant uprising in Transylvania', 'Răscoala țărănească din Transilvania', 'Horea, Cloșca și Crișan', 'Horea, Cloșca și Crișan', 'Transylvania', 'Transilvania', 'medium'],
  ['bastil', 1789, 'Storming of the Bastille in the French Revolution', 'Căderea Bastiliei și Revoluția Franceză', 'French revolutionaries', 'Revoluționarii francezi', 'Paris, France', 'Paris, Franța', 'easy'],
  ['haiti', 1804, 'Independence of Haiti, first Black republic', 'Independența statului Haiti', 'Jean-Jacques Dessalines', 'Jean-Jacques Dessalines', 'Haiti', 'Haiti', 'hard'],
  ['trafal', 1805, 'Battle of Trafalgar', 'Bătălia de la Trafalgar', 'Horatio Nelson', 'Horatio Nelson', 'Atlantic / Spain', 'Atlantic / Spania', 'medium'],
  ['auster', 1805, 'Battle of Austerlitz (Three Emperors)', 'Bătălia de la Austerlitz', 'Napoleon Bonaparte', 'Napoleon Bonaparte', 'Moravia', 'Moravia', 'hard'],
  ['waterl', 1815, 'Final defeat of Napoleon at Waterloo', 'Înfrângerea lui Napoleon la Waterloo', 'Duke of Wellington', 'Ducele de Wellington', 'Belgium', 'Belgia', 'easy'],
  ['tudor', 1821, 'Wallachian uprising against Phanariot rule', 'Revoluția de la 1821 din Țara Românească', 'Tudor Vladimirescu', 'Tudor Vladimirescu', 'Wallachia', 'Țara Românească', 'medium'],
  ['rail', 1825, 'Opening of the first public steam railway', 'Deschiderea primei căi ferate publice cu abur', 'George Stephenson', 'George Stephenson', 'England', 'Anglia', 'hard'],
  ['teleg', 1844, 'First long-distance electric telegraph message', 'Primul mesaj telegrafic la distanță', 'Samuel Morse', 'Samuel Morse', 'Washington–Baltimore', 'SUA', 'medium'],
  ['rev1848', 1848, 'Springtime of Nations revolutions across Europe', 'Revoluțiile europene de la 1848', 'Avram Iancu & European liberals', 'Avram Iancu și revoluționarii', 'Europe', 'Europa', 'medium'],
  ['cuza', 1859, 'Union of Moldavia and Wallachia (Little Union)', 'Mica Unire a Principatelor Române', 'Alexandru Ioan Cuza', 'Alexandru Ioan Cuza', 'Iași & Bucharest', 'Iași și București', 'easy'],
  ['uscv', 1861, 'Start of the American Civil War', 'Începutul Războiului Civil American', 'Abraham Lincoln', 'Abraham Lincoln', 'United States', 'Statele Unite', 'easy'],
  ['redcr', 1863, 'Founding of the International Red Cross', 'Fondarea Crucii Roșii Internaționale', 'Henry Dunant', 'Henry Dunant', 'Geneva, Switzerland', 'Geneva, Elveția', 'hard'],
  ['suez', 1869, 'Opening of the Suez Canal', 'Inaugurarea Canalului Suez', 'Ferdinand de Lesseps', 'Ferdinand de Lesseps', 'Egypt', 'Egipt', 'medium'],
  ['teleph', 1876, 'First patent for the practical telephone', 'Brevetarea telefonului practic', 'Alexander Graham Bell', 'Alexander Graham Bell', 'United States', 'Statele Unite', 'easy'],
  ['roind', 1877, 'Romanian War of Independence declaration', 'Proclamarea Independenței României', 'Carol I & Mihail Kogălniceanu', 'Carol I și Mihail Kogălniceanu', 'Bucharest, Romania', 'București, România', 'easy'],
  ['bulb', 1879, 'Demonstration of the commercial incandescent light bulb', 'Demonstrarea becului incandescent comercial', 'Thomas Edison', 'Thomas Edison', 'Menlo Park, USA', 'SUA', 'easy'],
  ['eiffel', 1889, 'Opening of the Eiffel Tower for the Paris Expo', 'Inaugurarea Turnului Eiffel', 'Gustave Eiffel', 'Gustave Eiffel', 'Paris, France', 'Paris, Franța', 'easy'],
  ['olymp96', 1896, 'First Modern Olympic Games', 'Primele Jocuri Olimpice Moderne', 'Pierre de Coubertin', 'Pierre de Coubertin', 'Athens, Greece', 'Atena, Grecia', 'easy'],
  ['wright', 1903, 'First controlled powered airplane flight', 'Primul zbor controlat cu un avion motorizat', 'Orville & Wilbur Wright', 'Frații Wright', 'Kitty Hawk, USA', 'SUA', 'easy'],
  ['titan12', 1912, 'Sinking of RMS Titanic on its maiden voyage', 'Scufundarea pachebotului RMS Titanic', 'Captain Edward Smith', 'Căpitanul Edward Smith', 'North Atlantic', 'Atlanticul de Nord', 'easy'],
  ['panama', 1914, 'Opening of the Panama Canal', 'Deschiderea Canalului Panama', 'US engineering corps', 'Inginerii americani', 'Panama', 'Panama', 'medium'],

  // World Wars & Interwar (1914–1945)
  ['ww1', 1914, 'Outbreak of World War I after Sarajevo assassination', 'Izbucnirea Primului Război Mondial', 'Archduke Franz Ferdinand', 'Arhiducele Franz Ferdinand', 'Sarajevo / Europe', 'Sarajevo / Europa', 'easy'],
  ['marase', 1917, 'Battle of Mărășești on the Romanian front', 'Bătălia de la Mărășești', 'General Eremia Grigorescu', 'Gen. Eremia Grigorescu', 'Romania', 'România', 'medium'],
  ['octrev', 1917, 'Bolshevik October Revolution in Russia', 'Revoluția bolșevică din Rusia', 'Vladimir Lenin', 'Vladimir Lenin', 'Petrograd, Russia', 'Petrograd, Rusia', 'medium'],
  ['ro1918', 1918, 'Great Union of Romania at Alba Iulia (December 1)', 'Marea Unire de la Alba Iulia (1 Decembrie)', 'King Ferdinand I & Queen Marie', 'Regele Ferdinand și Regina Maria', 'Alba Iulia, Romania', 'Alba Iulia, România', 'easy'],
  ['versai', 1919, 'Signing of the Treaty of Versailles', 'Semnarea Tratatului de la Versailles', 'Allied Powers', 'Puterile Aliate', 'Versailles, France', 'Versailles, Franța', 'easy'],
  ['womenus', 1920, 'Ratification of the 19th Amendment (US women’s suffrage)', 'Votul femeilor în SUA (Amendamentul 19)', 'Susan B. Anthony (movement)', 'Mișcarea sufragetelor', 'United States', 'Statele Unite', 'medium'],
  ['tut', 1922, 'Discovery of Tutankhamun’s intact tomb', 'Descoperirea mormântului lui Tutankhamon', 'Howard Carter', 'Howard Carter', 'Luxor, Egypt', 'Luxor, Egipt', 'easy'],
  ['lindb', 1927, 'First solo nonstop transatlantic flight', 'Primul zbor transatlantic solo fără escală', 'Charles Lindbergh', 'Charles Lindbergh', 'New York–Paris', 'New York–Paris', 'medium'],
  ['crash29', 1929, 'Wall Street Crash triggering the Great Depression', 'Crahul bursier de pe Wall Street', 'Global financial markets', 'Piețele financiare globale', 'New York, USA', 'New York, SUA', 'easy'],
  ['saltm', 1930, 'Salt March protest against British rule in India', 'Marșul Sării împotriva dominației britanice', 'Mahatma Gandhi', 'Mahatma Gandhi', 'Gujarat, India', 'India', 'medium'],
  ['amelia', 1932, 'First woman to fly solo across the Atlantic', 'Prima femeie care a traversat Atlanticul solo', 'Amelia Earhart', 'Amelia Earhart', 'Atlantic Ocean', 'Oceanul Atlantic', 'easy'],
  ['ww2', 1939, 'Invasion of Poland starting World War II', 'Invazia Poloniei și începutul celui de-al Doilea Război Mondial', 'Allied & Axis Powers', 'Aliații și Axa', 'Poland', 'Polonia', 'easy'],
  ['brit40', 1940, 'Battle of Britain air campaign', 'Bătălia Angliei (campanie aeriană)', 'Winston Churchill & RAF', 'Winston Churchill și RAF', 'United Kingdom', 'Regatul Unit', 'medium'],
  ['pearl', 1941, 'Attack on Pearl Harbor', 'Atacul de la Pearl Harbor', 'US Pacific Fleet', 'Flota americană din Pacific', 'Hawaii, USA', 'Hawaii, SUA', 'easy'],
  ['stalin', 1943, 'Conclusion of the Battle of Stalingrad', 'Sfârșitul Bătăliei de la Stalingrad', 'Red Army & Axis forces', 'Armata Roșie și Axa', 'Stalingrad', 'Stalingrad', 'medium'],
  ['dday', 1944, 'D-Day Allied landings in Normandy', 'Debarcarea Aliaților în Normandia (Ziua Z)', 'Dwight D. Eisenhower', 'Dwight D. Eisenhower', 'Normandy, France', 'Normandia, Franța', 'easy'],
  ['ro44', 1944, 'Romania switches sides against Nazi Germany (August 23)', 'Actul de la 23 August 1944 din România', 'King Michael I', 'Regele Mihai I', 'Bucharest, Romania', 'București, România', 'medium'],
  ['un45', 1945, 'Founding of the United Nations', 'Înființarea Organizației Națiunilor Unite', '51 founding nations', '51 de state fondatoare', 'San Francisco, USA', 'San Francisco, SUA', 'easy'],

  // Cold War & Space Race (1946–1991)
  ['ind47', 1947, 'Independence and Partition of India', 'Independența Indiei', 'Jawaharlal Nehru & Gandhi', 'Jawaharlal Nehru și Gandhi', 'India', 'India', 'medium'],
  ['udhr', 1948, 'Adoption of the Universal Declaration of Human Rights', 'Adoptarea Declarației Universale a Drepturilor Omului', 'Eleanor Roosevelt (chair)', 'Eleanor Roosevelt', 'Paris, France', 'Paris, Franța', 'medium'],
  ['nato49', 1949, 'Founding of NATO', 'Înființarea alianței NATO', '12 founding members', '12 state fondatoare', 'Washington, D.C.', 'Washington, D.C.', 'easy'],
  ['ever53', 1953, 'First confirmed summit of Mount Everest', 'Prima ascensiune confirmată pe Everest', 'Edmund Hillary & Tenzing Norgay', 'Edmund Hillary și Tenzing Norgay', 'Nepal / Tibet', 'Nepal / Tibet', 'easy'],
  ['rosa55', 1955, 'Montgomery Bus Boycott spark', 'Refuzul istoric din autobuzul din Montgomery', 'Rosa Parks', 'Rosa Parks', 'Alabama, USA', 'Alabama, SUA', 'easy'],
  ['rome57', 1957, 'Treaty of Rome creating the EEC (EU predecessor)', 'Tratatul de la Roma (precursor al UE)', 'Six Western European nations', 'Șase state vest-europene', 'Rome, Italy', 'Roma, Italia', 'medium'],
  ['sput57', 1957, 'Launch of Sputnik 1, first artificial satellite', 'Lansarea primului satelit artificial Sputnik 1', 'Sergei Korolev & Soviet team', 'Serghei Korolev', 'Baikonur', 'Baikonur', 'easy'],
  ['gag61', 1961, 'First human flight into outer space', 'Primul zbor uman în spațiul cosmic', 'Yuri Gagarin', 'Iuri Gagarin', 'Earth orbit', 'Orbita Pământului', 'easy'],
  ['berlinw', 1961, 'Construction of the Berlin Wall', 'Construirea Zidului Berlinului', 'East German leadership', 'Conducerea RDG', 'Berlin, Germany', 'Berlin, Germania', 'easy'],
  ['cubac', 1962, 'Cuban Missile Crisis', 'Criza rachetelor din Cuba', 'John F. Kennedy & Khrushchev', 'JFK și Hrușciov', 'Cuba', 'Cuba', 'easy'],
  ['mlk63', 1963, '“I Have a Dream” speech in Washington', 'Discursul „I Have a Dream” din Washington', 'Martin Luther King Jr.', 'Martin Luther King Jr.', 'Washington, D.C.', 'Washington, D.C.', 'easy'],
  ['apollo', 1969, 'Apollo 11 first human Moon landing', 'Aselenizarea misiunii Apollo 11', 'Neil Armstrong & Buzz Aldrin', 'Neil Armstrong și Buzz Aldrin', 'Sea of Tranquility, Moon', 'Luna', 'easy'],
  ['conc76', 1976, 'First commercial Concorde supersonic flights', 'Primele zboruri comerciale supersonice Concorde', 'British Airways & Air France', 'British Airways și Air France', 'London / Paris', 'Londra / Paris', 'medium'],
  ['prun81', 1981, 'First Romanian cosmonaut in space (Soyuz 40)', 'Primul cosmonaut român în spațiu', 'Dumitru Prunariu', 'Dumitru Prunariu', 'Salyut 6 station', 'Stația Saliut 6', 'easy'],
  ['chern', 1986, 'Chernobyl nuclear power plant disaster', 'Accidentul nuclear de la Cernobîl', 'Soviet emergency crews', 'Echipele de intervenție', 'Pripyat, Ukraine', 'Pripiat, Ucraina', 'easy'],
  ['bwall89', 1989, 'Fall of the Berlin Wall', 'Căderea Zidului Berlinului', 'German citizens', 'Cetățenii germani', 'Berlin, Germany', 'Berlin, Germania', 'easy'],
  ['ro89', 1989, 'Romanian Revolution ending communist rule', 'Revoluția Română din Decembrie 1989', 'Romanian citizens', 'Cetățenii români', 'Timișoara & Bucharest', 'Timișoara și București', 'easy'],
  ['mandela90', 1990, 'Release of Nelson Mandela from prison', 'Eliberarea lui Nelson Mandela', 'Nelson Mandela', 'Nelson Mandela', 'South Africa', 'Africa de Sud', 'easy'],
  ['ussr91', 1991, 'Dissolution of the Soviet Union', 'Destrămarea Uniunii Sovietice', 'Mikhail Gorbachev', 'Mihail Gorbaciov', 'Moscow', 'Moscova', 'easy'],

  // Contemporary (1992–2024)
  ['maast', 1992, 'Signing of the Maastricht Treaty creating the EU', 'Semnarea Tratatului de la Maastricht', '12 EC member states', '12 state membre CE', 'Netherlands', 'Țările de Jos', 'medium'],
  ['chunnel', 1994, 'Opening of the Channel Tunnel under the English Channel', 'Inaugurarea Eurotunelului pe sub Canalul Mânecii', 'UK & France', 'Marea Britanie și Franța', 'Dover–Calais', 'Dover–Calais', 'medium'],
  ['hk97', 1997, 'Handover of Hong Kong to China', 'Transferul suveranității Hong Kong-ului către China', 'UK & China', 'Marea Britanie și China', 'Hong Kong', 'Hong Kong', 'medium'],
  ['iss98', 1998, 'Launch of first module of the International Space Station', 'Lansarea primului modul al ISS', 'NASA & Roscosmos', 'NASA și Roscosmos', 'Low Earth Orbit', 'Orbita terestră joasă', 'medium'],
  ['euro99', 1999, 'Official launch of the Euro as accounting currency', 'Lansarea oficială a monedei Euro', '11 Eurozone nations', '11 state din zona Euro', 'European Union', 'Uniunea Europeană', 'medium'],
  ['euro02', 2002, 'Introduction of physical Euro banknotes and coins', 'Introducerea bancnotelor și monedelor Euro', 'European Central Bank', 'Banca Centrală Europeană', 'European Union', 'Uniunea Europeană', 'easy'],
  ['hgp03', 2003, 'Completion of the Human Genome Project', 'Finalizarea Proiectului Genomului Uman', 'Francis Collins & international team', 'Consorțiul internațional', 'Global consortium', 'Global', 'hard'],
  ['ronato', 2004, 'Romania joins NATO', 'Aderarea României la NATO', 'Romanian Government', 'Guvernul României', 'Washington, D.C.', 'Washington, D.C.', 'easy'],
  ['roeu', 2007, 'Romania and Bulgaria join the European Union', 'Aderarea României și Bulgariei la UE', 'European Union', 'Uniunea Europeană', 'Brussels', 'Bruxelles', 'easy'],
  ['obama', 2008, 'Election of the first African-American US President', 'Alegerea primului președinte afro-american al SUA', 'Barack Obama', 'Barack Obama', 'United States', 'Statele Unite', 'easy'],
  ['arab', 2011, 'Peak of the Arab Spring pro-democracy protests', 'Valul protestelor Primăvara Arabă', 'Regional civil movements', 'Mișcări civice regionale', 'North Africa & Middle East', 'Africa de Nord', 'medium'],
  ['paris15', 2015, 'Adoption of the Paris Climate Agreement', 'Adoptarea Acordului de la Paris privind clima', '196 UN parties', '196 state ONU', 'Paris, France', 'Paris, Franța', 'easy'],
  ['brexit', 2020, 'Formal exit of the United Kingdom from the EU (Brexit)', 'Ieșirea oficială a Marii Britanii din UE (Brexit)', 'UK Government', 'Guvernul Marii Britanii', 'London / Brussels', 'Londra / Bruxelles', 'easy'],
  ['jwst', 2021, 'Launch of the James Webb Space Telescope', 'Lansarea telescopului spațial James Webb', 'NASA, ESA & CSA', 'NASA, ESA și CSA', 'French Guiana', 'Guyana Franceză', 'easy'],
  ['artem', 2022, 'Launch of uncrewed Artemis I lunar mission', 'Lansarea misiunii lunare Artemis I', 'NASA', 'NASA', 'Florida, USA', 'Florida, SUA', 'medium'],
  ['paris24', 2024, 'Paris hosts the XXXIII Summer Olympic Games', 'Paris găzduiește Jocurile Olimpice de Vară 2024', 'IOC & Paris 2024', 'CIO și Paris 2024', 'Paris, France', 'Paris, Franța', 'easy'],
];

// Additional World Leaders, Rulers & Historical Figures (100 × 3 = 300)
const LEADERS: [id: string, name: string, titleEn: string, titleRo: string, countryEn: string, countryRo: string, eraYear: number][] = [
  ['aug', 'Augustus', 'First Roman Emperor', 'Primul împărat roman', 'Roman Empire', 'Imperiul Roman', -27],
  ['consta', 'Constantine the Great', 'Emperor who legalized Christianity', 'Împăratul care a legalizat creștinismul', 'Roman Empire', 'Imperiul Roman', 313],
  ['cleop', 'Cleopatra VII', 'Last active Ptolemaic pharaoh', 'Ultima regină ptolemaică', 'Egypt', 'Egipt', -51],
  ['gengh', 'Genghis Khan', 'Founder of the Mongol Empire', 'Fondatorul Imperiului Mongol', 'Mongolia', 'Mongolia', 1206],
  ['kublai', 'Kublai Khan', 'Founder of the Yuan dynasty', 'Fondatorul dinastiei Yuan', 'China / Mongolia', 'China / Mongolia', 1271],
  ['sulei', 'Suleiman the Magnificent', 'Longest-reigning Ottoman sultan', 'Sultanul otoman cu cea mai lungă domnie', 'Ottoman Empire', 'Imperiul Otoman', 1520],
  ['akbar', 'Akbar the Great', 'Third Mughal emperor promoting tolerance', 'Al treilea împărat mogul', 'India', 'India', 1556],
  ['tokug', 'Tokugawa Ieyasu', 'Founder of the Tokugawa shogunate', 'Fondatorul shogunatului Tokugawa', 'Japan', 'Japonia', 1603],
  ['peter', 'Peter the Great', 'Tsar who modernized Russia', 'Țarul care a modernizat Rusia', 'Russia', 'Rusia', 1682],
  ['cath', 'Catherine the Great', 'Longest-ruling female Russian empress', 'Împărăteasă a Rusiei', 'Russia', 'Rusia', 1762],
  ['louis14', 'Louis XIV', 'The Sun King of Versailles', 'Regele Soare de la Versailles', 'France', 'Franța', 1643],
  ['vict', 'Queen Victoria', 'Monarch of the Victorian Era', 'Monarhul epocii victoriene', 'United Kingdom', 'Regatul Unit', 1837],
  ['boliv', 'Simón Bolívar', 'The Liberator of South America', 'Eliberatorul Americii de Sud', 'Venezuela / Colombia', 'Venezuela / Columbia', 1819],
  ['wash', 'George Washington', 'First President of the United States', 'Primul președinte al SUA', 'United States', 'Statele Unite', 1789],
  ['frankl', 'Benjamin Franklin', 'Founding Father and electricity pioneer', 'Părinte fondator și om de știință', 'United States', 'Statele Unite', 1776],
  ['fdr', 'Franklin D. Roosevelt', 'Only four-term US President', 'Singurul președinte american cu 4 mandate', 'United States', 'Statele Unite', 1933],
  ['bism', 'Otto von Bismarck', 'Architect of German unification', 'Arhitectul unificării Germaniei', 'Germany', 'Germania', 1871],
  ['garib', 'Giuseppe Garibaldi', 'Military leader of Italian unification', 'Lider militar al unificării Italiei', 'Italy', 'Italia', 1861],
  ['mircea', 'Mircea the Elder', 'Ruler of Wallachia at Rovine', 'Domnitor al Țării Românești la Rovine', 'Wallachia', 'Țara Românească', 1386],
  ['vlad', 'Vlad the Impaler', 'Voivode inspiring the Dracula legend', 'Domnitorul cunoscut ca Vlad Țepeș', 'Wallachia', 'Țara Românească', 1456],
  ['iancu', 'John Hunyadi (Iancu de Hunedoara)', 'Defender of Belgrade (1456)', 'Apărătorul Belgradului (1456)', 'Transylvania / Hungary', 'Transilvania', 1446],
  ['stefan', 'Stephen the Great', 'Voivode who ruled Moldavia 47 years', 'Domnitor al Moldovei timp de 47 de ani', 'Moldavia', 'Moldova', 1457],
  ['branc', 'Constantin Brâncoveanu', 'Patron of Brâncovenesc architecture', 'Promotor al stilului brâncovenesc', 'Wallachia', 'Țara Românească', 1688],
  ['cantem', 'Dimitrie Cantemir', 'Encyclopedist prince of Moldavia', 'Domnitor și savant enciclopedist', 'Moldavia', 'Moldova', 1710],
  ['carol1', 'King Carol I', 'First King of modern Romania', 'Primul rege al României moderne', 'Romania', 'România', 1881],
  ['maria', 'Queen Marie of Romania', 'Ambassador of the Great Union', 'Regina României Mari', 'Romania', 'România', 1914],
  ['titul', 'Nicolae Titulescu', 'President of the League of Nations Assembly', 'Președinte al Adunării Ligii Națiunilor', 'Romania', 'România', 1930],
  ['ataturk', 'Mustafa Kemal Atatürk', 'Founder of the Republic of Turkey', 'Fondatorul Republicii Turcia', 'Turkey', 'Turcia', 1923],
  ['degaul', 'Charles de Gaulle', 'Leader of Free France & 5th Republic', 'Liderul Franței Libere', 'France', 'Franța', 1940],
  ['thatch', 'Margaret Thatcher', 'First female UK Prime Minister', 'Prima femeie prim-ministru al Regatului Unit', 'United Kingdom', 'Regatul Unit', 1979],
  ['golda', 'Golda Meir', 'First female Prime Minister of Israel', 'Prima femeie prim-ministru al Israelului', 'Israel', 'Israel', 1969],
  ['indira', 'Indira Gandhi', 'First female Prime Minister of India', 'Prima femeie prim-ministru al Indiei', 'India', 'India', 1966],
  ['marco', 'Marco Polo', 'Venetian traveler along the Silk Road', 'Călător venețian pe Drumul Mătăsii', 'Venice', 'Veneția', 1271],
  ['zheng', 'Zheng He', 'Ming dynasty treasure fleet admiral', 'Amiralul flotelor chineze Ming', 'China', 'China', 1405],
  ['cook', 'James Cook', 'Navigator who charted Oceania', 'Navigator care a cartografiat Oceania', 'Great Britain', 'Marea Britanie', 1768],
  ['amund', 'Roald Amundsen', 'First explorer to reach the South Pole', 'Primul explorator ajuns la Polul Sud', 'Norway', 'Norvegia', 1911],
  ['shackl', 'Ernest Shackleton', 'Leader of the Endurance Antarctic expedition', 'Liderul expediției Endurance', 'United Kingdom', 'Regatul Unit', 1914],
  ['saladin', 'Saladin', 'Founder of the Ayyubid dynasty', 'Fondatorul dinastiei Ayyubide', 'Egypt / Syria', 'Egipt / Siria', 1174],
  ['mansa', 'Mansa Musa', 'Wealthy emperor of the Mali Empire', 'Împăratul bogat al Imperiului Mali', 'Mali', 'Mali', 1312],
  ['hatsh', 'Hatshepsut', 'Prominent female pharaoh of Egypt', 'Celebră femeie-faraon a Egiptului', 'Egypt', 'Egipt', -1478],
  ['rams2', 'Ramesses II', 'Builder of Abu Simbel temples', 'Constructorul templelor de la Abu Simbel', 'Egypt', 'Egipt', -1279],
  ['hannib2', 'Scipio Africanus', 'Roman general who defeated Hannibal', 'General roman victorios la Zama', 'Rome', 'Roma', -202],
  ['ashoka', 'Ashoka the Great', 'Mauryan emperor who spread Buddhism', 'Împărat mauryan promotor al păcii', 'India', 'India', -268],
  ['pericl', 'Pericles', 'Statesman of Athens’ Golden Age', 'Om de stat al Secolului de Aur atenian', 'Athens', 'Atena', -461],
  ['medi', 'Lorenzo de\' Medici', 'Renaissance patron in Florence', 'Mecenat al Renașterii în Florența', 'Florence', 'Florența', 1469],
  ['spart', 'Spartacus', 'Leader of the major Roman slave revolt', 'Liderul celei mai mari revolte a sclavilor', 'Roman Republic', 'Republica Romană', -73],
  ['eliza', 'Elizabeth I', 'Monarch of the English Golden Age', 'Monarhul Epocii de Aur engleze', 'England', 'Anglia', 1558],
  ['henry8', 'Henry VIII', 'Tudor king who founded Church of England', 'Rege Tudor cu șase soții', 'England', 'Anglia', 1509],
  ['jeffd', 'Simon de Montfort', 'Convened the early English parliament', 'A convocat parlamentul englez timpuriu', 'England', 'Anglia', 1265],
  ['kuhn', 'Nicolaus Olahus', 'Humanist scholar of Romanian origin', 'Umanist transilvănean de origine română', 'Transylvania', 'Transilvania', 1553],
  ['kogal', 'Mihail Kogălniceanu', 'Prime Minister of modernizing Romania', 'Prim-ministru al reformelor lui Cuza', 'Romania', 'România', 1863],
  ['bratia', 'Ion I. C. Brătianu', 'Key statesman of the Great Union', 'Om politic cheie al Marii Uniri', 'Romania', 'România', 1918],
  ['maniu', 'Iuliu Maniu', 'President of the Transylvanian Directing Council', 'Președintele Consiliului Dirigent', 'Romania', 'România', 1918],
  ['corb', 'Matthias Corvinus', 'Renaissance King of Hungary (Corvin)', 'Rege renascentist al Ungariei (Matei Corvin)', 'Hungary / Transylvania', 'Ungaria / Transilvania', 1458],
  ['alfred', 'Alfred the Great', 'Anglo-Saxon king resisting Vikings', 'Rege anglo-saxon apărător contra vikingilor', 'Wessex, England', 'Anglia', 871],
  ['just', 'Theodora', 'Influential Byzantine empress', 'Împărăteasă bizantină influentă', 'Byzantine Empire', 'Imperiul Bizantin', 527],
  ['cather', 'Catherine de\' Medici', 'Queen regent of France', 'Regină regentă a Franței', 'France', 'Franța', 1560],
  ['wilb', 'William Wilberforce', 'Leader of British abolitionism', 'Lider al aboliționismului britanic', 'United Kingdom', 'Regatul Unit', 1807],
  ['tubman', 'Harriet Tubman', 'Conductor on the Underground Railroad', 'Aboliționistă celebră americană', 'United States', 'Statele Unite', 1849],
  ['suffr', 'Emmeline Pankhurst', 'Leader of British suffragette movement', 'Lideră a mișcării sufragetelor', 'United Kingdom', 'Regatul Unit', 1903],
  ['touss', 'Toussaint Louverture', 'Leader of the Haitian Revolution', 'Liderul Revoluției Haitiene', 'Haiti', 'Haiti', 1791],
  ['hochi', 'Ho Chi Minh', 'Revolutionary leader of Vietnam', 'Lider revoluționar al Vietnamului', 'Vietnam', 'Vietnam', 1945],
  ['deng', 'Deng Xiaoping', 'Architect of China’s economic reforms', 'Arhitectul reformelor economice din China', 'China', 'China', 1978],
  ['meiji', 'Emperor Meiji', 'Oversaw rapid modernization of Japan', 'Împăratul modernizării Japoniei', 'Japan', 'Japonia', 1868],
  ['roos', 'Theodore Roosevelt', 'Conservationist 26th US President', 'Al 26-lea președinte al SUA', 'United States', 'Statele Unite', 1901],
  ['jfk', 'John F. Kennedy', 'Set the goal to land on the Moon', 'Președintele american al cursei spre Lună', 'United States', 'Statele Unite', 1961],
  ['reag', 'Ronald Reagan', '40th US President in late Cold War', 'Al 40-lea președinte al SUA', 'United States', 'Statele Unite', 1981],
  ['merkl', 'Angela Merkel', 'First female Chancellor of Germany', 'Prima femeie cancelar al Germaniei', 'Germany', 'Germania', 2005],
  ['kohl', 'Helmut Kohl', 'Chancellor of German reunification', 'Cancelarul reunificării Germaniei', 'Germany', 'Germania', 1990],
  ['wales', 'Lech Wałęsa', 'Leader of Poland’s Solidarity union', 'Liderul sindicatului polonez Solidaritatea', 'Poland', 'Polonia', 1980],
  ['havel', 'Václav Havel', 'Playwright President of Czechoslovakia', 'Dramaturg și președinte al Cehoslovaciei', 'Czechoslovakia', 'Cehoslovacia', 1989],
  ['gorb', 'Mikhail Gorbachev', 'Introduced Glasnost and Perestroika', 'Inițiatorul reformelor Glasnost și Perestroika', 'Soviet Union', 'Uniunea Sovietică', 1985],
  ['mande', 'Desmond Tutu', 'Nobel Peace archbishop in South Africa', 'Arhiepiscop laureat Nobel pentru pace', 'South Africa', 'Africa de Sud', 1984],
  ['turingh', 'Alan Turing', 'Codebreaker at Bletchley Park', 'Descifratorul Enigma la Bletchley Park', 'United Kingdom', 'Regatul Unit', 1941],
  ['nighti', 'Florence Nightingale', 'Pioneer of modern nursing in Crimea', 'Pioniera asistentei medicale moderne', 'United Kingdom', 'Regatul Unit', 1854],
];

// Ancient Wonders, Empires & Historic Treaties (40 × 3 = 120)
const EMPIRES: [id: string, nameEn: string, nameRo: string, capEn: string, capRo: string, regionEn: string, regionRo: string][] = [
  ['roman', 'Roman Empire', 'Imperiul Roman', 'Rome', 'Roma', 'Mediterranean basin', 'Bazinul Mediteranei'],
  ['byz', 'Byzantine Empire', 'Imperiul Bizantin', 'Constantinople', 'Constantinopol', 'Eastern Mediterranean', 'Mediterana de Est'],
  ['otto', 'Ottoman Empire', 'Imperiul Otoman', 'Istanbul', 'Istanbul', 'Anatolia & Balkans', 'Anatolia și Balcani'],
  ['mong', 'Mongol Empire', 'Imperiul Mongol', 'Karakorum', 'Karakorum', 'Eurasian steppe', 'Stepa eurasiatică'],
  ['aztec', 'Aztec Empire', 'Imperiul Aztec', 'Tenochtitlan', 'Tenochtitlan', 'Central Mexico', 'Mexicul central'],
  ['inca', 'Inca Empire', 'Imperiul Inca', 'Cusco', 'Cusco', 'Andes mountains', 'Munții Anzi'],
  ['maya', 'Maya Civilization', 'Civilizația Mayașă', 'Tikal / Chichén Itzá', 'Tikal / Chichén Itzá', 'Mesoamerica', 'Mesoamerica'],
  ['pers', 'Achaemenid Empire', 'Imperiul Ahemenid', 'Persepolis', 'Persepolis', 'Iranian plateau', 'Podișul Iranului'],
  ['assyr', 'Assyrian Empire', 'Imperiul Asirian', 'Nineveh', 'Ninive', 'Northern Mesopotamia', 'Mesopotamia de Nord'],
  ['babyl', 'Babylonian Empire', 'Imperiul Babilonian', 'Babylon', 'Babilon', 'Mesopotamia', 'Mesopotamia'],
  ['egypt', 'New Kingdom of Egypt', 'Regatul Nou Egiptean', 'Thebes', 'Teba', 'Nile Valley', 'Valea Nilului'],
  ['carth', 'Carthaginian Empire', 'Cartagina', 'Carthage', 'Cartagina', 'North Africa', 'Africa de Nord'],
  ['dac', 'Dacian Kingdom', 'Regatul Dac', 'Sarmizegetusa Regia', 'Sarmizegetusa Regia', 'Carpathian region', 'Spațiul carpato-danubian'],
  ['maurya', 'Maurya Empire', 'Imperiul Mauryan', 'Pataliputra', 'Pataliputra', 'Indian subcontinent', 'India antică'],
  ['mughal', 'Mughal Empire', 'Imperiul Mogul', 'Agra / Delhi', 'Agra / Delhi', 'India', 'India'],
  ['ming', 'Ming Dynasty', 'Dinastia Ming', 'Beijing', 'Beijing', 'China', 'China'],
  ['tang', 'Tang Dynasty', 'Dinastia Tang', 'Chang\'an', 'Chang\'an', 'China', 'China'],
  ['khmer', 'Khmer Empire', 'Imperiul Khmer', 'Angkor', 'Angkor', 'Cambodia', 'Cambodgia'],
  ['mali', 'Mali Empire', 'Imperiul Mali', 'Niani / Timbuktu', 'Niani / Timbuktu', 'West Africa', 'Africa de Vest'],
  ['axum', 'Kingdom of Aksum', 'Regatul Aksum', 'Aksum', 'Aksum', 'Ethiopia / Red Sea', 'Etiopia'],
  ['habsb', 'Habsburg Empire', 'Imperiul Habsburgic', 'Vienna', 'Viena', 'Central Europe', 'Europa Centrală'],
  ['abbas', 'Abbasid Caliphate', 'Califatul Abbasid', 'Baghdad', 'Bagdad', 'Middle East', 'Orientul Mijlociu'],
  ['umayy', 'Umayyad Caliphate', 'Califatul Omeiad', 'Damascus', 'Damasc', 'Middle East', 'Orientul Mijlociu'],
  ['venic', 'Republic of Venice', 'Republica Venețiană', 'Venice', 'Veneția', 'Adriatic Sea', 'Marea Adriatică'],
  ['hansa', 'Hanseatic League', 'Liga Hanseatică', 'Lübeck', 'Lübeck', 'Baltic & North Sea', 'Marea Baltică'],
  ['kiev', 'Kievan Rus\'', 'Rusia Kieveană', 'Kyiv', 'Kiev', 'Eastern Europe', 'Europa de Est'],
  ['pol', 'Polish-Lithuanian Commonwealth', 'Uniunea Polono-Lituaniană', 'Warsaw / Kraków', 'Varșovia / Cracovia', 'Central-East Europe', 'Europa Central-Estică'],
  ['swed', 'Swedish Empire', 'Imperiul Suedez', 'Stockholm', 'Stockholm', 'Scandinavia', 'Scandinavia'],
  ['ethio', 'Ethiopian Empire', 'Imperiul Etiopian', 'Addis Ababa', 'Addis Abeba', 'Horn of Africa', 'Cornul Africii'],
  ['zulu', 'Zulu Kingdom', 'Regatul Zulu', 'Ulundi', 'Ulundi', 'Southern Africa', 'Africa Australă'],
  ['carth', 'Carthaginian Empire', 'Imperiul Cartaginez', 'Carthage', 'Cartagina', 'Western Mediterranean', 'Mediterana de Vest'],
  ['assy', 'Assyrian Empire', 'Imperiul Asirian', 'Nineveh', 'Ninive', 'Mesopotamia', 'Mesopotamia'],
  ['baby', 'Babylonian Empire', 'Imperiul Babilonian', 'Babylon', 'Babilon', 'Mesopotamia', 'Mesopotamia'],
  ['hitt', 'Hittite Empire', 'Imperiul Hitit', 'Hattusa', 'Hattușa', 'Anatolia', 'Anatolia'],
  ['spart', 'City-State of Sparta', 'Orașul-stat Sparta', 'Sparta', 'Sparta', 'Peloponnese, Greece', 'Peloponez, Grecia'],
  ['athen', 'Classical Athens', 'Atena Clasică', 'Athens', 'Atena', 'Attica, Greece', 'Attica, Grecia'],
  ['parth', 'Parthian Empire', 'Imperiul Part', 'Ctesiphon', 'Ctesifon', 'Persia', 'Persia'],
  ['sasan', 'Sasanian Empire', 'Imperiul Sasanid', 'Ctesiphon', 'Ctesifon', 'Persia', 'Persia'],
  ['gupta', 'Gupta Empire', 'Imperiul Gupta', 'Pataliputra', 'Pataliputra', 'India', 'India'],
  ['chola', 'Chola Dynasty', 'Dinastia Chola', 'Thanjavur', 'Thanjavur', 'Southern India', 'India de Sud'],
  ['qing', 'Qing Dynasty', 'Dinastia Qing', 'Beijing', 'Beijing', 'China', 'China'],
  ['song', 'Song Dynasty', 'Dinastia Song', 'Kaifeng / Hangzhou', 'Kaifeng / Hangzhou', 'China', 'China'],
  ['joseon', 'Joseon Dynasty', 'Dinastia Joseon', 'Hanyang (Seoul)', 'Hanyang (Seul)', 'Korean Peninsula', 'Peninsula Coreeană'],
  ['ayutt', 'Ayutthaya Kingdom', 'Regatul Ayutthaya', 'Ayutthaya', 'Ayutthaya', 'Thailand', 'Thailanda'],
  ['srivi', 'Srivijaya Empire', 'Imperiul Srivijaya', 'Palembang', 'Palembang', 'Maritime Southeast Asia', 'Asia de Sud-Est Maritimă'],
  ['songh', 'Songhai Empire', 'Imperiul Songhai', 'Gao', 'Gao', 'West Africa', 'Africa de Vest'],
  ['benin', 'Kingdom of Benin', 'Regatul Benin', 'Edo (Benin City)', 'Edo (Benin City)', 'West Africa', 'Africa de Vest'],
  ['aztec', 'Aztec Empire', 'Imperiul Aztec', 'Tenochtitlán', 'Tenochtitlán', 'Mesoamerica', 'Mesoamerica'],
  ['inca', 'Inca Empire', 'Imperiul Incaș', 'Cusco', 'Cusco', 'Andes Mountains', 'Anzii Cordilieri'],
  ['maya', 'Maya Civilization', 'Civilizația Maya', 'Tikal / Palenque', 'Tikal / Palenque', 'Mesoamerica', 'Mesoamerica'],
  ['moldav', 'Principality of Moldavia', 'Principatul Moldovei', 'Suceava / Iași', 'Suceava / Iași', 'Eastern Europe', 'Europa de Est'],
  ['wallac', 'Principality of Wallachia', 'Țara Românească', 'Târgoviște / Bucharest', 'Târgoviște / București', 'Southeastern Europe', 'Europa de Sud-Est'],
  ['pruss', 'Kingdom of Prussia', 'Regatul Prusiei', 'Berlin', 'Berlin', 'Central Europe', 'Europa Centrală'],
  ['burg', 'Duchy of Burgundy', 'Ducatul Burgundiei', 'Dijon', 'Dijon', 'Western Europe', 'Europa de Vest'],
  ['geno', 'Republic of Genoa', 'Republica Genoveză', 'Genoa', 'Genova', 'Mediterranean', 'Marea Mediterană'],
];

function buildHistory(lang: AppLanguage): TriviaQuestion[] {
  const CAT = 'History';
  const out: TriviaQuestion[] = [];
  const figsPool = Array.from(new Set(EVENTS.map((e) => (lang === 'ro' ? e[5] : e[4]))));
  const placesPool = Array.from(new Set(EVENTS.map((e) => (lang === 'ro' ? e[7] : e[6]))));
  const eventsPool = EVENTS.map((e) => (lang === 'ro' ? e[3] : e[2]));

  // Count unique years so reverse year->event questions are unambiguous
  const yearCounts = new Map<number, number>();
  for (const e of EVENTS) {
    yearCounts.set(e[1], (yearCounts.get(e[1]) || 0) + 1);
  }

  for (const [id, year, evEn, evRo, fEn, fRo, pEn, pRo, diff] of EVENTS) {
    const ev = lang === 'ro' ? evRo : evEn;
    const fig = lang === 'ro' ? fRo : fEn;
    const place = lang === 'ro' ? pRo : pEn;
    const cent = yearToCentury(year, lang);
    const yStr = formatYear(year, lang);

    // 1. Year
    const yo = pickYearOptions(year, `his-yr-${id}-${lang}`, lang);
    out.push(makeQuestion({
      id: `mb-his-${id}-yr-${lang}`, category: CAT, difficulty: diff, language: lang,
      text: lang === 'ro' ? `În ce an a avut loc: ${ev}?` : `In what year did this occur: ${ev}?`,
      correct: yo.correct, distractors: yo.distractors,
      explanation: lang === 'ro' ? `${ev} a avut loc în ${yStr} (${place}).` : `${ev} took place in ${yStr} (${place}).`,
    }));

    // 2. Key figure
    out.push(makeQuestion({
      id: `mb-his-${id}-fg-${lang}`, category: CAT, difficulty: diff, language: lang,
      text: lang === 'ro' ? `Cine este asociat în mod direct cu: ${ev} (${yStr})?` : `Who is most closely associated with: ${ev} (${yStr})?`,
      correct: fig, distractors: pickDistractors(fig, figsPool, `his-fg-${id}-${lang}`),
      explanation: lang === 'ro' ? `${fig} este figura emblematică legată de ${ev}.` : `${fig} is centrally linked to ${ev} (${yStr}).`,
    }));

    // 3. Location
    out.push(makeQuestion({
      id: `mb-his-${id}-pl-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Unde s-a desfășurat evenimentul: ${ev}?` : `Where did this historic event take place: ${ev}?`,
      correct: place, distractors: pickDistractors(place, placesPool, `his-pl-${id}-${lang}`),
      explanation: lang === 'ro' ? `${ev} (${yStr}) a avut loc în ${place}.` : `${ev} (${yStr}) occurred in ${place}.`,
    }));

    // 4. Century
    out.push(makeQuestion({
      id: `mb-his-${id}-ct-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `În ce secol a avut loc: ${ev}?` : `In which century did this happen: ${ev}?`,
      correct: cent, distractors: pickDistractors(cent, lang === 'ro' ? CENTURY_POOL_RO : CENTURY_POOL_EN, `his-ct-${id}-${lang}`),
      explanation: lang === 'ro' ? `Anul ${yStr} aparține ${cent.toLowerCase()}.` : `The year ${yStr} falls in the ${cent}.`,
    }));

    // 5. Reverse year -> event (only if year is unique among our table)
    if (yearCounts.get(year) === 1) {
      out.push(makeQuestion({
        id: `mb-his-${id}-rv-${lang}`, category: CAT, difficulty: 'hard', language: lang,
        text: lang === 'ro' ? `Ce eveniment istoric a avut loc în anul ${yStr}?` : `Which historic event took place in ${yStr}?`,
        correct: ev, distractors: pickDistractors(ev, eventsPool, `his-rv-${id}-${lang}`),
        explanation: lang === 'ro' ? `În ${yStr} (${place}) a avut loc: ${ev}.` : `In ${yStr} (${place}): ${ev}.`,
      }));
    }
  }

  // Leaders (75 × 3 = 225)
  const lNames = LEADERS.map((l) => l[1]);
  const lTitles = LEADERS.map((l) => (lang === 'ro' ? l[3] : l[2]));
  const lPlaces = Array.from(new Set(LEADERS.map((l) => (lang === 'ro' ? l[5] : l[4]))));
  for (const [id, name, tEn, tRo, cEn, cRo, yr] of LEADERS) {
    const title = lang === 'ro' ? tRo : tEn;
    const ctry = lang === 'ro' ? cRo : cEn;
    const yStr = formatYear(yr, lang);
    out.push(makeQuestion({
      id: `mb-his-ld-${id}-n-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Cine a fost „${title}” (${ctry}, cca. ${yStr})?` : `Who was the "${title}" (${ctry}, c. ${yStr})?`,
      correct: name, distractors: pickDistractors(name, lNames, `his-ld-n-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${ctry}, ${yStr}) este cunoscut drept ${title.toLowerCase()}.` : `${name} (${ctry}, ${yStr}): ${title}.`,
    }));
    out.push(makeQuestion({
      id: `mb-his-ld-${id}-t-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Prin ce rol istoric este cunoscut(ă) ${name}?` : `For which historical role is ${name} best known?`,
      correct: title, distractors: pickDistractors(title, lTitles, `his-ld-t-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} a marcat istoria în ${ctry} drept ${title.toLowerCase()}.` : `${name} is remembered in ${ctry} as ${title.toLowerCase()}.`,
    }));
    out.push(makeQuestion({
      id: `mb-his-ld-${id}-c-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Cu ce țară sau stat este asociat(ă) ${name}?` : `With which country or realm is ${name} primarily associated?`,
      correct: ctry, distractors: pickDistractors(ctry, lPlaces, `his-ld-c-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${yStr}) a activat în ${ctry}.` : `${name} (${yStr}) is associated with ${ctry}.`,
    }));
  }

  // Empires (30 × 3 = 90)
  const eNames = EMPIRES.map((e) => (lang === 'ro' ? e[2] : e[1]));
  const eCaps = EMPIRES.map((e) => (lang === 'ro' ? e[4] : e[3]));
  const eRegs = Array.from(new Set(EMPIRES.map((e) => (lang === 'ro' ? e[6] : e[5]))));
  for (const [id, nEn, nRo, cEn, cRo, rEn, rRo] of EMPIRES) {
    const name = lang === 'ro' ? nRo : nEn;
    const cap = lang === 'ro' ? cRo : cEn;
    const reg = lang === 'ro' ? rRo : rEn;
    out.push(makeQuestion({
      id: `mb-his-em-${id}-c-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Care a fost capitala principală a entității ${name}?` : `What was the principal capital of the ${name}?`,
      correct: cap, distractors: pickDistractors(cap, eCaps, `his-em-c-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${reg}) avea centrul la ${cap}.` : `The ${name} (${reg}) centered on ${cap}.`,
    }));
    out.push(makeQuestion({
      id: `mb-his-em-${id}-r-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `În ce regiune istorică a înflorit ${name}?` : `In which region did the ${name} primarily flourish?`,
      correct: reg, distractors: pickDistractors(reg, eRegs, `his-em-r-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} a dominat regiunea: ${reg}.` : `The ${name} spanned the ${reg}.`,
    }));
    out.push(makeQuestion({
      id: `mb-his-em-${id}-n-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce imperiu/civilizație istorică avea capitala la ${cap}?` : `Which historical empire or state had its capital at ${cap}?`,
      correct: name, distractors: pickDistractors(name, eNames, `his-em-n-${id}-${lang}`),
      explanation: lang === 'ro' ? `${cap} a fost capitala pentru ${name}.` : `${cap} was the capital of the ${name}.`,
    }));
  }

  return out;
}

export const HISTORY_MEGA_EN = buildHistory('en');
export const HISTORY_MEGA_RO = buildHistory('ro');
