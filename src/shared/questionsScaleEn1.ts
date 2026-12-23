import { normalizeQuestionText } from './constants';
import type { AppLanguage, DifficultyLevel, TriviaQuestion } from './types';

export type ScaleQuestionTuple = [
  id: string,
  category: string,
  difficulty: DifficultyLevel,
  text: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string
];

export function normalizeScaledQuestionText(text: string): string {
  const folded = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ș|ş/gi, 's')
    .replace(/ț|ţ/gi, 't');
  return normalizeQuestionText(folded);
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function materializeScaleQuestions(
  rows: ScaleQuestionTuple[],
  language: AppLanguage
): TriviaQuestion[] {
  return rows.map(([id, category, difficulty, text, options, correctIndex, explanation]) => {
    const items = options.map((opt, idx) => ({ opt, isCorrect: idx === correctIndex }));
    let seed = deterministicHash(id);
    for (let i = items.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
    const shuffledOptions: [string, string, string, string] = [
      items[0].opt,
      items[1].opt,
      items[2].opt,
      items[3].opt,
    ];
    const nextCorrectIndex = items.findIndex((x) => x.isCorrect);
    return {
      id,
      category,
      difficulty,
      language,
      text,
      options: shuffledOptions,
      correctIndex: nextCorrectIndex,
      explanation,
      normalizedHash: normalizeScaledQuestionText(text),
      status: 'approved',
      createdBy: 'system',
    };
  });
}

const ROWS_EN_1: ScaleQuestionTuple[] = [
  // ---------- GENERAL KNOWLEDGE (50) ----------
  ['gk-s-01', 'General Knowledge', 'easy', 'How many minutes are in one standard hour?', ['45', '60', '75', '90'], 1, 'Each hour contains 60 minutes, or 3,600 seconds.'],
  ['gk-s-02', 'General Knowledge', 'easy', 'Which shape has three straight sides and three angles?', ['Square', 'Circle', 'Triangle', 'Hexagon'], 2, 'A triangle is the simplest closed polygon with three edges.'],
  ['gk-s-03', 'General Knowledge', 'easy', 'What is the opposite of the cardinal direction north?', ['East', 'South', 'West', 'North'], 1, 'South lies directly opposite north on a standard compass.'],
  ['gk-s-04', 'General Knowledge', 'easy', 'How many days are in a standard non-leap calendar year?', ['360', '364', '365', '366'], 2, 'A common Gregorian year has 365 days; leap years add February 29.'],
  ['gk-s-05', 'General Knowledge', 'easy', 'Which metal is traditionally awarded for first place at the Olympics?', ['Bronze', 'Silver', 'Gold', 'Platinum'], 2, 'Olympic champions receive gold medals, followed by silver and bronze.'],
  ['gk-s-06', 'General Knowledge', 'easy', 'Which primary color is combined with red to make purple?', ['Yellow', 'Blue', 'Green', 'White'], 1, 'Mixing red and blue pigments produces violet or purple hues.'],
  ['gk-s-07', 'General Knowledge', 'easy', 'How many cents equal one United States dollar?', ['50', '75', '100', '200'], 2, 'The U.S. dollar uses decimal currency divided into 100 cents.'],
  ['gk-s-08', 'General Knowledge', 'easy', 'Which day of the week immediately follows Wednesday?', ['Tuesday', 'Thursday', 'Friday', 'Monday'], 1, 'Thursday falls between Wednesday and Friday in the weekly cycle.'],
  ['gk-s-09', 'General Knowledge', 'easy', 'What tool is commonly used to measure body temperature?', ['Barometer', 'Thermometer', 'Compass', 'Hygrometer'], 1, 'Thermometers measure temperature in Celsius, Fahrenheit, or Kelvin.'],
  ['gk-s-10', 'General Knowledge', 'easy', 'How many players are needed to start a standard game of chess?', ['One', 'Two', 'Three', 'Four'], 1, 'Chess is a two-player strategy board game played on 64 squares.'],
  ['gk-s-11', 'General Knowledge', 'easy', 'Which precious gemstone is traditionally green?', ['Ruby', 'Sapphire', 'Emerald', 'Topaz'], 2, 'Emeralds are a green variety of the mineral beryl colored by chromium.'],
  ['gk-s-12', 'General Knowledge', 'easy', 'What instrument do musicians read to see written notes?', ['Atlas', 'Sheet music', 'Manual', 'Script'], 1, 'Sheet music displays pitches, rhythms, and dynamics on a staff.'],
  ['gk-s-13', 'General Knowledge', 'easy', 'How many fingers and thumbs are on two typical human hands combined?', ['Eight', 'Nine', 'Ten', 'Twelve'], 2, 'Most people have five digits on each hand, totaling ten.'],
  ['gk-s-14', 'General Knowledge', 'easy', 'Which season typically follows summer in temperate regions?', ['Spring', 'Autumn', 'Winter', 'Monsoon'], 1, 'Autumn (or fall) bridges warm summer months and cold winter months.'],
  ['gk-s-15', 'General Knowledge', 'easy', 'What liquid fills a car radiator to help prevent engine overheating?', ['Gasoline', 'Coolant', 'Vinegar', 'Kerosene'], 1, 'Engine coolant circulates heat away from the motor to the radiator.'],
  ['gk-s-16', 'General Knowledge', 'medium', 'How many individual pieces sit on a chess board at the very start of a match?', ['24', '32', '40', '48'], 1, 'Each player begins with 16 pieces: eight pawns and eight back-rank pieces.'],
  ['gk-s-17', 'General Knowledge', 'medium', 'What is a baker’s dozen equal to?', ['11', '12', '13', '14'], 2, 'Historically, bakers added an extra loaf to avoid short-weight penalties.'],
  ['gk-s-18', 'General Knowledge', 'medium', 'Which currency is used in Japan?', ['Won', 'Yuan', 'Yen', 'Baht'], 2, 'The Japanese yen (JPY) is denoted by the symbol ¥.'],
  ['gk-s-19', 'General Knowledge', 'medium', 'In Morse code, which distress signal consists of three dots, three dashes, and three dots?', ['MAYDAY', 'SOS', 'CQD', 'PAN'], 1, 'SOS was adopted internationally because its rhythm is easy to recognize.'],
  ['gk-s-20', 'General Knowledge', 'medium', 'How many degrees are in a complete circle?', ['180', '270', '360', '400'], 2, 'A full revolution around a circle measures exactly 360 degrees.'],
  ['gk-s-21', 'General Knowledge', 'medium', 'Which calendar month is named after the Roman god of doorways and new beginnings?', ['March', 'January', 'August', 'April'], 1, 'Janus had two faces looking back to the old year and forward to the new.'],
  ['gk-s-22', 'General Knowledge', 'medium', 'What is the term for a polygon with exactly twelve straight sides?', ['Decagon', 'Dodecagon', 'Undecagon', 'Nonagon'], 1, 'Derived from Greek words for two and ten, a dodecagon has twelve sides and angles.'],
  ['gk-s-23', 'General Knowledge', 'medium', 'Which metal is liquid at standard room temperature?', ['Gallium', 'Mercury', 'Tin', 'Lead'], 1, 'Mercury stays liquid at room temperature due to weak metallic bonding.'],
  ['gk-s-24', 'General Knowledge', 'medium', 'How many standard time zones divide Earth longitudinally?', ['12', '18', '24', '36'], 2, 'With 360 degrees divided by 15 degrees per hour, Earth has 24 main zones.'],
  ['gk-s-25', 'General Knowledge', 'medium', 'What does the legal Latin phrase "pro bono" mean?', ['For profit', 'For the public good', 'By default', 'Under oath'], 1, 'Short for "pro bono publico", it describes unpaid professional work.'],
  ['gk-s-26', 'General Knowledge', 'medium', 'Which chess piece can jump directly over other pieces on the board?', ['Bishop', 'Rook', 'Knight', 'Queen'], 2, 'The knight moves in an L-shape and leaps over intervening pieces.'],
  ['gk-s-27', 'General Knowledge', 'medium', 'How many faces does a standard six-sided gaming die have?', ['Four', 'Six', 'Eight', 'Twelve'], 1, 'Opposite faces on a standard Western six-sided die always sum to seven.'],
  ['gk-s-28', 'General Knowledge', 'medium', 'What does the acronym "NATO" stand for?', ['North Atlantic Treaty Organization', 'Northern Allied Trade Office', 'National Aviation Transport Order', 'North American Treaty Office'], 0, 'NATO was founded in 1949 as a collective defense alliance.'],
  ['gk-s-29', 'General Knowledge', 'medium', 'Which stone is traditionally associated with July birthdays?', ['Sapphire', 'Ruby', 'Garnet', 'Opal'], 1, 'Ruby is the traditional birthstone for July, prized for its deep red color.'],
  ['gk-s-30', 'General Knowledge', 'medium', 'Which scale measures the spiciness of chili peppers?', ['Richter', 'Scoville', 'Mohs', 'Beaufort'], 1, 'Wilbur Scoville devised the heat scale measuring capsaicin concentration.'],
  ['gk-s-31', 'General Knowledge', 'hard', 'Which international phonetic alphabet word represents the letter "F"?', ['Falcon', 'Foxtrot', 'Fathom', 'Forest'], 1, 'NATO/ICAO assigns "Foxtrot" to F for clear voice communication.'],
  ['gk-s-32', 'General Knowledge', 'hard', 'What is the study of flags and their symbolism called?', ['Numismatics', 'Vexillology', 'Heraldry', 'Philately'], 1, 'Vexillology derives from the Latin "vexillum", meaning flag or banner.'],
  ['gk-s-33', 'General Knowledge', 'hard', 'Which wind force scale runs from 0 (calm) to 12 (hurricane)?', ['Fujita', 'Beaufort', 'Saffir', 'Kelvin'], 1, 'Admiral Francis Beaufort formalized the empirical wind scale in 1805.'],
  ['gk-s-34', 'General Knowledge', 'hard', 'What is the phobia name for an extreme fear of heights?', ['Agoraphobia', 'Acrophobia', 'Claustrophobia', 'Arachnophobia'], 1, 'Acrophobia comes from Greek roots meaning "summit" and "fear".'],
  ['gk-s-35', 'General Knowledge', 'hard', 'How many pips (dots) appear in total on a standard double-six domino set?', ['144', '168', '192', '216'], 1, 'A 28-tile double-six set contains exactly 168 pips overall.'],
  ['gk-s-36', 'General Knowledge', 'hard', 'What unit measures the purity of gold in 24ths?', ['Carat', 'Karat', 'Grain', 'Dram'], 1, 'Pure gold is 24 karats; 18-karat gold is 75 percent gold by weight.'],
  ['gk-s-37', 'General Knowledge', 'hard', 'Which ancient calendar introduced the 365.25-day leap-year rule to Rome?', ['Mayan', 'Julian', 'Lunar', 'Coptic'], 1, 'Julius Caesar introduced the Julian calendar in 46 BCE.'],
  ['gk-s-38', 'General Knowledge', 'hard', 'What is the collective noun commonly used for a group of crows?', ['Flock', 'Murder', 'Pod', 'Pride'], 1, 'English folklore popularized "a murder of crows" in the 15th century.'],
  ['gk-s-39', 'General Knowledge', 'hard', 'Which international agency sets standard aviation radio frequencies?', ['WHO', 'ICAO', 'WMO', 'ITU'], 1, 'The International Civil Aviation Organization coordinates global air navigation standards.'],
  ['gk-s-40', 'General Knowledge', 'hard', 'What is the world’s largest archipelago nation by total number of islands?', ['Japan', 'Indonesia', 'Philippines', 'Sweden'], 1, 'Indonesia encompasses more than 17,000 islands across Southeast Asia.'],
  ['gk-s-41', 'General Knowledge', 'expert', 'Which paper size in the ISO 216 series measures exactly 210 × 297 millimeters?', ['A3', 'A4', 'A5', 'B4'], 1, 'A4 retains the √2 aspect ratio so halving it yields A5.'],
  ['gk-s-42', 'General Knowledge', 'expert', 'What is the term for collecting postage stamps as a hobby?', ['Philately', 'Numismatics', 'Cartography', 'Epigraphy'], 0, 'Philately covers the study and collection of stamps and postal history.'],
  ['gk-s-43', 'General Knowledge', 'expert', 'In parliamentary procedure, what Latin term means "without assigning a future date"?', ['Ad hoc', 'Sine die', 'Quid pro quo', 'Per diem'], 1, 'Adjourning "sine die" suspends a legislative session indefinitely.'],
  ['gk-s-44', 'General Knowledge', 'expert', 'Which check-digit algorithm validates most credit card numbers?', ['Dijkstra', 'Luhn', 'Huffman', 'Euclid'], 1, 'Hans Peter Luhn invented the mod-10 checksum formula in 1954.'],
  ['gk-s-45', 'General Knowledge', 'expert', 'What is the term for an umbrella-like mark placed over a single vowel like ñ?', ['Cedilla', 'Tilde', 'Breve', 'Ogonek'], 1, 'The tilde denotes nasalization or palatalization in Spanish and Portuguese.'],
  ['gk-s-46', 'General Knowledge', 'expert', 'In heraldry, what are the two metals allowed alongside colors?', ['Tin and Copper', 'Gold and Silver', 'Iron and Lead', 'Zinc and Brass'], 1, 'Or (gold) and Argent (silver) are the classic heraldic tincture metals.'],
  ['gk-s-47', 'General Knowledge', 'expert', 'Which standard barcode format uses 13 digits on retail items worldwide?', ['QR-12', 'EAN-13', 'PDF417', 'Code39'], 1, 'EAN-13 encodes a country prefix, manufacturer code, item code, and check digit.'],
  ['gk-s-48', 'General Knowledge', 'expert', 'What Latin phrase denotes "for the sake of argument" or "even if"?', ['Ex post facto', 'Arguendo', 'Mutatis mutandis', 'Status quo'], 1, 'Lawyers say "arguendo" to assume a premise temporarily for analysis.'],
  ['gk-s-49', 'General Knowledge', 'expert', 'Which measurement equals exactly 1,852 meters in maritime navigation?', ['Fathom', 'Nautical mile', 'Furlong', 'League'], 1, 'One nautical mile approximates one arcminute of latitude along a meridian.'],
  ['gk-s-50', 'General Knowledge', 'expert', 'What term describes a sentence containing every letter of the alphabet?', ['Oxymoron', 'Pangram', 'Tautology', 'Chiasmus'], 1, 'Classic English pangram: "The quick brown fox jumps over the lazy dog."'],

  // ---------- GEOGRAPHY (50) ----------
  ['geo-s-01', 'Geography', 'easy', 'Which country is famous for the Eiffel Tower?', ['Spain', 'France', 'Italy', 'Poland'], 1, 'The Eiffel Tower stands along the Champ de Mars in Paris, France.'],
  ['geo-s-02', 'Geography', 'easy', 'Which Scandinavian country is famous for its steep coastal fjords?', ['Denmark', 'Norway', 'Poland', 'Latvia'], 1, 'Norway’s glaciated western coastline features iconic fjords like Geirangerfjord.'],
  ['geo-s-03', 'Geography', 'easy', 'What is the capital city of Italy?', ['Milan', 'Rome', 'Naples', 'Turin'], 1, 'Rome has been the capital of unified Italy since 1871.'],
  ['geo-s-04', 'Geography', 'easy', 'Which U.S. state is located on islands in the central Pacific Ocean?', ['Alaska', 'Hawaii', 'Florida', 'Maine'], 1, 'Hawaii is the only U.S. state composed entirely of islands.'],
  ['geo-s-05', 'Geography', 'easy', 'Which country is home to kangaroos and koalas in the wild?', ['Austria', 'Australia', 'Brazil', 'Sweden'], 1, 'Australia hosts unique marsupials isolated over millions of years.'],
  ['geo-s-06', 'Geography', 'easy', 'What is the capital city of Spain?', ['Seville', 'Madrid', 'Bilbao', 'Malaga'], 1, 'Madrid sits near the geographic center of the Iberian Peninsula.'],
  ['geo-s-07', 'Geography', 'easy', 'Which ocean lies between Europe and North America?', ['Indian', 'Atlantic', 'Arctic', 'Pacific'], 1, 'The Atlantic Ocean separates Europe and Africa from the Americas.'],
  ['geo-s-08', 'Geography', 'easy', 'Which country is known for its tulips, windmills, and canals?', ['Norway', 'Netherlands', 'Ireland', 'Greece'], 1, 'The Netherlands lies largely below sea level protected by dikes.'],
  ['geo-s-09', 'Geography', 'easy', 'What is the capital city of Germany?', ['Munich', 'Berlin', 'Hamburg', 'Cologne'], 1, 'Berlin resumed serving as Germany’s capital after reunification.'],
  ['geo-s-10', 'Geography', 'easy', 'Which cold continent surrounds the South Pole?', ['Arctic', 'Antarctica', 'Greenland', 'Siberia'], 1, 'Antarctica is Earth’s southernmost and coldest landmass.'],
  ['geo-s-11', 'Geography', 'easy', 'Which South American country is famous for the Amazon Rainforest and Rio de Janeiro?', ['Chile', 'Brazil', 'Peru', 'Uruguay'], 1, 'Brazil covers nearly half of South America by area and population.'],
  ['geo-s-12', 'Geography', 'easy', 'Which country sits directly north of the continental United States?', ['Mexico', 'Canada', 'Cuba', 'Iceland'], 1, 'Canada shares the world’s longest international land border with the U.S.'],
  ['geo-s-13', 'Geography', 'easy', 'What is the capital city of Egypt?', ['Luxor', 'Cairo', 'Giza', 'Aswan'], 1, 'Cairo lies near the head of the Nile Delta in northern Egypt.'],
  ['geo-s-14', 'Geography', 'easy', 'Which large island country lies south of mainland India?', ['Madagascar', 'Sri Lanka', 'Cyprus', 'Taiwan'], 1, 'Sri Lanka is separated from India by the shallow Palk Strait.'],
  ['geo-s-15', 'Geography', 'easy', 'Which famous mountain range runs along the border of France and Spain?', ['Alps', 'Pyrenees', 'Andes', 'Urals'], 1, 'The Pyrenees stretch roughly 490 km from the Atlantic to the Mediterranean.'],
  ['geo-s-16', 'Geography', 'medium', 'What is the capital city of Portugal?', ['Porto', 'Lisbon', 'Braga', 'Coimbra'], 1, 'Lisbon sits along the Tagus estuary facing the Atlantic Ocean.'],
  ['geo-s-17', 'Geography', 'medium', 'Which sea separates the Arabian Peninsula from northeastern Africa?', ['Black Sea', 'Red Sea', 'Baltic Sea', 'Yellow Sea'], 1, 'The Red Sea connects to the Mediterranean via the Suez Canal.'],
  ['geo-s-18', 'Geography', 'medium', 'Which river flows through Vienna, Budapest, and Belgrade?', ['Rhine', 'Danube', 'Volga', 'Elbe'], 1, 'The Danube crosses ten European nations on its way to the Black Sea.'],
  ['geo-s-19', 'Geography', 'medium', 'What is the capital city of South Korea?', ['Busan', 'Seoul', 'Incheon', 'Daegu'], 1, 'Seoul sits on the Han River in northwestern South Korea.'],
  ['geo-s-20', 'Geography', 'medium', 'Which country has the world’s longest coastline?', ['Norway', 'Canada', 'Russia', 'Chile'], 1, 'Canada’s indented Arctic and oceanic shores exceed 202,000 km.'],
  ['geo-s-21', 'Geography', 'medium', 'Which desert spans northern Chile and is one of the driest places on Earth?', ['Gobi', 'Atacama', 'Kalahari', 'Sonoran'], 1, 'Rain shadows from the Andes leave parts of the Atacama nearly rainless.'],
  ['geo-s-22', 'Geography', 'medium', 'What is the capital city of Norway?', ['Bergen', 'Oslo', 'Tromso', 'Stavanger'], 1, 'Oslo lies at the northern tip of the scenic Oslofjord.'],
  ['geo-s-23', 'Geography', 'medium', 'Which island nation in the North Atlantic is famous for its volcanic geysers?', ['Faroe', 'Iceland', 'Ireland', 'Malta'], 1, 'Iceland straddles the Mid-Atlantic Ridge, powering rich geothermal activity.'],
  ['geo-s-24', 'Geography', 'medium', 'Which strait separates Asia and North America at their closest point?', ['Hormuz', 'Bering', 'Malacca', 'Dover'], 1, 'The Bering Strait narrows to roughly 82 km between Russia and Alaska.'],
  ['geo-s-25', 'Geography', 'medium', 'What is the capital city of Argentina?', ['Cordoba', 'Buenos Aires', 'Rosario', 'Mendoza'], 1, 'Buenos Aires sits on the western bank of the Rio de la Plata.'],
  ['geo-s-26', 'Geography', 'medium', 'Which African river empties into the Atlantic Ocean after crossing West Africa?', ['Zambezi', 'Niger', 'Limpopo', 'Orange'], 1, 'The Niger River traces a huge crescent through Mali, Niger, and Nigeria.'],
  ['geo-s-27', 'Geography', 'medium', 'What is the capital city of Greece?', ['Patras', 'Athens', 'Thessaloniki', 'Heraklion'], 1, 'Athens is overlooked by the ancient Acropolis citadel.'],
  ['geo-s-28', 'Geography', 'medium', 'Which lake between Peru and Bolivia is South America’s largest navigable lake?', ['Maracaibo', 'Titicaca', 'Poopo', 'Nicaragua'], 1, 'Lake Titicaca sits at roughly 3,812 meters above sea level in the Andes.'],
  ['geo-s-29', 'Geography', 'medium', 'Which nation contains the city of Istanbul?', ['Greece', 'Turkey', 'Cyprus', 'Bulgaria'], 1, 'Istanbul uniquely straddles the Bosphorus between Europe and Asia.'],
  ['geo-s-30', 'Geography', 'medium', 'What is the capital city of Thailand?', ['Phuket', 'Bangkok', 'Pattaya', 'Chiang Mai'], 1, 'Bangkok sits in the fertile Chao Phraya River delta.'],
  ['geo-s-31', 'Geography', 'hard', 'Which landlocked country sits completely between China and Russia?', ['Laos', 'Mongolia', 'Nepal', 'Bhutan'], 1, 'Mongolia is the world’s most sparsely populated sovereign nation.'],
  ['geo-s-32', 'Geography', 'hard', 'What is the capital city of New Zealand?', ['Auckland', 'Wellington', 'Hamilton', 'Dunedin'], 1, 'Wellington is the world’s southernmost capital of a sovereign state.'],
  ['geo-s-33', 'Geography', 'hard', 'Which European microstate sits perched atop Mount Titano inside Italy?', ['Monaco', 'San Marino', 'Andorra', 'Malta'], 1, 'San Marino claims to be the oldest surviving constitutional republic.'],
  ['geo-s-34', 'Geography', 'hard', 'Which river forms a natural border between Romania and Bulgaria?', ['Siret', 'Danube', 'Mures', 'Prut'], 1, 'The Lower Danube demarcates much of southern Romania’s border.'],
  ['geo-s-35', 'Geography', 'hard', 'What is the capital city of Kazakhstan?', ['Almaty', 'Astana', 'Shymkent', 'Karaganda'], 1, 'Astana replaced Almaty as Kazakhstan’s capital in 1997.'],
  ['geo-s-36', 'Geography', 'hard', 'Which narrow waterway connects the Mediterranean Sea to the Black Sea?', ['Gibraltar', 'Bosphorus', 'Suez', 'Kattegat'], 1, 'The Bosphorus divides Istanbul and forms part of the Turkish Straits.'],
  ['geo-s-37', 'Geography', 'hard', 'Which country is home to the ancient rock-cut city of Petra?', ['Oman', 'Jordan', 'Yemen', 'Syria'], 1, 'Carved by the Nabataeans into rose sandstone cliffs, Petra sits in southern Jordan.'],
  ['geo-s-38', 'Geography', 'hard', 'What is the capital city of Kenya?', ['Mombasa', 'Nairobi', 'Kisumu', 'Eldoret'], 1, 'Nairobi lies near the Great Rift Valley at about 1,795 m elevation.'],
  ['geo-s-39', 'Geography', 'hard', 'Which mountain range forms the traditional boundary between Europe and Asia?', ['Carpathians', 'Urals', 'Caucasus', 'Apennines'], 1, 'The Ural Mountains run roughly north-south through western Russia.'],
  ['geo-s-40', 'Geography', 'hard', 'Which Baltic capital city sits directly across the Gulf of Finland from Helsinki?', ['Riga', 'Tallinn', 'Vilnius', 'Gdansk'], 1, 'Tallinn, Estonia’s capital, lies about 80 km south of Helsinki.'],
  ['geo-s-41', 'Geography', 'expert', 'Which sovereign country is doubly landlocked inside Central Asia?', ['Tajikistan', 'Uzbekistan', 'Kyrgyzstan', 'Turkmenistan'], 1, 'Uzbekistan and Liechtenstein are the world’s only doubly landlocked countries.'],
  ['geo-s-42', 'Geography', 'expert', 'What is the capital city of Bhutan?', ['Paro', 'Thimphu', 'Punakha', 'Jakar'], 1, 'Thimphu sits in a Himalayan valley without a single traffic light.'],
  ['geo-s-43', 'Geography', 'expert', 'Which deep Siberian lake holds roughly 20 percent of Earth’s unfrozen freshwater?', ['Ladoga', 'Baikal', 'Onega', 'Balkhash'], 1, 'Lake Baikal reaches a maximum depth exceeding 1,640 meters.'],
  ['geo-s-44', 'Geography', 'expert', 'Which tiny island in the South Atlantic is one of the remotest inhabited places?', ['Azores', 'Tristan da Cunha', 'Madeira', 'Seychelles'], 1, 'Tristan da Cunha lies over 2,400 km from the nearest inhabited land.'],
  ['geo-s-45', 'Geography', 'expert', 'What is the capital city of Suriname?', ['Cayenne', 'Paramaribo', 'Georgetown', 'Manaus'], 1, 'Paramaribo sits along the Suriname River and speaks Dutch officially.'],
  ['geo-s-46', 'Geography', 'expert', 'Which pass links Afghanistan and Pakistan across the Spin Ghar mountains?', ['Brenner', 'Khyber', 'Gotthard', 'Simplon'], 1, 'The Khyber Pass served as a historic trade and migration corridor for millennia.'],
  ['geo-s-47', 'Geography', 'expert', 'Which enclave nation is completely surrounded by South Africa?', ['Eswatini', 'Lesotho', 'Malawi', 'Botswana'], 1, 'Lesotho is a high-altitude kingdom entirely enclaved inside South Africa.'],
  ['geo-s-48', 'Geography', 'expert', 'Which sea has no natural outlet to any ocean and borders five countries?', ['Red Sea', 'Caspian Sea', 'North Sea', 'Aegean Sea'], 1, 'The Caspian Sea is geographically the world’s largest enclosed inland water body.'],
  ['geo-s-49', 'Geography', 'expert', 'What is the capital city of Madagascar?', ['Toamasina', 'Antananarivo', 'Mahajanga', 'Toliara'], 1, 'Antananarivo sits in the central highlands of Madagascar.'],
  ['geo-s-50', 'Geography', 'expert', 'Which volcanic peak in Ecuador has its summit farthest from Earth’s center?', ['Cotopaxi', 'Chimborazo', 'Cayambe', 'Sangay'], 1, 'Earth’s equatorial bulge places Chimborazo farther from the center than Everest.'],

  // ---------- HISTORY (50) ----------
  ['his-s-01', 'History', 'easy', 'Which ancient civilization built the Great Pyramids at Giza?', ['Romans', 'Egyptians', 'Vikings', 'Mayans'], 1, 'Old Kingdom pharaohs commissioned the Giza pyramids around 2600 BCE.'],
  ['his-s-02', 'History', 'easy', 'In which city did the ancient Olympic Games originate?', ['Sparta', 'Olympia', 'Corinth', 'Thebes'], 1, 'Olympia hosted athletic festivals honoring Zeus starting in 776 BCE.'],
  ['his-s-03', 'History', 'easy', 'Which prehistoric stone monument stands on Salisbury Plain in England?', ['Newgrange', 'Stonehenge', 'Carnac', 'Avebury'], 1, 'Stonehenge’s massive standing stones were erected in stages from about 3000 BCE.'],
  ['his-s-04', 'History', 'easy', 'Who was the first human to walk on the Moon?', ['Buzz Aldrin', 'Neil Armstrong', 'Yuri Gagarin', 'John Glenn'], 1, 'Neil Armstrong stepped onto the lunar surface during Apollo 11 in 1969.'],
  ['his-s-05', 'History', 'easy', 'Which Italian explorer sailed west across the Atlantic in 1492?', ['Marco Polo', 'Christopher Columbus', 'Vasco da Gama', 'Amerigo Vespucci'], 1, 'Columbus crossed the Atlantic under the sponsorship of Spain.'],
  ['his-s-06', 'History', 'easy', 'Which ancient empire built the Colosseum in Rome?', ['Greek', 'Roman', 'Persian', 'Hittite'], 1, 'Emperor Vespasian began the Flavian Amphitheatre around 70 CE.'],
  ['his-s-07', 'History', 'easy', 'Which ancient Greek philosopher tutored young Alexander the Great?', ['Socrates', 'Aristotle', 'Pythagoras', 'Epicurus'], 1, 'King Philip II invited Aristotle to instruct Alexander in Macedon.'],
  ['his-s-08', 'History', 'easy', 'Which medieval warrior class served lords in feudal Japan?', ['Hoplite', 'Samurai', 'Centurion', 'Viking'], 1, 'Samurai followed bushido codes while serving regional daimyo lords.'],
  ['his-s-09', 'History', 'easy', 'Which great stone barrier was built across northern China to guard borders?', ['Hadrian Wall', 'Great Wall of China', 'Berlin Wall', 'Western Wall'], 1, 'Multiple Chinese dynasties expanded and fortified the Great Wall over centuries.'],
  ['his-s-10', 'History', 'easy', 'In which year did World War II end?', ['1943', '1945', '1947', '1950'], 1, 'Allied victory concluded World War II in Europe and Asia in 1945.'],
  ['his-s-11', 'History', 'easy', 'Who invented the practical incandescent light bulb system widely used in homes?', ['Isaac Newton', 'Thomas Edison', 'James Watt', 'Alfred Nobel'], 1, 'Edison’s Menlo Park lab commercialized durable carbon-filament lamps in 1879.'],
  ['his-s-12', 'History', 'easy', 'Which young French heroine helped turn the tide of the Hundred Years’ War?', ['Marie Curie', 'Joan of Arc', 'Eleanor', 'Catherine'], 1, 'Joan of Arc lifted the siege of Orleans in 1429.'],
  ['his-s-13', 'History', 'easy', 'Which empire was ruled by Julius Caesar and Augustus?', ['Byzantine', 'Roman', 'Mongol', 'Ottoman'], 1, 'Augustus transitioned Rome from a republic into an imperial system.'],
  ['his-s-14', 'History', 'easy', 'Which ancient writing surface did Egyptians manufacture from marsh reeds?', ['Parchment', 'Papyrus', 'Vellum', 'Canvas'], 1, 'Papyrus sheets were woven from Cyperus papyrus stalks along the Nile.'],
  ['his-s-15', 'History', 'easy', 'Which Soviet cosmonaut became the first human in space in 1961?', ['Neil Armstrong', 'Yuri Gagarin', 'Alan Shepard', 'Alexei Leonov'], 1, 'Gagarin orbited Earth aboard Vostok 1 on April 12, 1961.'],
  ['his-s-16', 'History', 'medium', 'Which empire conquered Constantinople in 1453?', ['Persian', 'Ottoman', 'Mughal', 'Safavid'], 1, 'Sultan Mehmed II ended the Byzantine Empire after capturing the city.'],
  ['his-s-17', 'History', 'medium', 'Who developed the movable-type printing press in Europe around 1440?', ['Galileo', 'Johannes Gutenberg', 'Mercator', 'Copernicus'], 1, 'Gutenberg’s press dramatically lowered the cost of books in Mainz.'],
  ['his-s-18', 'History', 'medium', 'Which ancient volcano buried Pompeii and Herculaneum in 79 CE?', ['Etna', 'Vesuvius', 'Stromboli', 'Santorini'], 1, 'Mount Vesuvius encased Pompeii under volcanic ash and pumice.'],
  ['his-s-19', 'History', 'medium', 'Which French general crowned himself Emperor of the French in 1804?', ['Louis XIV', 'Napoleon Bonaparte', 'Charles de Gaulle', 'Robespierre'], 1, 'Napoleon modernized European law through the Napoleonic Code.'],
  ['his-s-20', 'History', 'medium', 'Which global conflict began in 1914 following the assassination in Sarajevo?', ['Cold War', 'World War I', 'Boer War', 'Crimean War'], 1, 'Archduke Franz Ferdinand’s assassination triggered alliance commitments.'],
  ['his-s-21', 'History', 'medium', 'Which leader guided India’s nonviolent independence movement?', ['Nehru', 'Mahatma Gandhi', 'Jinnah', 'Tagore'], 1, 'Gandhi advocated satyagraha (peaceful civil disobedience) against British rule.'],
  ['his-s-22', 'History', 'medium', 'Which Norse explorer is credited with reaching North America around 1000 CE?', ['Erik the Red', 'Leif Erikson', 'Harald Fairhair', 'Olaf Tryggvason'], 1, 'Archaeological ruins at L’Anse aux Meadows confirm Norse voyages to Vinland.'],
  ['his-s-23', 'History', 'medium', 'Which ancient stone slab enabled scholars to decipher Egyptian hieroglyphs?', ['Behistun Rock', 'Rosetta Stone', 'Cyrus Cylinder', 'Palermo Stone'], 1, 'It displays the same decree in hieroglyphs, Demotic, and Ancient Greek.'],
  ['his-s-24', 'History', 'medium', 'Which queen ruled Egypt during the late Ptolemaic era and allied with Mark Antony?', ['Nefertiti', 'Cleopatra VII', 'Hatshepsut', 'Boudicca'], 1, 'Cleopatra VII was the last active ruler of the Ptolemaic Kingdom.'],
  ['his-s-25', 'History', 'medium', 'Which 1815 battle ended Napoleon Bonaparte’s final rule known as the Hundred Days?', ['Austerlitz', 'Waterloo', 'Trafalgar', 'Borodino'], 1, 'Allied forces under Wellington and Blücher defeated Napoleon at Waterloo in present-day Belgium.'],
  ['his-s-26', 'History', 'medium', 'Which Mughal emperor commissioned the Taj Mahal in Agra?', ['Akbar', 'Shah Jahan', 'Babur', 'Aurangzeb'], 1, 'Shah Jahan built the white marble mausoleum for Mumtaz Mahal.'],
  ['his-s-27', 'History', 'medium', 'Which Renaissance city-state was dominated by the Medici banking family?', ['Venice', 'Florence', 'Milan', 'Genoa'], 1, 'The Medici patronized Michelangelo, Botticelli, and Galileo.'],
  ['his-s-28', 'History', 'medium', 'Which empire reached its peak under Genghis Khan in the 13th century?', ['Aztec', 'Mongol', 'Inca', 'Roman'], 1, 'The Mongol Empire became the largest contiguous land empire in history.'],
  ['his-s-29', 'History', 'medium', 'Which civil rights leader delivered the "I Have a Dream" speech in 1963?', ['Malcolm X', 'Martin Luther King Jr.', 'Rosa Parks', 'Thurgood Marshall'], 1, 'He spoke on the steps of the Lincoln Memorial during the March on Washington.'],
  ['his-s-30', 'History', 'medium', 'Which British prime minister led the United Kingdom through most of World War II?', ['Neville Chamberlain', 'Winston Churchill', 'Clement Attlee', 'Anthony Eden'], 1, 'Churchill took office in May 1940 during the Battle of France.'],
  ['his-s-31', 'History', 'hard', 'Which 1919 treaty formally ended the state of war between Germany and the Allies?', ['Treaty of Ghent', 'Treaty of Versailles', 'Treaty of Paris', 'Treaty of Brest'], 1, 'Signed at Versailles, it imposed reparations and territorial changes.'],
  ['his-s-32', 'History', 'hard', 'Which ancient Mesopotamian king issued one of the earliest written law codes?', ['Sargon', 'Hammurabi', 'Nebuchadnezzar', 'Ashurbanipal'], 1, 'The Code of Hammurabi was carved onto a black diorite stele in Babylon.'],
  ['his-s-33', 'History', 'hard', 'Which battle in 1066 marked the Norman conquest of England?', ['Agincourt', 'Hastings', 'Bannockburn', 'Bosworth'], 1, 'William of Normandy defeated King Harold II near Hastings.'],
  ['his-s-34', 'History', 'hard', 'Which Spanish conquistador led the expedition that felled the Aztec Empire?', ['Pizarro', 'Hernan Cortes', 'Balboa', 'Coronado'], 1, 'Cortes allied with indigenous rivals to capture Tenochtitlan in 1521.'],
  ['his-s-35', 'History', 'hard', 'Which African empire grew wealthy controlling trans-Saharan gold and salt trade under Mansa Musa?', ['Zulu', 'Mali', 'Kush', 'Axum'], 1, 'Mansa Musa’s 1324 pilgrimage to Mecca showcased Mali’s immense gold reserves.'],
  ['his-s-36', 'History', 'hard', 'Which 1815 battle ended Napoleon Bonaparte’s final rule?', ['Austerlitz', 'Waterloo', 'Trafalgar', 'Leipzig'], 1, 'Wellington and Blucher defeated Napoleon near Waterloo in modern Belgium.'],
  ['his-s-37', 'History', 'hard', 'Which dynasty rebuilt Beijing’s Forbidden City in the early 15th century?', ['Song', 'Ming', 'Tang', 'Qing'], 1, 'The Yongle Emperor of the Ming dynasty completed the palace complex in 1420.'],
  ['his-s-38', 'History', 'hard', 'Which scientific revolution book did Nicolaus Copernicus publish in 1543?', ['Principia', 'De revolutionibus', 'Micrographia', 'Opticks'], 1, 'It presented a heliocentric model placing the Sun near the center.'],
  ['his-s-39', 'History', 'hard', 'Which Dacian capital stood in the Orastie Mountains before Trajan’s conquest?', ['Tomis', 'Sarmizegetusa Regia', 'Apulum', 'Napoca'], 1, 'Sarmizegetusa Regia served as the spiritual and political heart of Dacia.'],
  ['his-s-40', 'History', 'hard', 'Which South African leader became president in 1994 ending apartheid?', ['Desmond Tutu', 'Nelson Mandela', 'Thabo Mbeki', 'Steve Biko'], 1, 'Mandela served 27 years in prison before winning the first multiracial election.'],
  ['his-s-41', 'History', 'expert', 'Which 1494 treaty divided newly explored lands between Spain and Portugal?', ['Treaty of Utrecht', 'Treaty of Tordesillas', 'Treaty of Verdun', 'Treaty of Amiens'], 1, 'A papal meridian assigned Brazil to Portugal and most of the Americas to Spain.'],
  ['his-s-42', 'History', 'expert', 'Which battle in 1571 halted Ottoman naval expansion in the Mediterranean?', ['Preveza', 'Lepanto', 'Actium', 'Salamis'], 1, 'The Holy League fleet defeated the Ottoman navy off western Greece.'],
  ['his-s-43', 'History', 'expert', 'Which 1868 political restoration modernized Japan into an industrial power?', ['Taika', 'Meiji', 'Heian', 'Kamakura'], 1, 'The Meiji Restoration ended Tokugawa shogunate rule and spurred rapid reforms.'],
  ['his-s-44', 'History', 'expert', 'Which ancient library in Egypt became the most renowned center of Hellenistic scholarship?', ['Pergamum', 'Alexandria', 'Nineveh', 'Ephesus'], 1, 'Scholars such as Eratosthenes and Euclid studied under the Ptolemies there.'],
  ['his-s-45', 'History', 'expert', 'Which Carthaginian general led war elephants across the Alps against Rome?', ['Hamilcar', 'Hannibal Barca', 'Hasdrubal', 'Mago'], 1, 'Hannibal crossed the Alps in 218 BCE during the Second Punic War.'],
  ['his-s-46', 'History', 'expert', 'Which 1689 English document established parliamentary supremacy over the crown?', ['Magna Carta', 'Bill of Rights', 'Corn Laws', 'Reform Act'], 1, 'Signed after the Glorious Revolution, it limited royal taxation and armies.'],
  ['his-s-47', 'History', 'expert', 'Which early medieval treaty of 843 split Charlemagne’s empire among three grandsons?', ['Verdun', 'Aachen', 'Tours', 'Nantes'], 1, 'The Treaty of Verdun shaped the eventual boundaries of France and Germany.'],
  ['his-s-48', 'History', 'expert', 'Which Venetian doge directed the Fourth Crusade’s diversion toward Constantinople in 1204?', ['Andrea Gritti', 'Enrico Dandolo', 'Marco Corner', 'Pietro Orseolo'], 1, 'Blind and elderly, Doge Dandolo steered Venetian naval interests decisively.'],
  ['his-s-49', 'History', 'expert', 'Which Mesopotamian wedge-shaped writing system was pressed into wet clay?', ['Linear B', 'Cuneiform', 'Sanskrit', 'Runes'], 1, 'Sumerians pioneered cuneiform around 3200 BCE using reed styluses.'],
  ['his-s-50', 'History', 'expert', 'Which 1853–1856 war introduced modern nursing reforms led by Florence Nightingale?', ['Boer War', 'Crimean War', 'Seven Years War', 'Franco-Prussian War'], 1, 'Nightingale dramatically lowered hospital mortality rates at Scutari.'],

  // ---------- SCIENCE (50) ----------
  ['sci-s-01', 'Science', 'easy', 'What is the chemical formula for pure water?', ['CO2', 'H2O', 'O2', 'NaCl'], 1, 'Each water molecule bonds two hydrogen atoms to one oxygen atom.'],
  ['sci-s-02', 'Science', 'easy', 'Which star lights and warms the planets of our solar system?', ['Polaris', 'The Sun', 'Sirius', 'Vega'], 1, 'The Sun contains over 99.8 percent of the solar system’s mass.'],
  ['sci-s-03', 'Science', 'easy', 'What force pulls dropped objects downward toward Earth?', ['Magnetism', 'Gravity', 'Friction', 'Inertia'], 1, 'Earth’s mass generates a gravitational pull accelerating objects at 9.8 m/s².'],
  ['sci-s-04', 'Science', 'easy', 'Which human organ pumps blood throughout the body?', ['Liver', 'Heart', 'Lungs', 'Kidney'], 1, 'The muscular four-chambered heart circulates oxygen and nutrients continuously.'],
  ['sci-s-05', 'Science', 'easy', 'What gas makes up the majority of Earth’s breathable atmosphere?', ['Oxygen', 'Nitrogen', 'Carbon', 'Argon'], 1, 'Dry air consists of about 78 percent nitrogen and 21 percent oxygen.'],
  ['sci-s-06', 'Science', 'easy', 'At what Celsius temperature does pure water freeze at sea level?', ['-18°C', '0°C', '10°C', '32°C'], 1, 'Pure water transitions between liquid and solid ice at 0°C (32°F).'],
  ['sci-s-07', 'Science', 'easy', 'Which part of a plant anchors it firmly into soil?', ['Leaf', 'Root', 'Petal', 'Fruit'], 1, 'Roots anchor plants while absorbing water and dissolved minerals.'],
  ['sci-s-08', 'Science', 'easy', 'Which planet is famous for its wide, bright system of rings?', ['Mars', 'Saturn', 'Venus', 'Mercury'], 1, 'Saturn’s rings are composed mainly of countless ice and rock particles.'],
  ['sci-s-09', 'Science', 'easy', 'Which simple machine pairs a grooved wheel with a rope to lift heavy loads?', ['Wedge', 'Pulley', 'Screw', 'Ramp'], 1, 'Pulleys change force direction and multiply mechanical advantage in blocks.'],
  ['sci-s-10', 'Science', 'easy', 'Which sense organ detects sound waves in the air?', ['Nose', 'Ears', 'Eyes', 'Skin'], 1, 'Vibrations pass through the eardrum and ossicles into the cochlea.'],
  ['sci-s-11', 'Science', 'easy', 'What state of matter flows to take its container’s shape while keeping fixed volume?', ['Solid', 'Liquid', 'Gas', 'Plasma'], 1, 'Liquid molecules stay close together yet slide past one another freely.'],
  ['sci-s-12', 'Science', 'easy', 'Which closest planet to the Sun experiences extreme day-night temperatures?', ['Venus', 'Mercury', 'Mars', 'Earth'], 1, 'Mercury has virtually no atmosphere to retain heat after sunset.'],
  ['sci-s-13', 'Science', 'easy', 'Which instrument magnifies distant stars and galaxies?', ['Microscope', 'Telescope', 'Voltmeter', 'Periscope'], 1, 'Telescopes gather light across optical, radio, or infrared bands.'],
  ['sci-s-14', 'Science', 'easy', 'Which chemical element has the symbol "Fe"?', ['Fluorine', 'Iron', 'Fermium', 'Francium'], 1, 'The symbol Fe comes from the Latin name for iron, "ferrum".'],
  ['sci-s-15', 'Science', 'easy', 'Which human body system lets you breathe oxygen in and exhale carbon dioxide?', ['Digestive', 'Respiratory', 'Skeletal', 'Endocrine'], 1, 'Lungs exchange gases across millions of tiny air sacs called alveoli.'],
  ['sci-s-16', 'Science', 'medium', 'Which cell division process produces two genetically identical daughter cells?', ['Meiosis', 'Mitosis', 'Osmosis', 'Lysis'], 1, 'Mitosis enables growth, healing, and tissue renewal in multicellular life.'],
  ['sci-s-17', 'Science', 'medium', 'What is the powerhouse organelle generating most cellular ATP?', ['Ribosome', 'Mitochondrion', 'Lysosome', 'Nucleolus'], 1, 'Mitochondria perform aerobic cellular respiration using oxygen.'],
  ['sci-s-18', 'Science', 'medium', 'Which noble gas glows reddish-orange inside classic advertising signs?', ['Helium', 'Neon', 'Radon', 'Krypton'], 1, 'Excited neon atoms emit a bright orange-red spectral signature.'],
  ['sci-s-19', 'Science', 'medium', 'What is the pH value of pure neutral water at 25°C?', ['5', '7', '9', '12'], 1, 'Values below 7 are acidic while values above 7 are basic (alkaline).'],
  ['sci-s-20', 'Science', 'medium', 'Which physicist formulated the three laws of motion and universal gravitation?', ['Bohr', 'Isaac Newton', 'Maxwell', 'Faraday'], 1, 'Newton published his foundational laws in Principia Mathematica (1687).'],
  ['sci-s-21', 'Science', 'medium', 'Which vitamin does human skin synthesize when exposed to sunlight?', ['Vitamin A', 'Vitamin D', 'Vitamin C', 'Vitamin K'], 1, 'UV-B rays trigger cholesterol precursors to form vitamin D3.'],
  ['sci-s-22', 'Science', 'medium', 'What is the speed of light in a vacuum, roughly in kilometers per second?', ['150,000', '300,000', '450,000', '600,000'], 1, 'Light travels at exactly 299,792,458 meters per second in vacuum.'],
  ['sci-s-23', 'Science', 'medium', 'Which chemical element makes up the majority of the Sun’s mass?', ['Oxygen', 'Hydrogen', 'Helium', 'Carbon'], 1, 'Solar nuclear fusion fuses hydrogen nuclei into helium deep in the core.'],
  ['sci-s-24', 'Science', 'medium', 'What name is given to animals that eat both plants and meat?', ['Herbivore', 'Omnivore', 'Carnivore', 'Detritivore'], 1, 'Humans, bears, and raccoons are classic omnivores.'],
  ['sci-s-25', 'Science', 'medium', 'Which scientist discovered penicillin in 1928?', ['Pasteur', 'Alexander Fleming', 'Jenner', 'Koch'], 1, 'Fleming noticed mold inhibiting Staphylococcus growth on a petri dish.'],
  ['sci-s-26', 'Science', 'medium', 'Which element has atomic number 6 on the periodic table?', ['Boron', 'Carbon', 'Oxygen', 'Sodium'], 1, 'Carbon’s four valence electrons enable the complexity of organic chemistry.'],
  ['sci-s-27', 'Science', 'medium', 'What is the SI unit used to measure electric current?', ['Volt', 'Ampere', 'Watt', 'Joule'], 1, 'One ampere equals one coulomb of charge passing per second.'],
  ['sci-s-28', 'Science', 'medium', 'Which subatomic particle carries no electric charge inside an atomic nucleus?', ['Proton', 'Neutron', 'Electron', 'Positron'], 1, 'Neutrons stabilize the nucleus alongside positively charged protons.'],
  ['sci-s-29', 'Science', 'medium', 'What process turns liquid water into water vapor at the surface?', ['Freezing', 'Evaporation', 'Sublimation', 'Deposition'], 1, 'Higher temperatures and airflow accelerate surface evaporation rates.'],
  ['sci-s-30', 'Science', 'medium', 'Which blood vessel type carries oxygen-rich blood away from the heart?', ['Veins', 'Arteries', 'Capillaries', 'Venules'], 1, 'Systemic arteries carry pressurized oxygenated blood to body tissues.'],
  ['sci-s-31', 'Science', 'hard', 'Which constant equals roughly 6.022 × 10²³ particles per mole?', ['Planck', 'Avogadro', 'Boltzmann', 'Faraday'], 1, 'Avogadro’s number links atomic mass units directly to grams.'],
  ['sci-s-32', 'Science', 'hard', 'Which organic molecule carries genetic instructions in virtually all living organisms?', ['Starch', 'DNA', 'Keratin', 'Lipid'], 1, 'DNA stores hereditary information as a double helix of nucleotides.'],
  ['sci-s-33', 'Science', 'hard', 'What phenomenon bends light waves as they pass into a denser medium?', ['Diffraction', 'Refraction', 'Interference', 'Dispersion'], 1, 'Snell’s law quantifies refraction angles using refractive indices.'],
  ['sci-s-34', 'Science', 'hard', 'Which metal has the highest electrical conductivity at room temperature?', ['Copper', 'Silver', 'Gold', 'Aluminum'], 1, 'Silver conducts electricity slightly better than copper, though copper is cheaper.'],
  ['sci-s-35', 'Science', 'hard', 'What type of bond forms when two atoms share electron pairs?', ['Ionic', 'Covalent', 'Metallic', 'Hydrogen'], 1, 'Covalent bonds hold molecules like water, methane, and oxygen together.'],
  ['sci-s-36', 'Science', 'hard', 'Which SI unit measures absorbed energy equivalent to one newton-meter?', ['Watt', 'Joule', 'Pascal', 'Weber'], 1, 'One joule represents the work done pushing one newton over one meter.'],
  ['sci-s-37', 'Science', 'hard', 'Which hormone regulates blood sugar by promoting glucose uptake?', ['Cortisol', 'Insulin', 'Melatonin', 'Thyroxine'], 1, 'Pancreatic beta cells secrete insulin in response to elevated glucose.'],
  ['sci-s-38', 'Science', 'hard', 'What is the name of the process turning solid dry ice directly into gas?', ['Condensation', 'Sublimation', 'Melting', 'Ionization'], 1, 'Solid CO₂ bypasses the liquid phase at standard atmospheric pressure.'],
  ['sci-s-39', 'Science', 'hard', 'Which subatomic particle family includes electrons and neutrinos?', ['Quarks', 'Leptons', 'Bosons', 'Baryons'], 1, 'Leptons do not experience the strong nuclear force.'],
  ['sci-s-40', 'Science', 'hard', 'Which law states pressure and volume are inversely related at constant temperature?', ['Charles Law', 'Boyle’s Law', 'Ohm’s Law', 'Snell’s Law'], 1, 'For an ideal gas at fixed temperature, P × V remains constant.'],
  ['sci-s-41', 'Science', 'expert', 'Which particle mediates the electromagnetic force in quantum field theory?', ['Gluon', 'Photon', 'Graviton', 'Higgs'], 1, 'Photons are massless spin-1 bosons carrying electromagnetic energy.'],
  ['sci-s-42', 'Science', 'expert', 'What effect explains the apparent pitch drop of a siren passing an observer?', ['Compton', 'Doppler', 'Zeeman', 'Hall'], 1, 'Relative motion compresses or stretches received wave frequencies.'],
  ['sci-s-43', 'Science', 'expert', 'Which thermodynamic law asserts total entropy in an isolated system never decreases?', ['Zeroth', 'Second', 'First', 'Third'], 1, 'The second law explains why spontaneous heat flows from hot to cold.'],
  ['sci-s-44', 'Science', 'expert', 'What is the enzyme that transcribes RNA from a DNA template?', ['Helicase', 'RNA polymerase', 'DNA ligase', 'Pepsin'], 1, 'RNA polymerase synthesizes complementary messenger RNA strands.'],
  ['sci-s-45', 'Science', 'expert', 'Which astrophysical boundary marks the point of no return around a black hole?', ['Photosphere', 'Event horizon', 'Heliopause', 'Roche limit'], 1, 'Beyond the event horizon, escape velocity exceeds the speed of light.'],
  ['sci-s-46', 'Science', 'expert', 'Which element has the highest melting point of all pure metals?', ['Platinum', 'Tungsten', 'Titanium', 'Osmium'], 1, 'Tungsten melts at approximately 3,422°C, ideal for filaments and nozzles.'],
  ['sci-s-47', 'Science', 'expert', 'Which equation relates energy, mass, and momentum in special relativity?', ['Schrodinger', 'E²=(pc)²+(mc²)²', 'Navier-Stokes', 'Fick’s Law'], 1, 'For stationary objects (p=0), it simplifies to E=mc².'],
  ['sci-s-48', 'Science', 'expert', 'What is the term for two atoms sharing atomic number but differing in neutron count?', ['Isomer', 'Isotope', 'Allotrope', 'Cation'], 1, 'Carbon-12 and Carbon-14 are isotopes of carbon with 6 and 8 neutrons.'],
  ['sci-s-49', 'Science', 'expert', 'Which quantum principle forbids two identical fermions occupying the same state?', ['Heisenberg', 'Pauli exclusion', 'Planck shift', 'Tunneling'], 1, 'Pauli exclusion structures electron shells and the periodic table.'],
  ['sci-s-50', 'Science', 'expert', 'Which reaction mechanism builds polymers by releasing a water molecule per bond?', ['Hydrolysis', 'Condensation', 'Oxidation', 'Fission'], 1, 'Peptide bonds in proteins form via dehydration synthesis (condensation).'],
];

export const SCALE_EN_1: TriviaQuestion[] = materializeScaleQuestions(ROWS_EN_1, 'en');
