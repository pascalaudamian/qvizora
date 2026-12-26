import type { AppLanguage, DifficultyLevel, TriviaQuestion } from '../types';
import { makeQuestion, pickDistractors, pickYearOptions } from './engine';

type MusicWorkRow = [
  id: string,
  work: string,
  artist: string,
  year: number,
  genreEn: string,
  genreRo: string,
  countryEn: string,
  countryRo: string,
  diff: DifficultyLevel
];

// 175 iconic classical works, albums & songs across genres (× 5 angles = ~875)
const WORKS: MusicWorkRow[] = [
  // Classical & Opera
  ['beeth9', 'Symphony No. 9 (Choral)', 'Ludwig van Beethoven', 1824, 'Classical', 'Clasică', 'Germany', 'Germania', 'easy'],
  ['beeth5', 'Symphony No. 5', 'Ludwig van Beethoven', 1808, 'Classical', 'Clasică', 'Germany', 'Germania', 'easy'],
  ['furel', 'Für Elise', 'Ludwig van Beethoven', 1810, 'Classical', 'Clasică', 'Germany', 'Germania', 'easy'],
  ['moonl', 'Moonlight Sonata', 'Ludwig van Beethoven', 1801, 'Classical', 'Clasică', 'Germany', 'Germania', 'easy'],
  ['4seas', 'The Four Seasons', 'Antonio Vivaldi', 1725, 'Baroque', 'Baroc', 'Italy', 'Italia', 'easy'],
  ['nacht', 'Eine kleine Nachtmusik', 'Wolfgang Amadeus Mozart', 1787, 'Classical', 'Clasică', 'Austria', 'Austria', 'easy'],
  ['flute', 'The Magic Flute', 'Wolfgang Amadeus Mozart', 1791, 'Opera', 'Operă', 'Austria', 'Austria', 'medium'],
  ['reqm', 'Requiem in D minor', 'Wolfgang Amadeus Mozart', 1791, 'Classical', 'Clasică', 'Austria', 'Austria', 'medium'],
  ['brand', 'Brandenburg Concertos', 'Johann Sebastian Bach', 1721, 'Baroque', 'Baroc', 'Germany', 'Germania', 'medium'],
  ['tocc', 'Toccata and Fugue in D minor', 'Johann Sebastian Bach', 1708, 'Baroque', 'Baroc', 'Germany', 'Germania', 'medium'],
  ['swan', 'Swan Lake', 'Pyotr Ilyich Tchaikovsky', 1877, 'Ballet', 'Balet', 'Russia', 'Rusia', 'easy'],
  ['nutcr', 'The Nutcracker', 'Pyotr Ilyich Tchaikovsky', 1892, 'Ballet', 'Balet', 'Russia', 'Rusia', 'easy'],
  ['noct2', 'Nocturne Op. 9 No. 2', 'Frédéric Chopin', 1832, 'Romantic', 'Romantism', 'Poland', 'Polonia', 'medium'],
  ['boler', 'Boléro', 'Maurice Ravel', 1928, 'Impressionist', 'Impresionism', 'France', 'Franța', 'medium'],
  ['clair', 'Clair de Lune', 'Claude Debussy', 1905, 'Impressionist', 'Impresionism', 'France', 'Franța', 'easy'],
  ['carmen', 'Carmen', 'Georges Bizet', 1875, 'Opera', 'Operă', 'France', 'Franța', 'easy'],
  ['trav', 'La Traviata', 'Giuseppe Verdi', 1853, 'Opera', 'Operă', 'Italy', 'Italia', 'medium'],
  ['turand', 'Turandot (Nessun Dorma)', 'Giacomo Puccini', 1926, 'Opera', 'Operă', 'Italy', 'Italia', 'medium'],
  ['valky', 'Ride of the Valkyries', 'Richard Wagner', 1870, 'Opera', 'Operă', 'Germany', 'Germania', 'medium'],
  ['carmb', 'Carmina Burana', 'Carl Orff', 1937, 'Choral', 'Corală', 'Germany', 'Germania', 'medium'],
  ['rhap1', 'Romanian Rhapsody No. 1', 'George Enescu', 1901, 'Classical', 'Clasică', 'Romania', 'România', 'easy'],
  ['oedip', 'Oedipe (Opera)', 'George Enescu', 1936, 'Opera', 'Operă', 'Romania', 'România', 'hard'],
  ['balada', 'Balada for Violin and Piano', 'Ciprian Porumbescu', 1880, 'Romantic', 'Romantism', 'Romania', 'România', 'easy'],
  ['blueD', 'The Blue Danube', 'Johann Strauss II', 1867, 'Waltz', 'Vals', 'Austria', 'Austria', 'easy'],
  ['messi', 'Messiah (Hallelujah)', 'George Frideric Handel', 1741, 'Baroque', 'Baroc', 'Germany / UK', 'Germania / Marea Britanie', 'medium'],
  ['newW', 'Symphony No. 9 (From the New World)', 'Antonín Dvořák', 1893, 'Romantic', 'Romantism', 'Czechia', 'Cehia', 'medium'],
  ['rite', 'The Rite of Spring', 'Igor Stravinsky', 1913, 'Modernist', 'Modernism', 'Russia', 'Rusia', 'hard'],
  ['blueR', 'Rhapsody in Blue', 'George Gershwin', 1924, 'Classical Jazz', 'Jazz clasic', 'USA', 'SUA', 'medium'],
  ['barbr', 'The Barber of Seville', 'Gioachino Rossini', 1816, 'Opera', 'Operă', 'Italy', 'Italia', 'medium'],
  ['figar', 'The Marriage of Figaro', 'Wolfgang Amadeus Mozart', 1786, 'Opera', 'Operă', 'Austria', 'Austria', 'medium'],

  // Rock, Classic Rock & Metal
  ['bohem', 'Bohemian Rhapsody', 'Queen', 1975, 'Rock', 'Rock', 'UK', 'Marea Britanie', 'easy'],
  ['abbey', 'Abbey Road', 'The Beatles', 1969, 'Rock', 'Rock', 'UK', 'Marea Britanie', 'easy'],
  ['sgtp', 'Sgt. Pepper\'s Lonely Hearts Club Band', 'The Beatles', 1967, 'Rock', 'Rock', 'UK', 'Marea Britanie', 'easy'],
  ['dsotm', 'The Dark Side of the Moon', 'Pink Floyd', 1973, 'Progressive Rock', 'Rock progresiv', 'UK', 'Marea Britanie', 'easy'],
  ['wall', 'The Wall', 'Pink Floyd', 1979, 'Progressive Rock', 'Rock progresiv', 'UK', 'Marea Britanie', 'easy'],
  ['stair', 'Stairway to Heaven', 'Led Zeppelin', 1971, 'Hard Rock', 'Hard rock', 'UK', 'Marea Britanie', 'easy'],
  ['smell', 'Smells Like Teen Spirit', 'Nirvana', 1991, 'Grunge', 'Grunge', 'USA', 'SUA', 'easy'],
  ['never', 'Nevermind', 'Nirvana', 1991, 'Grunge', 'Grunge', 'USA', 'SUA', 'easy'],
  ['hotel', 'Hotel California', 'Eagles', 1976, 'Rock', 'Rock', 'USA', 'SUA', 'easy'],
  ['mop', 'Master of Puppets', 'Metallica', 1986, 'Thrash Metal', 'Thrash metal', 'USA', 'SUA', 'easy'],
  ['bib', 'Back in Black', 'AC/DC', 1980, 'Hard Rock', 'Hard rock', 'Australia', 'Australia', 'easy'],
  ['paint', 'Paint It Black', 'The Rolling Stones', 1966, 'Rock', 'Rock', 'UK', 'Marea Britanie', 'easy'],
  ['smoke', 'Smoke on the Water', 'Deep Purple', 1972, 'Hard Rock', 'Hard rock', 'UK', 'Marea Britanie', 'easy'],
  ['sweet', 'Sweet Child o\' Mine', 'Guns N\' Roses', 1987, 'Hard Rock', 'Hard rock', 'USA', 'SUA', 'easy'],
  ['okc', 'OK Computer', 'Radiohead', 1997, 'Alternative Rock', 'Rock alternativ', 'UK', 'Marea Britanie', 'medium'],
  ['creep', 'Creep', 'Radiohead', 1992, 'Alternative Rock', 'Rock alternativ', 'UK', 'Marea Britanie', 'easy'],
  ['calif', 'Californication', 'Red Hot Chili Peppers', 1999, 'Funk Rock', 'Funk rock', 'USA', 'SUA', 'easy'],
  ['numbl', 'Numb', 'Linkin Park', 2003, 'Nu Metal', 'Nu metal', 'USA', 'SUA', 'easy'],
  ['hybt', 'Hybrid Theory', 'Linkin Park', 2000, 'Nu Metal', 'Nu metal', 'USA', 'SUA', 'easy'],
  ['space', 'Space Oddity', 'David Bowie', 1969, 'Glam Rock', 'Glam rock', 'UK', 'Marea Britanie', 'easy'],
  ['ziggy', 'The Rise and Fall of Ziggy Stardust', 'David Bowie', 1972, 'Glam Rock', 'Glam rock', 'UK', 'Marea Britanie', 'medium'],
  ['liker', 'Like a Rolling Stone', 'Bob Dylan', 1965, 'Folk Rock', 'Folk rock', 'USA', 'SUA', 'easy'],
  ['purpl', 'Purple Haze', 'Jimi Hendrix', 1967, 'Psychedelic Rock', 'Rock psihedelic', 'USA', 'SUA', 'easy'],
  ['bornr', 'Born to Run', 'Bruce Springsteen', 1975, 'Rock', 'Rock', 'USA', 'SUA', 'medium'],
  ['josh', 'The Joshua Tree', 'U2', 1987, 'Rock', 'Rock', 'Ireland', 'Irlanda', 'medium'],
  ['rumou', 'Rumours', 'Fleetwood Mac', 1977, 'Soft Rock', 'Soft rock', 'UK / USA', 'Marea Britanie / SUA', 'medium'],
  ['para', 'Paranoid', 'Black Sabbath', 1970, 'Heavy Metal', 'Heavy metal', 'UK', 'Marea Britanie', 'medium'],
  ['beast', 'The Number of the Beast', 'Iron Maiden', 1982, 'Heavy Metal', 'Heavy metal', 'UK', 'Marea Britanie', 'medium'],
  ['am', 'AM', 'Arctic Monkeys', 2013, 'Indie Rock', 'Indie rock', 'UK', 'Marea Britanie', 'easy'],
  ['sevn', 'Seven Nation Army', 'The White Stripes', 2003, 'Garage Rock', 'Garage rock', 'USA', 'SUA', 'easy'],
  ['wonder', 'Wonderwall', 'Oasis', 1995, 'Britpop', 'Britpop', 'UK', 'Marea Britanie', 'easy'],
  ['viva', 'Viva la Vida', 'Coldplay', 2008, 'Alternative Rock', 'Rock alternativ', 'UK', 'Marea Britanie', 'easy'],
  ['yell', 'Yellow', 'Coldplay', 2000, 'Alternative Rock', 'Rock alternativ', 'UK', 'Marea Britanie', 'easy'],
  ['duhas', 'Du Hast', 'Rammstein', 1997, 'Industrial Metal', 'Metal industrial', 'Germany', 'Germania', 'easy'],
  ['chops', 'Chop Suey!', 'System of a Down', 2001, 'Metal', 'Metal', 'USA', 'SUA', 'easy'],
  ['phoen', 'Fata Verde', 'Phoenix', 1973, 'Ethno Rock', 'Etno rock', 'Romania', 'România', 'medium'],
  ['vinul', 'Vama Veche (Nu am chef azi)', 'Vama Veche', 1999, 'Alternative Rock', 'Rock alternativ', 'Romania', 'România', 'medium'],

  // Pop, Soul, R&B & Disco
  ['thril', 'Thriller', 'Michael Jackson', 1982, 'Pop', 'Pop', 'USA', 'SUA', 'easy'],
  ['billj', 'Billie Jean', 'Michael Jackson', 1982, 'Pop', 'Pop', 'USA', 'SUA', 'easy'],
  ['badmj', 'Bad', 'Michael Jackson', 1987, 'Pop', 'Pop', 'USA', 'SUA', 'easy'],
  ['purpr', 'Purple Rain', 'Prince', 1984, 'Pop Rock', 'Pop rock', 'USA', 'SUA', 'easy'],
  ['likev', 'Like a Virgin', 'Madonna', 1984, 'Pop', 'Pop', 'USA', 'SUA', 'easy'],
  ['dancq', 'Dancing Queen', 'ABBA', 1976, 'Disco Pop', 'Pop disco', 'Sweden', 'Suedia', 'easy'],
  ['stay', 'Stayin\' Alive', 'Bee Gees', 1977, 'Disco', 'Disco', 'UK / Australia', 'Marea Britanie / Australia', 'easy'],
  ['imag', 'Imagine', 'John Lennon', 1971, 'Soft Rock', 'Soft rock', 'UK', 'Marea Britanie', 'easy'],
  ['resp', 'Respect', 'Aretha Franklin', 1967, 'Soul', 'Soul', 'USA', 'SUA', 'easy'],
  ['super', 'Superstition', 'Stevie Wonder', 1972, 'Funk Soul', 'Funk soul', 'USA', 'SUA', 'easy'],
  ['redem', 'Redemption Song', 'Bob Marley', 1980, 'Reggae', 'Reggae', 'Jamaica', 'Jamaica', 'easy'],
  ['backb', 'Back to Black', 'Amy Winehouse', 2006, 'Soul', 'Soul', 'UK', 'Marea Britanie', 'easy'],
  ['roll', 'Rolling in the Deep', 'Adele', 2010, 'Pop Soul', 'Pop soul', 'UK', 'Marea Britanie', 'easy'],
  ['21', '21', 'Adele', 2011, 'Pop Soul', 'Pop soul', 'UK', 'Marea Britanie', 'easy'],
  ['blnd', 'Blinding Lights', 'The Weeknd', 2019, 'Synth-pop', 'Synth-pop', 'Canada', 'Canada', 'easy'],
  ['after', 'After Hours', 'The Weeknd', 2020, 'R&B Pop', 'R&B pop', 'Canada', 'Canada', 'easy'],
  ['badg', 'bad guy', 'Billie Eilish', 2019, 'Electropop', 'Electropop', 'USA', 'SUA', 'easy'],
  ['midn', 'Midnights', 'Taylor Swift', 2022, 'Pop', 'Pop', 'USA', 'SUA', 'easy'],
  ['1989', '1989', 'Taylor Swift', 2014, 'Pop', 'Pop', 'USA', 'SUA', 'easy'],
  ['fnos', 'Future Nostalgia', 'Dua Lipa', 2020, 'Disco Pop', 'Pop disco', 'UK', 'Marea Britanie', 'easy'],
  ['shape', 'Shape of You', 'Ed Sheeran', 2017, 'Pop', 'Pop', 'UK', 'Marea Britanie', 'easy'],
  ['upfnk', 'Uptown Funk', 'Mark Ronson & Bruno Mars', 2014, 'Funk Pop', 'Funk pop', 'UK / USA', 'Marea Britanie / SUA', 'easy'],
  ['lemon', 'Lemonade', 'Beyoncé', 2016, 'R&B Pop', 'R&B pop', 'USA', 'SUA', 'easy'],
  ['poker', 'Poker Face', 'Lady Gaga', 2008, 'Electropop', 'Electropop', 'USA', 'SUA', 'easy'],
  ['halo', 'Halo', 'Beyoncé', 2008, 'Pop R&B', 'Pop R&B', 'USA', 'SUA', 'easy'],
  ['umbr', 'Umbrella', 'Rihanna', 2007, 'Pop R&B', 'Pop R&B', 'Barbados', 'Barbados', 'easy'],
  ['dynam', 'Dynamite', 'BTS', 2020, 'K-Pop', 'K-Pop', 'South Korea', 'Coreea de Sud', 'easy'],
  ['gangn', 'Gangnam Style', 'PSY', 2012, 'K-Pop', 'K-Pop', 'South Korea', 'Coreea de Sud', 'easy'],
  ['desp', 'Despacito', 'Luis Fonsi & Daddy Yankee', 2017, 'Reggaeton', 'Reggaeton', 'Puerto Rico', 'Puerto Rico', 'easy'],
  ['takeon', 'Take On Me', 'a-ha', 1984, 'Synth-pop', 'Synth-pop', 'Norway', 'Norvegia', 'easy'],
  ['bluem', 'Blue Monday', 'New Order', 1983, 'Synth-pop', 'Synth-pop', 'UK', 'Marea Britanie', 'medium'],
  ['enj', 'Enjoy the Silence', 'Depeche Mode', 1990, 'Synth-pop', 'Synth-pop', 'UK', 'Marea Britanie', 'easy'],
  ['sultan', 'Sultans of Swing', 'Dire Straits', 1978, 'Rock', 'Rock', 'UK', 'Marea Britanie', 'medium'],
  ['drago', 'Dragostea Din Tei', 'O-Zone', 2003, 'Eurodance', 'Eurodance', 'Moldova', 'Republica Moldova', 'easy'],
  ['hoti', 'Hot', 'INNA', 2008, 'Dance Pop', 'Dance pop', 'Romania', 'România', 'easy'],
  ['acasa', 'Acasă', 'Smiley', 2013, 'Pop', 'Pop', 'Romania', 'România', 'easy'],

  // Hip-Hop, Electronic & Jazz
  ['illm', 'Illmatic', 'Nas', 1994, 'Hip-Hop', 'Hip-hop', 'USA', 'SUA', 'medium'],
  ['losey', 'Lose Yourself', 'Eminem', 2002, 'Hip-Hop', 'Hip-hop', 'USA', 'SUA', 'easy'],
  ['mmlp', 'The Marshall Mathers LP', 'Eminem', 2000, 'Hip-Hop', 'Hip-hop', 'USA', 'SUA', 'easy'],
  ['gkmd', 'good kid, m.A.A.d city', 'Kendrick Lamar', 2012, 'Hip-Hop', 'Hip-hop', 'USA', 'SUA', 'easy'],
  ['tpab', 'To Pimp a Butterfly', 'Kendrick Lamar', 2015, 'Hip-Hop', 'Hip-hop', 'USA', 'SUA', 'medium'],
  ['damn', 'DAMN.', 'Kendrick Lamar', 2017, 'Hip-Hop', 'Hip-hop', 'USA', 'SUA', 'easy'],
  ['mbdtf', 'My Beautiful Dark Twisted Fantasy', 'Kanye West', 2010, 'Hip-Hop', 'Hip-hop', 'USA', 'SUA', 'medium'],
  ['chorn', 'The Chronic', 'Dr. Dre', 1992, 'West Coast Hip-Hop', 'Hip-hop West Coast', 'USA', 'SUA', 'medium'],
  ['disc', 'Discovery', 'Daft Punk', 2001, 'French House', 'House francez', 'France', 'Franța', 'easy'],
  ['ram', 'Random Access Memories', 'Daft Punk', 2013, 'Electronic Disco', 'Disco electronic', 'France', 'Franța', 'easy'],
  ['levels', 'Levels', 'Avicii', 2011, 'EDM', 'EDM', 'Sweden', 'Suedia', 'easy'],
  ['titan2', 'Titanium', 'David Guetta & Sia', 2011, 'EDM', 'EDM', 'France / Australia', 'Franța / Australia', 'easy'],
  ['autb', 'Autobahn', 'Kraftwerk', 1974, 'Electronic', 'Electronică', 'Germany', 'Germania', 'hard'],
  ['kindb', 'Kind of Blue', 'Miles Davis', 1959, 'Jazz', 'Jazz', 'USA', 'SUA', 'medium'],
  ['loves', 'A Love Supreme', 'John Coltrane', 1965, 'Jazz', 'Jazz', 'USA', 'SUA', 'hard'],
  ['take5', 'Take Five', 'Dave Brubeck Quartet', 1959, 'Cool Jazz', 'Jazz', 'USA', 'SUA', 'medium'],
  ['flyme', 'Fly Me to the Moon (1964 ver.)', 'Frank Sinatra', 1964, 'Vocal Jazz', 'Jazz vocal', 'USA', 'SUA', 'easy'],
  ['whatw', 'What a Wonderful World', 'Louis Armstrong', 1967, 'Jazz', 'Jazz', 'USA', 'SUA', 'easy'],
  ['hallel', 'Hallelujah', 'Leonard Cohen', 1984, 'Folk', 'Folk', 'Canada', 'Canada', 'easy'],
  ['fastc', 'Fast Car', 'Tracy Chapman', 1988, 'Folk Pop', 'Folk pop', 'USA', 'SUA', 'easy'],
  ['jolene', 'Jolene', 'Dolly Parton', 1973, 'Country', 'Country', 'USA', 'SUA', 'easy'],
  ['ringf', 'Ring of Fire', 'Johnny Cash', 1963, 'Country', 'Country', 'USA', 'SUA', 'easy'],
  ['myway', 'My Way', 'Frank Sinatra', 1969, 'Traditional Pop', 'Pop tradițional', 'USA', 'SUA', 'easy'],
  ['cioca', 'Ciocârlia (famous arrangement)', 'Grigoraș Dinicu', 1906, 'Romanian Folk', 'Folclor românesc', 'Romania', 'România', 'medium'],
  ['pana', 'Zamfir – The Lonely Shepherd', 'Gheorghe Zamfir', 1977, 'Instrumental', 'Instrumentală', 'Romania', 'România', 'medium'],
  ['paraz', 'Jos Cenzura', 'Paraziții', 2002, 'Hip-Hop', 'Hip-hop', 'Romania', 'România', 'medium'],
  ['subc', 'Subcarpați', 'Subcarpați', 2010, 'Hip-Hop Folk', 'Hip-hop folcloric', 'Romania', 'România', 'medium'],
  ['intst', 'Interstellar (Main Theme)', 'Hans Zimmer', 2014, 'Film Score', 'Muzică de film', 'Germany', 'Germania', 'easy'],
  ['incept', 'Time (Inception)', 'Hans Zimmer', 2010, 'Film Score', 'Muzică de film', 'Germany', 'Germania', 'easy'],
  ['starw', 'Star Wars (Main Title)', 'John Williams', 1977, 'Film Score', 'Muzică de film', 'USA', 'SUA', 'easy'],
  ['schinm', 'Theme from Schindler’s List', 'John Williams', 1993, 'Film Score', 'Muzică de film', 'USA', 'SUA', 'medium'],
  ['jurass', 'Theme from Jurassic Park', 'John Williams', 1993, 'Film Score', 'Muzică de film', 'USA', 'SUA', 'easy'],
  ['goodb', 'The Good, the Bad and the Ugly (Main Theme)', 'Ennio Morricone', 1966, 'Film Score', 'Muzică de film', 'Italy', 'Italia', 'easy'],
  ['ameli', 'Comptine d’un autre été', 'Yann Tiersen', 2001, 'Film Score', 'Muzică de film', 'France', 'Franța', 'easy'],
  ['riverf', 'River Flows in You', 'Yiruma', 2001, 'Modern Classical', 'Clasică modernă', 'South Korea', 'Coreea de Sud', 'easy'],
  ['exper', 'Experience', 'Ludovico Einaudi', 2013, 'Minimalist Piano', 'Pian minimalist', 'Italy', 'Italia', 'easy'],
  ['carmen', 'Carmen (Opera)', 'Georges Bizet', 1875, 'Opera', 'Operă', 'France', 'Franța', 'easy'],
  ['trav', 'La Traviata', 'Giuseppe Verdi', 1853, 'Opera', 'Operă', 'Italy', 'Italia', 'medium'],
  ['turand', 'Turandot (Nessun dorma)', 'Giacomo Puccini', 1926, 'Opera', 'Operă', 'Italy', 'Italia', 'medium'],
  ['barber', 'The Barber of Seville', 'Gioachino Rossini', 1816, 'Opera', 'Operă', 'Italy', 'Italia', 'medium'],
  ['swanl', 'Swan Lake (Ballet)', 'Pyotr Ilyich Tchaikovsky', 1877, 'Ballet', 'Balet', 'Russia', 'Rusia', 'easy'],
  ['boler', 'Boléro', 'Maurice Ravel', 1928, 'Orchestral', 'Orchestrală', 'France', 'Franța', 'easy'],
  ['clair', 'Clair de Lune', 'Claude Debussy', 1890, 'Impressionist Classical', 'Clasică impresionistă', 'France', 'Franța', 'easy'],
  ['gymno', 'Gymnopédie No. 1', 'Erik Satie', 1888, 'Impressionist Classical', 'Clasică impresionistă', 'France', 'Franța', 'medium'],
  ['canon', 'Canon in D', 'Johann Pachelbel', 1680, 'Baroque', 'Baroc', 'Germany', 'Germania', 'easy'],
  ['blueD', 'The Blue Danube', 'Johann Strauss II', 1866, 'Waltz', 'Vals', 'Austria', 'Austria', 'easy'],
  ['carmin', 'Carmina Burana', 'Carl Orff', 1937, 'Cantata', 'Cantată', 'Germany', 'Germania', 'medium'],
  ['plan', 'The Planets', 'Gustav Holst', 1918, 'Orchestral Suite', 'Suită orchestrală', 'United Kingdom', 'Regatul Unit', 'hard'],
  ['newwr', 'New World Symphony (No. 9)', 'Antonín Dvořák', 1893, 'Romantic Symphony', 'Simfonie romantică', 'Czechia', 'Cehia', 'medium'],
  ['rhap1', 'Romanian Rhapsody No. 1', 'George Enescu', 1901, 'Classical', 'Clasică', 'Romania', 'România', 'easy'],
  ['balad', 'Ballad for Violin and Orchestra', 'Ciprian Porumbescu', 1880, 'Romantic Classical', 'Clasică romantică', 'Romania', 'România', 'easy'],
  ['valsm', 'Valurile Dunării', 'Iosif Ivanovici', 1880, 'Waltz', 'Vals', 'Romania', 'România', 'medium'],
  ['fata', 'Fata Morgana', 'Phoenix', 1974, 'Folk Rock', 'Folk rock', 'Romania', 'România', 'medium'],
  ['amint', 'Amintește-ți (Dragostea din Tei)', 'O-Zone', 2003, 'Eurodance Pop', 'Pop eurodance', 'Moldova', 'Moldova', 'easy'],
  ['stereo', 'Stereo Love', 'Edward Maya & Vika Jigulina', 2009, 'Dance Pop', 'Dance pop', 'Romania', 'România', 'easy'],
  ['hotin', 'Hot (Single)', 'Inna', 2008, 'Dance Pop', 'Dance pop', 'Romania', 'România', 'easy'],
  ['shape', 'Shape of You', 'Ed Sheeran', 2017, 'Pop', 'Pop', 'United Kingdom', 'Regatul Unit', 'easy'],
  ['blind', 'Blinding Lights', 'The Weeknd', 2019, 'Synth-Pop', 'Synth-pop', 'Canada', 'Canada', 'easy'],
  ['roll', 'Rolling in the Deep', 'Adele', 2010, 'Soul Pop', 'Pop soul', 'United Kingdom', 'Regatul Unit', 'easy'],
  ['bohem', 'Bohemian Rhapsody (Single)', 'Queen', 1975, 'Rock Opera', 'Rock opera', 'United Kingdom', 'Regatul Unit', 'easy'],
  ['stair', 'Stairway to Heaven', 'Led Zeppelin', 1971, 'Hard Rock', 'Hard rock', 'United Kingdom', 'Regatul Unit', 'easy'],
  ['smoke', 'Smoke on the Water', 'Deep Purple', 1972, 'Hard Rock', 'Hard rock', 'United Kingdom', 'Regatul Unit', 'easy'],
  ['hotel', 'Hotel California', 'Eagles', 1976, 'Classic Rock', 'Rock clasic', 'USA', 'SUA', 'easy'],
  ['sweet', 'Sweet Child o’ Mine', 'Guns N’ Roses', 1987, 'Hard Rock', 'Hard rock', 'USA', 'SUA', 'easy'],
  ['smell', 'Smells Like Teen Spirit', 'Nirvana', 1991, 'Grunge', 'Grunge', 'USA', 'SUA', 'easy'],
  ['enter', 'Enter Sandman', 'Metallica', 1991, 'Heavy Metal', 'Heavy metal', 'USA', 'SUA', 'easy'],
  ['sevenN', 'Seven Nation Army', 'The White Stripes', 2003, 'Garage Rock', 'Garage rock', 'USA', 'SUA', 'easy'],
  ['clocks', 'Clocks', 'Coldplay', 2002, 'Alternative Rock', 'Rock alternativ', 'United Kingdom', 'Regatul Unit', 'easy'],
  ['numb', 'Numb', 'Linkin Park', 2003, 'Nu Metal', 'Nu metal', 'USA', 'SUA', 'easy'],
  ['losey', 'Lose Yourself', 'Eminem', 2002, 'Hip-Hop', 'Hip-hop', 'USA', 'SUA', 'easy'],
  ['gangs', 'Gangsta’s Paradise', 'Coolio', 1995, 'Hip-Hop', 'Hip-hop', 'USA', 'SUA', 'easy'],
  ['thrill', 'Thriller (Single)', 'Michael Jackson', 1982, 'Pop', 'Pop', 'USA', 'SUA', 'easy'],
  ['respect', 'Respect', 'Aretha Franklin', 1967, 'Soul', 'Soul', 'USA', 'SUA', 'easy'],
  ['super', 'Superstition', 'Stevie Wonder', 1972, 'Funk Soul', 'Funk soul', 'USA', 'SUA', 'easy'],
  ['despa', 'Despacito', 'Luis Fonsi & Daddy Yankee', 2017, 'Reggaeton Pop', 'Reggaeton pop', 'Puerto Rico', 'Puerto Rico', 'easy'],
  ['hymn', 'The Entertainer', 'Scott Joplin', 1902, 'Ragtime', 'Ragtime', 'USA', 'SUA', 'medium'],
  ['maple', 'Maple Leaf Rag', 'Scott Joplin', 1899, 'Ragtime', 'Ragtime', 'USA', 'SUA', 'hard'],
  ['sings', 'Sing, Sing, Sing', 'Benny Goodman', 1937, 'Swing Jazz', 'Jazz swing', 'USA', 'SUA', 'medium'],
  ['sowha', 'So What', 'Miles Davis', 1959, 'Modal Jazz', 'Jazz modal', 'USA', 'SUA', 'hard'],
  ['giant', 'Giant Steps', 'John Coltrane', 1960, 'Hard Bop Jazz', 'Jazz', 'USA', 'SUA', 'hard'],
  ['jailh', 'Jailhouse Rock', 'Elvis Presley', 1957, 'Rock and Roll', 'Rock and roll', 'USA', 'SUA', 'easy'],
  ['johnb', 'Johnny B. Goode', 'Chuck Berry', 1958, 'Rock and Roll', 'Rock and roll', 'USA', 'SUA', 'easy'],
  ['calif2', 'California Dreamin’', 'The Mamas & the Papas', 1965, 'Folk Rock', 'Folk rock', 'USA', 'SUA', 'easy'],
  ['souns', 'The Sound of Silence', 'Simon & Garfunkel', 1964, 'Folk Rock', 'Folk rock', 'USA', 'SUA', 'easy'],
  ['bridge', 'Bridge Over Troubled Water', 'Simon & Garfunkel', 1970, 'Soft Rock', 'Soft rock', 'USA', 'SUA', 'easy'],
  ['light', 'Light My Fire', 'The Doors', 1967, 'Psychedelic Rock', 'Rock psihedelic', 'USA', 'SUA', 'medium'],
  ['space2', 'Rocket Man', 'Elton John', 1972, 'Pop Rock', 'Pop rock', 'UK', 'Marea Britanie', 'easy'],
  ['tiny', 'Tiny Dancer', 'Elton John', 1971, 'Soft Rock', 'Soft rock', 'UK', 'Marea Britanie', 'easy'],
  ['piano', 'Piano Man', 'Billy Joel', 1973, 'Soft Rock', 'Soft rock', 'USA', 'SUA', 'easy'],
  ['danc', 'Dancing in the Dark', 'Bruce Springsteen', 1984, 'Rock', 'Rock', 'USA', 'SUA', 'easy'],
  ['witho', 'With or Without You', 'U2', 1987, 'Alternative Rock', 'Rock alternativ', 'Ireland', 'Irlanda', 'easy'],
  ['every', 'Every Breath You Take', 'The Police', 1983, 'New Wave', 'New wave', 'UK', 'Marea Britanie', 'easy'],
  ['africa', 'Africa', 'Toto', 1982, 'Pop Rock', 'Pop rock', 'USA', 'SUA', 'easy'],
  ['girls', 'Girls Just Want to Have Fun', 'Cyndi Lauper', 1983, 'Pop', 'Pop', 'USA', 'SUA', 'easy'],
  ['livin', 'Livin’ on a Prayer', 'Bon Jovi', 1986, 'Hard Rock', 'Hard rock', 'USA', 'SUA', 'easy'],
  ['sweet2', 'Sweet Dreams (Are Made of This)', 'Eurythmics', 1983, 'Synth-pop', 'Synth-pop', 'UK', 'Marea Britanie', 'easy'],
  ['bette', 'Bitter Sweet Symphony', 'The Verve', 1997, 'Britpop', 'Britpop', 'UK', 'Marea Britanie', 'easy'],
  ['mrbr', 'Mr. Brightside', 'The Killers', 2003, 'Indie Rock', 'Indie rock', 'USA', 'SUA', 'easy'],
  ['chandel', 'Chandelier', 'Sia', 2014, 'Pop', 'Pop', 'Australia', 'Australia', 'easy'],
];

