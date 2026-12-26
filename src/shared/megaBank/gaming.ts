import type { AppLanguage, DifficultyLevel, TriviaQuestion } from '../types';
import { makeQuestion, pickDistractors, pickYearOptions } from './engine';

type GameRow = [
  id: string,
  title: string,
  dev: string,
  year: number,
  genreEn: string,
  genreRo: string,
  platform: string,
  diff: DifficultyLevel
];

// 150 iconic video games (× 5 angles = 750)
const GAMES: GameRow[] = [
  ['mc', 'Minecraft', 'Mojang Studios', 2011, 'Sandbox Survival', 'Sandbox supraviețuire', 'PC / Multiplatform', 'easy'],
  ['gta5', 'Grand Theft Auto V', 'Rockstar North', 2013, 'Action-Adventure', 'Acțiune-aventură', 'PS3 / Xbox 360 / PC', 'easy'],
  ['gtasa', 'Grand Theft Auto: San Andreas', 'Rockstar North', 2004, 'Action-Adventure', 'Acțiune-aventură', 'PS2 / PC', 'easy'],
  ['gtavc', 'Grand Theft Auto: Vice City', 'Rockstar North', 2002, 'Action-Adventure', 'Acțiune-aventură', 'PS2 / PC', 'easy'],
  ['rdr2', 'Red Dead Redemption 2', 'Rockstar Games', 2018, 'Open-World Western', 'Western open-world', 'PS4 / Xbox One / PC', 'easy'],
  ['rdr1', 'Red Dead Redemption', 'Rockstar San Diego', 2010, 'Open-World Western', 'Western open-world', 'PS3 / Xbox 360', 'medium'],
  ['w3', 'The Witcher 3: Wild Hunt', 'CD Projekt Red', 2015, 'Action RPG', 'RPG de acțiune', 'PC / PS4 / Xbox One', 'easy'],
  ['cp77', 'Cyberpunk 2077', 'CD Projekt Red', 2020, 'Action RPG', 'RPG de acțiune', 'PC / Consoles', 'easy'],
  ['elden', 'Elden Ring', 'FromSoftware', 2022, 'Soulslike Action RPG', 'RPG Soulslike', 'PC / PS5 / Xbox', 'easy'],
  ['ds1', 'Dark Souls', 'FromSoftware', 2011, 'Soulslike Action RPG', 'RPG Soulslike', 'PS3 / Xbox 360 / PC', 'easy'],
  ['ds3', 'Dark Souls III', 'FromSoftware', 2016, 'Soulslike Action RPG', 'RPG Soulslike', 'PC / PS4 / Xbox One', 'medium'],
  ['blood', 'Bloodborne', 'FromSoftware', 2015, 'Action RPG', 'RPG de acțiune', 'PS4', 'medium'],
  ['sekiro', 'Sekiro: Shadows Die Twice', 'FromSoftware', 2019, 'Action-Adventure', 'Acțiune-aventură', 'PC / PS4 / Xbox One', 'medium'],
  ['botw', 'The Legend of Zelda: Breath of the Wild', 'Nintendo EPD', 2017, 'Open-World Adventure', 'Aventură open-world', 'Nintendo Switch / Wii U', 'easy'],
  ['totk', 'The Legend of Zelda: Tears of the Kingdom', 'Nintendo EPD', 2023, 'Open-World Adventure', 'Aventură open-world', 'Nintendo Switch', 'easy'],
  ['oot', 'The Legend of Zelda: Ocarina of Time', 'Nintendo EAD', 1998, 'Action-Adventure', 'Acțiune-aventură', 'Nintendo 64', 'easy'],
  ['mario', 'Super Mario Bros.', 'Nintendo', 1985, 'Platformer', 'Platformer', 'NES', 'easy'],
  ['sm64', 'Super Mario 64', 'Nintendo EAD', 1996, '3D Platformer', 'Platformer 3D', 'Nintendo 64', 'easy'],
  ['smo', 'Super Mario Odyssey', 'Nintendo EPD', 2017, '3D Platformer', 'Platformer 3D', 'Nintendo Switch', 'easy'],
  ['mk8', 'Mario Kart 8', 'Nintendo EAD', 2014, 'Kart Racing', 'Curse kart', 'Wii U / Switch', 'easy'],
  ['acnh', 'Animal Crossing: New Horizons', 'Nintendo EPD', 2020, 'Life Simulation', 'Simulare viață', 'Nintendo Switch', 'easy'],
  ['smash', 'Super Smash Bros. Ultimate', 'Bandai Namco / Sora', 2018, 'Platform Fighter', 'Lupte platformer', 'Nintendo Switch', 'easy'],
  ['pokr', 'Pokémon Red & Blue', 'Game Freak', 1996, 'Turn-Based RPG', 'RPG pe ture', 'Game Boy', 'easy'],
  ['pokg', 'Pokémon Gold & Silver', 'Game Freak', 1999, 'Turn-Based RPG', 'RPG pe ture', 'Game Boy Color', 'medium'],
  ['pokgo', 'Pokémon GO', 'Niantic', 2016, 'AR Mobile Game', 'Joc mobil AR', 'iOS / Android', 'easy'],
  ['tetris', 'Tetris', 'Alexey Pajitnov', 1984, 'Puzzle', 'Puzzle', 'Electronika 60 / Multi', 'easy'],
  ['pac', 'Pac-Man', 'Namco', 1980, 'Arcade Maze', 'Arcade labirint', 'Arcade', 'easy'],
  ['dkong', 'Donkey Kong', 'Nintendo', 1981, 'Arcade Platformer', 'Platformer arcade', 'Arcade', 'easy'],
  ['sonic', 'Sonic the Hedgehog', 'Sonic Team (Sega)', 1991, 'Platformer', 'Platformer', 'Sega Genesis', 'easy'],
  ['doom', 'DOOM', 'id Software', 1993, 'First-Person Shooter', 'Shooter FPS', 'MS-DOS / PC', 'easy'],
  ['doom16', 'DOOM (2016)', 'id Software', 2016, 'First-Person Shooter', 'Shooter FPS', 'PC / PS4 / Xbox One', 'medium'],
  ['quake', 'Quake', 'id Software', 1996, 'First-Person Shooter', 'Shooter FPS', 'PC', 'medium'],
  ['hl1', 'Half-Life', 'Valve', 1998, 'First-Person Shooter', 'Shooter FPS', 'PC', 'easy'],
  ['hl2', 'Half-Life 2', 'Valve', 2004, 'First-Person Shooter', 'Shooter FPS', 'PC', 'easy'],
  ['port1', 'Portal', 'Valve', 2007, 'Puzzle Platformer', 'Puzzle platformer', 'PC / Consoles', 'easy'],
  ['port2', 'Portal 2', 'Valve', 2011, 'Puzzle Platformer', 'Puzzle platformer', 'PC / Consoles', 'easy'],
  ['csgo', 'Counter-Strike: Global Offensive', 'Valve / Hidden Path', 2012, 'Tactical Shooter', 'Shooter tactic', 'PC', 'easy'],
  ['cs2', 'Counter-Strike 2', 'Valve', 2023, 'Tactical Shooter', 'Shooter tactic', 'PC', 'easy'],
  ['cs16', 'Counter-Strike 1.6', 'Valve', 2000, 'Tactical Shooter', 'Shooter tactic', 'PC', 'easy'],
  ['dota2', 'Dota 2', 'Valve', 2013, 'MOBA', 'MOBA', 'PC', 'easy'],
  ['tf2', 'Team Fortress 2', 'Valve', 2007, 'Hero Shooter', 'Hero shooter', 'PC', 'easy'],
  ['l4d2', 'Left 4 Dead 2', 'Valve', 2009, 'Co-op Shooter', 'Shooter co-op', 'PC / Xbox 360', 'medium'],
  ['lol', 'League of Legends', 'Riot Games', 2009, 'MOBA', 'MOBA', 'PC', 'easy'],
  ['val', 'VALORANT', 'Riot Games', 2020, 'Tactical Shooter', 'Shooter tactic', 'PC', 'easy'],
  ['tft', 'Teamfight Tactics', 'Riot Games', 2019, 'Auto Battler', 'Auto battler', 'PC / Mobile', 'medium'],
  ['ow', 'Overwatch', 'Blizzard Entertainment', 2016, 'Hero Shooter', 'Hero shooter', 'PC / Consoles', 'easy'],
  ['wow', 'World of Warcraft', 'Blizzard Entertainment', 2004, 'MMORPG', 'MMORPG', 'PC', 'easy'],
  ['wc3', 'Warcraft III: Reign of Chaos', 'Blizzard Entertainment', 2002, 'RTS', 'Strategie RTS', 'PC', 'easy'],
  ['sc1', 'StarCraft', 'Blizzard Entertainment', 1998, 'RTS', 'Strategie RTS', 'PC', 'medium'],
  ['sc2', 'StarCraft II', 'Blizzard Entertainment', 2010, 'RTS', 'Strategie RTS', 'PC', 'medium'],
  ['d2', 'Diablo II', 'Blizzard North', 2000, 'Action RPG', 'RPG de acțiune', 'PC', 'easy'],
  ['d4', 'Diablo IV', 'Blizzard Entertainment', 2023, 'Action RPG', 'RPG de acțiune', 'PC / Consoles', 'easy'],
  ['hs', 'Hearthstone', 'Blizzard Entertainment', 2014, 'Digital Card Game', 'Joc de cărți digital', 'PC / Mobile', 'easy'],
  ['fn', 'Fortnite Battle Royale', 'Epic Games', 2017, 'Battle Royale', 'Battle Royale', 'Multiplatform', 'easy'],
  ['rl', 'Rocket League', 'Psyonix', 2015, 'Vehicular Soccer', 'Fotbal cu mașini', 'Multiplatform', 'easy'],
  ['apex', 'Apex Legends', 'Respawn Entertainment', 2019, 'Battle Royale FPS', 'Battle Royale FPS', 'PC / Consoles', 'easy'],
  ['pubg', 'PUBG: Battlegrounds', 'PUBG Corporation', 2017, 'Battle Royale', 'Battle Royale', 'PC / Consoles', 'easy'],
  ['among', 'Among Us', 'Innersloth', 2018, 'Social Deduction', 'Deducție socială', 'Mobile / PC', 'easy'],
  ['skyrim', 'The Elder Scrolls V: Skyrim', 'Bethesda Game Studios', 2011, 'Open-World RPG', 'RPG open-world', 'PC / PS3 / Xbox 360', 'easy'],
  ['morro', 'The Elder Scrolls III: Morrowind', 'Bethesda Game Studios', 2002, 'Open-World RPG', 'RPG open-world', 'PC / Xbox', 'hard'],
  ['fall3', 'Fallout 3', 'Bethesda Game Studios', 2008, 'Action RPG', 'RPG de acțiune', 'PC / PS3 / Xbox 360', 'medium'],
  ['fnv', 'Fallout: New Vegas', 'Obsidian Entertainment', 2010, 'Action RPG', 'RPG de acțiune', 'PC / PS3 / Xbox 360', 'medium'],
  ['bg3', 'Baldur\'s Gate 3', 'Larian Studios', 2023, 'Party RPG', 'RPG tactic', 'PC / PS5 / Xbox', 'easy'],
  ['dos2', 'Divinity: Original Sin 2', 'Larian Studios', 2017, 'Party RPG', 'RPG tactic', 'PC / Consoles', 'hard'],
  ['me2', 'Mass Effect 2', 'BioWare', 2010, 'Sci-Fi RPG', 'RPG SF', 'PC / Xbox 360 / PS3', 'easy'],
  ['dao', 'Dragon Age: Origins', 'BioWare', 2009, 'Fantasy RPG', 'RPG fantasy', 'PC / Consoles', 'hard'],
  ['kotor', 'Star Wars: KOTOR', 'BioWare', 2003, 'Sci-Fi RPG', 'RPG SF', 'Xbox / PC', 'hard'],
  ['tlou1', 'The Last of Us', 'Naughty Dog', 2013, 'Survival Action', 'Acțiune supraviețuire', 'PS3', 'easy'],
  ['tlou2', 'The Last of Us Part II', 'Naughty Dog', 2020, 'Survival Action', 'Acțiune supraviețuire', 'PS4', 'easy'],
  ['unc2', 'Uncharted 2: Among Thieves', 'Naughty Dog', 2009, 'Action-Adventure', 'Acțiune-aventură', 'PS3', 'medium'],
  ['unc4', 'Uncharted 4: A Thief\'s End', 'Naughty Dog', 2016, 'Action-Adventure', 'Acțiune-aventură', 'PS4', 'easy'],
  ['gow18', 'God of War (2018)', 'Santa Monica Studio', 2018, 'Action-Adventure', 'Acțiune-aventură', 'PS4 / PC', 'easy'],
  ['gowr', 'God of War Ragnarök', 'Santa Monica Studio', 2022, 'Action-Adventure', 'Acțiune-aventură', 'PS5 / PS4', 'easy'],
  ['spid18', 'Marvel\'s Spider-Man', 'Insomniac Games', 2018, 'Action-Adventure', 'Acțiune-aventură', 'PS4 / PC', 'easy'],
  ['hzdl', 'Horizon Zero Dawn', 'Guerrilla Games', 2017, 'Action RPG', 'RPG de acțiune', 'PS4 / PC', 'easy'],
  ['got20', 'Ghost of Tsushima', 'Sucker Punch', 2020, 'Action-Adventure', 'Acțiune-aventură', 'PS4 / PS5', 'easy'],
  ['halo1', 'Halo: Combat Evolved', 'Bungie', 2001, 'First-Person Shooter', 'Shooter FPS', 'Xbox', 'easy'],
  ['halo3', 'Halo 3', 'Bungie', 2007, 'First-Person Shooter', 'Shooter FPS', 'Xbox 360', 'easy'],
  ['dest2', 'Destiny 2', 'Bungie', 2017, 'Looter Shooter', 'Shooter RPG', 'PC / Consoles', 'medium'],
  ['ac2', 'Assassin\'s Creed II', 'Ubisoft Montreal', 2009, 'Stealth Action', 'Acțiune stealth', 'PS3 / Xbox 360 / PC', 'easy'],
  ['ac4', 'Assassin\'s Creed IV: Black Flag', 'Ubisoft Montreal', 2013, 'Action-Adventure', 'Acțiune-aventură', 'Multiplatform', 'easy'],
  ['fc3', 'Far Cry 3', 'Ubisoft Montreal', 2012, 'First-Person Shooter', 'Shooter FPS', 'PC / Consoles', 'easy'],
  ['r6s', 'Rainbow Six Siege', 'Ubisoft Montreal', 2015, 'Tactical Shooter', 'Shooter tactic', 'PC / Consoles', 'easy'],
  ['biosh', 'BioShock', 'Irrational Games', 2007, 'Immersive Sim FPS', 'FPS narativ', 'Xbox 360 / PC', 'easy'],
  ['re2', 'Resident Evil 2', 'Capcom', 1998, 'Survival Horror', 'Survival horror', 'PlayStation', 'medium'],
  ['re4', 'Resident Evil 4', 'Capcom', 2005, 'Survival Horror', 'Survival horror', 'GameCube / PS2', 'easy'],
  ['mhwo', 'Monster Hunter: World', 'Capcom', 2018, 'Action RPG', 'RPG de acțiune', 'PS4 / Xbox One / PC', 'medium'],
  ['sf2', 'Street Fighter II', 'Capcom', 1991, 'Fighting', 'Lupte', 'Arcade / SNES', 'easy'],
  ['dmc5', 'Devil May Cry 5', 'Capcom', 2019, 'Hack and Slash', 'Hack and slash', 'PC / PS4 / Xbox One', 'medium'],
  ['mgs1', 'Metal Gear Solid', 'Konami (Hideo Kojima)', 1998, 'Stealth Action', 'Acțiune stealth', 'PlayStation', 'easy'],
  ['mgs3', 'Metal Gear Solid 3', 'Konami (Hideo Kojima)', 2004, 'Stealth Action', 'Acțiune stealth', 'PS2', 'medium'],
  ['sh2', 'Silent Hill 2', 'Team Silent (Konami)', 2001, 'Psychological Horror', 'Horror psihologic', 'PS2', 'medium'],
  ['ff7', 'Final Fantasy VII', 'Square', 1997, 'JRPG', 'JRPG', 'PlayStation', 'easy'],
  ['ff10', 'Final Fantasy X', 'Square', 2001, 'JRPG', 'JRPG', 'PS2', 'medium'],
  ['chrono', 'Chrono Trigger', 'Square', 1995, 'JRPG', 'JRPG', 'SNES', 'hard'],
  ['pers5', 'Persona 5', 'Atlus', 2016, 'JRPG', 'JRPG', 'PS4 / PS3', 'medium'],
  ['kh1', 'Kingdom Hearts', 'Square Enix / Disney', 2002, 'Action RPG', 'RPG de acțiune', 'PS2', 'medium'],
  ['nier', 'NieR: Automata', 'PlatinumGames', 2017, 'Action RPG', 'RPG de acțiune', 'PS4 / PC', 'medium'],
  ['tek7', 'Tekken 7', 'Bandai Namco', 2015, 'Fighting', 'Lupte', 'Arcade / Consoles', 'easy'],
  ['mk11', 'Mortal Kombat 11', 'NetherRealm Studios', 2019, 'Fighting', 'Lupte', 'Multiplatform', 'easy'],
  ['hades', 'Hades', 'Supergiant Games', 2020, 'Roguelike Action', 'Roguelike acțiune', 'PC / Switch', 'easy'],
  ['hk', 'Hollow Knight', 'Team Cherry', 2017, 'Metroidvania', 'Metroidvania', 'PC / Switch', 'easy'],
  ['celes', 'Celeste', 'Maddy Makes Games', 2018, 'Precision Platformer', 'Platformer de precizie', 'PC / Switch', 'medium'],
  ['stard', 'Stardew Valley', 'ConcernedApe', 2016, 'Farming Sim RPG', 'Simulare fermă', 'PC / Multiplatform', 'easy'],
  ['terra', 'Terraria', 'Re-Logic', 2011, '2D Sandbox', 'Sandbox 2D', 'PC / Multiplatform', 'easy'],
  ['undert', 'Undertale', 'Toby Fox', 2015, 'Indie RPG', 'RPG indie', 'PC', 'easy'],
  ['cuph', 'Cuphead', 'Studio MDHR', 2017, 'Run and Gun', 'Acțiune platformer', 'Xbox One / PC', 'easy'],
  ['balat', 'Balatro', 'LocalThunk', 2024, 'Roguelike Deckbuilder', 'Deckbuilder roguelike', 'PC / Consoles / Mobile', 'easy'],
  ['disco', 'Disco Elysium', 'ZA/UM', 2019, 'Narrative RPG', 'RPG narativ', 'PC', 'medium'],
  ['subn', 'Subnautica', 'Unknown Worlds', 2018, 'Survival Adventure', 'Supraviețuire', 'PC / Consoles', 'easy'],
  ['factor', 'Factorio', 'Wube Software', 2020, 'Factory Automation', 'Automatizare', 'PC', 'medium'],
  ['civ6', 'Civilization VI', 'Firaxis Games', 2016, '4X Strategy', 'Strategie 4X', 'PC / Consoles', 'easy'],
  ['aoe2', 'Age of Empires II', 'Ensemble Studios', 1999, 'RTS', 'Strategie RTS', 'PC', 'easy'],
  ['sims1', 'The Sims', 'Maxis', 2000, 'Life Simulation', 'Simulare viață', 'PC', 'easy'],
  ['cities', 'Cities: Skylines', 'Colossal Order', 2015, 'City Builder', 'Construire orașe', 'PC', 'easy'],
  ['fifa23', 'FIFA 23', 'EA Sports', 2022, 'Sports Simulation', 'Simulare sportivă', 'Multiplatform', 'easy'],
  ['forza5', 'Forza Horizon 5', 'Playground Games', 2021, 'Open-World Racing', 'Curse open-world', 'Xbox / PC', 'easy'],
  ['gt7', 'Gran Turismo 7', 'Polyphony Digital', 2022, 'Sim Racing', 'Simulator curse', 'PS5 / PS4', 'easy'],
  ['nfsug', 'Need for Speed: Underground 2', 'EA Black Box', 2004, 'Street Racing', 'Curse stradale', 'PS2 / PC / Xbox', 'easy'],
  ['clash', 'Clash Royale', 'Supercell', 2016, 'Real-Time Card Strategy', 'Strategie timp real', 'iOS / Android', 'easy'],
  ['brawl', 'Brawl Stars', 'Supercell', 2018, 'Arena Brawler', 'Acțiune arenă', 'iOS / Android', 'easy'],
  ['gensh', 'Genshin Impact', 'HoYoverse', 2020, 'Open-World Action RPG', 'RPG open-world', 'Mobile / PC / PS', 'easy'],
  ['robx', 'Roblox', 'Roblox Corporation', 2006, 'Game Platform', 'Platformă jocuri', 'Multiplatform', 'easy'],
  ['it2', 'It Takes Two', 'Hazelight Studios', 2021, 'Co-op Adventure', 'Aventură co-op', 'PC / Consoles', 'easy'],
  ['alan2', 'Alan Wake 2', 'Remedy Entertainment', 2023, 'Survival Horror', 'Survival horror', 'PC / PS5 / Xbox', 'medium'],
  ['contr', 'Control', 'Remedy Entertainment', 2019, 'Action-Adventure', 'Acțiune-aventură', 'PC / Consoles', 'medium'],
  ['dying', 'Dying Light', 'Techland', 2015, 'Zombie Survival', 'Supraviețuire', 'PC / Consoles', 'easy'],
  ['deadc', 'Dead Cells', 'Motion Twin', 2018, 'Roguelite', 'Roguelite', 'PC / Consoles', 'medium'],
  ['slay', 'Slay the Spire', 'Mega Crit', 2019, 'Roguelike Deckbuilder', 'Deckbuilder', 'PC / Mobile', 'medium'],
  ['outer', 'Outer Wilds', 'Mobius Digital', 2019, 'Mystery Exploration', 'Explorare mister', 'PC / Consoles', 'medium'],
  ['ori', 'Ori and the Blind Forest', 'Moon Studios', 2015, 'Metroidvania', 'Metroidvania', 'Xbox One / PC', 'easy'],
  ['arkh', 'Batman: Arkham City', 'Rocksteady Studios', 2011, 'Action-Adventure', 'Acțiune-aventură', 'PS3 / Xbox 360 / PC', 'easy'],
  ['dsstr', 'Death Stranding', 'Kojima Productions', 2019, 'Action Exploration', 'Acțiune explorare', 'PS4 / PC', 'medium'],
  ['metr', 'Super Metroid', 'Nintendo R&D1', 1994, 'Metroidvania', 'Metroidvania', 'SNES', 'medium'],
  ['castl', 'Castlevania: Symphony of the Night', 'Konami', 1997, 'Metroidvania', 'Metroidvania', 'PlayStation', 'hard'],
  ['crash', 'Crash Bandicoot', 'Naughty Dog', 1996, 'Platformer', 'Platformer', 'PlayStation', 'easy'],
  ['spyro', 'Spyro the Dragon', 'Insomniac Games', 1998, '3D Platformer', 'Platformer 3D', 'PlayStation', 'easy'],
  ['ratch', 'Ratchet & Clank', 'Insomniac Games', 2002, 'Action Platformer', 'Acțiune platformer', 'PS2', 'medium'],
  ['splat', 'Splatoon', 'Nintendo EAD', 2015, 'Third-Person Shooter', 'Shooter TPS', 'Wii U', 'medium'],
  ['fnaf', 'Five Nights at Freddy\'s', 'Scott Cawthon', 2014, 'Indie Horror', 'Horror indie', 'PC / Mobile', 'easy'],
  ['phasm', 'Phasmophobia', 'Kinetic Games', 2020, 'Co-op Horror', 'Horror co-op', 'PC', 'easy'],
  ['leth', 'Lethal Company', 'Zeekerss', 2023, 'Co-op Horror', 'Horror co-op', 'PC', 'easy'],
  ['helld', 'Helldivers 2', 'Arrowhead Game Studios', 2024, 'Co-op Shooter', 'Shooter co-op', 'PS5 / PC', 'easy'],
  ['bmwuk', 'Black Myth: Wukong', 'Game Science', 2024, 'Action RPG', 'RPG de acțiune', 'PC / PS5', 'easy'],
  ['astro', 'Astro Bot', 'Team Asobi', 2024, '3D Platformer', 'Platformer 3D', 'PS5', 'easy'],
  ['stf', 'Starfield', 'Bethesda Game Studios', 2023, 'Sci-Fi RPG', 'RPG SF', 'Xbox Series / PC', 'easy'],
  ['hogs', 'Hogwarts Legacy', 'Avalanche Software', 2023, 'Open-World Action RPG', 'RPG open-world', 'PC / Consoles', 'easy'],
  ['palw', 'Palworld', 'Pocketpair', 2024, 'Survival Crafting', 'Supraviețuire', 'PC / Xbox', 'easy'],
  ['noita', 'Noita', 'Nolla Games', 2020, 'Roguelike', 'Roguelike', 'PC', 'hard'],
  ['vamp', 'Vampire Survivors', 'poncle', 2022, 'Bullet Heaven', 'Acțiune supraviețuire', 'PC / Mobile', 'easy'],
];

