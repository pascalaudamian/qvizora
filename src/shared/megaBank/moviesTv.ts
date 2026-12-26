import type { AppLanguage, DifficultyLevel, TriviaQuestion } from '../types';
import { makeQuestion, pickDistractors, pickYearOptions } from './engine';

type MediaRow = [
  id: string,
  title: string,
  creator: string,
  year: number,
  genreEn: string,
  genreRo: string,
  countryEn: string,
  countryRo: string,
  kind: 'film' | 'tv',
  diff: DifficultyLevel
];

// Curated iconic films & TV series (165 entries × 5 angles = ~825+)
const MEDIA: MediaRow[] = [
  // Classic & Modern Cinema
  ['gf', 'The Godfather', 'Francis Ford Coppola', 1972, 'Crime Drama', 'Dramă polițistă', 'USA', 'SUA', 'film', 'easy'],
  ['gf2', 'The Godfather Part II', 'Francis Ford Coppola', 1974, 'Crime Drama', 'Dramă polițistă', 'USA', 'SUA', 'film', 'medium'],
  ['shaw', 'The Shawshank Redemption', 'Frank Darabont', 1994, 'Prison Drama', 'Dramă', 'USA', 'SUA', 'film', 'easy'],
  ['pulp', 'Pulp Fiction', 'Quentin Tarantino', 1994, 'Crime', 'Crimă', 'USA', 'SUA', 'film', 'easy'],
  ['killb', 'Kill Bill: Vol. 1', 'Quentin Tarantino', 2003, 'Action', 'Acțiune', 'USA', 'SUA', 'film', 'easy'],
  ['ingl', 'Inglourious Basterds', 'Quentin Tarantino', 2009, 'War Drama', 'Dramă de război', 'USA', 'SUA', 'film', 'medium'],
  ['django', 'Django Unchained', 'Quentin Tarantino', 2012, 'Western', 'Western', 'USA', 'SUA', 'film', 'medium'],
  ['dk', 'The Dark Knight', 'Christopher Nolan', 2008, 'Superhero', 'Supereroi', 'USA / UK', 'SUA / Marea Britanie', 'film', 'easy'],
  ['incep', 'Inception', 'Christopher Nolan', 2010, 'Sci-Fi Thriller', 'Thriller SF', 'USA / UK', 'SUA / Marea Britanie', 'film', 'easy'],
  ['inter', 'Interstellar', 'Christopher Nolan', 2014, 'Sci-Fi', 'SF', 'USA / UK', 'SUA / Marea Britanie', 'film', 'easy'],
  ['dunk', 'Dunkirk', 'Christopher Nolan', 2017, 'War Drama', 'Dramă de război', 'UK / France', 'Marea Britanie / Franța', 'film', 'medium'],
  ['opp', 'Oppenheimer', 'Christopher Nolan', 2023, 'Biography Drama', 'Dramă biografică', 'USA / UK', 'SUA / Marea Britanie', 'film', 'easy'],
  ['mem', 'Memento', 'Christopher Nolan', 2000, 'Mystery Thriller', 'Thriller mister', 'USA', 'SUA', 'film', 'medium'],
  ['prest', 'The Prestige', 'Christopher Nolan', 2006, 'Mystery Drama', 'Dramă mister', 'USA / UK', 'SUA / Marea Britanie', 'film', 'medium'],
  ['jpark', 'Jurassic Park', 'Steven Spielberg', 1993, 'Sci-Fi Adventure', 'Aventură SF', 'USA', 'SUA', 'film', 'easy'],
  ['schin', 'Schindler\'s List', 'Steven Spielberg', 1993, 'Historical Drama', 'Dramă istorică', 'USA', 'SUA', 'film', 'easy'],
  ['ryan', 'Saving Private Ryan', 'Steven Spielberg', 1998, 'War Drama', 'Dramă de război', 'USA', 'SUA', 'film', 'easy'],
  ['et', 'E.T. the Extra-Terrestrial', 'Steven Spielberg', 1982, 'Sci-Fi Family', 'SF familie', 'USA', 'SUA', 'film', 'easy'],
  ['jaws', 'Jaws', 'Steven Spielberg', 1975, 'Thriller', 'Thriller', 'USA', 'SUA', 'film', 'easy'],
  ['indy', 'Raiders of the Lost Ark', 'Steven Spielberg', 1981, 'Adventure', 'Aventură', 'USA', 'SUA', 'film', 'easy'],
  ['goodf', 'Goodfellas', 'Martin Scorsese', 1990, 'Crime Drama', 'Dramă polițistă', 'USA', 'SUA', 'film', 'easy'],
  ['taxi', 'Taxi Driver', 'Martin Scorsese', 1976, 'Neo-Noir Drama', 'Dramă neo-noir', 'USA', 'SUA', 'film', 'medium'],
  ['raging', 'Raging Bull', 'Martin Scorsese', 1980, 'Sports Biography', 'Biografie sportivă', 'USA', 'SUA', 'film', 'hard'],
  ['dep', 'The Departed', 'Martin Scorsese', 2006, 'Crime Thriller', 'Thriller polițist', 'USA', 'SUA', 'film', 'medium'],
  ['wolf', 'The Wolf of Wall Street', 'Martin Scorsese', 2013, 'Biography Comedy', 'Comedie biografică', 'USA', 'SUA', 'film', 'easy'],
  ['shutt', 'Shutter Island', 'Martin Scorsese', 2010, 'Psychological Thriller', 'Thriller psihologic', 'USA', 'SUA', 'film', 'easy'],
  ['matr', 'The Matrix', 'The Wachowskis', 1999, 'Sci-Fi Action', 'Acțiune SF', 'USA', 'SUA', 'film', 'easy'],
  ['sw4', 'Star Wars: A New Hope', 'George Lucas', 1977, 'Space Opera', 'Space opera', 'USA', 'SUA', 'film', 'easy'],
  ['sw5', 'The Empire Strikes Back', 'Irvin Kershner', 1980, 'Space Opera', 'Space opera', 'USA', 'SUA', 'film', 'easy'],
  ['lotr1', 'The Lord of the Rings: The Fellowship of the Ring', 'Peter Jackson', 2001, 'Fantasy', 'Fantasy', 'New Zealand / USA', 'Noua Zeelandă / SUA', 'film', 'easy'],
  ['lotr3', 'The Lord of the Rings: The Return of the King', 'Peter Jackson', 2003, 'Fantasy', 'Fantasy', 'New Zealand / USA', 'Noua Zeelandă / SUA', 'film', 'easy'],
  ['titan', 'Titanic', 'James Cameron', 1997, 'Romance Drama', 'Dramă romantică', 'USA', 'SUA', 'film', 'easy'],
  ['avat', 'Avatar', 'James Cameron', 2009, 'Sci-Fi Adventure', 'Aventură SF', 'USA', 'SUA', 'film', 'easy'],
  ['term2', 'Terminator 2: Judgment Day', 'James Cameron', 1991, 'Sci-Fi Action', 'Acțiune SF', 'USA', 'SUA', 'film', 'easy'],
  ['aliens', 'Aliens', 'James Cameron', 1986, 'Sci-Fi Horror', 'Horror SF', 'USA / UK', 'SUA / Marea Britanie', 'film', 'medium'],
  ['alien', 'Alien', 'Ridley Scott', 1979, 'Sci-Fi Horror', 'Horror SF', 'UK / USA', 'Marea Britanie / SUA', 'film', 'easy'],
  ['blade', 'Blade Runner', 'Ridley Scott', 1982, 'Cyberpunk Sci-Fi', 'SF cyberpunk', 'USA', 'SUA', 'film', 'medium'],
  ['glad', 'Gladiator', 'Ridley Scott', 2000, 'Historical Epic', 'Epic istoric', 'USA / UK', 'SUA / Marea Britanie', 'film', 'easy'],
  ['martian', 'The Martian', 'Ridley Scott', 2015, 'Sci-Fi Survival', 'SF supraviețuire', 'USA / UK', 'SUA / Marea Britanie', 'film', 'easy'],
  ['fight', 'Fight Club', 'David Fincher', 1999, 'Psychological Drama', 'Dramă psihologică', 'USA', 'SUA', 'film', 'easy'],
  ['se7en', 'Se7en', 'David Fincher', 1995, 'Crime Thriller', 'Thriller polițist', 'USA', 'SUA', 'film', 'easy'],
  ['socnet', 'The Social Network', 'David Fincher', 2010, 'Biography Drama', 'Dramă biografică', 'USA', 'SUA', 'film', 'easy'],
  ['zodiac', 'Zodiac', 'David Fincher', 2007, 'Mystery Thriller', 'Thriller mister', 'USA', 'SUA', 'film', 'medium'],
  ['gonel', 'Gone Girl', 'David Fincher', 2014, 'Psychological Thriller', 'Thriller psihologic', 'USA', 'SUA', 'film', 'easy'],
  ['forr', 'Forrest Gump', 'Robert Zemeckis', 1994, 'Comedy Drama', 'Comedie dramatică', 'USA', 'SUA', 'film', 'easy'],
  ['bttf', 'Back to the Future', 'Robert Zemeckis', 1985, 'Sci-Fi Comedy', 'Comedie SF', 'USA', 'SUA', 'film', 'easy'],
  ['cast', 'Cast Away', 'Robert Zemeckis', 2000, 'Survival Drama', 'Dramă supraviețuire', 'USA', 'SUA', 'film', 'easy'],
  ['shin', 'The Shining', 'Stanley Kubrick', 1980, 'Horror', 'Horror', 'USA / UK', 'SUA / Marea Britanie', 'film', 'easy'],
  ['2001', '2001: A Space Odyssey', 'Stanley Kubrick', 1968, 'Sci-Fi', 'SF', 'UK / USA', 'Marea Britanie / SUA', 'film', 'medium'],
  ['clock', 'A Clockwork Orange', 'Stanley Kubrick', 1971, 'Dystopian Crime', 'Crimă distopică', 'UK / USA', 'Marea Britanie / SUA', 'film', 'medium'],
  ['fmj', 'Full Metal Jacket', 'Stanley Kubrick', 1987, 'War Drama', 'Dramă de război', 'UK / USA', 'Marea Britanie / SUA', 'film', 'medium'],
  ['psycho', 'Psycho', 'Alfred Hitchcock', 1960, 'Horror Thriller', 'Thriller horror', 'USA', 'SUA', 'film', 'easy'],
  ['vertigo', 'Vertigo', 'Alfred Hitchcock', 1958, 'Mystery Thriller', 'Thriller mister', 'USA', 'SUA', 'film', 'medium'],
  ['rearw', 'Rear Window', 'Alfred Hitchcock', 1954, 'Mystery Thriller', 'Thriller mister', 'USA', 'SUA', 'film', 'medium'],
  ['casab', 'Casablanca', 'Michael Curtiz', 1942, 'Romance Drama', 'Dramă romantică', 'USA', 'SUA', 'film', 'easy'],
  ['citk', 'Citizen Kane', 'Orson Welles', 1941, 'Drama', 'Dramă', 'USA', 'SUA', 'film', 'medium'],
  ['sot', 'The Silence of the Lambs', 'Jonathan Demme', 1991, 'Psychological Thriller', 'Thriller psihologic', 'USA', 'SUA', 'film', 'easy'],
  ['paras', 'Parasite', 'Bong Joon-ho', 2019, 'Thriller Satire', 'Satiră thriller', 'South Korea', 'Coreea de Sud', 'film', 'easy'],
  ['oldb', 'Oldboy', 'Park Chan-wook', 2003, 'Neo-Noir Thriller', 'Thriller neo-noir', 'South Korea', 'Coreea de Sud', 'film', 'medium'],
  ['spirit', 'Spirited Away', 'Hayao Miyazaki', 2001, 'Animation Fantasy', 'Animație fantasy', 'Japan', 'Japonia', 'film', 'easy'],
  ['monon', 'Princess Mononoke', 'Hayao Miyazaki', 1997, 'Animation Fantasy', 'Animație fantasy', 'Japan', 'Japonia', 'film', 'medium'],
  ['totoro', 'My Neighbor Totoro', 'Hayao Miyazaki', 1988, 'Animation Family', 'Animație familie', 'Japan', 'Japonia', 'film', 'easy'],
  ['akira', 'Akira', 'Katsuhiro Otomo', 1988, 'Cyberpunk Animation', 'Animație cyberpunk', 'Japan', 'Japonia', 'film', 'hard'],
  ['seven', 'Seven Samurai', 'Akira Kurosawa', 1954, 'Samurai Epic', 'Epic cu samurai', 'Japan', 'Japonia', 'film', 'hard'],
  ['rasho', 'Rashomon', 'Akira Kurosawa', 1950, 'Mystery Drama', 'Dramă mister', 'Japan', 'Japonia', 'film', 'hard'],
  ['ameli', 'Amélie', 'Jean-Pierre Jeunet', 2001, 'Romantic Comedy', 'Comedie romantică', 'France', 'Franța', 'film', 'easy'],
  ['intou', 'The Intouchables', 'Olivier Nakache & Éric Toledano', 2011, 'Comedy Drama', 'Comedie dramatică', 'France', 'Franța', 'film', 'easy'],
  ['lab', 'Pan\'s Labyrinth', 'Guillermo del Toro', 2006, 'Dark Fantasy', 'Fantasy întunecat', 'Spain / Mexico', 'Spania / Mexic', 'film', 'medium'],
  ['lavit', 'Life Is Beautiful', 'Roberto Benigni', 1997, 'Comedy Drama', 'Comedie dramatică', 'Italy', 'Italia', 'film', 'easy'],
  ['cinp', 'Cinema Paradiso', 'Giuseppe Tornatore', 1988, 'Drama', 'Dramă', 'Italy', 'Italia', 'film', 'medium'],
  ['cityg', 'City of God', 'Fernando Meirelles', 2002, 'Crime Drama', 'Dramă polițistă', 'Brazil', 'Brazilia', 'film', 'medium'],
  ['432', '4 Months, 3 Weeks and 2 Days', 'Cristian Mungiu', 2007, 'Drama', 'Dramă', 'Romania', 'România', 'film', 'easy'],
  ['laz', 'The Death of Mr. Lazarescu', 'Cristi Puiu', 2005, 'Dark Comedy Drama', 'Dramă comică', 'Romania', 'România', 'film', 'medium'],
  ['pos', 'Child\'s Pose', 'Călin Peter Netzer', 2013, 'Drama', 'Dramă', 'Romania', 'România', 'film', 'medium'],
  ['afer', 'Aferim!', 'Radu Jude', 2015, 'Historical Western', 'Western istoric', 'Romania', 'România', 'film', 'medium'],
  ['morom', 'Moromeții', 'Stere Gulea', 1987, 'Drama', 'Dramă', 'Romania', 'România', 'film', 'easy'],
  ['filan', 'Philanthropy (Filantropica)', 'Nae Caranfil', 2002, 'Comedy Satire', 'Comedie satirică', 'Romania', 'România', 'film', 'easy'],
  ['dune', 'Dune', 'Denis Villeneuve', 2021, 'Sci-Fi Epic', 'Epic SF', 'USA / Canada', 'SUA / Canada', 'film', 'easy'],
  ['arriv', 'Arrival', 'Denis Villeneuve', 2016, 'Sci-Fi Drama', 'Dramă SF', 'USA / Canada', 'SUA / Canada', 'film', 'medium'],
  ['br2049', 'Blade Runner 2049', 'Denis Villeneuve', 2017, 'Cyberpunk Sci-Fi', 'SF cyberpunk', 'USA', 'SUA', 'film', 'medium'],
  ['sicar', 'Sicario', 'Denis Villeneuve', 2015, 'Crime Thriller', 'Thriller polițist', 'USA', 'SUA', 'film', 'medium'],
  ['madm', 'Mad Max: Fury Road', 'George Miller', 2015, 'Post-Apocalyptic Action', 'Acțiune post-apocaliptică', 'Australia / USA', 'Australia / SUA', 'film', 'easy'],
  ['whip', 'Whiplash', 'Damien Chazelle', 2014, 'Music Drama', 'Dramă muzicală', 'USA', 'SUA', 'film', 'easy'],
  ['lala', 'La La Land', 'Damien Chazelle', 2016, 'Musical Romance', 'Musical romantic', 'USA', 'SUA', 'film', 'easy'],
  ['gbud', 'The Grand Budapest Hotel', 'Wes Anderson', 2014, 'Comedy', 'Comedie', 'USA / Germany', 'SUA / Germania', 'film', 'easy'],
  ['noct', 'No Country for Old Men', 'Coen Brothers', 2007, 'Neo-Western Thriller', 'Thriller neo-western', 'USA', 'SUA', 'film', 'medium'],
  ['fargo', 'Fargo', 'Coen Brothers', 1996, 'Dark Crime Comedy', 'Comedie polițistă', 'USA', 'SUA', 'film', 'medium'],
  ['bigleb', 'The Big Lebowski', 'Coen Brothers', 1998, 'Comedy', 'Comedie', 'USA', 'SUA', 'film', 'medium'],
  ['getout', 'Get Out', 'Jordan Peele', 2017, 'Horror Thriller', 'Thriller horror', 'USA', 'SUA', 'film', 'easy'],
  ['eeaao', 'Everything Everywhere All at Once', 'Daniels', 2022, 'Sci-Fi Comedy', 'Comedie SF', 'USA', 'SUA', 'film', 'easy'],
  ['barbie', 'Barbie', 'Greta Gerwig', 2023, 'Comedy Fantasy', 'Comedie fantasy', 'USA', 'SUA', 'film', 'easy'],
  ['lionk', 'The Lion King', 'Roger Allers & Rob Minkoff', 1994, 'Animation', 'Animație', 'USA', 'SUA', 'film', 'easy'],
  ['toyst', 'Toy Story', 'John Lasseter', 1995, 'Animation', 'Animație', 'USA', 'SUA', 'film', 'easy'],
  ['nemo', 'Finding Nemo', 'Andrew Stanton', 2003, 'Animation', 'Animație', 'USA', 'SUA', 'film', 'easy'],
  ['walle', 'WALL-E', 'Andrew Stanton', 2008, 'Animation Sci-Fi', 'Animație SF', 'USA', 'SUA', 'film', 'easy'],
  ['up', 'Up', 'Pete Docter', 2009, 'Animation Adventure', 'Animație aventură', 'USA', 'SUA', 'film', 'easy'],
  ['inside', 'Inside Out', 'Pete Docter', 2015, 'Animation Comedy', 'Animație comedie', 'USA', 'SUA', 'film', 'easy'],
  ['coco', 'Coco', 'Lee Unkrich', 2017, 'Animation Musical', 'Animație muzicală', 'USA', 'SUA', 'film', 'easy'],
  ['spidv', 'Spider-Man: Into the Spider-Verse', 'Bob Persichetti et al.', 2018, 'Animation Superhero', 'Animație supereroi', 'USA', 'SUA', 'film', 'easy'],
  ['shrek', 'Shrek', 'Andrew Adamson & Vicky Jenson', 2001, 'Animation Comedy', 'Animație comedie', 'USA', 'SUA', 'film', 'easy'],
  ['frozen', 'Frozen', 'Chris Buck & Jennifer Lee', 2013, 'Animation Musical', 'Animație muzicală', 'USA', 'SUA', 'film', 'easy'],
  ['joker', 'Joker', 'Todd Phillips', 2019, 'Psychological Thriller', 'Thriller psihologic', 'USA', 'SUA', 'film', 'easy'],
  ['aveng', 'Avengers: Endgame', 'Anthony & Joe Russo', 2019, 'Superhero', 'Supereroi', 'USA', 'SUA', 'film', 'easy'],
  ['wick', 'John Wick', 'Chad Stahelski', 2014, 'Action', 'Acțiune', 'USA', 'SUA', 'film', 'easy'],
  ['truman', 'The Truman Show', 'Peter Weir', 1998, 'Satire Drama', 'Dramă satirică', 'USA', 'SUA', 'film', 'easy'],
  ['etern', 'Eternal Sunshine of the Spotless Mind', 'Michel Gondry', 2004, 'Sci-Fi Romance', 'Romantic SF', 'USA', 'SUA', 'film', 'medium'],
  ['her', 'Her', 'Spike Jonze', 2013, 'Sci-Fi Romance', 'Romantic SF', 'USA', 'SUA', 'film', 'medium'],
  ['exm', 'Ex Machina', 'Alex Garland', 2014, 'Sci-Fi Thriller', 'Thriller SF', 'UK', 'Marea Britanie', 'film', 'medium'],
  ['rocky', 'Rocky', 'John G. Avildsen', 1976, 'Sports Drama', 'Dramă sportivă', 'USA', 'SUA', 'film', 'easy'],
  ['dieh', 'Die Hard', 'John McTiernan', 1988, 'Action', 'Acțiune', 'USA', 'SUA', 'film', 'easy'],
  ['ghostb', 'Ghostbusters', 'Ivan Reitman', 1984, 'Comedy Fantasy', 'Comedie fantasy', 'USA', 'SUA', 'film', 'easy'],
  ['hp1', 'Harry Potter and the Philosopher\'s Stone', 'Chris Columbus', 2001, 'Fantasy', 'Fantasy', 'UK / USA', 'Marea Britanie / SUA', 'film', 'easy'],
  ['potc', 'Pirates of the Caribbean: Curse of the Black Pearl', 'Gore Verbinski', 2003, 'Adventure Fantasy', 'Aventură fantasy', 'USA', 'SUA', 'film', 'easy'],
  ['beau', 'A Beautiful Mind', 'Ron Howard', 2001, 'Biography Drama', 'Dramă biografică', 'USA', 'SUA', 'film', 'easy'],
  ['glor', 'Spotlight', 'Tom McCarthy', 2015, 'Drama', 'Dramă', 'USA', 'SUA', 'film', 'hard'],
  ['birdm', 'Birdman', 'Alejandro G. Iñárritu', 2014, 'Dark Comedy Drama', 'Dramă comică', 'USA', 'SUA', 'film', 'medium'],
  ['reven', 'The Revenant', 'Alejandro G. Iñárritu', 2015, 'Survival Western', 'Western supraviețuire', 'USA', 'SUA', 'film', 'easy'],
  ['gravity', 'Gravity', 'Alfonso Cuarón', 2013, 'Sci-Fi Thriller', 'Thriller SF', 'UK / USA', 'Marea Britanie / SUA', 'film', 'medium'],
  ['roma', 'Roma', 'Alfonso Cuarón', 2018, 'Drama', 'Dramă', 'Mexico', 'Mexic', 'film', 'hard'],

  // Iconic TV Series (48 entries)
  ['bb', 'Breaking Bad', 'Vince Gilligan', 2008, 'Crime Drama', 'Dramă polițistă', 'USA', 'SUA', 'tv', 'easy'],
  ['bcs', 'Better Call Saul', 'Vince Gilligan & Peter Gould', 2015, 'Crime Drama', 'Dramă polițistă', 'USA', 'SUA', 'tv', 'easy'],
  ['wire', 'The Wire', 'David Simon', 2002, 'Crime Drama', 'Dramă polițistă', 'USA', 'SUA', 'tv', 'medium'],
  ['sopra', 'The Sopranos', 'David Chase', 1999, 'Crime Drama', 'Dramă polițistă', 'USA', 'SUA', 'tv', 'easy'],
  ['got', 'Game of Thrones', 'David Benioff & D.B. Weiss', 2011, 'Fantasy Drama', 'Dramă fantasy', 'USA', 'SUA', 'tv', 'easy'],
  ['hotd', 'House of the Dragon', 'Ryan Condal & George R.R. Martin', 2022, 'Fantasy Drama', 'Dramă fantasy', 'USA', 'SUA', 'tv', 'easy'],
  ['st', 'Stranger Things', 'Duffer Brothers', 2016, 'Sci-Fi Horror', 'Horror SF', 'USA', 'SUA', 'tv', 'easy'],
  ['cherno', 'Chernobyl', 'Craig Mazin', 2019, 'Historical Miniseries', 'Miniserie istorică', 'USA / UK', 'SUA / Marea Britanie', 'tv', 'easy'],
  ['tlou', 'The Last of Us', 'Craig Mazin & Neil Druckmann', 2023, 'Post-Apocalyptic Drama', 'Dramă post-apocaliptică', 'USA', 'SUA', 'tv', 'easy'],
  ['dark', 'Dark', 'Baran bo Odar & Jantje Friese', 2017, 'Sci-Fi Mystery', 'Mister SF', 'Germany', 'Germania', 'tv', 'medium'],
  ['money', 'Money Heist (La Casa de Papel)', 'Álex Pina', 2017, 'Heist Thriller', 'Thriller jaf', 'Spain', 'Spania', 'tv', 'easy'],
  ['squid', 'Squid Game', 'Hwang Dong-hyuk', 2021, 'Survival Thriller', 'Thriller supraviețuire', 'South Korea', 'Coreea de Sud', 'tv', 'easy'],
  ['peaky', 'Peaky Blinders', 'Steven Knight', 2013, 'Period Crime Drama', 'Dramă polițistă', 'UK', 'Marea Britanie', 'tv', 'easy'],
  ['sherl', 'Sherlock', 'Steven Moffat & Mark Gatiss', 2010, 'Mystery Drama', 'Dramă mister', 'UK', 'Marea Britanie', 'tv', 'easy'],
  ['bmir', 'Black Mirror', 'Charlie Brooker', 2011, 'Sci-Fi Anthology', 'Antologie SF', 'UK', 'Marea Britanie', 'tv', 'easy'],
  ['crown', 'The Crown', 'Peter Morgan', 2016, 'Historical Drama', 'Dramă istorică', 'UK', 'Marea Britanie', 'tv', 'easy'],
  ['succ', 'Succession', 'Jesse Armstrong', 2018, 'Satire Drama', 'Dramă satirică', 'USA', 'SUA', 'tv', 'medium'],
  ['madm2', 'Mad Men', 'Matthew Weiner', 2007, 'Period Drama', 'Dramă de epocă', 'USA', 'SUA', 'tv', 'medium'],
  ['tdet', 'True Detective', 'Nic Pizzolatto', 2014, 'Crime Anthology', 'Antologie polițistă', 'USA', 'SUA', 'tv', 'medium'],
  ['sev', 'Severance', 'Dan Erickson', 2022, 'Sci-Fi Thriller', 'Thriller SF', 'USA', 'SUA', 'tv', 'medium'],
  ['bear', 'The Bear', 'Christopher Storer', 2022, 'Comedy Drama', 'Comedie dramatică', 'USA', 'SUA', 'tv', 'easy'],
  ['ando', 'Andor', 'Tony Gilroy', 2022, 'Sci-Fi Thriller', 'Thriller SF', 'USA', 'SUA', 'tv', 'medium'],
  ['mand', 'The Mandalorian', 'Jon Favreau', 2019, 'Space Western', 'Western spațial', 'USA', 'SUA', 'tv', 'easy'],
  ['lost', 'Lost', 'J.J. Abrams & Damon Lindelof', 2004, 'Mystery Sci-Fi', 'Mister SF', 'USA', 'SUA', 'tv', 'easy'],
  ['frnd', 'Friends', 'David Crane & Marta Kauffman', 1994, 'Sitcom', 'Sitcom', 'USA', 'SUA', 'tv', 'easy'],
  ['offi', 'The Office (US)', 'Greg Daniels', 2005, 'Mockumentary Sitcom', 'Sitcom mockumentary', 'USA', 'SUA', 'tv', 'easy'],
  ['sein', 'Seinfeld', 'Jerry Seinfeld & Larry David', 1989, 'Sitcom', 'Sitcom', 'USA', 'SUA', 'tv', 'easy'],
  ['b99', 'Brooklyn Nine-Nine', 'Dan Goor & Michael Schur', 2013, 'Sitcom', 'Sitcom', 'USA', 'SUA', 'tv', 'easy'],
  ['tedl', 'Ted Lasso', 'Jason Sudeikis et al.', 2020, 'Comedy Drama', 'Comedie dramatică', 'USA / UK', 'SUA / Marea Britanie', 'tv', 'easy'],
  ['simp', 'The Simpsons', 'Matt Groening', 1989, 'Animated Sitcom', 'Sitcom animat', 'USA', 'SUA', 'tv', 'easy'],
  ['futu', 'Futurama', 'Matt Groening', 1999, 'Animated Sci-Fi', 'Animație SF', 'USA', 'SUA', 'tv', 'easy'],
  ['rickm', 'Rick and Morty', 'Justin Roiland & Dan Harmon', 2013, 'Animated Sci-Fi', 'Animație SF', 'USA', 'SUA', 'tv', 'easy'],
  ['arcan', 'Arcane', 'Christian Linke & Alex Yee', 2021, 'Animated Fantasy', 'Animație fantasy', 'USA / France', 'SUA / Franța', 'tv', 'easy'],
  ['atla', 'Avatar: The Last Airbender', 'Michael Dante DiMartino & Bryan Konietzko', 2005, 'Animated Adventure', 'Animație aventură', 'USA', 'SUA', 'tv', 'easy'],
  ['aot', 'Attack on Titan', 'Hajime Isayama (manga)', 2013, 'Anime Action', 'Anime acțiune', 'Japan', 'Japonia', 'tv', 'easy'],
  ['dnote', 'Death Note', 'Tsugumi Ohba & Takeshi Obata', 2006, 'Anime Thriller', 'Anime thriller', 'Japan', 'Japonia', 'tv', 'easy'],
  ['narut', 'Naruto', 'Masashi Kishimoto', 2002, 'Anime Adventure', 'Anime aventură', 'Japan', 'Japonia', 'tv', 'easy'],
  ['onep', 'One Piece', 'Eiichiro Oda', 1999, 'Anime Adventure', 'Anime aventură', 'Japan', 'Japonia', 'tv', 'easy'],
  ['dbz', 'Dragon Ball Z', 'Akira Toriyama', 1989, 'Anime Action', 'Anime acțiune', 'Japan', 'Japonia', 'tv', 'easy'],
  ['twinp', 'Twin Peaks', 'David Lynch & Mark Frost', 1990, 'Mystery Drama', 'Dramă mister', 'USA', 'SUA', 'tv', 'medium'],
  ['xfile', 'The X-Files', 'Chris Carter', 1993, 'Sci-Fi Mystery', 'Mister SF', 'USA', 'SUA', 'tv', 'easy'],
  ['westw', 'Westworld', 'Jonathan Nolan & Lisa Joy', 2016, 'Sci-Fi Western', 'Western SF', 'USA', 'SUA', 'tv', 'medium'],
  ['mindh', 'Mindhunter', 'Joe Penhall', 2017, 'Crime Thriller', 'Thriller polițist', 'USA', 'SUA', 'tv', 'medium'],
  ['narc', 'Narcos', 'Chris Brancato et al.', 2015, 'Crime Drama', 'Dramă polițistă', 'USA / Colombia', 'SUA / Columbia', 'tv', 'easy'],
  ['ozark', 'Ozark', 'Bill Dubuque & Mark Williams', 2017, 'Crime Drama', 'Dramă polițistă', 'USA', 'SUA', 'tv', 'easy'],
  ['bob', 'Band of Brothers', 'Steven Spielberg & Tom Hanks', 2001, 'War Miniseries', 'Miniserie de război', 'USA / UK', 'SUA / Marea Britanie', 'tv', 'medium'],
  ['flea', 'Fleabag', 'Phoebe Waller-Bridge', 2016, 'Comedy Drama', 'Comedie dramatică', 'UK', 'Marea Britanie', 'tv', 'medium'],
  ['umbe', 'Umbre', 'Bogdan Mirică', 2014, 'Crime Drama', 'Dramă polițistă', 'Romania', 'România', 'tv', 'medium'],
];

