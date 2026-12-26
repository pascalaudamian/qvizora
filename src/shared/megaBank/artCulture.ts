import type { AppLanguage, DifficultyLevel, TriviaQuestion } from '../types';
import { makeQuestion, pickDistractors, pickYearOptions } from './engine';

type ArtRow = [
  id: string,
  titleEn: string,
  titleRo: string,
  artist: string,
  year: number,
  movEn: string,
  movRo: string,
  locEn: string,
  locRo: string,
  diff: DifficultyLevel
];

// 80 iconic paintings, sculptures & artworks (× 5 = 400)
const ARTWORKS: ArtRow[] = [
  ['mona', 'Mona Lisa', 'Mona Lisa', 'Leonardo da Vinci', 1503, 'High Renaissance', 'Renașterea înaltă', 'Louvre, Paris', 'Luvru, Paris', 'easy'],
  ['lsup', 'The Last Supper', 'Cina cea de Taină', 'Leonardo da Vinci', 1498, 'High Renaissance', 'Renașterea înaltă', 'Santa Maria delle Grazie, Milan', 'Milano, Italia', 'easy'],
  ['vitruv', 'Vitruvian Man', 'Omul vitruvian', 'Leonardo da Vinci', 1490, 'High Renaissance', 'Renașterea înaltă', 'Gallerie dell\'Accademia, Venice', 'Veneția, Italia', 'easy'],
  ['sistin', 'Creation of Adam', 'Crearea lui Adam', 'Michelangelo', 1512, 'High Renaissance', 'Renașterea înaltă', 'Sistine Chapel, Vatican', 'Capela Sixtină, Vatican', 'easy'],
  ['david', 'David (marble statue)', 'David (statuie)', 'Michelangelo', 1504, 'High Renaissance', 'Renașterea înaltă', 'Accademia Gallery, Florence', 'Florența, Italia', 'easy'],
  ['pieta', 'Pietà', 'Pietà', 'Michelangelo', 1499, 'High Renaissance', 'Renașterea înaltă', 'St. Peter\'s Basilica, Vatican', 'Bazilica Sf. Petru, Vatican', 'easy'],
  ['school', 'The School of Athens', 'Școala din Atena', 'Raphael', 1511, 'High Renaissance', 'Renașterea înaltă', 'Apostolic Palace, Vatican', 'Vatican', 'medium'],
  ['venus', 'The Birth of Venus', 'Nașterea lui Venus', 'Sandro Botticelli', 1485, 'Early Renaissance', 'Renașterea timpurie', 'Uffizi Gallery, Florence', 'Galeria Uffizi, Florența', 'easy'],
  ['prima', 'Primavera', 'Primavera', 'Sandro Botticelli', 1482, 'Early Renaissance', 'Renașterea timpurie', 'Uffizi Gallery, Florence', 'Galeria Uffizi, Florența', 'medium'],
  ['arnol', 'The Arnolfini Portrait', 'Portretul soților Arnolfini', 'Jan van Eyck', 1434, 'Northern Renaissance', 'Renașterea nordică', 'National Gallery, London', 'Londra', 'hard'],
  ['garden', 'The Garden of Earthly Delights', 'Grădina plăcerilor pământești', 'Hieronymus Bosch', 1505, 'Northern Renaissance', 'Renașterea nordică', 'Museo del Prado, Madrid', 'Muzeul Prado, Madrid', 'medium'],
  ['pearl', 'Girl with a Pearl Earring', 'Fata cu cercel de perlă', 'Johannes Vermeer', 1665, 'Dutch Golden Age', 'Epoca de aur olandeză', 'Mauritshuis, The Hague', 'Haga, Țările de Jos', 'easy'],
  ['nightw', 'The Night Watch', 'Rondul de noapte', 'Rembrandt', 1642, 'Dutch Golden Age', 'Epoca de aur olandeză', 'Rijksmuseum, Amsterdam', 'Rijksmuseum, Amsterdam', 'easy'],
  ['menin', 'Las Meninas', 'Las Meninas', 'Diego Velázquez', 1656, 'Baroque', 'Baroc', 'Museo del Prado, Madrid', 'Muzeul Prado, Madrid', 'medium'],
  ['callm', 'The Calling of Saint Matthew', 'Chemarea Sfântului Matei', 'Caravaggio', 1600, 'Baroque', 'Baroc', 'San Luigi dei Francesi, Rome', 'Roma, Italia', 'hard'],
  ['medus', 'The Raft of the Medusa', 'Pluta Meduzei', 'Théodore Géricault', 1819, 'Romanticism', 'Romantism', 'Louvre, Paris', 'Luvru, Paris', 'medium'],
  ['liber', 'Liberty Leading the People', 'Libertatea conducând poporul', 'Eugène Delacroix', 1830, 'Romanticism', 'Romantism', 'Louvre, Paris', 'Luvru, Paris', 'easy'],
  ['wand', 'Wanderer above the Sea of Fog', 'Călătorul deasupra mării de ceață', 'Caspar David Friedrich', 1818, 'Romanticism', 'Romantism', 'Hamburger Kunsthalle', 'Hamburg, Germania', 'medium'],
  ['wave', 'The Great Wave off Kanagawa', 'Marea din Kanagawa', 'Katsushika Hokusai', 1831, 'Ukiyo-e', 'Ukiyo-e', 'Metropolitan Museum / Tokyo', 'Tokyo / New York', 'easy'],
  ['starry', 'The Starry Night', 'Noaptea înstelată', 'Vincent van Gogh', 1889, 'Post-Impressionism', 'Postimpresionism', 'MoMA, New York', 'MoMA, New York', 'easy'],
  ['sunfl', 'Sunflowers (series)', 'Floarea-soarelui', 'Vincent van Gogh', 1888, 'Post-Impressionism', 'Postimpresionism', 'National Gallery, London', 'Londra', 'easy'],
  ['bedr', 'Bedroom in Arles', 'Dormitorul din Arles', 'Vincent van Gogh', 1888, 'Post-Impressionism', 'Postimpresionism', 'Van Gogh Museum, Amsterdam', 'Amsterdam', 'medium'],
  ['impr', 'Impression, Sunrise', 'Impresie, răsărit de soare', 'Claude Monet', 1872, 'Impressionism', 'Impresionism', 'Musée Marmottan, Paris', 'Paris, Franța', 'easy'],
  ['wli', 'Water Lilies (series)', 'Nuferii', 'Claude Monet', 1916, 'Impressionism', 'Impresionism', 'Musée de l\'Orangerie, Paris', 'Paris, Franța', 'easy'],
  ['sunday', 'A Sunday on La Grande Jatte', 'O duminică pe Grande Jatte', 'Georges Seurat', 1886, 'Pointillism', 'Pointilism', 'Art Institute of Chicago', 'Chicago, SUA', 'medium'],
  ['moulin', 'Bal du moulin de la Galette', 'Bal la Moulin de la Galette', 'Pierre-Auguste Renoir', 1876, 'Impressionism', 'Impresionism', 'Musée d\'Orsay, Paris', 'Muzeul Orsay, Paris', 'medium'],
  ['screa', 'The Scream', 'Strigătul', 'Edvard Munch', 1893, 'Expressionism', 'Expresionism', 'National Museum, Oslo', 'Oslo, Norvegia', 'easy'],
  ['kiss', 'The Kiss', 'Sărutul', 'Gustav Klimt', 1908, 'Art Nouveau', 'Art Nouveau', 'Belvedere, Vienna', 'Belvedere, Viena', 'easy'],
  ['adele', 'Portrait of Adele Bloch-Bauer I', 'Portretul Adelei Bloch-Bauer', 'Gustav Klimt', 1907, 'Art Nouveau', 'Art Nouveau', 'Neue Galerie, New York', 'New York', 'hard'],
  ['guern', 'Guernica', 'Guernica', 'Pablo Picasso', 1937, 'Cubism', 'Cubism', 'Museo Reina Sofía, Madrid', 'Madrid, Spania', 'easy'],
  ['avign', 'Les Demoiselles d\'Avignon', 'Domnișoarele din Avignon', 'Pablo Picasso', 1907, 'Proto-Cubism', 'Cubism', 'MoMA, New York', 'MoMA, New York', 'medium'],
  ['memo', 'The Persistence of Memory', 'Persistența memoriei', 'Salvador Dalí', 1931, 'Surrealism', 'Suprarealism', 'MoMA, New York', 'MoMA, New York', 'easy'],
  ['sonm', 'The Son of Man', 'Fiul omului', 'René Magritte', 1964, 'Surrealism', 'Suprarealism', 'Private collection', 'Colecție privată', 'easy'],
  ['treach', 'The Treachery of Images', 'Trădarea imaginilor', 'René Magritte', 1929, 'Surrealism', 'Suprarealism', 'LACMA, Los Angeles', 'Los Angeles', 'medium'],
  ['agoth', 'American Gothic', 'Gothic american', 'Grant Wood', 1930, 'Regionalism', 'Regionalism', 'Art Institute of Chicago', 'Chicago, SUA', 'easy'],
  ['nhawks', 'Nighthawks', 'Păsările nopții', 'Edward Hopper', 1942, 'American Realism', 'Realism american', 'Art Institute of Chicago', 'Chicago, SUA', 'easy'],
  ['campb', 'Campbell\'s Soup Cans', 'Cutii de supă Campbell', 'Andy Warhol', 1962, 'Pop Art', 'Pop Art', 'MoMA, New York', 'MoMA, New York', 'easy'],
  ['whamm', 'Whaam!', 'Whaam!', 'Roy Lichtenstein', 1963, 'Pop Art', 'Pop Art', 'Tate Modern, London', 'Tate Modern, Londra', 'medium'],
  ['mondr', 'Composition with Red, Blue and Yellow', 'Compoziție cu roșu, albastru și galben', 'Piet Mondrian', 1930, 'De Stijl', 'De Stijl', 'Kunsthaus Zürich', 'Zürich, Elveția', 'medium'],
  ['twfr', 'The Two Fridas', 'Cele două Frida', 'Frida Kahlo', 1939, 'Surrealism', 'Suprarealism', 'Museo de Arte Moderno, Mexico', 'Ciudad de México', 'medium'],
  ['colinf', 'Endless Column', 'Coloana Infinitului', 'Constantin Brâncuși', 1938, 'Modernist Sculpture', 'Sculptură modernistă', 'Târgu Jiu, Romania', 'Târgu Jiu, România', 'easy'],
  ['gati', 'The Gate of the Kiss', 'Poarta Sărutului', 'Constantin Brâncuși', 1938, 'Modernist Sculpture', 'Sculptură modernistă', 'Târgu Jiu, Romania', 'Târgu Jiu, România', 'easy'],
  ['tasi', 'Table of Silence', 'Masa Tăcerii', 'Constantin Brâncuși', 1938, 'Modernist Sculpture', 'Sculptură modernistă', 'Târgu Jiu, Romania', 'Târgu Jiu, România', 'easy'],
  ['birdsp', 'Bird in Space', 'Pasărea în văzduh', 'Constantin Brâncuși', 1923, 'Modernist Sculpture', 'Sculptură modernistă', 'MoMA, New York', 'MoMA, New York', 'medium'],
  ['miss', 'Miss Pogany', 'Domnișoara Pogany', 'Constantin Brâncuși', 1913, 'Modernist Sculpture', 'Sculptură modernistă', 'Philadelphia Museum of Art', 'Philadelphia', 'medium'],
  ['oxc', 'Ox Cart (Car cu boi)', 'Car cu boi', 'Nicolae Grigorescu', 1899, 'Romanian Realism', 'Realism românesc', 'National Museum of Art, Bucharest', 'București, România', 'easy'],
  ['anem', 'Anemones', 'Anemone', 'Ștefan Luchian', 1908, 'Post-Impressionism', 'Postimpresionism', 'National Museum of Art, Bucharest', 'București, România', 'medium'],
  ['think', 'The Thinker', 'Gânditorul', 'Auguste Rodin', 1904, 'Modern Sculpture', 'Sculptură modernă', 'Musée Rodin, Paris', 'Paris, Franța', 'easy'],
  ['venusm', 'Venus de Milo', 'Venus din Milo', 'Alexandros of Antioch', -100, 'Hellenistic Greek', 'Artă elenistică', 'Louvre, Paris', 'Luvru, Paris', 'easy'],
  ['discob', 'Discobolus', 'Discobolul', 'Myron', -450, 'Classical Greek', 'Artă clasică greacă', 'National Roman Museum', 'Roma', 'medium'],
  ['terr', 'Terracotta Army', 'Armata de teracotă', 'Qin dynasty artisans', -210, 'Ancient Chinese', 'Artă chineză antică', 'Xi\'an, China', 'Xi\'an, China', 'easy'],
  ['nefer', 'Nefertiti Bust', 'Bustul lui Nefertiti', 'Thutmose', -1345, 'Amarna Egyptian', 'Artă egipteană', 'Neues Museum, Berlin', 'Berlin, Germania', 'easy'],
  ['baloon', 'Girl with Balloon', 'Fata cu balon', 'Banksy', 2002, 'Street Art', 'Artă stradală', 'London', 'Londra', 'easy'],
  ['dogon', 'Balloon Dog (Orange)', 'Câine din balon', 'Jeff Koons', 1994, 'Contemporary Art', 'Artă contemporană', 'New York', 'New York', 'medium'],
  ['spiral', 'Spiral Jetty', 'Digul în spirală', 'Robert Smithson', 1970, 'Land Art', 'Land Art', 'Great Salt Lake, Utah', 'Utah, SUA', 'expert'],
  ['no5', 'No. 5, 1948', 'No. 5, 1948', 'Jackson Pollock', 1948, 'Abstract Expressionism', 'Expresionism abstract', 'Private collection', 'Colecție privată', 'medium'],
  ['blsq', 'Black Square', 'Pătratul negru', 'Kazimir Malevich', 1915, 'Suprematism', 'Suprematism', 'Tretyakov Gallery, Moscow', 'Moscova', 'hard'],
  ['fount', 'Fountain (urinal readymade)', 'Fântâna', 'Marcel Duchamp', 1917, 'Dadaism', 'Dadaism', 'Tate Modern (replica)', 'Londra (replică)', 'medium'],
  ['dance', 'The Dance', 'Dansul', 'Henri Matisse', 1910, 'Fauvism', 'Fauvism', 'Hermitage, Saint Petersburg', 'Sankt Petersburg', 'medium'],
  ['blueb', 'Blue Boy', 'Băiatul în albastru', 'Thomas Gainsborough', 1770, 'Rococo / Portrait', 'Portret rococo', 'Huntington Library, California', 'California, SUA', 'hard'],
];