// Consoles (30 × 3 = 90)
const CONSOLES: [name: string, maker: string, year: number][] = [
  ['Atari 2600', 'Atari', 1977], ['NES (Famicom)', 'Nintendo', 1983], ['Sega Master System', 'Sega', 1985],
  ['Game Boy', 'Nintendo', 1989], ['Sega Genesis (Mega Drive)', 'Sega', 1988], ['SNES', 'Nintendo', 1990],
  ['PlayStation (PS1)', 'Sony', 1994], ['Sega Saturn', 'Sega', 1994], ['Nintendo 64', 'Nintendo', 1996],
  ['Dreamcast', 'Sega', 1998], ['Game Boy Color', 'Nintendo', 1998], ['PlayStation 2', 'Sony', 2000],
  ['Game Boy Advance', 'Nintendo', 2001], ['Xbox', 'Microsoft', 2001], ['GameCube', 'Nintendo', 2001],
  ['Nintendo DS', 'Nintendo', 2004], ['PSP', 'Sony', 2004], ['Xbox 360', 'Microsoft', 2005],
  ['PlayStation 3', 'Sony', 2006], ['Nintendo Wii', 'Nintendo', 2006], ['Nintendo 3DS', 'Nintendo', 2011],
  ['PlayStation Vita', 'Sony', 2011], ['Wii U', 'Nintendo', 2012], ['PlayStation 4', 'Sony', 2013],
  ['Xbox One', 'Microsoft', 2013], ['Nintendo Switch', 'Nintendo', 2017], ['PlayStation 5', 'Sony', 2020],
  ['Xbox Series X|S', 'Microsoft', 2020], ['Steam Deck', 'Valve', 2022], ['Meta Quest 3', 'Meta', 2023],
];