// Best Picture Academy Award winners (selected recent/classic 40 × 2 = 80)
const OSCARS: [yr: number, title: string][] = [
  [1994, 'Forrest Gump'], [1995, 'Braveheart'], [1996, 'The English Patient'], [1997, 'Titanic'],
  [1998, 'Shakespeare in Love'], [1999, 'American Beauty'], [2000, 'Gladiator'], [2001, 'A Beautiful Mind'],
  [2002, 'Chicago'], [2003, 'The Lord of the Rings: The Return of the King'], [2004, 'Million Dollar Baby'],
  [2005, 'Crash'], [2006, 'The Departed'], [2007, 'No Country for Old Men'], [2008, 'Slumdog Millionaire'],
  [2009, 'The Hurt Locker'], [2010, 'The King\'s Speech'], [2011, 'The Artist'], [2012, 'Argo'],
  [2013, '12 Years a Slave'], [2014, 'Birdman'], [2015, 'Spotlight'], [2016, 'Moonlight'],
  [2017, 'The Shape of Water'], [2018, 'Green Book'], [2019, 'Parasite'], [2020, 'Nomadland'],
  [2021, 'CODA'], [2022, 'Everything Everywhere All at Once'], [2023, 'Oppenheimer'],
  [1972, 'The Godfather'], [1974, 'The Godfather Part II'], [1975, 'One Flew Over the Cuckoo\'s Nest'],
  [1976, 'Rocky'], [1984, 'Amadeus'], [1988, 'Rain Man'], [1990, 'Dances with Wolves'],
  [1991, 'The Silence of the Lambs'], [1992, 'Unforgiven'], [1993, 'Schindler\'s List'],
];