// Mythology deities across 5 pantheons (60 × 4 = 240)
const MYTHS: [id: string, name: string, panEn: string, panRo: string, domEn: string, domRo: string, symEn: string, symRo: string][] = [
  ['zeus', 'Zeus', 'Greek', 'Greacă', 'Sky & thunder', 'Cerul și fulgerul', 'Thunderbolt & eagle', 'Fulgerul și vulturul'],
  ['hera', 'Hera', 'Greek', 'Greacă', 'Marriage & queenship', 'Căsătoria și familia', 'Peacock', 'Păunul'],
  ['posei', 'Poseidon', 'Greek', 'Greacă', 'Sea & earthquakes', 'Marea și cutremurele', 'Trident', 'Tridentul'],
  ['hades', 'Hades', 'Greek', 'Greacă', 'Underworld & dead', 'Lumea de dincolo', 'Cerberus & bident', 'Cerberul'],
  ['athen', 'Athena', 'Greek', 'Greacă', 'Wisdom & strategy', 'Înțelepciunea și strategia', 'Owl & olive tree', 'Bufnița și măslinul'],
  ['apoll', 'Apollo', 'Greek', 'Greacă', 'Sun, music & prophecy', 'Soarele, muzica și profeția', 'Lyre & laurel', 'Lira și laurul'],
  ['artem', 'Artemis', 'Greek', 'Greacă', 'Hunt, moon & wilderness', 'Vânătoarea și luna', 'Bow & deer', 'Arcul și cerbul'],
  ['ares', 'Ares', 'Greek', 'Greacă', 'War & bloodshed', 'Războiul', 'Spear & helmet', 'Sulița și coiful'],
  ['aphro', 'Aphrodite', 'Greek', 'Greacă', 'Love & beauty', 'Iubirea și frumusețea', 'Dove & seashell', 'Porumbelul și scoica'],
  ['herme', 'Hermes', 'Greek', 'Greacă', 'Messengers & travelers', 'Mesagerii și călătorii', 'Winged sandals & caduceus', 'Sandalele înaripate'],
  ['hepha', 'Hephaestus', 'Greek', 'Greacă', 'Blacksmiths & fire', 'Fierăria și focul', 'Hammer & anvil', 'Ciocanul și nicovala'],
  ['diony', 'Dionysus', 'Greek', 'Greacă', 'Wine & theater', 'Vinul și teatrul', 'Grapevine & thyrsus', 'Vița-de-vie'],
  ['demet', 'Demeter', 'Greek', 'Greacă', 'Harvest & agriculture', 'Recolta și agricultura', 'Wheat sheaf', 'Spicul de grâu'],
  ['jupit', 'Jupiter', 'Roman', 'Romană', 'King of gods & sky', 'Regele zeilor și cerul', 'Lightning & eagle', 'Fulgerul'],
  ['juno', 'Juno', 'Roman', 'Romană', 'Marriage & state protector', 'Căsătoria', 'Peacock', 'Păunul'],
  ['neptu', 'Neptune', 'Roman', 'Romană', 'Seas & freshwater', 'Mările și oceanele', 'Trident', 'Tridentul'],
  ['miner', 'Minerva', 'Roman', 'Romană', 'Wisdom & crafts', 'Înțelepciunea și meșteșugurile', 'Owl', 'Bufnița'],
  ['mars', 'Mars', 'Roman', 'Romană', 'War & military vigor', 'Războiul', 'Shield & spear', 'Scutul și sulița'],
  ['venusg', 'Venus', 'Roman', 'Romană', 'Love & fertility', 'Iubirea și fertilitatea', 'Rose & mirror', 'Trandafirul'],
  ['mercu', 'Mercury', 'Roman', 'Romană', 'Commerce & speed', 'Comerțul și viteza', 'Caduceus', 'Caduceul'],
  ['pluto', 'Pluto', 'Roman', 'Romană', 'Underworld & wealth', 'Lumea subterană', 'Cornucopia', 'Cornul abundenței'],
  ['vulc', 'Vulcan', 'Roman', 'Romană', 'Forge & volcanoes', 'Focul și vulcanii', 'Anvil', 'Nicovala'],
  ['bacch', 'Bacchus', 'Roman', 'Romană', 'Wine & festivity', 'Vinul și petrecerile', 'Goblet & grapes', 'Pocalul'],
  ['odin', 'Odin', 'Norse', 'Nordică', 'Wisdom, war & poetry', 'Înțelepciunea și războiul', 'Spear Gungnir & ravens', 'Corbii și sulița'],
  ['thor', 'Thor', 'Norse', 'Nordică', 'Thunder & storms', 'Tunetul și furtunile', 'Hammer Mjölnir', 'Ciocanul Mjölnir'],
  ['loki', 'Loki', 'Norse', 'Nordică', 'Mischief & trickery', 'Înșelătoria și șiretenia', 'Shapeshifting', 'Metamorfoza'],
  ['freyj', 'Freyja', 'Norse', 'Nordică', 'Love, magic & battle', 'Iubirea și magia', 'Feather cloak', 'Mantia de pene'],
  ['frigg', 'Frigg', 'Norse', 'Nordică', 'Motherhood & foresight', 'Maternitatea', 'Spinning wheel', 'Furca de tors'],
  ['tyr', 'Tyr', 'Norse', 'Nordică', 'Justice & single combat', 'Dreptatea și onoarea', 'Single hand & sword', 'Sabia'],
  ['heimd', 'Heimdall', 'Norse', 'Nordică', 'Guardian of Bifrost', 'Păzitorul podului Bifrost', 'Gjallarhorn', 'Cornul Gjallarhorn'],
  ['hel', 'Hel', 'Norse', 'Nordică', 'Realm of the dead', 'Tărâmul morților', 'Half-living visage', 'Chip dual'],
  ['ra', 'Ra', 'Egyptian', 'Egipteană', 'Sun & creation', 'Soarele și creația', 'Sun disk', 'Discul solar'],
  ['osiri', 'Osiris', 'Egyptian', 'Egipteană', 'Afterlife & rebirth', 'Viața de apoi și renașterea', 'Crook & flail', 'Sceptrul și biciul'],
  ['isis', 'Isis', 'Egyptian', 'Egipteană', 'Magic & healing', 'Magia și vindecarea', 'Throne headdress', 'Coroana tronului'],
  ['horus', 'Horus', 'Egyptian', 'Egipteană', 'Kingship & sky', 'Regalitatea și cerul', 'Falcon head & Eye', 'Capul de șoim'],
  ['anubi', 'Anubis', 'Egyptian', 'Egipteană', 'Embalming & tombs', 'Îmbălsămarea și mormintele', 'Jackal head', 'Capul de șacal'],
  ['thoth', 'Thoth', 'Egyptian', 'Egipteană', 'Writing & wisdom', 'Scrisul și înțelepciunea', 'Ibis head & scroll', 'Capul de ibis'],
  ['bast', 'Bastet', 'Egyptian', 'Egipteană', 'Home & protection', 'Căminul și protecția', 'Cat', 'Pisica'],
  ['seth', 'Set', 'Egyptian', 'Egipteană', 'Chaos & desert storms', 'Haosul și deșertul', 'Sha animal', 'Animalul Set'],
  ['amater', 'Amaterasu', 'Japanese (Shinto)', 'Japoneză (Shinto)', 'Sun & universe', 'Soarele', 'Sacred mirror', 'Oglinda sacră'],
  ['susan', 'Susanoo', 'Japanese (Shinto)', 'Japoneză (Shinto)', 'Storms & seas', 'Furtunile și mările', 'Sword Kusanagi', 'Sabia'],
  ['tsuku', 'Tsukuyomi', 'Japanese (Shinto)', 'Japoneză (Shinto)', 'The Moon & night', 'Luna și noaptea', 'Crescent moon', 'Semiluna'],
  ['vishn', 'Vishnu', 'Hindu', 'Hindusă', 'Preservation of cosmos', 'Păstrarea universului', 'Conch & discus', 'Scoica și discul'],
  ['shiva', 'Shiva', 'Hindu', 'Hindusă', 'Destruction & renewal', 'Transformarea și reînnoirea', 'Trident Trishula', 'Tridentul Trishula'],
  ['ganes', 'Ganesha', 'Hindu', 'Hindusă', 'New beginnings & wisdom', 'Începuturile și înțelepciunea', 'Elephant head', 'Capul de elefant'],
  ['quetz', 'Quetzalcoatl', 'Aztec', 'Aztecă', 'Wind & knowledge', 'Vântul și cunoașterea', 'Feathered serpent', 'Șarpele cu pene'],
  ['zalm', 'Zalmoxis', 'Dacian', 'Dacică', 'Immortality & rebirth', 'Nemurirea și renașterea', 'Sacred mountain Kogaion', 'Muntele Kogaion'],
  ['draga', 'Sânziene', 'Romanian folklore', 'Folclor românesc', 'Midsummer harvest & fairies', 'Solstițiul de vară și zânele', 'Yellow bedstraw flowers', 'Florile de sânziene'],
];

