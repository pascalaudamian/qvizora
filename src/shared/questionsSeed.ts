import { normalizeQuestionText } from './constants';
import { EXPANSION_SEED } from './questionsExpansion';
import { EXTRA_EN_QUESTIONS, ROMANIAN_QUESTIONS as BASE_ROMANIAN_QUESTIONS } from './questionsMultilingual';
import { SCALE_EN_1 } from './questionsScaleEn1';
import { SCALE_EN_2 } from './questionsScaleEn2';
import { SCALE_EN_3 } from './questionsScaleEn3';
import { SCALE_RO } from './questionsScaleRo';
import { SCALE_RO_2 } from './questionsScaleRo2';
import { MEGA_BANK_EN, MEGA_BANK_RO } from './megaBank';
import type { AppLanguage, DifficultyLevel, TriviaQuestion } from './types';

type SeedInput = {
  id: string;
  category: string;
  difficulty: DifficultyLevel;
  text: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
};

const RAW_SEED: SeedInput[] = [
  // GENERAL KNOWLEDGE (6)
  {
    id: 'gk-e1',
    category: 'General Knowledge',
    difficulty: 'easy',
    text: 'How many continents are there on Earth?',
    options: ['5', '6', '7', '8'],
    correctIndex: 2,
    explanation: 'Earth is divided into seven continents: Asia, Africa, North America, South America, Antarctica, Europe, and Australia.',
  },
  {
    id: 'gk-e2',
    category: 'General Knowledge',
    difficulty: 'easy',
    text: 'Which color is formed by mixing equal parts of blue and yellow paint?',
    options: ['Orange', 'Purple', 'Green', 'Brown'],
    correctIndex: 2,
    explanation: 'Blue and yellow are subtractive primary pigments that combine to create green.',
  },
  {
    id: 'gk-m1',
    category: 'General Knowledge',
    difficulty: 'medium',
    text: 'Which language has the largest number of native speakers worldwide?',
    options: ['English', 'Spanish', 'Mandarin', 'Hindi'],
    correctIndex: 2,
    explanation: 'Mandarin Chinese has over 900 million native speakers, making it the largest by first-language count.',
  },
  {
    id: 'gk-m2',
    category: 'General Knowledge',
    difficulty: 'medium',
    text: 'How many sides does a standard dodecagon have?',
    options: ['10', '12', '14', '20'],
    correctIndex: 1,
    explanation: 'The Greek prefix dodeca- means twelve, giving a dodecagon 12 edges and 12 vertices.',
  },
  {
    id: 'gk-h1',
    category: 'General Knowledge',
    difficulty: 'hard',
    text: 'What is the only letter that does not appear in any U.S. state name?',
    options: ['X', 'Z', 'Q', 'J'],
    correctIndex: 2,
    explanation: 'All 25 other letters appear in at least one U.S. state name; Q appears in none.',
  },
  {
    id: 'gk-x1',
    category: 'General Knowledge',
    difficulty: 'expert',
    text: 'In Morse code, which sequence represents the letter "S"?',
    options: ['Three dashes', 'Three dots', 'Dot-dash-dot', 'Dash-dot-dash'],
    correctIndex: 1,
    explanation: 'Three dots (... ) is S, three dashes (---) is O, forming the distress signal SOS.',
  },

  // GEOGRAPHY (6)
  {
    id: 'geo-e1',
    category: 'Geography',
    difficulty: 'easy',
    text: 'Which ocean is the largest and deepest on Earth?',
    options: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean', 'Pacific Ocean'],
    correctIndex: 3,
    explanation: 'The Pacific Ocean covers more than 30% of Earth’s surface and contains the Mariana Trench.',
  },
  {
    id: 'geo-e2',
    category: 'Geography',
    difficulty: 'easy',
    text: 'What is the capital city of Japan?',
    options: ['Osaka', 'Kyoto', 'Tokyo', 'Yokohama'],
    correctIndex: 2,
    explanation: 'Tokyo became Japan’s imperial capital in 1868 and is one of the world’s largest metro areas.',
  },
  {
    id: 'geo-m1',
    category: 'Geography',
    difficulty: 'medium',
    text: 'Which strait separates southern Spain from northern Morocco?',
    options: ['Strait of Hormuz', 'Strait of Gibraltar', 'Bosphorus Strait', 'Strait of Malacca'],
    correctIndex: 1,
    explanation: 'The Strait of Gibraltar links the Atlantic Ocean to the Mediterranean Sea.',
  },
  {
    id: 'geo-m2',
    category: 'Geography',
    difficulty: 'medium',
    text: 'Which river flows through the most countries in the world?',
    options: ['Nile', 'Amazon', 'Danube', 'Mekong'],
    correctIndex: 2,
    explanation: 'The Danube passes through or borders 10 European nations on its route to the Black Sea.',
  },
  {
    id: 'geo-h1',
    category: 'Geography',
    difficulty: 'hard',
    text: 'What is the landlocked country completely surrounded by South Africa?',
    options: ['Eswatini', 'Lesotho', 'Botswana', 'Malawi'],
    correctIndex: 1,
    explanation: 'Lesotho is a mountainous enclave entirely encircled by South Africa.',
  },
  {
    id: 'geo-x1',
    category: 'Geography',
    difficulty: 'expert',
    text: 'Which capital city sits at the highest official elevation above sea level?',
    options: ['Quito', 'Bogotá', 'La Paz', 'Thimphu'],
    correctIndex: 2,
    explanation: 'La Paz, Bolivia’s seat of government, sits at roughly 3,650 meters (11,975 ft).',
  },

  // HISTORY (6)
  {
    id: 'his-e1',
    category: 'History',
    difficulty: 'easy',
    text: 'In which year did the Berlin Wall fall?',
    options: ['1985', '1989', '1991', '1994'],
    correctIndex: 1,
    explanation: 'The Berlin Wall fell on November 9, 1989, symbolizing the end of the Cold War divide in Europe.',
  },
  {
    id: 'his-e2',
    category: 'History',
    difficulty: 'easy',
    text: 'Which ancient civilization constructed the Great Pyramid of Giza?',
    options: ['Romans', 'Mesopotamians', 'Egyptians', 'Persians'],
    correctIndex: 2,
    explanation: 'Built for Pharaoh Khufu around 2560 BCE, it stood as the tallest man-made structure for 3,800 years.',
  },
  {
    id: 'his-m1',
    category: 'History',
    difficulty: 'medium',
    text: 'Which empire was ruled by Suleiman the Magnificent in the 16th century?',
    options: ['Byzantine Empire', 'Ottoman Empire', 'Mughal Empire', 'Austro-Hungarian Empire'],
    correctIndex: 1,
    explanation: 'Under Suleiman I (1520–1566), the Ottoman Empire reached its cultural and political zenith.',
  },
  {
    id: 'his-m2',
    category: 'History',
    difficulty: 'medium',
    text: 'Who was the first woman to win a Nobel Prize?',
    options: ['Rosalind Franklin', 'Marie Curie', 'Ada Lovelace', 'Florence Nightingale'],
    correctIndex: 1,
    explanation: 'Marie Curie won the 1903 Nobel Prize in Physics and later the 1911 Nobel Prize in Chemistry.',
  },
  {
    id: 'his-h1',
    category: 'History',
    difficulty: 'hard',
    text: 'Which 1215 charter limited the power of the English monarch?',
    options: ['Treaty of Westphalia', 'Magna Carta', 'Edict of Nantes', 'Peace of Augsburg'],
    correctIndex: 1,
    explanation: 'King John sealed Magna Carta at Runnymede in 1215, establishing the principle of rule of law.',
  },
  {
    id: 'his-x1',
    category: 'History',
    difficulty: 'expert',
    text: 'Which city served as the capital of the Byzantine Empire for over a thousand years?',
    options: ['Alexandria', 'Antioch', 'Constantinople', 'Ravenna'],
    correctIndex: 2,
    explanation: 'Founded by Constantine the Great in 330 CE, Constantinople is modern-day Istanbul.',
  },

  // SCIENCE (6)
  {
    id: 'sci-e1',
    category: 'Science',
    difficulty: 'easy',
    text: 'What is the chemical symbol for gold?',
    options: ['Gd', 'Ag', 'Au', 'Go'],
    correctIndex: 2,
    explanation: 'Au comes from the Latin word for gold, "aurum", meaning shining dawn.',
  },
  {
    id: 'sci-e2',
    category: 'Science',
    difficulty: 'easy',
    text: 'Which planet in our solar system is known as the Red Planet?',
    options: ['Venus', 'Mars', 'Jupiter', 'Mercury'],
    correctIndex: 1,
    explanation: 'Iron oxide dust covering Mars’s surface gives it a distinctive reddish appearance.',
  },
  {
    id: 'sci-m1',
    category: 'Science',
    difficulty: 'medium',
    text: 'What powerhouse organelle generates most of a eukaryotic cell’s ATP?',
    options: ['Ribosome', 'Golgi apparatus', 'Mitochondrion', 'Lysosome'],
    correctIndex: 2,
    explanation: 'Mitochondria convert chemical energy from nutrients into adenosine triphosphate (ATP).',
  },
  {
    id: 'sci-m2',
    category: 'Science',
    difficulty: 'medium',
    text: 'Approximately how long does sunlight take to travel from the Sun to Earth?',
    options: ['8 seconds', '8 minutes 20 seconds', '24 minutes', '1 hour 12 minutes'],
    correctIndex: 1,
    explanation: 'At 299,792 km/s, light covers 149.6 million km in roughly 500 seconds.',
  },
  {
    id: 'sci-h1',
    category: 'Science',
    difficulty: 'hard',
    text: 'Which noble gas has atomic number 36?',
    options: ['Argon', 'Neon', 'Krypton', 'Xenon'],
    correctIndex: 2,
    explanation: 'Krypton (Kr) sits at atomic number 36 in Group 18 of the periodic table.',
  },
  {
    id: 'sci-x1',
    category: 'Science',
    difficulty: 'expert',
    text: 'What phenomenon causes a wave’s frequency to shift when its source moves relative to an observer?',
    options: ['Compton scattering', 'Doppler effect', 'Photoelectric effect', 'Brewster angle'],
    correctIndex: 1,
    explanation: 'Named after Christian Doppler, it explains rising ambulance sirens and cosmic redshift.',
  },

  // TECHNOLOGY (6)
  {
    id: 'tech-e1',
    category: 'Technology',
    difficulty: 'easy',
    text: 'What does "HTTP" stand for in web addresses?',
    options: [
      'Hyperlink Text Transfer Program',
      'HyperText Transfer Protocol',
      'High-Throughput Terminal Port',
      'Host Transport Text Process',
    ],
    correctIndex: 1,
    explanation: 'HyperText Transfer Protocol defines how clients and servers exchange web resources.',
  },
  {
    id: 'tech-e2',
    category: 'Technology',
    difficulty: 'easy',
    text: 'Which company originally developed the Android operating system before Google acquired it?',
    options: ['Samsung', 'HTC', 'Android Inc.', 'Motorola'],
    correctIndex: 2,
    explanation: 'Android Inc. was founded in 2003 and acquired by Google in 2005.',
  },
  {
    id: 'tech-m1',
    category: 'Technology',
    difficulty: 'medium',
    text: 'In computing, how many bits are in a single standard byte?',
    options: ['4', '8', '16', '32'],
    correctIndex: 1,
    explanation: 'One byte consists of 8 binary digits, representing 256 possible values.',
  },
  {
    id: 'tech-m2',
    category: 'Technology',
    difficulty: 'medium',
    text: 'Who is credited with inventing the World Wide Web in 1989?',
    options: ['Vint Cerf', 'Tim Berners-Lee', 'Linus Torvalds', 'Ken Thompson'],
    correctIndex: 1,
    explanation: 'Tim Berners-Lee created HTTP, HTML, and the first web browser while working at CERN.',
  },
  {
    id: 'tech-h1',
    category: 'Technology',
    difficulty: 'hard',
    text: 'Which data structure operates strictly on a Last-In, First-Out (LIFO) principle?',
    options: ['Queue', 'Heap', 'Stack', 'Trie'],
    correctIndex: 2,
    explanation: 'Stacks push and pop items from the top, powering function call frames and undo buffers.',
  },
  {
    id: 'tech-x1',
    category: 'Technology',
    difficulty: 'expert',
    text: 'In public-key cryptography, what mathematical hardness underpins RSA encryption?',
    options: [
      'Graph isomorphism',
      'Integer factorization of large semiprimes',
      'Matrix inversion over real numbers',
      'Polynomial root approximation',
    ],
    correctIndex: 1,
    explanation: 'RSA relies on the practical difficulty of factoring the product of two massive prime numbers.',
  },

  // MOVIES AND TV (6)
  {
    id: 'mov-e1',
    category: 'Movies and TV',
    difficulty: 'easy',
    text: 'Who directed the sci-fi film "Inception" (2010)?',
    options: ['Denis Villeneuve', 'Christopher Nolan', 'Steven Spielberg', 'James Cameron'],
    correctIndex: 1,
    explanation: 'Christopher Nolan wrote and directed Inception, starring Leonardo DiCaprio.',
  },
  {
    id: 'mov-e2',
    category: 'Movies and TV',
    difficulty: 'easy',
    text: 'In the TV series "Breaking Bad", what is Walter White’s alias?',
    options: ['Scarface', 'Heisenberg', 'The Chemist', 'Vanguard'],
    correctIndex: 1,
    explanation: 'Walter chooses Heisenberg after physicist Werner Heisenberg of the uncertainty principle.',
  },
  {
    id: 'mov-m1',
    category: 'Movies and TV',
    difficulty: 'medium',
    text: 'Which animated film was the first non-English movie to win Best Picture at the Oscars? Wait—which film actually was the first non-English Best Picture winner?',
    options: ['Roma', 'Crouching Tiger, Hidden Dragon', 'Parasite', 'Life Is Beautiful'],
    correctIndex: 2,
    explanation: 'Bong Joon-ho’s Korean thriller Parasite (2019) became the first non-English Best Picture winner.',
  },
  {
    id: 'mov-m2',
    category: 'Movies and TV',
    difficulty: 'medium',
    text: 'Which fictional continent is the main setting of "Game of Thrones"?',
    options: ['Middle-earth', 'Westeros', 'Narnia', 'Tamriel'],
    correctIndex: 1,
    explanation: 'Most noble houses of George R. R. Martin’s saga vie for the Iron Throne of Westeros.',
  },
  {
    id: 'mov-h1',
    category: 'Movies and TV',
    difficulty: 'hard',
    text: 'Who composed the iconic score for "Blade Runner" (1982)?',
    options: ['Hans Zimmer', 'Vangelis', 'John Williams', 'Ennio Morricone'],
    correctIndex: 1,
    explanation: 'Greek composer Vangelis crafted Blade Runner’s legendary synthesizer soundtrack.',
  },
  {
    id: 'mov-x1',
    category: 'Movies and TV',
    difficulty: 'expert',
    text: 'Which director pioneered the "dolly zoom" effect in the 1958 thriller "Vertigo"?',
    options: ['Stanley Kubrick', 'Alfred Hitchcock', 'Orson Welles', 'Billy Wilder'],
    correctIndex: 1,
    explanation: 'Hitchcock and cameraman Irmin Roberts created the Vertigo effect by dollying out while zooming in.',
  },

  // MUSIC (6)
  {
    id: 'mus-e1',
    category: 'Music',
    difficulty: 'easy',
    text: 'How many keys does a standard modern grand piano have?',
    options: ['76', '82', '88', '96'],
    correctIndex: 2,
    explanation: 'A standard piano contains 88 keys: 52 white keys and 36 black keys.',
  },
  {
    id: 'mus-e2',
    category: 'Music',
    difficulty: 'easy',
    text: 'Which band released the iconic album "Abbey Road" in 1969?',
    options: ['The Rolling Stones', 'The Beatles', 'Pink Floyd', 'Queen'],
    correctIndex: 1,
    explanation: 'Abbey Road was the final studio album recorded by The Beatles as a group.',
  },
  {
    id: 'mus-m1',
    category: 'Music',
    difficulty: 'medium',
    text: 'Which classical composer wrote the "Moonlight Sonata"?',
    options: ['Wolfgang Amadeus Mozart', 'Johann Sebastian Bach', 'Ludwig van Beethoven', 'Frédéric Chopin'],
    correctIndex: 2,
    explanation: 'Beethoven completed Piano Sonata No. 14 ("Moonlight") in 1801.',
  },
  {
    id: 'mus-m2',
    category: 'Music',
    difficulty: 'medium',
    text: 'In music theory, how many semitones make up one perfect octave?',
    options: ['8', '10', '12', '14'],
    correctIndex: 2,
    explanation: 'Western equal temperament divides an octave into 12 equal semitones.',
  },
  {
    id: 'mus-h1',
    category: 'Music',
    difficulty: 'hard',
    text: 'Which 1959 jazz album by Miles Davis is the best-selling jazz record of all time?',
    options: ['Time Out', 'Kind of Blue', 'A Love Supreme', 'Blue Train'],
    correctIndex: 1,
    explanation: 'Kind of Blue pioneered modal jazz improvisation and remains a cultural touchstone.',
  },
  {
    id: 'mus-x1',
    category: 'Music',
    difficulty: 'expert',
    text: 'Which woodwind instrument is pitched in the key of F and commonly plays the Alto voice in orchestras?',
    options: ['Cor anglais', 'Bass oboe', 'Alto flute', 'Bassoon'],
    correctIndex: 0,
    explanation: 'The cor anglais is a double-reed transposing instrument sounding a perfect fifth lower than written.',
  },

  // SPORTS (6)
  {
    id: 'spo-e1',
    category: 'Sports',
    difficulty: 'easy',
    text: 'How many players from one team are on the field during a standard soccer match?',
    options: ['9', '10', '11', '12'],
    correctIndex: 2,
    explanation: 'Each team fields 11 players, including one designated goalkeeper.',
  },
  {
    id: 'spo-e2',
    category: 'Sports',
    difficulty: 'easy',
    text: 'Which country hosted the 2024 Summer Olympic Games?',
    options: ['Japan', 'France', 'United States', 'Italy'],
    correctIndex: 1,
    explanation: 'Paris, France hosted the XXXIII Olympiad from July 26 to August 11, 2024.',
  },
  {
    id: 'spo-m1',
    category: 'Sports',
    difficulty: 'medium',
    text: 'In tennis, what score is called immediately after 40–40 when a player wins the next point?',
    options: ['Break point', 'Deuce', 'Advantage', 'Match point'],
    correctIndex: 2,
    explanation: '40–40 is deuce; winning the next point grants advantage to that player.',
  },
  {
    id: 'spo-m2',
    category: 'Sports',
    difficulty: 'medium',
    text: 'Which Formula 1 driver holds the record for most Grand Prix victories in a single season?',
    options: ['Lewis Hamilton', 'Michael Schumacher', 'Max Verstappen', 'Sebastian Vettel'],
    correctIndex: 2,
    explanation: 'Max Verstappen won 19 of 22 races during the 2023 Formula 1 season.',
  },
  {
    id: 'spo-h1',
    category: 'Sports',
    difficulty: 'hard',
    text: 'What is the regulation length of an Olympic swimming pool?',
    options: ['25 meters', '40 meters', '50 meters', '100 meters'],
    correctIndex: 2,
    explanation: 'Long-course Olympic swimming pools measure exactly 50 meters in length.',
  },
  {
    id: 'spo-x1',
    category: 'Sports',
    difficulty: 'expert',
    text: 'Which nation won the inaugural FIFA World Cup tournament in 1930?',
    options: ['Brazil', 'Argentina', 'Uruguay', 'Italy'],
    correctIndex: 2,
    explanation: 'Host nation Uruguay defeated Argentina 4–2 in Montevideo to win the first World Cup.',
  },

  // GAMING (6)
  {
    id: 'gam-e1',
    category: 'Gaming',
    difficulty: 'easy',
    text: 'Which company created the Nintendo Switch console?',
    options: ['Sony', 'Microsoft', 'Nintendo', 'Sega'],
    correctIndex: 2,
    explanation: 'Nintendo released the hybrid home/handheld Switch console in March 2017.',
  },
  {
    id: 'gam-e2',
    category: 'Gaming',
    difficulty: 'easy',
    text: 'What is the best-selling video game of all time?',
    options: ['Tetris', 'Grand Theft Auto V', 'Minecraft', 'Wii Sports'],
    correctIndex: 2,
    explanation: 'Minecraft has surpassed 300 million copies sold across all platforms.',
  },
  {
    id: 'gam-m1',
    category: 'Gaming',
    difficulty: 'medium',
    text: 'In "The Legend of Zelda", what is the name of the main playable hero?',
    options: ['Zelda', 'Ganon', 'Link', 'Impa'],
    correctIndex: 2,
    explanation: 'Zelda is the princess of Hyrule; players control the hero Link.',
  },
  {
    id: 'gam-m2',
    category: 'Gaming',
    difficulty: 'medium',
    text: 'Which esports title popularized the annual "The International" tournament?',
    options: ['League of Legends', 'Dota 2', 'Counter-Strike 2', 'Valorant'],
    correctIndex: 1,
    explanation: 'Valve’s Dota 2 hosts The International, famous for record crowdfunded prize pools.',
  },
  {
    id: 'gam-h1',
    category: 'Gaming',
    difficulty: 'hard',
    text: 'What year was the original PlayStation console first released in Japan?',
    options: ['1992', '1994', '1996', '1998'],
    correctIndex: 1,
    explanation: 'Sony launched the original PlayStation in Japan on December 3, 1994.',
  },
  {
    id: 'gam-x1',
    category: 'Gaming',
    difficulty: 'expert',
    text: 'Which studio developed the critically acclaimed action RPG "Elden Ring"?',
    options: ['Capcom', 'FromSoftware', 'CD Projekt Red', 'Square Enix'],
    correctIndex: 1,
    explanation: 'FromSoftware directed Elden Ring in collaboration with author George R. R. Martin.',
  },

  // LITERATURE (6)
  {
    id: 'lit-e1',
    category: 'Literature',
    difficulty: 'easy',
    text: 'Who wrote the dystopian novel "1984"?',
    options: ['Aldous Huxley', 'George Orwell', 'Ray Bradbury', 'H. G. Wells'],
    correctIndex: 1,
    explanation: 'George Orwell published Nineteen Eighty-Four in 1949.',
  },
  {
    id: 'lit-e2',
    category: 'Literature',
    difficulty: 'easy',
    text: 'In Shakespeare’s "Romeo and Juliet", what family does Juliet belong to?',
    options: ['Montague', 'Capulet', 'Bolingbroke', 'Verona'],
    correctIndex: 1,
    explanation: 'Juliet Capulet and Romeo Montague come from feuding noble houses of Verona.',
  },
  {
    id: 'lit-m1',
    category: 'Literature',
    difficulty: 'medium',
    text: 'Who is the author of the novel "One Hundred Years of Solitude"?',
    options: ['Jorge Luis Borges', 'Gabriel García Márquez', 'Isabel Allende', 'Mario Vargas Llosa'],
    correctIndex: 1,
    explanation: 'Colombian Nobel laureate Gabriel García Márquez published the magical realist classic in 1967.',
  },
  {
    id: 'lit-m2',
    category: 'Literature',
    difficulty: 'medium',
    text: 'Which gothic novel begins with the captain Robert Walton writing letters from the Arctic?',
    options: ['Dracula', 'Frankenstein', 'Wuthering Heights', 'The Picture of Dorian Gray'],
    correctIndex: 1,
    explanation: 'Mary Shelley framed Frankenstein (1818) through Walton’s Arctic expedition letters.',
  },
  {
    id: 'lit-h1',
    category: 'Literature',
    difficulty: 'hard',
    text: 'Which Japanese author wrote "Norwegian Wood" and "Kafka on the Shore"?',
    options: ['Yukio Mishima', 'Haruki Murakami', 'Kazuo Ishiguro', 'Yasunari Kawabata'],
    correctIndex: 1,
    explanation: 'Haruki Murakami’s surreal, atmospheric novels are translated into over 50 languages.',
  },
  {
    id: 'lit-x1',
    category: 'Literature',
    difficulty: 'expert',
    text: 'In Dante’s "Inferno", which Roman poet serves as Dante’s guide through Hell?',
    options: ['Ovid', 'Horace', 'Virgil', 'Homer'],
    correctIndex: 2,
    explanation: 'Virgil, author of the Aeneid, symbolizes human reason guiding Dante through the Inferno.',
  },

  // ART AND CULTURE (6)
  {
    id: 'art-e1',
    category: 'Art and Culture',
    difficulty: 'easy',
    text: 'Which museum in Paris houses the "Mona Lisa"?',
    options: ['Musée d’Orsay', 'The Louvre', 'Centre Pompidou', 'Palais de Tokyo'],
    correctIndex: 1,
    explanation: 'Leonardo da Vinci’s Mona Lisa has been displayed at the Louvre since 1797.',
  },
  {
    id: 'art-e2',
    category: 'Art and Culture',
    difficulty: 'easy',
    text: 'Who painted "The Starry Night" in 1889?',
    options: ['Claude Monet', 'Vincent van Gogh', 'Pablo Picasso', 'Paul Cézanne'],
    correctIndex: 1,
    explanation: 'Van Gogh painted The Starry Night while staying in Saint-Rémy-de-Provence.',
  },
  {
    id: 'art-m1',
    category: 'Art and Culture',
    difficulty: 'medium',
    text: 'Which architectural style is defined by pointed arches, ribbed vaults, and flying buttresses?',
    options: ['Baroque', 'Gothic', 'Brutalist', 'Art Deco'],
    correctIndex: 1,
    explanation: 'Gothic architecture flourished in medieval Europe, creating soaring cathedrals like Notre-Dame.',
  },
  {
    id: 'art-m2',
    category: 'Art and Culture',
    difficulty: 'medium',
    text: 'Which Japanese art form uses folded paper without cuts or glue?',
    options: ['Ikebana', 'Origami', 'Kintsugi', 'Ukiyo-e'],
    correctIndex: 1,
    explanation: 'Origami transforms a flat square sheet of paper into complex sculptures via folding.',
  },
  {
    id: 'art-h1',
    category: 'Art and Culture',
    difficulty: 'hard',
    text: 'Which Surrealist artist painted melting pocket watches in "The Persistence of Memory"?',
    options: ['René Magritte', 'Salvador Dalí', 'Joan Miró', 'Max Ernst'],
    correctIndex: 1,
    explanation: 'Salvador Dalí completed the 1931 masterpiece, now held at MoMA in New York.',
  },
  {
    id: 'art-x1',
    category: 'Art and Culture',
    difficulty: 'expert',
    text: 'What Italian term describes the dramatic contrast between strong light and deep shadow in painting?',
    options: ['Sfumato', 'Chiaroscuro', 'Impasto', 'Fresco'],
    correctIndex: 1,
    explanation: 'Chiaroscuro, literally "light-dark", was mastered by Caravaggio and Rembrandt.',
  },

  // NATURE (6)
  {
    id: 'nat-e1',
    category: 'Nature',
    difficulty: 'easy',
    text: 'What is the largest living mammal on Earth?',
    options: ['African Elephant', 'Blue Whale', 'Orca', 'Fin Whale'],
    correctIndex: 1,
    explanation: 'Blue whales can exceed 30 meters in length and weigh over 150 metric tons.',
  },
  {
    id: 'nat-e2',
    category: 'Nature',
    difficulty: 'easy',
    text: 'What process do green plants use to convert sunlight into chemical energy?',
    options: ['Fermentation', 'Photosynthesis', 'Osmosis', 'Transpiration'],
    correctIndex: 1,
    explanation: 'Chlorophyll captures sunlight to synthesize glucose from carbon dioxide and water.',
  },
  {
    id: 'nat-m1',
    category: 'Nature',
    difficulty: 'medium',
    text: 'Which bird is capable of hovering motionless and flying backward?',
    options: ['Swift', 'Kingfisher', 'Hummingbird', 'Albatross'],
    correctIndex: 2,
    explanation: 'Hummingbirds rotate their wings in a figure-eight pattern up to 80 times per second.',
  },
  {
    id: 'nat-m2',
    category: 'Nature',
    difficulty: 'medium',
    text: 'What is the world’s largest tropical rainforest?',
    options: ['Congo Rainforest', 'Amazon Rainforest', 'Daintree Rainforest', 'Borneo Rainforest'],
    correctIndex: 1,
    explanation: 'The Amazon spans roughly 5.5 million square kilometers across nine South American nations.',
  },
  {
    id: 'nat-h1',
    category: 'Nature',
    difficulty: 'hard',
    text: 'Which layer of Earth’s atmosphere contains the majority of the ozone layer?',
    options: ['Troposphere', 'Stratosphere', 'Mesosphere', 'Thermosphere'],
    correctIndex: 1,
    explanation: 'About 90% of atmospheric ozone resides in the stratosphere, absorbing harmful UV radiation.',
  },
  {
    id: 'nat-x1',
    category: 'Nature',
    difficulty: 'expert',
    text: 'Which marine animal has three hearts and copper-based blue blood?',
    options: ['Giant Clam', 'Octopus', 'Horseshoe Crab', 'Manta Ray'],
    correctIndex: 1,
    explanation: 'Octopuses use hemocyanin (copper-rich protein) to transport oxygen efficiently in cold water.',
  },
];