// Characters & franchises (45 × 2 = 90)
const GAME_CHARS: [ch: string, series: string, maker: string][] = [
  ['Link', 'The Legend of Zelda', 'Nintendo'], ['Zelda', 'The Legend of Zelda', 'Nintendo'],
  ['Mario', 'Super Mario', 'Nintendo'], ['Pikachu', 'Pokémon', 'Nintendo / Game Freak'],
  ['Samus Aran', 'Metroid', 'Nintendo'], ['Kirby', 'Kirby', 'Nintendo / HAL'],
  ['Master Chief', 'Halo', 'Bungie / 343'], ['Cortana', 'Halo', 'Bungie / 343'],
  ['Kratos', 'God of War', 'Santa Monica Studio'], ['Atreus', 'God of War', 'Santa Monica Studio'],
  ['Geralt of Rivia', 'The Witcher', 'CD Projekt Red'], ['Ciri', 'The Witcher', 'CD Projekt Red'],
  ['Arthur Morgan', 'Red Dead Redemption', 'Rockstar Games'], ['John Marston', 'Red Dead Redemption', 'Rockstar Games'],
  ['CJ (Carl Johnson)', 'Grand Theft Auto: San Andreas', 'Rockstar North'], ['Niko Bellic', 'Grand Theft Auto IV', 'Rockstar North'],
  ['Gordon Freeman', 'Half-Life', 'Valve'], ['GLaDOS', 'Portal', 'Valve'],
  ['Chell', 'Portal', 'Valve'], ['Solid Snake', 'Metal Gear', 'Konami'],
  ['Cloud Strife', 'Final Fantasy VII', 'Square Enix'], ['Sephiroth', 'Final Fantasy VII', 'Square Enix'],
  ['Lara Croft', 'Tomb Raider', 'Crystal Dynamics'], ['Nathan Drake', 'Uncharted', 'Naughty Dog'],
  ['Aloy', 'Horizon', 'Guerrilla Games'], ['Jin Sakai', 'Ghost of Tsushima', 'Sucker Punch'],
  ['Leon S. Kennedy', 'Resident Evil', 'Capcom'], ['Jill Valentine', 'Resident Evil', 'Capcom'],
  ['Dante', 'Devil May Cry', 'Capcom'], ['Ryu', 'Street Fighter', 'Capcom'],
  ['Scorpion', 'Mortal Kombat', 'NetherRealm'], ['Sub-Zero', 'Mortal Kombat', 'NetherRealm'],
  ['Sonic', 'Sonic the Hedgehog', 'Sega'], ['Commander Shepard', 'Mass Effect', 'BioWare'],
  ['Ezio Auditore', 'Assassin\'s Creed', 'Ubisoft'], ['Vaas Montenegro', 'Far Cry 3', 'Ubisoft'],
  ['Sora', 'Kingdom Hearts', 'Square Enix'], ['2B', 'NieR: Automata', 'PlatinumGames'],
  ['Malenia', 'Elden Ring', 'FromSoftware'], ['Zagreus', 'Hades', 'Supergiant Games'],
  ['Steve', 'Minecraft', 'Mojang'], ['Creeper', 'Minecraft', 'Mojang'],
  ['Tracer', 'Overwatch', 'Blizzard'], ['Arthas Menethil', 'Warcraft', 'Blizzard'],
  ['Jinx', 'League of Legends', 'Riot Games'],
];