// Iconic movie/TV characters (45 × 2 = 90)
const CHARS: [char: string, title: string, actor: string][] = [
  ['Walter White', 'Breaking Bad', 'Bryan Cranston'],
  ['Tony Soprano', 'The Sopranos', 'James Gandolfini'],
  ['Jesse Pinkman', 'Breaking Bad', 'Aaron Paul'],
  ['Saul Goodman', 'Better Call Saul', 'Bob Odenkirk'],
  ['Michael Corleone', 'The Godfather', 'Al Pacino'],
  ['Vito Corleone', 'The Godfather', 'Marlon Brando'],
  ['Neo', 'The Matrix', 'Keanu Reeves'],
  ['Morpheus', 'The Matrix', 'Laurence Fishburne'],
  ['Joker (2008)', 'The Dark Knight', 'Heath Ledger'],
  ['Jack Sparrow', 'Pirates of the Caribbean', 'Johnny Depp'],
  ['Hannibal Lecter', 'The Silence of the Lambs', 'Anthony Hopkins'],
  ['Clarice Starling', 'The Silence of the Lambs', 'Jodie Foster'],
  ['Darth Vader (voice)', 'Star Wars', 'James Earl Jones'],
  ['Luke Skywalker', 'Star Wars', 'Mark Hamill'],
  ['Princess Leia', 'Star Wars', 'Carrie Fisher'],
  ['Han Solo', 'Star Wars', 'Harrison Ford'],
  ['Indiana Jones', 'Raiders of the Lost Ark', 'Harrison Ford'],
  ['Ellen Ripley', 'Alien', 'Sigourney Weaver'],
  ['Sarah Connor', 'Terminator 2', 'Linda Hamilton'],
  ['Gandalf', 'The Lord of the Rings', 'Ian McKellen'],
  ['Frodo Baggins', 'The Lord of the Rings', 'Elijah Wood'],
  ['Aragorn', 'The Lord of the Rings', 'Viggo Mortensen'],
  ['Maximus', 'Gladiator', 'Russell Crowe'],
  ['Travis Bickle', 'Taxi Driver', 'Robert De Niro'],
  ['Tyler Durden', 'Fight Club', 'Brad Pitt'],
  ['Andy Dufresne', 'The Shawshank Redemption', 'Tim Robbins'],
  ['Red', 'The Shawshank Redemption', 'Morgan Freeman'],
  ['Vincent Vega', 'Pulp Fiction', 'John Travolta'],
  ['Jules Winnfield', 'Pulp Fiction', 'Samuel L. Jackson'],
  ['Mia Wallace', 'Pulp Fiction', 'Uma Thurman'],
  ['Tommy Shelby', 'Peaky Blinders', 'Cillian Murphy'],
  ['Sherlock Holmes (BBC)', 'Sherlock', 'Benedict Cumberbatch'],
  ['Eleven', 'Stranger Things', 'Millie Bobby Brown'],
  ['Jon Snow', 'Game of Thrones', 'Kit Harington'],
  ['Tyrion Lannister', 'Game of Thrones', 'Peter Dinklage'],
  ['Daenerys Targaryen', 'Game of Thrones', 'Emilia Clarke'],
  ['Joel Miller', 'The Last of Us', 'Pedro Pascal'],
  ['Ellie Williams', 'The Last of Us', 'Bella Ramsey'],
  ['Michael Scott', 'The Office (US)', 'Steve Carell'],
  ['Dwight Schrute', 'The Office (US)', 'Rainn Wilson'],
  ['Rachel Green', 'Friends', 'Jennifer Aniston'],
  ['Chandler Bing', 'Friends', 'Matthew Perry'],
  ['Logan Roy', 'Succession', 'Brian Cox'],
  ['Ilie Moromete', 'Moromeții', 'Victor Rebengiuc'],
  ['Relu Oncescu', 'Umbre', 'Șerban Pavlu'],
];