// Clean up movie m1 prompt text cleanly
RAW_SEED.forEach((q) => {
  if (q.id === 'mov-m1') {
    q.text = 'Which film became the first non-English language movie to win Best Picture at the Oscars?';
  }
});

function dedupeSeedQuestions(items: TriviaQuestion[]): TriviaQuestion[] {
  const seenIds = new Set<string>();
  const seenHashes = new Set<string>();
  const out: TriviaQuestion[] = [];
  for (const q of items) {
    const lang: AppLanguage = q.language === 'ro' ? 'ro' : 'en';
    const normalizedHash = q.normalizedHash || normalizeQuestionText(q.text);
    const hashKey = `${lang}:${normalizedHash}`;
    if (seenIds.has(q.id) || seenHashes.has(hashKey)) continue;
    seenIds.add(q.id);
    seenHashes.add(hashKey);
    out.push({
      ...q,
      language: lang,
      normalizedHash,
      status: q.status || 'approved',
      createdBy: q.createdBy || 'system',
    });
  }
  return out;
}

export const SEED_QUESTIONS: TriviaQuestion[] = dedupeSeedQuestions([
  ...[...RAW_SEED, ...EXPANSION_SEED].map((q) => ({
    ...q,
    language: 'en' as AppLanguage,
    normalizedHash: normalizeQuestionText(q.text),
    status: 'approved' as const,
    createdBy: 'system',
  })),
  ...EXTRA_EN_QUESTIONS,
  ...SCALE_EN_1,
  ...SCALE_EN_2,
  ...SCALE_EN_3,
  ...MEGA_BANK_EN,
]);