// Gaming terms & genres (40 × 2 = 80)
const TERMS: [term: string, en: string, ro: string][] = [
  ['FPS', 'Frames per second or First-Person Shooter', 'Cadre pe secundă sau First-Person Shooter'],
  ['RPG', 'Role-Playing Game focused on character growth', 'Joc de rol cu evoluția personajului'],
  ['MMORPG', 'Massively Multiplayer Online RPG', 'RPG online masiv multiplayer'],
  ['MOBA', 'Multiplayer Online Battle Arena (e.g. LoL, Dota)', 'Arenă de luptă online multiplayer'],
  ['RTS', 'Real-Time Strategy managing bases and armies', 'Strategie în timp real'],
  ['RNG', 'Random Number Generation controlling luck/loot', 'Generator de numere aleatoare'],
  ['NPC', 'Non-Player Character controlled by the game', 'Personaj controlat de joc'],
  ['DLC', 'Downloadable Content added post-launch', 'Conținut descărcabil lansat ulterior'],
  ['HUD', 'Heads-Up Display showing health, map, or ammo', 'Interfața afișată pe ecran în timpul jocului'],
  ['Ping', 'Network latency measured in milliseconds', 'Latența rețelei măsurată în milisecunde'],
  ['Hitbox', 'Invisible collision volume detecting hits', 'Volum invizibil care detectează loviturile'],
  ['Buff', 'Temporary or permanent stat increase', 'Îmbunătățire temporară sau permanentă'],
  ['Nerf', 'Balance patch reducing an item or hero’s power', 'Slăbirea unui erou sau obiect într-un patch'],
  ['Meta', 'Most Effective Tactics Available in competitive play', 'Cele mai eficiente tactici ale momentului'],
  ['Speedrun', 'Beating a game as fast as possible', 'Terminarea unui joc cât mai rapid posibil'],
  ['Permadeath', 'Permanent character loss upon dying', 'Pierderea definitivă a personajului la moarte'],
  ['Roguelike', 'Procedural runs resetting progress on death', 'Run-uri procedurale resetate la moarte'],
  ['Metroidvania', 'Interconnected map unlocked via new abilities', 'Hartă conectată deblocată cu abilități noi'],
  ['Co-op', 'Cooperative multiplayer working toward shared goals', 'Mod multiplayer cooperativ'],
  ['PvP', 'Player versus Player competitive combat', 'Mod competitiv jucător contra jucător'],
  ['PvE', 'Player versus Environment against AI foes', 'Mod jucător contra inamici AI'],
  ['Respawn', 'Reappearing in the game world after defeat', 'Reapariția în joc după eliminare'],
  ['Camping', 'Holding one spot to ambush passing opponents', 'Așteptarea adversarilor într-un singur punct'],
  ['Grinding', 'Repeating actions to earn XP or currency', 'Repetarea acțiunilor pentru XP sau monede'],
  ['Easter egg', 'Hidden joke, reference, or secret by developers', 'Secret sau referință ascunsă de dezvoltatori'],
  ['GotY', 'Game of the Year industry honor', 'Titlul anual Jocul Anului'],
  ['LAN party', 'Local Area Network gathering for multiplayer play', 'Întâlnire locală de gaming în rețea'],
  ['Cross-play', 'Multiplayer across PC and different consoles', 'Multiplayer între PC și console diferite'],
  ['Ray tracing', 'Realistic lighting simulating light rays', 'Iluminare realistă prin trasarea razelor'],
  ['Frame rate', 'Smoothness of rendered frames each second', 'Fluidețea cadrelor afișate pe secundă'],
  ['V-Sync', 'Syncs frame output to monitor refresh rate', 'Sincronizează cadrele cu rata monitorului'],
  ['AoE', 'Area of Effect hitting targets inside a zone', 'Efect pe zonă care lovește mai multe ținte'],
  ['DPS', 'Damage Per Second sustained output metric', 'Daune pe secundă (Damage Per Second)'],
  ['Tank', 'High-durability role absorbing enemy damage', 'Rol rezistent care absoarbe daunele'],
  ['Aggro', 'Enemy targeting priority drawn by players', 'Atenția și țintirea inamicilor AI'],
  ['Smurf', 'Skilled player using a low-ranked alternate account', 'Jucător avansat pe un cont secundar slab'],
  ['Sandbox', 'Open-ended gameplay encouraging creativity', 'Joc deschis centrat pe libertate și creativitate'],
  ['Checkpoint', 'Automatic save spot preventing full restart', 'Punct de salvare intermediar'],
  ['Boss fight', 'Climax battle against a major enemy', 'Bătălie culminantă cu un inamic major'],
  ['Side quest', 'Optional mission outside the main story', 'Misiune opțională în afara poveștii principale'],
];