// Musical instruments (32 × 3 = 96)
const INSTRUMENTS: [id: string, en: string, ro: string, famEn: string, famRo: string, detailEn: string, detailRo: string][] = [
  ['violin', 'Violin', 'Vioară', 'Strings', 'Corzi', '4 strings tuned G-D-A-E', '4 corzi acordate Sol-Re-La-Mi'],
  ['viola', 'Viola', 'Violă', 'Strings', 'Corzi', 'Slightly larger than violin, tuned C-G-D-A', 'Puțin mai mare ca vioara, Do-Sol-Re-La'],
  ['cello', 'Cello', 'Violoncel', 'Strings', 'Corzi', 'Played seated with an endpin on the floor', 'Se cântă așezat, cu vârf sprijinit pe podea'],
  ['dbass', 'Double Bass', 'Contrabas', 'Strings', 'Corzi', 'Lowest-pitched bowed string instrument', 'Cel mai grav instrument cu corzi și arcuș'],
  ['guitar', 'Acoustic Guitar', 'Chitară acustică', 'Strings', 'Corzi', '6 strings tuned E-A-D-G-B-E', '6 corzi acordate Mi-La-Re-Sol-Si-Mi'],
  ['bassg', 'Bass Guitar', 'Chitară bas', 'Strings', 'Corzi', 'Usually 4 thick strings tuned E-A-D-G', 'Uzual 4 corzi groase Mi-La-Re-Sol'],
  ['harp', 'Concert Harp', 'Harpă de concert', 'Strings', 'Corzi', '47 strings and 7 foot pedals', '47 de corzi și 7 pedale de picior'],
  ['ukulele', 'Ukulele', 'Ukulele', 'Strings', 'Corzi', 'Small 4-string Hawaiian lute', 'Instrument hawaian mic cu 4 corzi'],
  ['banjo', 'Banjo', 'Banjo', 'Strings', 'Corzi', 'Membrane-headed plucked string instrument', 'Instrument cu corzi ciupite și membrană'],
  ['sitar', 'Sitar', 'Sitar', 'Strings', 'Corzi', 'Long-necked Indian plucked instrument', 'Instrument indian cu gât lung și corzi'],
  ['nai', 'Pan flute (Nai)', 'Nai', 'Woodwind', 'Suflători din lemn', 'Row of graduated closed pipes', 'Șir de tuburi de lungimi diferite'],
  ['flute', 'Concert Flute', 'Flaut', 'Woodwind', 'Suflători din lemn', 'Side-blown reedless woodwind', 'Suflător fără ancie ținut transversal'],
  ['clarin', 'Clarinet', 'Clarinet', 'Woodwind', 'Suflători din lemn', 'Single-reed cylindrical woodwind', 'Instrument cu ancie simplă'],
  ['oboe', 'Oboe', 'Oboi', 'Woodwind', 'Suflători din lemn', 'Double-reed orchestral woodwind used to tune', 'Instrument cu ancie dublă care dă tonul'],
  ['bassoon', 'Bassoon', 'Fagot', 'Woodwind', 'Suflători din lemn', 'Large low-register double-reed woodwind', 'Suflător grav cu ancie dublă'],
  ['sax', 'Saxophone', 'Saxofon', 'Woodwind', 'Suflători din lemn', 'Single-reed brass body invented by Adolphe Sax', 'Corp metalic cu ancie simplă, Adolphe Sax'],
  ['harmo', 'Harmonica', 'Muzicuță', 'Free-reed', 'Ancie liberă', 'Pocket mouth-blown reed instrument', 'Instrument mic de buzunar cu ancii'],
  ['accord', 'Accordion', 'Acordeon', 'Free-reed', 'Ancie liberă', 'Bellows-driven keyboard reed instrument', 'Instrument cu burduf și clape'],
  ['trump', 'Trumpet', 'Trompetă', 'Brass', 'Alămuri', 'Highest-pitched orchestral brass instrument', 'Cel mai înalt instrument de alamă'],
  ['tromb', 'Trombone', 'Trombon', 'Brass', 'Alămuri', 'Brass instrument controlled via telescoping slide', 'Instrument de alamă cu culisă mobilă'],
  ['horn', 'French Horn', 'Corn francez', 'Brass', 'Alămuri', 'Coiled brass tubing with flared bell', 'Tub de alamă răsucit cu pâlnie largă'],
  ['tuba', 'Tuba', 'Tubă', 'Brass', 'Alămuri', 'Lowest-pitched brass instrument in orchestra', 'Cel mai grav instrument de alamă'],
  ['piano', 'Grand Piano', 'Pian de concert', 'Keyboard', 'Claviatură', '88 keys striking felt-covered hammers', '88 de clape cu ciocănele de pâslă'],
  ['organ', 'Pipe Organ', 'Orgă cu tuburi', 'Keyboard', 'Claviatură', 'Wind-fed cathedral instrument with ranks of pipes', 'Instrument de catedrală cu tuburi de aer'],
  ['harps', 'Harpsichord', 'Clavecin', 'Keyboard', 'Claviatură', 'Baroque keyboard whose strings are plucked', 'Claviatură barocă cu corzi ciupite'],
  ['synth', 'Synthesizer', 'Sintetizator', 'Electronic', 'Electronic', 'Generates audio via electronic oscillators', 'Generează sunet prin oscilatoare electronice'],
  ['timp', 'Timpani', 'Timpan', 'Percussion', 'Percuție', 'Tunable copper kettledrums in orchestra', 'Tobe acordabile din cupru'],
  ['snare', 'Snare Drum', 'Tobă mică', 'Percussion', 'Percuție', 'Crisp drum with metallic wires under bottom head', 'Tobă cu fire metalice rezonante'],
  ['xylo', 'Xylophone', 'Xilofon', 'Percussion', 'Percuție', 'Tuned wooden bars struck with mallets', 'Lame de lemn acordate lovite cu baghete'],
  ['marim', 'Marimba', 'Marimbă', 'Percussion', 'Percuție', 'Warm wooden bars with resonator tubes underneath', 'Lame de lemn cu tuburi rezonatoare'],
  ['tamb', 'Tambourine', 'Tamburină', 'Percussion', 'Percuție', 'Handheld frame drum fitted with metal jingles', 'Cadru cu clopoței metalici (zurgălăi)'],
  ['tambal', 'Cimbalom (Țambal)', 'Țambal', 'Strings', 'Corzi', 'Hammered dulcimer iconic in Romanian folk', 'Instrument cu corzi lovite cu ciocănele'],
];