// Iconic Architectural Landmarks (65 × 4 = 260)
const LANDMARKS: [id: string, en: string, ro: string, city: string, countryEn: string, countryRo: string, styleEn: string, styleRo: string][] = [
  ['eiffel', 'Eiffel Tower', 'Turnul Eiffel', 'Paris', 'France', 'Franța', 'Iron lattice', 'Structură metalică'],
  ['louvr', 'Louvre Pyramid', 'Piramida de la Luvru', 'Paris', 'France', 'Franța', 'Modernist glass', 'Modernism sticlă'],
  ['notred', 'Notre-Dame Cathedral', 'Catedrala Notre-Dame', 'Paris', 'France', 'Franța', 'French Gothic', 'Gotic francez'],
  ['vers', 'Palace of Versailles', 'Palatul Versailles', 'Versailles', 'France', 'Franța', 'French Baroque', 'Baroc francez'],
  ['coloss', 'Colosseum', 'Colosseum', 'Rome', 'Italy', 'Italia', 'Roman Amphitheatre', 'Amfiteatru roman'],
  ['pisa', 'Leaning Tower of Pisa', 'Turnul înclinat din Pisa', 'Pisa', 'Italy', 'Italia', 'Romanesque', 'Romanic'],
  ['duomo', 'Florence Cathedral (Duomo)', 'Domul din Florența', 'Florence', 'Italy', 'Italia', 'Renaissance', 'Renaștere'],
  ['stpet', 'St. Peter\'s Basilica', 'Bazilica Sfântul Petru', 'Vatican City', 'Vatican', 'Vatican', 'Renaissance / Baroque', 'Renaștere / Baroc'],
  ['sagr', 'Sagrada Família', 'Sagrada Família', 'Barcelona', 'Spain', 'Spania', 'Catalan Modernism', 'Modernism catalan'],
  ['alham', 'Alhambra', 'Alhambra', 'Granada', 'Spain', 'Spania', 'Moorish / Nasrid', 'Artă maură'],
  ['acrop', 'Parthenon (Acropolis)', 'Partenonul (Acropole)', 'Athens', 'Greece', 'Grecia', 'Classical Greek (Doric)', 'Grec clasic (Doric)'],
  ['hagia', 'Hagia Sophia', 'Hagia Sophia', 'Istanbul', 'Turkey', 'Turcia', 'Byzantine', 'Bizantin'],
  ['bluem', 'Blue Mosque', 'Moscheea Albastră', 'Istanbul', 'Turkey', 'Turcia', 'Ottoman', 'Otoman'],
  ['bigben', 'Elizabeth Tower (Big Ben)', 'Big Ben', 'London', 'United Kingdom', 'Regatul Unit', 'Gothic Revival', 'Neogotic'],
  ['tower', 'Tower Bridge', 'Tower Bridge', 'London', 'United Kingdom', 'Regatul Unit', 'Victorian Gothic', 'Gotic victorian'],
  ['stoneh', 'Stonehenge', 'Stonehenge', 'Wiltshire', 'United Kingdom', 'Regatul Unit', 'Neolithic megalith', 'Megalit neolitic'],
  ['neusc', 'Neuschwanstein Castle', 'Castelul Neuschwanstein', 'Bavaria', 'Germany', 'Germania', 'Romanesque Revival', 'Neoromanic'],
  ['brand', 'Brandenburg Gate', 'Poarta Brandenburg', 'Berlin', 'Germany', 'Germania', 'Neoclassical', 'Neoclasic'],
  ['colog', 'Cologne Cathedral', 'Catedrala din Köln', 'Cologne', 'Germany', 'Germania', 'High Gothic', 'Gotic înalt'],
  ['stbas', 'Saint Basil\'s Cathedral', 'Catedrala Sf. Vasile', 'Moscow', 'Russia', 'Rusia', 'Russian Revival', 'Tradițional rusesc'],
  ['schon', 'Schönbrunn Palace', 'Palatul Schönbrunn', 'Vienna', 'Austria', 'Austria', 'Rococo / Baroque', 'Baroc / Rococo'],
  ['charl', 'Charles Bridge', 'Podul Carol', 'Prague', 'Czechia', 'Cehia', 'Gothic', 'Gotic'],
  ['parlh', 'Hungarian Parliament Building', 'Parlamentul Ungariei', 'Budapest', 'Hungary', 'Ungaria', 'Gothic Revival', 'Neogotic'],
  ['peles', 'Peleș Castle', 'Castelul Peleș', 'Sinaia', 'Romania', 'România', 'Neo-Renaissance', 'Neorenascentist'],
  ['bran', 'Bran Castle', 'Castelul Bran', 'Bran', 'Romania', 'România', 'Medieval fortress', 'Cetate medievală'],
  ['corvi', 'Corvin Castle (Hunedoara)', 'Castelul Corvinilor', 'Hunedoara', 'Romania', 'România', 'Gothic-Renaissance', 'Gotic-renascentist'],
  ['athen', 'Romanian Athenaeum', 'Ateneul Român', 'Bucharest', 'Romania', 'România', 'Neoclassical', 'Neoclasic'],
  ['voron', 'Voroneț Monastery', 'Mănăstirea Voroneț', 'Voroneț', 'Romania', 'România', 'Moldavian Gothic', 'Gotic moldovenesc'],
  ['palac', 'Palace of the Parliament', 'Palatul Parlamentului', 'Bucharest', 'Romania', 'România', 'Neoclassical colossal', 'Neoclasic monumental'],
  ['taj', 'Taj Mahal', 'Taj Mahal', 'Agra', 'India', 'India', 'Mughal marble', 'Arhitectură mogulă'],
  ['gwall', 'Great Wall of China', 'Marele Zid Chinezesc', 'Northern China', 'China', 'China', 'Ancient fortification', 'Fortificație antică'],
  ['forb', 'Forbidden City', 'Orașul Interzis', 'Beijing', 'China', 'China', 'Imperial Chinese', 'Imperial chinez'],
  ['angko', 'Angkor Wat', 'Angkor Wat', 'Siem Reap', 'Cambodia', 'Cambodgia', 'Khmer temple', 'Templu khmer'],
  ['petra', 'Petra (Al-Khazneh)', 'Petra', 'Ma\'an', 'Jordan', 'Iordania', 'Rock-cut Nabataean', 'Săpat în stâncă'],
  ['burjk', 'Burj Khalifa', 'Burj Khalifa', 'Dubai', 'UAE', 'EAU', 'Neo-futurist supertall', 'Neofuturist'],
  ['kink', 'Kinkaku-ji (Golden Pavilion)', 'Pavilionul de Aur', 'Kyoto', 'Japan', 'Japonia', 'Zen Japanese', 'Zen japonez'],
  ['giza', 'Great Pyramid of Giza', 'Marea Piramidă de la Giza', 'Giza', 'Egypt', 'Egipt', 'Ancient Egyptian', 'Egiptean antic'],
  ['abus', 'Abu Simbel Temples', 'Templele de la Abu Simbel', 'Aswan', 'Egypt', 'Egipt', 'Rock-cut Egyptian', 'Săpat în stâncă'],
  ['statl', 'Statue of Liberty', 'Statuia Libertății', 'New York', 'USA', 'SUA', 'Neoclassical copper', 'Neoclasic'],
  ['empir', 'Empire State Building', 'Empire State Building', 'New York', 'USA', 'SUA', 'Art Deco', 'Art Deco'],
  ['chrys', 'Chrysler Building', 'Clădirea Chrysler', 'New York', 'USA', 'SUA', 'Art Deco', 'Art Deco'],
  ['goldg', 'Golden Gate Bridge', 'Podul Golden Gate', 'San Francisco', 'USA', 'SUA', 'Art Deco suspension', 'Pod suspendat Art Deco'],
  ['white', 'White House', 'Casa Albă', 'Washington, D.C.', 'USA', 'SUA', 'Neoclassical', 'Neoclasic'],
  ['machu', 'Machu Picchu', 'Machu Picchu', 'Cusco Region', 'Peru', 'Peru', 'Inca dry-stone', 'Arhitectură incasă'],
  ['chris', 'Christ the Redeemer', 'Hristos Mântuitorul', 'Rio de Janeiro', 'Brazil', 'Brazilia', 'Art Deco statue', 'Art Deco'],
  ['chich', 'Chichén Itzá (El Castillo)', 'Chichén Itzá', 'Yucatán', 'Mexico', 'Mexic', 'Maya stepped pyramid', 'Piramidă mayașă'],
  ['sydn', 'Sydney Opera House', 'Opera din Sydney', 'Sydney', 'Australia', 'Australia', 'Expressionist sails', 'Expresionist modern'],
  ['moai', 'Moai Statues', 'Statuile Moai', 'Easter Island', 'Chile', 'Chile', 'Rapa Nui monolith', 'Monolit Rapa Nui'],
  ['cntow', 'CN Tower', 'Turnul CN', 'Toronto', 'Canada', 'Canada', 'Modern concrete tower', 'Modernist'],
  ['gugg', 'Guggenheim Museum Bilbao', 'Muzeul Guggenheim Bilbao', 'Bilbao', 'Spain', 'Spania', 'Deconstructivism', 'Deconstructivism'],
  ['fallw', 'Fallingwater', 'Casa de la Cascadă', 'Pennsylvania', 'USA', 'SUA', 'Organic architecture', 'Arhitectură organică'],
  ['petro', 'Petronas Towers', 'Turnurile Petronas', 'Kuala Lumpur', 'Malaysia', 'Malaezia', 'Postmodern twin', 'Postmodern'],
  ['marina', 'Marina Bay Sands', 'Marina Bay Sands', 'Singapore', 'Singapore', 'Singapore', 'Contemporary futuristic', 'Contemporan'],
  ['borob', 'Borobudur', 'Borobudur', 'Central Java', 'Indonesia', 'Indonezia', 'Buddhist mandala', 'Templu budist'],
  ['potal', 'Potala Palace', 'Palatul Potala', 'Lhasa', 'Tibet / China', 'Tibet / China', 'Tibetan fortress', 'Fortăreață tibetană'],
  ['himej', 'Himeji Castle', 'Castelul Himeji', 'Himeji', 'Japan', 'Japonia', 'Feudal Japanese', 'Castel feudal japonez'],
  ['dubrv', 'Walls of Dubrovnik', 'Zidurile Dubrovnikului', 'Dubrovnik', 'Croatia', 'Croația', 'Medieval limestone', 'Fortificație medievală'],
  ['pont', 'Pont du Gard', 'Pont du Gard', 'Nîmes', 'France', 'Franța', 'Roman aqueduct', 'Apeduct roman'],
  ['sieg', 'Palais Garnier', 'Opera Garnier', 'Paris', 'France', 'Franța', 'Beaux-Arts', 'Beaux-Arts'],
  ['flat', 'Flatiron Building', 'Clădirea Flatiron', 'New York', 'USA', 'SUA', 'Beaux-Arts triangular', 'Beaux-Arts'],
  ['santo', 'Blue Domes of Oia', 'Cupolele albastre din Santorini', 'Santorini', 'Greece', 'Grecia', 'Cycladic vernacular', 'Stil cicladic'],
  ['marr', 'Koutoubia Mosque', 'Moscheea Koutoubia', 'Marrakesh', 'Morocco', 'Maroc', 'Almohad Islamic', 'Artă almohadă'],
  ['djen', 'Great Mosque of Djenné', 'Marea Moschee din Djenné', 'Djenné', 'Mali', 'Mali', 'Sudano-Sahelian adobe', 'Stil sudano-sahelian'],
  ['mont', 'Mont-Saint-Michel', 'Mont-Saint-Michel', 'Normandy', 'France', 'Franța', 'Medieval abbey island', 'Abație medievală'],
  ['amalf', 'Leaning Bell Tower / Piazza dei Miracoli', 'Catedrala din Pisa', 'Pisa', 'Italy', 'Italia', 'Pisan Romanesque', 'Romanic pisan'],
];