function buildGaming(lang: AppLanguage): TriviaQuestion[] {
  const CAT = 'Gaming';
  const out: TriviaQuestion[] = [];
  const devs = Array.from(new Set(GAMES.map((g) => g[2])));
  const genres = Array.from(new Set(GAMES.map((g) => (lang === 'ro' ? g[5] : g[4]))));
  const plats = Array.from(new Set(GAMES.map((g) => g[6])));
  const titles = GAMES.map((g) => g[1]);

  for (const [id, title, dev, year, gEn, gRo, plat, diff] of GAMES) {
    const genre = lang === 'ro' ? gRo : gEn;
    out.push(makeQuestion({
      id: `mb-gam-${id}-dv-${lang}`, category: CAT, difficulty: diff, language: lang,
      text: lang === 'ro' ? `Ce studio a dezvoltat jocul „${title}” (${year})?` : `Which studio developed "${title}" (${year})?`,
      correct: dev, distractors: pickDistractors(dev, devs, `gam-dv-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${title}” (${genre}, ${year}) a fost dezvoltat de ${dev}.` : `"${title}" (${genre}, ${year}) was developed by ${dev}.`,
    }));
    const yo = pickYearOptions(year, `gam-yr-${id}-${lang}`, lang);
    out.push(makeQuestion({
      id: `mb-gam-${id}-yr-${lang}`, category: CAT, difficulty: diff === 'easy' ? 'medium' : 'hard', language: lang,
      text: lang === 'ro' ? `În ce an a fost lansat inițial jocul „${title}”?` : `In what year was "${title}" originally released?`,
      correct: yo.correct, distractors: yo.distractors,
      explanation: lang === 'ro' ? `„${title}” (${dev}) a fost lansat în ${year}.` : `"${title}" (${dev}) launched in ${year}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gam-${id}-gn-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Ce gen descrie cel mai bine jocul „${title}”?` : `Which genre best describes "${title}"?`,
      correct: genre, distractors: pickDistractors(genre, genres, `gam-gn-${id}-${lang}`),
      explanation: lang === 'ro' ? `„${title}” este încadrat în genul ${genre}.` : `"${title}" belongs to the ${genre} genre.`,
    }));
    out.push(makeQuestion({
      id: `mb-gam-${id}-pl-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Pe ce platformă a debutat inițial „${title}”?` : `Which platform(s) originally launched "${title}"?`,
      correct: plat, distractors: pickDistractors(plat, plats, `gam-pl-${id}-${lang}`),
      explanation: lang === 'ro' ? `Lansarea inițială a jocului „${title}” a avut loc pe ${plat}.` : `"${title}" originally launched on ${plat}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gam-${id}-rv-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `Ce joc din ${year} a fost realizat de ${dev}?` : `Which ${year} game was developed by ${dev}?`,
      correct: title, distractors: pickDistractors(title, titles, `gam-rv-${id}-${lang}`),
      explanation: lang === 'ro' ? `${dev} a lansat „${title}” în ${year}.` : `${dev} released "${title}" in ${year}.`,
    }));
  }

  // Consoles (30 × 3 = 90)
  const makers = Array.from(new Set(CONSOLES.map((c) => c[1])));
  const cNames = CONSOLES.map((c) => c[0]);
  for (const [name, maker, yr] of CONSOLES) {
    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '');
    out.push(makeQuestion({
      id: `mb-gam-cn-${key}-m-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Ce companie a produs consola ${name}?` : `Which company manufactured the ${name} console?`,
      correct: maker, distractors: pickDistractors(maker, makers, `gam-cn-m-${key}-${lang}`),
      explanation: lang === 'ro' ? `${name} a fost lansată de ${maker} în ${yr}.` : `The ${name} was released by ${maker} in ${yr}.`,
    }));
    const yo = pickYearOptions(yr, `gam-cn-y-${key}-${lang}`, lang);
    out.push(makeQuestion({
      id: `mb-gam-cn-${key}-y-${lang}`, category: CAT, difficulty: 'hard', language: lang,
      text: lang === 'ro' ? `În ce an s-a lansat consola ${name} (${maker})?` : `In what year was the ${name} (${maker}) released?`,
      correct: yo.correct, distractors: yo.distractors,
      explanation: lang === 'ro' ? `${name} a debutat pe piață în ${yr}.` : `The ${name} launched in ${yr}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gam-cn-${key}-r-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce sistem de gaming a fost lansat de ${maker} în ${yr}?` : `Which gaming system did ${maker} launch in ${yr}?`,
      correct: name, distractors: pickDistractors(name, cNames, `gam-cn-r-${key}-${lang}`),
      explanation: lang === 'ro' ? `În ${yr}, ${maker} a lansat ${name}.` : `${maker} launched the ${name} in ${yr}.`,
    }));
  }

  // Characters (45 × 2 = 90)
  const seriesPool = Array.from(new Set(GAME_CHARS.map((c) => c[1])));
  const chPool = GAME_CHARS.map((c) => c[0]);
  for (const [ch, ser, maker] of GAME_CHARS) {
    const key = ch.toLowerCase().replace(/[^a-z0-9]+/g, '');
    out.push(makeQuestion({
      id: `mb-gam-ch-${key}-s-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Din ce franciză video face parte personajul ${ch}?` : `Which video game franchise features ${ch}?`,
      correct: ser, distractors: pickDistractors(ser, seriesPool, `gam-ch-s-${key}-${lang}`),
      explanation: lang === 'ro' ? `${ch} este asociat cu seria ${ser} (${maker}).` : `${ch} appears in ${ser} (${maker}).`,
    }));
    out.push(makeQuestion({
      id: `mb-gam-ch-${key}-c-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce personaj este emblemă a seriei ${ser}?` : `Which iconic character belongs to the ${ser} series?`,
      correct: ch, distractors: pickDistractors(ch, chPool, `gam-ch-c-${key}-${lang}`),
      explanation: lang === 'ro' ? `${ch} reprezintă franciza ${ser}.` : `${ch} is iconic to ${ser}.`,
    }));
  }

  // Terms (40 × 2 = 80)
  const tNames = TERMS.map((t) => t[0]);
  const tDefs = TERMS.map((t) => (lang === 'ro' ? t[2] : t[1]));
  for (const [term, dEn, dRo] of TERMS) {
    const def = lang === 'ro' ? dRo : dEn;
    const key = term.toLowerCase().replace(/[^a-z0-9]+/g, '');
    out.push(makeQuestion({
      id: `mb-gam-tm-${key}-d-${lang}`, category: CAT, difficulty: 'easy', language: lang,
      text: lang === 'ro' ? `Ce înseamnă termenul de gaming „${term}”?` : `What does the gaming term "${term}" mean?`,
      correct: def, distractors: pickDistractors(def, tDefs, `gam-tm-d-${key}-${lang}`),
      explanation: lang === 'ro' ? `${term}: ${def}.` : `${term}: ${def}.`,
    }));
    out.push(makeQuestion({
      id: `mb-gam-tm-${key}-t-${lang}`, category: CAT, difficulty: 'medium', language: lang,
      text: lang === 'ro' ? `Ce termen de gaming corespunde definiției: ${def}?` : `Which gaming term describes: ${def}?`,
      correct: term, distractors: pickDistractors(term, tNames, `gam-tm-t-${key}-${lang}`),
      explanation: lang === 'ro' ? `Termenul corect este „${term}”.` : `The correct term is "${term}".`,
    }));
  }

  return out;
}

export const GAMING_MEGA_EN = buildGaming('en');
export const GAMING_MEGA_RO = buildGaming('ro');