function buildMoviesTv(lang: AppLanguage): TriviaQuestion[] {
  const CAT = 'Movies and TV';
  const out: TriviaQuestion[] = [];
  const creators = Array.from(new Set(MEDIA.map((m) => m[2])));
  const genres = Array.from(new Set(MEDIA.map((m) => (lang === 'ro' ? m[5] : m[4]))));
  const countries = Array.from(new Set(MEDIA.map((m) => (lang === 'ro' ? m[7] : m[6]))));
  const titles = MEDIA.map((m) => m[1]);

  for (const [id, title, creator, year, gEn, gRo, cEn, cRo, kind, diff] of MEDIA) {
    const genre = lang === 'ro' ? gRo : gEn;
    const country = lang === 'ro' ? cRo : cEn;
    const kLabel = kind === 'film' ? (lang === 'ro' ? 'filmul' : 'the film') : lang === 'ro' ? 'serialul' : 'the series';

    out.push(makeQuestion({
      id: `mb-mov-${id}-cr-${lang}`, category: CAT, difficulty: diff, language: lang,
      text: lang === 'ro' ? `Cine a regizat / creat ${kLabel} „${title}” (${year})?` : `Who directed or created ${kLabel} "${title}" (${year})?`,
      correct: creator, distractors: pickDistractors(creator, creators, `mov-cr-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${title}” (${year}, ${genre}) a fost realizat de ${creator}.` : `"${title}" (${year}, ${genre}) was created/directed by ${creator}.`,
    }));

    const yo = pickYearOptions(year, `mov-yr-${id}-${lang}`, lang);
    out.push(makeQuestion({
      id: `mb-mov-${id}-yr-${lang}`, category: CAT, difficulty: diff === 'easy' ? 'medium' : 'hard', language: lang,
      text: lang === 'ro' ? `În ce an a avut premiera ${kLabel} „${title}”?` : `In what year did ${kLabel} "${title}" premiere?`,
      correct: yo.correct, distractors: yo.distractors,
      explanation: lang === 'ro' ? `„${title}” (${creator}) a debutat în ${year}.` : `"${title}" (${creator}) premiered in ${year}.`,
    }));

    out.push(makeQuestion({
      id: `mb-mov-${id}-gn-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Ce gen descrie cel mai bine ${kLabel} „${title}”?` : `Which genre best describes ${kLabel} "${title}"?`,
      correct: genre, distractors: pickDistractors(genre, genres, `mov-gn-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${title}” (${year}) este încadrat la ${genre.toLowerCase()}.` : `"${title}" (${year}) is classified as ${genre}.`,
    }));

    out.push(makeQuestion({
      id: `mb-mov-${id}-ct-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `În ce țară a fost produs în principal ${kLabel} „${title}”?` : `Which country primarily produced ${kLabel} "${title}"?`,
      correct: country, distractors: pickDistractors(country, countries, `mov-ct-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${title}” (${year}) provine din ${country}.` : `"${title}" (${year}) is a ${country} production.`,
    }));

    out.push(makeQuestion({
      id: `mb-mov-${id}-rv-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text:
        lang === 'ro'
          ? `Ce producție ${kind === 'film' ? 'cinematografică' : 'TV'} din ${year} poartă semnătura lui ${creator}?`
          : `Which ${year} ${kind === 'film' ? 'film' : 'TV series'} was created or directed by ${creator}?`,
      correct: title, distractors: pickDistractors(title, titles, `mov-rv-${id}-${lang}`),
      explanation: lang === 'ro' ? `Răspunsul corect este „${title}” (${genre}).` : `The correct title is "${title}" (${genre}).`,
    }));
  }

  // Oscars (40 × 2 = 80)
  const oscTitles = OSCARS.map((o) => o[1]);
  const oscYrs = OSCARS.map((o) => String(o[0]));
  for (const [yr, title] of OSCARS) {
    out.push(makeQuestion({
      id: `mb-mov-os-${yr}-t-${lang}`, category: CAT, difficulty: yr >= 2000 ? 'medium' : 'hard', language: lang,
      text: lang === 'ro' ? `Ce film a câștigat Oscarul pentru Cel mai bun film la ediția dedicată anului ${yr}?` : `Which movie won the Academy Award for Best Picture for film year ${yr}?`,
      correct: title, distractors: pickDistractors(title, oscTitles, `mov-os-t-${yr}-${lang}`),
      explanation: lang === 'ro' ? `„${title}” a câștigat Oscarul pentru Cel mai bun film (anul cinematografic ${yr}).` : `"${title}" won Best Picture for the ${yr} film year.`,
    }));
    out.push(makeQuestion({
      id: `mb-mov-os-${yr}-y-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Pentru ce an cinematografic a câștigat „${title}” Oscarul la categoria Cel mai bun film?` : `For which film year did "${title}" win the Best Picture Oscar?`,
      correct: String(yr), distractors: pickDistractors(String(yr), oscYrs, `mov-os-y-${yr}-${lang}`),
      explanation: lang === 'ro' ? `„${title}” a fost premiat cu Oscarul suprem pentru anul ${yr}.` : `"${title}" claimed the Best Picture Oscar for ${yr}.`,
    }));
  }

  // Characters (45 × 2 = 90)
  const actorPool = Array.from(new Set(CHARS.map((c) => c[2])));
  const charTitles = Array.from(new Set(CHARS.map((c) => c[1])));
  for (const [ch, title, actor] of CHARS) {
    const key = ch.toLowerCase().replace(/[^a-z0-9]+/g, '');
    out.push(makeQuestion({
      id: `mb-mov-ch-${key}-a-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Ce actor / actriță a jucat rolul lui ${ch} în „${title}”?` : `Which actor played ${ch} in "${title}"?`,
      correct: actor, distractors: pickDistractors(actor, actorPool, `mov-ch-a-${key}-${lang}`),
      explanation: lang === 'ro' ? `${actor} l-a interpretat memorabil pe ${ch} în „${title}”.` : `${actor} portrayed ${ch} in "${title}".`,
    }));
    out.push(makeQuestion({
      id: `mb-mov-ch-${key}-t-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `În ce film sau serial apare personajul ${ch}?` : `In which movie or series does the character ${ch} appear?`,
      correct: title, distractors: pickDistractors(title, charTitles, `mov-ch-t-${key}-${lang}`),
      explanation: lang === 'ro' ? `${ch} (interpretat de ${actor}) apare în „${title}”.` : `${ch} (played by ${actor}) is a character from "${title}".`,
    }));
  }

  return out;
}

export const MOVIES_TV_MEGA_EN = buildMoviesTv('en');
export const MOVIES_TV_MEGA_RO = buildMoviesTv('ro');