// Art movements & cultural traditions (30 × 2 = 60)
const MOVEMENTS: [en: string, ro: string, defEn: string, defRo: string][] = [
  ['Renaissance', 'Renaștere', 'Rebirth of classical perspective, realism & humanism', 'Redescoperirea perspectivei, realismului și umanismului'],
  ['Baroque', 'Baroc', 'Dramatic lighting, movement, and grand emotion', 'Lumină dramatică, dinamism și fast'],
  ['Rococo', 'Rococo', 'Light, ornate, playful pastel elegance', 'Eleganță decorativă ușoară în pastel'],
  ['Neoclassicism', 'Neoclasicism', 'Order, symmetry, and Greco-Roman restraint', 'Ordine, simetrie și inspirație greco-romană'],
  ['Romanticism', 'Romantism', 'Sublime nature, emotion, and individualism', 'Emoție intensă, natură sublimă și individualism'],
  ['Realism', 'Realism', 'Unidealized depiction of everyday working life', 'Reprezentare fidelă a vieții cotidiene'],
  ['Impressionism', 'Impresionism', 'Visible brushstrokes capturing fleeting light', 'Tușe rapide surprinzând lumina clipei'],
  ['Pointillism', 'Pointilism', 'Images built from tiny distinct dots of pure color', 'Imagini construite din puncte fine de culoare'],
  ['Fauvism', 'Fauvism', 'Bold, non-naturalistic vivid colors', 'Culori vii și expresive nenaturaliste'],
  ['Expressionism', 'Expresionism', 'Distorted forms conveying raw inner emotion', 'Forme distorsionate exprimând emoții puternice'],
  ['Cubism', 'Cubism', 'Fragmented objects shown from multiple viewpoints', 'Obiecte fragmentate din mai multe perspective'],
  ['Surrealism', 'Suprarealism', 'Dreamlike imagery unlocking the unconscious mind', 'Imagini onirice inspirate din subconștient'],
  ['Dadaism', 'Dadaism', 'Anti-art absurdity questioning traditional logic', 'Absurd anti-artă provocând convențiile'],
  ['Art Nouveau', 'Art Nouveau', 'Flowing organic curves inspired by plants', 'Curbe organice inspirate din natură'],
  ['Art Deco', 'Art Deco', 'Sleek geometric symmetry and metallic luxury', 'Simetrie geometrică și eleganță industrială'],
  ['Bauhaus', 'Bauhaus', 'Form follows function uniting craft & industry', 'Forma urmează funcția (design modern)'],
  ['Pop Art', 'Pop Art', 'Mass media, comic books, and consumer icons', 'Simboluri media, benzi desenate și consum'],
  ['Minimalism', 'Minimalism', 'Stripped-back geometric simplicity', 'Simplitate geometrică redusă la esență'],
  ['Ukiyo-e', 'Ukiyo-e', 'Japanese woodblock prints of landscapes & actors', 'Stampă japoneză pe lemn'],
  ['Origami', 'Origami', 'Japanese art of folding paper without cuts', 'Arta japoneză a plierii hârtiei'],
  ['Ikebana', 'Ikebana', 'Japanese ceremonial flower arrangement', 'Arta japoneză a aranjamentelor florale'],
  ['Fresco', 'Frescă', 'Mural painting applied on wet lime plaster', 'Pictură murală realizată pe tencuială umedă'],
  ['Mosaic', 'Mozaic', 'Artwork assembled from tiny colored tiles/glass', 'Compoziție din bucăți mici de piatră/sticlă'],
  ['Chiaroscuro', 'Clarobscur', 'Strong contrast between deep shadow and light', 'Contrast puternic între lumină și umbră'],
  ['Trompe-l\'œil', 'Trompe-l\'œil', 'Optical illusion painting appearing 3D', 'Iluzie optică picturală ce pare tridimensională'],
  ['Kintsugi', 'Kintsugi', 'Japanese repair of broken pottery using gold', 'Repararea ceramicii sparte cu aur'],
  ['Brâncovenesc', 'Stilul brâncovenesc', 'Romanian Renaissance blend with carved stone loggias', 'Stil românesc îmbinând elemente orientale și renascentiste'],
  ['Doina', 'Doina', 'UNESCO-listed Romanian improvised lyrical song', 'Cântec liric românesc improvizat (UNESCO)'],
  ['Mărțișor', 'Mărțișor', 'Romanian spring charm with red-and-white thread', 'Simbol tradițional românesc al primăverii'],
  ['Horezu pottery', 'Ceramica de Horezu', 'UNESCO traditional Romanian glazed folk ceramics', 'Ceramică tradițională românească (UNESCO)'],
];