// Music theory terms (35 × 2 = 70)
const THEORY: [term: string, en: string, ro: string][] = [
  ['Tempo', 'Speed or pace of a musical piece (BPM)', 'Viteza de execuție a unei piese muzicale'],
  ['Allegro', 'Fast, lively, and bright tempo marking', 'Tempo vioi și rapid'],
  ['Adagio', 'Slow and expressive tempo marking', 'Tempo lent și expresiv'],
  ['Andante', 'Moderate walking pace tempo', 'Tempo moderat, la pas'],
  ['Presto', 'Very fast tempo marking', 'Tempo foarte rapid'],
  ['Largo', 'Broad and very slow tempo', 'Tempo foarte lent și solemn'],
  ['Forte (f)', 'Dynamic instruction meaning loud', 'Indicație dinamică: tare'],
  ['Piano (p)', 'Dynamic instruction meaning soft/quiet', 'Indicație dinamică: încet'],
  ['Fortissimo (ff)', 'Dynamic instruction meaning very loud', 'Indicație dinamică: foarte tare'],
  ['Pianissimo (pp)', 'Dynamic instruction meaning very soft', 'Indicație dinamică: foarte încet'],
  ['Crescendo', 'Gradually becoming louder', 'Creștere treptată a intensității'],
  ['Diminuendo', 'Gradually becoming softer', 'Scădere treptată a intensității'],
  ['Staccato', 'Notes played short and detached', 'Note cântate scurt și detașat'],
  ['Legato', 'Notes connected smoothly without gaps', 'Note legate cursiv între ele'],
  ['Arpeggio', 'Notes of a chord played one after another', 'Notele unui acord cântate succesiv'],
  ['Octave', 'Interval spanning twelve semitones (2:1 frequency)', 'Interval de 12 semitonuri (frecvență dublă)'],
  ['Fifth', 'Interval of seven semitones above the root', 'Interval de șapte semitonuri (cvintă)'],
  ['Triad', 'Three-note chord stacked in thirds', 'Acord din trei sunete suprapuse în terțe'],
  ['Major scale', 'Diatonic scale pattern W-W-H-W-W-W-H', 'Gamă diatonică cu intervale T-T-S-T-T-T-S'],
  ['Minor scale', 'Scale creating a darker or melancholic mood', 'Gamă cu sonoritate melancolică'],
  ['Syncopation', 'Stressing off-beats or weak rhythmic positions', 'Accentuarea timpilor slabi ai măsurii'],
  ['Polyphony', 'Multiple independent melodies playing simultaneously', 'Mai multe melodii independente simultane'],
  ['Harmony', 'Vertical combination of simultaneous notes/chords', 'Combinarea simultană a acordurilor'],
  ['Timbre', 'Tone color distinguishing instruments at same pitch', 'Culoarea sunetului care distinge instrumentele'],
  ['Cadenza', 'Virtuosic solo passage near a concerto’s end', 'Pasaj solistic virtuos într-un concert'],
  ['Vibrato', 'Slight rapid pitch oscillation for expressiveness', 'Oscilație fină a înălțimii sunetului'],
  ['Fermata', 'Symbol indicating a note should be held longer', 'Semn care prelungește durata unei note'],
  ['Treble clef', 'G clef centered on the second staff line', 'Cheia Sol pentru registrul înalt'],
  ['Bass clef', 'F clef used for lower-pitched instruments', 'Cheia Fa pentru registrul grav'],
  ['Sharp (#)', 'Raises a written pitch by one semitone', 'Ridică nota cu un semiton (diez)'],
  ['Flat (b)', 'Lowers a written pitch by one semitone', 'Coboară nota cu un semiton (bemol)'],
  ['Natural', 'Cancels a previous sharp or flat accidental', 'Anulează diezul sau bemolul anterior (becar)'],
  ['Overture', 'Instrumental introduction to an opera or ballet', 'Introducere instrumentală a unei opere'],
  ['Libretto', 'Full written text/lyrics of an opera', 'Textul integral al unei opere'],
  ['Encore', 'Extra performance requested by cheering audience', 'Piesă suplimentară cântată la cererea publicului'],
];