export const ROMANIAN_QUESTIONS: TriviaQuestion[] = dedupeSeedQuestions([
  ...BASE_ROMANIAN_QUESTIONS,
  ...SCALE_RO,
  ...SCALE_RO_2,
  ...MEGA_BANK_RO,
]);

export const ALL_SEED_QUESTIONS: TriviaQuestion[] = [
  ...SEED_QUESTIONS,
  ...ROMANIAN_QUESTIONS,
];

export const SEED_QUESTIONS_BY_LANG: Record<AppLanguage, TriviaQuestion[]> = {
  en: SEED_QUESTIONS,
  ro: ROMANIAN_QUESTIONS,
};

export interface SeedQuestionBankStats {
  total: number;
  byLanguage: Record<AppLanguage, number>;
  byCategory: Record<string, { total: number; en: number; ro: number }>;
  byDifficulty: Record<DifficultyLevel, number>;
}

export function getSeedQuestionBankStats(): SeedQuestionBankStats {
  const byLanguage: Record<AppLanguage, number> = { en: 0, ro: 0 };
  const byCategory: Record<string, { total: number; en: number; ro: number }> = {};
  const byDifficulty: Record<DifficultyLevel, number> = {
    easy: 0,
    medium: 0,
    hard: 0,
    expert: 0,
  };

  for (const q of ALL_SEED_QUESTIONS) {
    const lang: AppLanguage = q.language === 'ro' ? 'ro' : 'en';
    byLanguage[lang] += 1;
    if (!byCategory[q.category]) {
      byCategory[q.category] = { total: 0, en: 0, ro: 0 };
    }
    byCategory[q.category].total += 1;
    byCategory[q.category][lang] += 1;
    byDifficulty[q.difficulty] += 1;
  }

  return {
    total: ALL_SEED_QUESTIONS.length,
    byLanguage,
    byCategory,
    byDifficulty,
  };
}