function buildArtCulture(lang: AppLanguage): TriviaQuestion[] {
  const CAT = 'Art and Culture';
  const out: TriviaQuestion[] = [];

  // 1. Artworks (60 × 5 = 300)
  const artists = Array.from(new Set(ARTWORKS.map((a) => a[3])));
  const movs = Array.from(new Set(ARTWORKS.map((a) => (lang === 'ro' ? a[6] : a[5]))));
  const locs = Array.from(new Set(ARTWORKS.map((a) => (lang === 'ro' ? a[8] : a[7]))));
  const titles = ARTWORKS.map((a) => (lang === 'ro' ? a[2] : a[1]));

  for (const [id, tEn, tRo, artist, year, mEn, mRo, lEn, lRo, diff] of ARTWORKS) {
    const title = lang === 'ro' ? tRo : tEn;
    const mov = lang === 'ro' ? mRo : mEn;
    const loc = lang === 'ro' ? lRo : lEn;
    out.push(makeQuestion({
      id: `mb-art-${id}-ar-${lang}`, category: CAT, difficulty: diff, language: lang,
      text: lang === 'ro' ? `Cine a realizat opera de artă „${title}”?` : `Who created the artwork "${title}"?`,
      correct: artist, distractors: pickDistractors(artist, artists, `art-ar-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${title}” (${mov}) a fost creată de ${artist}.` : `"${title}" (${mov}) was created by ${artist}.`,
    }));
    const yo = pickYearOptions(year, `art-yr-${id}-${lang}`, lang);
    out.push(makeQuestion({
      id: `mb-art-${id}-yr-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `În ce an aproximativ a fost realizată „${title}” (${artist})?` : `Around what year was "${title}" by ${artist} created?`,
      correct: yo.correct, distractors: yo.distractors,
      explanation: lang === 'ro' ? `„${title}” datează din jurul anului ${year < 0 ? `${Math.abs(year)} î.Hr.` : year}.` : `"${title}" dates from around ${year < 0 ? `${Math.abs(year)} BCE` : year}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-${id}-mv-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Cărui curent artistic îi aparține „${title}”?` : `Which art movement is "${title}" associated with?`,
      correct: mov, distractors: pickDistractors(mov, movs, `art-mv-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${title}” (${artist}) reprezintă curentul ${mov}.` : `"${title}" (${artist}) belongs to ${mov}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-${id}-lc-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Unde poate fi admirată opera „${title}”?` : `Where is "${title}" housed or located?`,
      correct: loc, distractors: pickDistractors(loc, locs, `art-lc-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${title}” se află la ${loc}.` : `"${title}" is located at ${loc}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-${id}-rv-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce lucrare celebră a fost semnată de ${artist} (${mov})?` : `Which famous artwork was created by ${artist} (${mov})?`,
      correct: title, distractors: pickDistractors(title, titles, `art-rv-${id}-${lang}`),
      explanation: lang === 'ro' ? `${artist} a realizat „${title}”.` : `${artist} created "${title}".`,
    }));
  }

  // 2. Mythology (48 × 4 = 192)
  const panPool = Array.from(new Set(MYTHS.map((m) => (lang === 'ro' ? m[3] : m[2]))));
  const domPool = MYTHS.map((m) => (lang === 'ro' ? m[5] : m[4]));
  const symPool = MYTHS.map((m) => (lang === 'ro' ? m[7] : m[6]));
  const deityNames = MYTHS.map((m) => m[1]);
  for (const [id, name, pEn, pRo, dEn, dRo, sEn, sRo] of MYTHS) {
    const pan = lang === 'ro' ? pRo : pEn;
    const dom = lang === 'ro' ? dRo : dEn;
    const sym = lang === 'ro' ? sRo : sEn;
    out.push(makeQuestion({
      id: `mb-art-my-${id}-p-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Cărei mitologii îi aparține divinitatea ${name}?` : `Which mythology does the deity ${name} belong to?`,
      correct: pan, distractors: pickDistractors(pan, panPool, `art-my-p-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} aparține mitologiei ${pan} (${dom}).` : `${name} is a figure in ${pan} mythology (${dom}).`,
    }));
    out.push(makeQuestion({
      id: `mb-art-my-${id}-d-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Ce domeniu reprezintă ${name} în mitologia ${pan}?` : `What domain is ${name} associated with in ${pan} mythology?`,
      correct: dom, distractors: pickDistractors(dom, domPool, `art-my-d-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${pan}) guvernează: ${dom}.` : `${name} (${pan}) governs ${dom.toLowerCase()}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-my-${id}-s-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce simbol este atribuit frecvent zeității ${name}?` : `Which symbol is traditionally associated with ${name}?`,
      correct: sym, distractors: pickDistractors(sym, symPool, `art-my-s-${id}-${lang}`),
      explanation: lang === 'ro' ? `Simbolul lui ${name} (${pan}) este: ${sym}.` : `${name} (${pan}) is symbolized by ${sym.toLowerCase()}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-my-${id}-r-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce divinitate din mitologia ${pan} este asociată cu: ${dom}?` : `Which ${pan} deity represents: ${dom}?`,
      correct: name, distractors: pickDistractors(name, deityNames, `art-my-r-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} corespunde acestei descrieri în mitologia ${pan}.` : `${name} represents ${dom.toLowerCase()} in ${pan} mythology.`,
    }));
  }

  // 3. Landmarks (65 × 4 = 260)
  const lmCities = Array.from(new Set(LANDMARKS.map((l) => l[3])));
  const lmCtries = Array.from(new Set(LANDMARKS.map((l) => (lang === 'ro' ? l[5] : l[4]))));
  const lmStyles = Array.from(new Set(LANDMARKS.map((l) => (lang === 'ro' ? l[7] : l[6]))));
  const lmNames = LANDMARKS.map((l) => (lang === 'ro' ? l[2] : l[1]));
  for (const [id, nEn, nRo, city, cEn, cRo, sEn, sRo] of LANDMARKS) {
    const name = lang === 'ro' ? nRo : nEn;
    const ctry = lang === 'ro' ? cRo : cEn;
    const style = lang === 'ro' ? sRo : sEn;
    out.push(makeQuestion({
      id: `mb-art-lm-${id}-ci-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `În ce oraș / zonă se află monumentul „${name}”?` : `In which city or area is "${name}" located?`,
      correct: city, distractors: pickDistractors(city, lmCities, `art-lm-ci-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${ctry}) este situat în ${city}.` : `${name} is located in ${city}, ${ctry}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-lm-${id}-ct-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `În ce țară poate fi vizitat monumentul „${name}”?` : `Which country is home to "${name}"?`,
      correct: ctry, distractors: pickDistractors(ctry, lmCtries, `art-lm-ct-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${style}) se află în ${ctry}.` : `${name} (${style}) is in ${ctry}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-lm-${id}-st-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `În ce stil arhitectural este încadrat „${name}”?` : `Which architectural style characterizes "${name}"?`,
      correct: style, distractors: pickDistractors(style, lmStyles, `art-lm-st-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${city}) ilustrează stilul: ${style}.` : `${name} (${city}) exemplifies ${style}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-lm-${id}-rv-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce monument renumit se află în ${city}, ${ctry}?` : `Which iconic landmark stands in ${city}, ${ctry}?`,
      correct: name, distractors: pickDistractors(name, lmNames, `art-lm-rv-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${style}) este un simbol pentru ${city}.` : `${name} (${style}) is a landmark of ${city}.`,
    }));
  }

  // 4. Movements (30 × 2 = 60)
  const mvNames = MOVEMENTS.map((m) => (lang === 'ro' ? m[1] : m[0]));
  const mvDefs = MOVEMENTS.map((m) => (lang === 'ro' ? m[3] : m[2]));
  for (const [en, ro, dEn, dRo] of MOVEMENTS) {
    const name = lang === 'ro' ? ro : en;
    const def = lang === 'ro' ? dRo : dEn;
    const key = en.toLowerCase().replace(/[^a-z0-9]+/g, '');
    out.push(makeQuestion({
      id: `mb-art-mv-${key}-d-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce caracterizează curentul / tradiția culturală „${name}”?` : `What defines the art movement or tradition "${name}"?`,
      correct: def, distractors: pickDistractors(def, mvDefs, `art-mv-d-${key}-${lang}`),
      explanation: lang === 'ro' ? `${name}: ${def}.` : `${name}: ${def}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-mv-${key}-n-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce curent / concept cultural este definit prin: ${def}?` : `Which movement or cultural form is defined by: ${def}?`,
      correct: name, distractors: pickDistractors(name, mvNames, `art-mv-n-${key}-${lang}`),
      explanation: lang === 'ro' ? `Termenul corect este ${name}.` : `The correct term is ${name}.`,
    }));
  }

  // Plus 40 world museums & famous architects (× 3 = 120) to guarantee >= 1000 EN & RO!
  const MUSEUMS: [id: string, name: string, city: string, countryEn: string, countryRo: string][] = [
    ['louvre', 'Louvre Museum', 'Paris', 'France', 'Franța'], ['orsay', 'Musée d\'Orsay', 'Paris', 'France', 'Franța'],
    ['pompi', 'Centre Pompidou', 'Paris', 'France', 'Franța'], ['prado', 'Museo del Prado', 'Madrid', 'Spain', 'Spania'],
    ['reina', 'Museo Reina Sofía', 'Madrid', 'Spain', 'Spania'], ['uffiz', 'Uffizi Gallery', 'Florence', 'Italy', 'Italia'],
    ['vatic', 'Vatican Museums', 'Vatican City', 'Vatican', 'Vatican'], ['brmus', 'British Museum', 'London', 'United Kingdom', 'Regatul Unit'],
    ['tatem', 'Tate Modern', 'London', 'United Kingdom', 'Regatul Unit'], ['natgl', 'National Gallery', 'London', 'United Kingdom', 'Regatul Unit'],
    ['rijks', 'Rijksmuseum', 'Amsterdam', 'Netherlands', 'Țările de Jos'], ['vgogh', 'Van Gogh Museum', 'Amsterdam', 'Netherlands', 'Țările de Jos'],
    ['perga', 'Pergamon Museum', 'Berlin', 'Germany', 'Germania'], ['kunst', 'Kunsthistorisches Museum', 'Vienna', 'Austria', 'Austria'],
    ['belve', 'Belvedere Palace Museum', 'Vienna', 'Austria', 'Austria'], ['hermi', 'Hermitage Museum', 'Saint Petersburg', 'Russia', 'Rusia'],
    ['met', 'Metropolitan Museum of Art', 'New York', 'USA', 'SUA'], ['moma', 'MoMA (Museum of Modern Art)', 'New York', 'USA', 'SUA'],
    ['gugny', 'Solomon R. Guggenheim Museum', 'New York', 'USA', 'SUA'], ['artic', 'Art Institute of Chicago', 'Chicago', 'USA', 'SUA'],
    ['getty', 'Getty Center', 'Los Angeles', 'USA', 'SUA'], ['smith', 'Smithsonian Institution', 'Washington, D.C.', 'USA', 'SUA'],
    ['mnar', 'National Museum of Art of Romania', 'Bucharest', 'Romania', 'România'], ['bruk', 'Brukenthal National Museum', 'Sibiu', 'Romania', 'România'],
    ['astra', 'ASTRA Open Air Museum', 'Sibiu', 'Romania', 'România'], ['antip', 'Grigore Antipa Museum', 'Bucharest', 'Romania', 'România'],
    ['tokyo', 'Tokyo National Museum', 'Tokyo', 'Japan', 'Japonia'], ['gem', 'Grand Egyptian Museum', 'Giza', 'Egypt', 'Egipt'],
    ['palac', 'National Palace Museum', 'Taipei', 'Taiwan', 'Taiwan'], ['acrop', 'Acropolis Museum', 'Athens', 'Greece', 'Grecia'],
    ['yadro', 'National Museum of Korea', 'Seoul', 'South Korea', 'Coreea de Sud'], ['ngv', 'National Gallery of Victoria', 'Melbourne', 'Australia', 'Australia'],
    ['masp', 'São Paulo Museum of Art (MASP)', 'São Paulo', 'Brazil', 'Brazilia'], ['anthr', 'National Museum of Anthropology', 'Mexico City', 'Mexico', 'Mexic'],
    ['louis', 'Louisiana Museum of Modern Art', 'Humlebæk', 'Denmark', 'Danemarca'], ['oslo', 'Munch Museum', 'Oslo', 'Norway', 'Norvegia'],
    ['krak', 'Wawel Royal Castle Museum', 'Kraków', 'Poland', 'Polonia'], ['palma', 'Palau de la Música Catalana', 'Barcelona', 'Spain', 'Spania'],
    ['zür', 'Kunsthaus Zürich', 'Zürich', 'Switzerland', 'Elveția'], ['capod', 'Museo di Capodimonte', 'Naples', 'Italy', 'Italia'],
  ];
  const mCities = Array.from(new Set(MUSEUMS.map((m) => m[2])));
  const mCtries = Array.from(new Set(MUSEUMS.map((m) => (lang === 'ro' ? m[4] : m[3]))));
  const mNames = MUSEUMS.map((m) => m[1]);
  for (const [id, name, city, cEn, cRo] of MUSEUMS) {
    const ctry = lang === 'ro' ? cRo : cEn;
    out.push(makeQuestion({
      id: `mb-art-mu-${id}-ci-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `În ce oraș se află muzeul „${name}”?` : `Which city is home to the ${name}?`,
      correct: city, distractors: pickDistractors(city, mCities, `art-mu-ci-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} se află în ${city}, ${ctry}.` : `The ${name} is located in ${city}, ${ctry}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-mu-${id}-ct-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `În ce țară poate fi vizitat muzeul „${name}”?` : `In which country is the ${name} located?`,
      correct: ctry, distractors: pickDistractors(ctry, mCtries, `art-mu-ct-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${city}) se află în ${ctry}.` : `The ${name} (${city}) is in ${ctry}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-mu-${id}-rv-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Care dintre aceste muzee faimoase se află în ${city}?` : `Which renowned museum is located in ${city}?`,
      correct: name, distractors: pickDistractors(name, mNames, `art-mu-rv-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} este o instituție emblematică a orașului ${city}.` : `The ${name} is a landmark museum in ${city}.`,
    }));
  }

  // 5. World Cultural Festivals, Traditions & Architects (36 × 3 = 108)
  const TRADITIONS: [id: string, nEn: string, nRo: string, oEn: string, oRo: string, dEn: string, dRo: string][] = [
    ['diwal', 'Diwali', 'Diwali', 'India', 'India', 'Festival of Lights celebrated with oil lamps and fireworks', 'Festivalul Luminilor sărbătorit cu lămpi și artificii'],
    ['holi', 'Holi', 'Holi', 'India / Nepal', 'India / Nepal', 'Spring festival marked by throwing vibrant colored powders', 'Festival al primăverii cu pudre colorate'],
    ['hanam', 'Hanami', 'Hanami', 'Japan', 'Japonia', 'Traditional springtime viewing of blooming cherry blossoms', 'Tradiția admirării florilor de cireș primăvara'],
    ['kabu', 'Kabuki', 'Kabuki', 'Japan', 'Japonia', 'Classical Japanese dance-drama with stylized makeup', 'Teatru clasic japonez cu machiaj expresiv'],
    ['ikban', 'Ikebana', 'Ikebana', 'Japan', 'Japonia', 'Meditative Japanese art of minimalist flower arranging', 'Arta japoneză a aranjamentelor florale'],
    ['origa', 'Origami', 'Origami', 'Japan', 'Japonia', 'Traditional art of folding paper without cutting or glue', 'Arta plierii hârtiei fără foarfecă sau lipici'],
    ['chuse', 'Chuseok', 'Chuseok', 'South Korea', 'Coreea de Sud', 'Autumn harvest festival honoring ancestors', 'Festival de toamnă al recoltei și strămoșilor'],
    ['diade', 'Día de los Muertos', 'Ziua Morților (Día de los Muertos)', 'Mexico', 'Mexic', 'Remembrance festival with marigold altars and sugar skulls', 'Sărbătoare a comemorării cu altare și flori'],
    ['rio', 'Rio Carnival', 'Carnavalul de la Rio', 'Brazil', 'Brazilia', 'Vibrant pre-Lenten parade famed for samba schools', 'Paradă celebră a școlilor de samba înainte de post'],
    ['venic', 'Venice Carnival', 'Carnavalul de la Veneția', 'Italy', 'Italia', 'Historic masked festival featuring ornate porcelain masks', 'Festival istoric renumit pentru măștile rafinate'],
    ['oktob', 'Oktoberfest', 'Oktoberfest', 'Germany', 'Germania', 'Autumn folk festival hosted annually in Munich', 'Festival popular de toamnă organizat anual la München'],
    ['tomat', 'La Tomatina', 'La Tomatina', 'Spain', 'Spania', 'Annual festival of playful tomato throwing in Buñol', 'Festival anual cu bătălie de roșii în Buñol'],
    ['flam', 'Flamenco', 'Flamenco', 'Spain', 'Spania', 'Passionate Andalusian music, singing, and dance art', 'Artă andaluză de muzică, cânt și dans pasional'],
    ['tango', 'Tango', 'Tango', 'Argentina / Uruguay', 'Argentina / Uruguay', 'Dramatic partnered dance born in Río de la Plata ports', 'Dans dramatic născut în porturile Río de la Plata'],
    ['mardi', 'Mardi Gras', 'Mardi Gras', 'France / USA', 'Franța / SUA', 'Carnival celebration concluding on Fat Tuesday', 'Sărbătoare de carnaval din marțea lăsatului de sec'],
    ['stpat', 'St. Patrick’s Day', 'Ziua Sfântului Patrick', 'Ireland', 'Irlanda', 'Cultural celebration marked with green attire and parades', 'Sărbătoare irlandeză marcată prin parade și verde'],
    ['midsu', 'Midsummer (Midsommar)', 'Midsommar (Solstițiul de vară)', 'Sweden / Nordics', 'Suedia / Țările Nordice', 'Summer solstice festival danced around flower maypoles', 'Festivalul solstițiului de vară cu flori'],
    ['marti', 'Mărțișor', 'Mărțișor', 'Romania / Moldova', 'România / Moldova', 'March 1st spring charm tied with red and white cord', 'Tradiție de 1 martie simbolizată de șnurul alb-roșu'],
    ['horez', 'Horezu Ceramics', 'Ceramica de Horezu', 'Romania', 'România', 'UNESCO-listed painted folk pottery from Vâlcea County', 'Ceramică tradițională UNESCO din județul Vâlcea'],
    ['colin', 'Colindat (Caroling)', 'Colindat', 'Romania', 'România', 'UNESCO-recognized winter-solstice group caroling custom', 'Obicei tradițional de iarnă inclus în patrimoniul UNESCO'],
    ['calus', 'Călușarii', 'Călușarii', 'Romania', 'România', 'UNESCO-listed acrobatic ritual folk dance of spring/Whitsun', 'Dans ritualic tradițional recunoscut de UNESCO'],
    ['ie', 'Romanian Blouse (Ie)', 'Ia românească', 'Romania / Moldova', 'România / Moldova', 'Embroidered traditional linen shirt on UNESCO heritage list', 'Cămașă tradițională brodată, patrimoniu UNESCO'],
    ['songk', 'Songkran', 'Songkran', 'Thailand', 'Thailanda', 'Thai New Year celebrated with joyful water splashes', 'Anul Nou thailandez sărbătorit cu apă'],
    ['lunar', 'Lunar New Year', 'Anul Nou Lunar', 'China / East Asia', 'China / Asia de Est', 'Spring festival featuring red lanterns and lion dances', 'Sărbătoare cu lampioane roșii și dansul leului'],
    ['nowru', 'Nowruz', 'Nowruz', 'Iran / Central Asia', 'Iran / Asia Centrală', 'Ancient Persian New Year marking the vernal equinox', 'Anul Nou persan la echinocțiul de primăvară'],
    ['capp', 'Cappadocia Ballooning', 'Baloanele din Cappadocia', 'Turkey', 'Turcia', 'Sunrise spectacle soaring over volcanic fairy chimneys', 'Spectacol la răsărit deasupra stâncilor vulcanice'],
    ['gaudi', 'Antoni Gaudí', 'Antoni Gaudí', 'Spain', 'Spania', 'Catalan architect behind Barcelona’s Sagrada Família', 'Arhitectul catalan al catedralei Sagrada Família'],
    ['frank', 'Frank Lloyd Wright', 'Frank Lloyd Wright', 'USA', 'SUA', 'American pioneer of organic architecture (Fallingwater)', 'Pionier al arhitecturii organice (Fallingwater)'],
    ['zaha', 'Zaha Hadid', 'Zaha Hadid', 'Iraq / UK', 'Irak / Marea Britanie', 'Renowned architect famed for sweeping futuristic curves', 'Arhitectă celebră pentru formele fluide futuriste'],
    ['corbu', 'Le Corbusier', 'Le Corbusier', 'Switzerland / France', 'Elveția / Franța', 'Pioneer of modernist concrete architecture and urbanism', 'Pionier al arhitecturii moderniste'],
    ['gehry', 'Frank Gehry', 'Frank Gehry', 'Canada / USA', 'Canada / SUA', 'Architect of the sculptural titanium Guggenheim Bilbao', 'Arhitectul muzeului Guggenheim Bilbao'],
    ['pei', 'I.M. Pei', 'I.M. Pei', 'China / USA', 'China / SUA', 'Architect who designed the glass Louvre Pyramid', 'Arhitectul celebrei Piramide de sticlă de la Luvru'],
    ['mincu', 'Ion Mincu', 'Ion Mincu', 'Romania', 'România', 'Founder of the Romanian Neo-Brâncovenesc architectural school', 'Fondatorul școlii românești de arhitectură neoromânească'],
    ['bruno', 'Filippo Brunelleschi', 'Filippo Brunelleschi', 'Italy', 'Italia', 'Renaissance master who engineered Florence Cathedral’s dome', 'Creatorul domului Catedralei din Florența'],
    ['bansk', 'Banksy', 'Banksy', 'United Kingdom', 'Regatul Unit', 'Anonymous street artist known for stenciled political murals', 'Artist stradal anonim celebru pentru picturi satirice'],
    ['kand', 'Wassily Kandinsky', 'Wassily Kandinsky', 'Russia / Germany', 'Rusia / Germania', 'Painter celebrated as a pioneer of pure abstract art', 'Pictor considerat pionier al artei abstracte'],
  ];
  const tNames = TRADITIONS.map((t) => (lang === 'ro' ? t[2] : t[1]));
  const tOrigins = Array.from(new Set(TRADITIONS.map((t) => (lang === 'ro' ? t[4] : t[3]))));
  const tDefs = TRADITIONS.map((t) => (lang === 'ro' ? t[6] : t[5]));
  for (const [id, nEn, nRo, oEn, oRo, dEn, dRo] of TRADITIONS) {
    const name = lang === 'ro' ? nRo : nEn;
    const orig = lang === 'ro' ? oRo : oEn;
    const def = lang === 'ro' ? dRo : dEn;
    out.push(makeQuestion({
      id: `mb-art-tr-${id}-o-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Cu ce țară sau regiune este asociat(ă) „${name}”?` : `Which country or region is "${name}" associated with?`,
      correct: orig, distractors: pickDistractors(orig, tOrigins, `art-tr-o-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${orig}): ${def}.` : `${name} (${orig}): ${def}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-tr-${id}-d-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce descrie corect „${name}”?` : `Which description best matches "${name}"?`,
      correct: def, distractors: pickDistractors(def, tDefs, `art-tr-d-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${orig}): ${def}.` : `${name} (${orig}): ${def}.`,
    }));
    out.push(makeQuestion({
      id: `mb-art-tr-${id}-r-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Care tradiție, festival sau creator corespunde descrierii: ${def}?` : `Which tradition, festival, or architect matches: ${def}?`,
      correct: name, distractors: pickDistractors(name, tNames, `art-tr-r-${id}-${lang}`),
      explanation: lang === 'ro' ? `Răspunsul corect este ${name} (${orig}).` : `The correct answer is ${name} (${orig}).`,
    }));
  }

  return out;
}

export const ART_CULTURE_MEGA_EN = buildArtCulture('en');
export const ART_CULTURE_MEGA_RO = buildArtCulture('ro');