function buildMusic(lang: AppLanguage): TriviaQuestion[] {
  const CAT = 'Music';
  const out: TriviaQuestion[] = [];
  const artists = Array.from(new Set(WORKS.map((w) => w[2])));
  const genres = Array.from(new Set(WORKS.map((w) => (lang === 'ro' ? w[5] : w[4]))));
  const countries = Array.from(new Set(WORKS.map((w) => (lang === 'ro' ? w[7] : w[6]))));
  const workTitles = WORKS.map((w) => w[1]);

  for (const [id, work, artist, year, gEn, gRo, cEn, cRo, diff] of WORKS) {
    const genre = lang === 'ro' ? gRo : gEn;
    const country = lang === 'ro' ? cRo : cEn;
    out.push(makeQuestion({
      id: `mb-mus-${id}-ar-${lang}`, category: CAT, difficulty: diff, language: lang,
      text: lang === 'ro' ? `Cine a compus sau interpretat „${work}” (${year})?` : `Who composed or performed "${work}" (${year})?`,
      correct: artist, distractors: pickDistractors(artist, artists, `mus-ar-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${work}” (${genre}, ${year}) îi aparține lui ${artist}.` : `"${work}" (${genre}, ${year}) is by ${artist}.`,
    }));

    const yo = pickYearOptions(year, `mus-yr-${id}-${lang}`, lang);
    out.push(makeQuestion({
      id: `mb-mus-${id}-yr-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `În ce an a fost lansată sau compusă lucrarea „${work}” (${artist})?` : `In what year was "${work}" by ${artist} released or composed?`,
      correct: yo.correct, distractors: yo.distractors,
      explanation: lang === 'ro' ? `„${work}” datează din anul ${year}.` : `"${work}" dates from ${year}.`,
    }));

    out.push(makeQuestion({
      id: `mb-mus-${id}-gn-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Ce gen muzical definește „${work}” de ${artist}?` : `Which musical genre best describes "${work}" by ${artist}?`,
      correct: genre, distractors: pickDistractors(genre, genres, `mus-gn-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${work}” aparține genului ${genre}.` : `"${work}" is categorized as ${genre}.`,
    }));

    out.push(makeQuestion({
      id: `mb-mus-${id}-ct-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Din ce țară provine ${artist}?` : `Which country is ${artist} primarily from?`,
      correct: country, distractors: pickDistractors(country, countries, `mus-ct-${id}-${lang}`),
      explanation: lang === 'ro' ? `${artist} provine din ${country}.` : `${artist} originates from ${country}.`,
    }));

    out.push(makeQuestion({
      id: `mb-mus-${id}-rv-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce lucrare celebră aparține lui ${artist} (${year})?` : `Which famous piece, album, or song from ${year} is by ${artist}?`,
      correct: work, distractors: pickDistractors(work, workTitles, `mus-rv-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${work}” a fost realizat de ${artist} în ${year}.` : `"${work}" was released/composed by ${artist} in ${year}.`,
    }));
  }

  // Instruments (32 × 3 = 96)
  const instFams = Array.from(new Set(INSTRUMENTS.map((i) => (lang === 'ro' ? i[4] : i[3]))));
  const instNames = INSTRUMENTS.map((i) => (lang === 'ro' ? i[2] : i[1]));
  const instDetails = INSTRUMENTS.map((i) => (lang === 'ro' ? i[6] : i[5]));
  for (const [id, en, ro, fEn, fRo, dEn, dRo] of INSTRUMENTS) {
    const name = lang === 'ro' ? ro : en;
    const fam = lang === 'ro' ? fRo : fEn;
    const det = lang === 'ro' ? dRo : dEn;
    out.push(makeQuestion({
      id: `mb-mus-in-${id}-f-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Din ce familie de instrumente face parte: ${name}?` : `Which instrument family does the ${name} belong to?`,
      correct: fam, distractors: pickDistractors(fam, instFams, `mus-in-f-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} face parte din familia: ${fam}.` : `The ${name} belongs to the ${fam} family.`,
    }));
    out.push(makeQuestion({
      id: `mb-mus-in-${id}-d-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce caracteristică descrie cel mai bine instrumentul ${name}?` : `Which feature best describes the ${name}?`,
      correct: det, distractors: pickDistractors(det, instDetails, `mus-in-d-${id}-${lang}`),
      explanation: lang === 'ro' ? `${name} (${fam}): ${det}.` : `${name} (${fam}): ${det}.`,
    }));
    out.push(makeQuestion({
      id: `mb-mus-in-${id}-r-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce instrument muzical corespunde descrierii: ${det}?` : `Which musical instrument matches: ${det}?`,
      correct: name, distractors: pickDistractors(name, instNames, `mus-in-r-${id}-${lang}`),
      explanation: lang === 'ro' ? `Descrierea aparține instrumentului ${name}.` : `That matches the ${name}.`,
    }));
  }

  // Theory (35 × 2 = 70)
  const thTerms = THEORY.map((t) => t[0]);
  const thDefs = THEORY.map((t) => (lang === 'ro' ? t[2] : t[1]));
  for (const [term, dEn, dRo] of THEORY) {
    const def = lang === 'ro' ? dRo : dEn;
    const key = term.toLowerCase().replace(/[^a-z0-9]+/g, '');
    out.push(makeQuestion({
      id: `mb-mus-th-${key}-d-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce înseamnă termenul muzical „${term}”?` : `What does the musical term "${term}" mean?`,
      correct: def, distractors: pickDistractors(def, thDefs, `mus-th-d-${key}-${lang}`),
      explanation: lang === 'ro' ? `${term}: ${def}.` : `${term}: ${def}.`,
    }));
    out.push(makeQuestion({
      id: `mb-mus-th-${key}-t-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce termen muzical definește: ${def}?` : `Which musical term means: ${def}?`,
      correct: term, distractors: pickDistractors(term, thTerms, `mus-th-t-${key}-${lang}`),
      explanation: lang === 'ro' ? `Termenul corect este ${term}.` : `The correct term is ${term}.`,
    }));
  }

  return out;
}

export const MUSIC_MEGA_EN = buildMusic('en');
export const MUSIC_MEGA_RO = buildMusic('ro');
