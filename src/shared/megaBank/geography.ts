import type { AppLanguage, DifficultyLevel, TriviaQuestion } from '../types';
import { makeQuestion, pickDistractors } from './engine';

type CountryRow = [
  id: string,
  en: string,
  ro: string,
  capEn: string,
  capRo: string,
  cont: 'EU' | 'AS' | 'AF' | 'NA' | 'SA' | 'OC',
  subEn: string,
  subRo: string,
  currEn: string,
  currRo: string,
  code: string,
  diff: DifficultyLevel
];

const CONT_EN: Record<CountryRow[5], string> = {
  EU: 'Europe',
  AS: 'Asia',
  AF: 'Africa',
  NA: 'North America',
  SA: 'South America',
  OC: 'Oceania',
};
const CONT_RO: Record<CountryRow[5], string> = {
  EU: 'Europa',
  AS: 'Asia',
  AF: 'Africa',
  NA: 'America de Nord',
  SA: 'America de Sud',
  OC: 'Oceania',
};
const ALL_CONT_EN = ['Europe', 'Asia', 'Africa', 'North America', 'South America', 'Oceania'];
const ALL_CONT_RO = ['Europa', 'Asia', 'Africa', 'America de Nord', 'America de Sud', 'Oceania'];

// Curated UN member states & key recognized nations (193 entries)
const COUNTRIES: CountryRow[] = [
  // Europe (44)
  ['al', 'Albania', 'Albania', 'Tirana', 'Tirana', 'EU', 'Balkans', 'Balcani', 'Albanian lek', 'Lek albanez', 'AL', 'medium'],
  ['ad', 'Andorra', 'Andorra', 'Andorra la Vella', 'Andorra la Vella', 'EU', 'Western Europe', 'Europa de Vest', 'Euro', 'Euro', 'AD', 'hard'],
  ['at', 'Austria', 'Austria', 'Vienna', 'Viena', 'EU', 'Central Europe', 'Europa Centrală', 'Euro', 'Euro', 'AT', 'easy'],
  ['by', 'Belarus', 'Belarus', 'Minsk', 'Minsk', 'EU', 'Eastern Europe', 'Europa de Est', 'Belarusian ruble', 'Rublă belarusă', 'BY', 'medium'],
  ['be', 'Belgium', 'Belgia', 'Brussels', 'Bruxelles', 'EU', 'Western Europe', 'Europa de Vest', 'Euro', 'Euro', 'BE', 'easy'],
  ['ba', 'Bosnia and Herzegovina', 'Bosnia și Herțegovina', 'Sarajevo', 'Sarajevo', 'EU', 'Balkans', 'Balcani', 'Convertible mark', 'Marcă convertibilă', 'BA', 'hard'],
  ['bg', 'Bulgaria', 'Bulgaria', 'Sofia', 'Sofia', 'EU', 'Balkans', 'Balcani', 'Bulgarian lev', 'Leva bulgărească', 'BG', 'easy'],
  ['hr', 'Croatia', 'Croația', 'Zagreb', 'Zagreb', 'EU', 'Balkans', 'Balcani', 'Euro', 'Euro', 'HR', 'easy'],
  ['cy', 'Cyprus', 'Cipru', 'Nicosia', 'Nicosia', 'EU', 'Mediterranean', 'Mediterană', 'Euro', 'Euro', 'CY', 'medium'],
  ['cz', 'Czechia', 'Cehia', 'Prague', 'Praga', 'EU', 'Central Europe', 'Europa Centrală', 'Czech koruna', 'Coroană cehă', 'CZ', 'easy'],
  ['dk', 'Denmark', 'Danemarca', 'Copenhagen', 'Copenhaga', 'EU', 'Northern Europe', 'Europa de Nord', 'Danish krone', 'Coroană daneză', 'DK', 'easy'],
  ['ee', 'Estonia', 'Estonia', 'Tallinn', 'Tallinn', 'EU', 'Baltic States', 'Statele Baltice', 'Euro', 'Euro', 'EE', 'medium'],
  ['fi', 'Finland', 'Finlanda', 'Helsinki', 'Helsinki', 'EU', 'Northern Europe', 'Europa de Nord', 'Euro', 'Euro', 'FI', 'easy'],
  ['fr', 'France', 'Franța', 'Paris', 'Paris', 'EU', 'Western Europe', 'Europa de Vest', 'Euro', 'Euro', 'FR', 'easy'],
  ['de', 'Germany', 'Germania', 'Berlin', 'Berlin', 'EU', 'Central Europe', 'Europa Centrală', 'Euro', 'Euro', 'DE', 'easy'],
  ['gr', 'Greece', 'Grecia', 'Athens', 'Atena', 'EU', 'Balkans', 'Balcani', 'Euro', 'Euro', 'GR', 'easy'],
  ['hu', 'Hungary', 'Ungaria', 'Budapest', 'Budapesta', 'EU', 'Central Europe', 'Europa Centrală', 'Hungarian forint', 'Forint maghiar', 'HU', 'easy'],
  ['is', 'Iceland', 'Islanda', 'Reykjavik', 'Reykjavik', 'EU', 'Northern Europe', 'Europa de Nord', 'Icelandic króna', 'Coroană islandeză', 'IS', 'medium'],
  ['ie', 'Ireland', 'Irlanda', 'Dublin', 'Dublin', 'EU', 'Western Europe', 'Europa de Vest', 'Euro', 'Euro', 'IE', 'easy'],
  ['it', 'Italy', 'Italia', 'Rome', 'Roma', 'EU', 'Southern Europe', 'Europa de Sud', 'Euro', 'Euro', 'IT', 'easy'],
  ['lv', 'Latvia', 'Letonia', 'Riga', 'Riga', 'EU', 'Baltic States', 'Statele Baltice', 'Euro', 'Euro', 'LV', 'medium'],
  ['li', 'Liechtenstein', 'Liechtenstein', 'Vaduz', 'Vaduz', 'EU', 'Central Europe', 'Europa Centrală', 'Swiss franc', 'Franc elvețian', 'LI', 'hard'],
  ['lt', 'Lithuania', 'Lituania', 'Vilnius', 'Vilnius', 'EU', 'Baltic States', 'Statele Baltice', 'Euro', 'Euro', 'LT', 'medium'],
  ['lu', 'Luxembourg', 'Luxemburg', 'Luxembourg City', 'Luxemburg', 'EU', 'Western Europe', 'Europa de Vest', 'Euro', 'Euro', 'LU', 'medium'],
  ['mt', 'Malta', 'Malta', 'Valletta', 'Valletta', 'EU', 'Mediterranean', 'Mediterană', 'Euro', 'Euro', 'MT', 'hard'],
  ['md', 'Moldova', 'Republica Moldova', 'Chișinău', 'Chișinău', 'EU', 'Eastern Europe', 'Europa de Est', 'Moldovan leu', 'Leu moldovenesc', 'MD', 'easy'],
  ['mc', 'Monaco', 'Monaco', 'Monaco', 'Monaco', 'EU', 'Western Europe', 'Europa de Vest', 'Euro', 'Euro', 'MC', 'medium'],
  ['me', 'Montenegro', 'Muntenegru', 'Podgorica', 'Podgorica', 'EU', 'Balkans', 'Balcani', 'Euro', 'Euro', 'ME', 'hard'],
  ['nl', 'Netherlands', 'Țările de Jos', 'Amsterdam', 'Amsterdam', 'EU', 'Western Europe', 'Europa de Vest', 'Euro', 'Euro', 'NL', 'easy'],
  ['mk', 'North Macedonia', 'Macedonia de Nord', 'Skopje', 'Skopje', 'EU', 'Balkans', 'Balcani', 'Macedonian denar', 'Denar macedonean', 'MK', 'hard'],
  ['no', 'Norway', 'Norvegia', 'Oslo', 'Oslo', 'EU', 'Northern Europe', 'Europa de Nord', 'Norwegian krone', 'Coroană norvegiană', 'NO', 'easy'],
  ['pl', 'Poland', 'Polonia', 'Warsaw', 'Varșovia', 'EU', 'Central Europe', 'Europa Centrală', 'Polish złoty', 'Zlot polonez', 'PL', 'easy'],
  ['pt', 'Portugal', 'Portugalia', 'Lisbon', 'Lisabona', 'EU', 'Southern Europe', 'Europa de Sud', 'Euro', 'Euro', 'PT', 'easy'],
  ['ro', 'Romania', 'România', 'Bucharest', 'București', 'EU', 'Eastern Europe', 'Europa de Est', 'Romanian leu', 'Leu românesc', 'RO', 'easy'],
  ['ru', 'Russia', 'Rusia', 'Moscow', 'Moscova', 'EU', 'Eastern Europe', 'Europa de Est', 'Russian ruble', 'Rublă rusească', 'RU', 'easy'],
  ['sm', 'San Marino', 'San Marino', 'San Marino', 'San Marino', 'EU', 'Southern Europe', 'Europa de Sud', 'Euro', 'Euro', 'SM', 'expert'],
  ['rs', 'Serbia', 'Serbia', 'Belgrade', 'Belgrad', 'EU', 'Balkans', 'Balcani', 'Serbian dinar', 'Dinar sârbesc', 'RS', 'easy'],
  ['sk', 'Slovakia', 'Slovacia', 'Bratislava', 'Bratislava', 'EU', 'Central Europe', 'Europa Centrală', 'Euro', 'Euro', 'SK', 'medium'],
  ['si', 'Slovenia', 'Slovenia', 'Ljubljana', 'Ljubljana', 'EU', 'Balkans', 'Balcani', 'Euro', 'Euro', 'SI', 'medium'],
  ['es', 'Spain', 'Spania', 'Madrid', 'Madrid', 'EU', 'Southern Europe', 'Europa de Sud', 'Euro', 'Euro', 'ES', 'easy'],
  ['se', 'Sweden', 'Suedia', 'Stockholm', 'Stockholm', 'EU', 'Northern Europe', 'Europa de Nord', 'Swedish krona', 'Coroană suedeză', 'SE', 'easy'],
  ['ch', 'Switzerland', 'Elveția', 'Bern', 'Berna', 'EU', 'Central Europe', 'Europa Centrală', 'Swiss franc', 'Franc elvețian', 'CH', 'easy'],
  ['ua', 'Ukraine', 'Ucraina', 'Kyiv', 'Kiev', 'EU', 'Eastern Europe', 'Europa de Est', 'Ukrainian hryvnia', 'Grivnă ucraineană', 'UA', 'easy'],
  ['gb', 'United Kingdom', 'Regatul Unit', 'London', 'Londra', 'EU', 'Western Europe', 'Europa de Vest', 'Pound sterling', 'Liră sterlină', 'GB', 'easy'],
  ['va', 'Vatican City', 'Vatican', 'Vatican City', 'Vatican', 'EU', 'Southern Europe', 'Europa de Sud', 'Euro', 'Euro', 'VA', 'medium'],

  // Asia (48)
  ['af', 'Afghanistan', 'Afganistan', 'Kabul', 'Kabul', 'AS', 'South Asia', 'Asia de Sud', 'Afghan afghani', 'Afgani', 'AF', 'medium'],
  ['am', 'Armenia', 'Armenia', 'Yerevan', 'Erevan', 'AS', 'Caucasus', 'Caucaz', 'Armenian dram', 'Dram armean', 'AM', 'hard'],
  ['az', 'Azerbaijan', 'Azerbaidjan', 'Baku', 'Baku', 'AS', 'Caucasus', 'Caucaz', 'Azerbaijani manat', 'Manat azer', 'AZ', 'hard'],
  ['bh', 'Bahrain', 'Bahrain', 'Manama', 'Manama', 'AS', 'Middle East', 'Orientul Mijlociu', 'Bahraini dinar', 'Dinar din Bahrain', 'BH', 'expert'],
  ['bd', 'Bangladesh', 'Bangladesh', 'Dhaka', 'Dacca', 'AS', 'South Asia', 'Asia de Sud', 'Bangladeshi taka', 'Taka', 'BD', 'medium'],
  ['bt', 'Bhutan', 'Bhutan', 'Thimphu', 'Thimphu', 'AS', 'South Asia', 'Asia de Sud', 'Bhutanese ngultrum', 'Ngultrum', 'BT', 'expert'],
  ['bn', 'Brunei', 'Brunei', 'Bandar Seri Begawan', 'Bandar Seri Begawan', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'Brunei dollar', 'Dolar din Brunei', 'BN', 'expert'],
  ['kh', 'Cambodia', 'Cambodgia', 'Phnom Penh', 'Phnom Penh', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'Cambodian riel', 'Riel cambodgian', 'KH', 'hard'],
  ['cn', 'China', 'China', 'Beijing', 'Beijing', 'AS', 'East Asia', 'Asia de Est', 'Chinese yuan', 'Yuan chinezesc', 'CN', 'easy'],
  ['ge', 'Georgia', 'Georgia', 'Tbilisi', 'Tbilisi', 'AS', 'Caucasus', 'Caucaz', 'Georgian lari', 'Lari georgian', 'GE', 'medium'],
  ['in', 'India', 'India', 'New Delhi', 'New Delhi', 'AS', 'South Asia', 'Asia de Sud', 'Indian rupee', 'Rupie indiană', 'IN', 'easy'],
  ['id', 'Indonesia', 'Indonezia', 'Jakarta', 'Jakarta', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'Indonesian rupiah', 'Rupie indoneziană', 'ID', 'medium'],
  ['ir', 'Iran', 'Iran', 'Tehran', 'Teheran', 'AS', 'Middle East', 'Orientul Mijlociu', 'Iranian rial', 'Rial iranian', 'IR', 'medium'],
  ['iq', 'Iraq', 'Irak', 'Baghdad', 'Bagdad', 'AS', 'Middle East', 'Orientul Mijlociu', 'Iraqi dinar', 'Dinar irakian', 'IQ', 'medium'],
  ['il', 'Israel', 'Israel', 'Jerusalem', 'Ierusalim', 'AS', 'Middle East', 'Orientul Mijlociu', 'Israeli shekel', 'Șekel israelian', 'IL', 'medium'],
  ['jp', 'Japan', 'Japonia', 'Tokyo', 'Tokyo', 'AS', 'East Asia', 'Asia de Est', 'Japanese yen', 'Yen japonez', 'JP', 'easy'],
  ['jo', 'Jordan', 'Iordania', 'Amman', 'Amman', 'AS', 'Middle East', 'Orientul Mijlociu', 'Jordanian dinar', 'Dinar iordanian', 'JO', 'hard'],
  ['kz', 'Kazakhstan', 'Kazahstan', 'Astana', 'Astana', 'AS', 'Central Asia', 'Asia Centrală', 'Kazakhstani tenge', 'Tenge kazah', 'KZ', 'hard'],
  ['kw', 'Kuwait', 'Kuweit', 'Kuwait City', 'Kuweit', 'AS', 'Middle East', 'Orientul Mijlociu', 'Kuwaiti dinar', 'Dinar kuweitian', 'KW', 'hard'],
  ['kg', 'Kyrgyzstan', 'Kârgâzstan', 'Bishkek', 'Bișkek', 'AS', 'Central Asia', 'Asia Centrală', 'Kyrgyz som', 'Som kârgâz', 'KG', 'expert'],
  ['la', 'Laos', 'Laos', 'Vientiane', 'Vientiane', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'Lao kip', 'Kip laoțian', 'LA', 'expert'],
  ['lb', 'Lebanon', 'Liban', 'Beirut', 'Beirut', 'AS', 'Middle East', 'Orientul Mijlociu', 'Lebanese pound', 'Liră libaneză', 'LB', 'medium'],
  ['my', 'Malaysia', 'Malaezia', 'Kuala Lumpur', 'Kuala Lumpur', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'Malaysian ringgit', 'Ringgit malaezian', 'MY', 'medium'],
  ['mv', 'Maldives', 'Maldive', 'Malé', 'Malé', 'AS', 'South Asia', 'Asia de Sud', 'Maldivian rufiyaa', 'Rufiyaa', 'MV', 'hard'],
  ['mn', 'Mongolia', 'Mongolia', 'Ulaanbaatar', 'Ulaanbaatar', 'AS', 'East Asia', 'Asia de Est', 'Mongolian tögrög', 'Tugrik mongol', 'MN', 'hard'],
  ['mm', 'Myanmar', 'Myanmar', 'Naypyidaw', 'Naypyidaw', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'Burmese kyat', 'Kyat birman', 'MM', 'expert'],
  ['np', 'Nepal', 'Nepal', 'Kathmandu', 'Kathmandu', 'AS', 'South Asia', 'Asia de Sud', 'Nepalese rupee', 'Rupie nepaleză', 'NP', 'medium'],
  ['kp', 'North Korea', 'Coreea de Nord', 'Pyongyang', 'Phenian', 'AS', 'East Asia', 'Asia de Est', 'North Korean won', 'Won nord-coreean', 'KP', 'medium'],
  ['om', 'Oman', 'Oman', 'Muscat', 'Muscat', 'AS', 'Middle East', 'Orientul Mijlociu', 'Omani rial', 'Rial omanez', 'OM', 'hard'],
  ['pk', 'Pakistan', 'Pakistan', 'Islamabad', 'Islamabad', 'AS', 'South Asia', 'Asia de Sud', 'Pakistani rupee', 'Rupie pakistaneză', 'PK', 'medium'],
  ['ph', 'Philippines', 'Filipine', 'Manila', 'Manila', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'Philippine peso', 'Peso filipinez', 'PH', 'medium'],
  ['qa', 'Qatar', 'Qatar', 'Doha', 'Doha', 'AS', 'Middle East', 'Orientul Mijlociu', 'Qatari riyal', 'Riyal qatarez', 'QA', 'medium'],
  ['sa', 'Saudi Arabia', 'Arabia Saudită', 'Riyadh', 'Riad', 'AS', 'Middle East', 'Orientul Mijlociu', 'Saudi riyal', 'Riyal saudit', 'SA', 'medium'],
  ['sg', 'Singapore', 'Singapore', 'Singapore', 'Singapore', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'Singapore dollar', 'Dolar singaporez', 'SG', 'easy'],
  ['kr', 'South Korea', 'Coreea de Sud', 'Seoul', 'Seul', 'AS', 'East Asia', 'Asia de Est', 'South Korean won', 'Won sud-coreean', 'KR', 'easy'],
  ['lk', 'Sri Lanka', 'Sri Lanka', 'Sri Jayawardenepura Kotte', 'Sri Jayawardenepura Kotte', 'AS', 'South Asia', 'Asia de Sud', 'Sri Lankan rupee', 'Rupie srilankeză', 'LK', 'expert'],
  ['sy', 'Syria', 'Siria', 'Damascus', 'Damasc', 'AS', 'Middle East', 'Orientul Mijlociu', 'Syrian pound', 'Liră siriană', 'SY', 'medium'],
  ['tw', 'Taiwan', 'Taiwan', 'Taipei', 'Taipei', 'AS', 'East Asia', 'Asia de Est', 'New Taiwan dollar', 'Dolar taiwanez', 'TW', 'medium'],
  ['tj', 'Tajikistan', 'Tadjikistan', 'Dushanbe', 'Dușanbe', 'AS', 'Central Asia', 'Asia Centrală', 'Tajik somoni', 'Somoni tadjik', 'TJ', 'expert'],
  ['th', 'Thailand', 'Thailanda', 'Bangkok', 'Bangkok', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'Thai baht', 'Baht thailandez', 'TH', 'easy'],
  ['tl', 'Timor-Leste', 'Timorul de Est', 'Dili', 'Dili', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'US dollar', 'Dolar american', 'TL', 'expert'],
  ['tr', 'Turkey', 'Turcia', 'Ankara', 'Ankara', 'AS', 'Middle East', 'Orientul Mijlociu', 'Turkish lira', 'Liră turcească', 'TR', 'easy'],
  ['tm', 'Turkmenistan', 'Turkmenistan', 'Ashgabat', 'Așgabat', 'AS', 'Central Asia', 'Asia Centrală', 'Turkmen manat', 'Manat turkmen', 'TM', 'expert'],
  ['ae', 'United Arab Emirates', 'Emiratele Arabe Unite', 'Abu Dhabi', 'Abu Dhabi', 'AS', 'Middle East', 'Orientul Mijlociu', 'UAE dirham', 'Dirham EAU', 'AE', 'easy'],
  ['uz', 'Uzbekistan', 'Uzbekistan', 'Tashkent', 'Tașkent', 'AS', 'Central Asia', 'Asia Centrală', 'Uzbek som', 'Som uzbec', 'UZ', 'hard'],
  ['vn', 'Vietnam', 'Vietnam', 'Hanoi', 'Hanoi', 'AS', 'Southeast Asia', 'Asia de Sud-Est', 'Vietnamese đồng', 'Dong vietnamez', 'VN', 'medium'],
  ['ye', 'Yemen', 'Yemen', 'Sanaa', 'Sanaa', 'AS', 'Middle East', 'Orientul Mijlociu', 'Yemeni rial', 'Rial yemenit', 'YE', 'hard'],

  // Africa (53)
  ['dz', 'Algeria', 'Algeria', 'Algiers', 'Alger', 'AF', 'North Africa', 'Africa de Nord', 'Algerian dinar', 'Dinar algerian', 'DZ', 'medium'],
  ['ao', 'Angola', 'Angola', 'Luanda', 'Luanda', 'AF', 'Southern Africa', 'Africa Australă', 'Angolan kwanza', 'Kwanza angoleză', 'AO', 'hard'],
  ['bj', 'Benin', 'Benin', 'Porto-Novo', 'Porto-Novo', 'AF', 'West Africa', 'Africa de Vest', 'West African CFA franc', 'Franc CFA vest-african', 'BJ', 'expert'],
  ['bw', 'Botswana', 'Botswana', 'Gaborone', 'Gaborone', 'AF', 'Southern Africa', 'Africa Australă', 'Botswana pula', 'Pula din Botswana', 'BW', 'expert'],
  ['bf', 'Burkina Faso', 'Burkina Faso', 'Ouagadougou', 'Ouagadougou', 'AF', 'West Africa', 'Africa de Vest', 'West African CFA franc', 'Franc CFA vest-african', 'BF', 'expert'],
  ['bi', 'Burundi', 'Burundi', 'Gitega', 'Gitega', 'AF', 'East Africa', 'Africa de Est', 'Burundian franc', 'Franc burundez', 'BI', 'expert'],
  ['cv', 'Cabo Verde', 'Capul Verde', 'Praia', 'Praia', 'AF', 'West Africa', 'Africa de Vest', 'Cape Verdean escudo', 'Escudo din Capul Verde', 'CV', 'expert'],
  ['cm', 'Cameroon', 'Camerun', 'Yaoundé', 'Yaoundé', 'AF', 'Central Africa', 'Africa Centrală', 'Central African CFA franc', 'Franc CFA central-african', 'CM', 'hard'],
  ['cf', 'Central African Republic', 'Republica Centrafricană', 'Bangui', 'Bangui', 'AF', 'Central Africa', 'Africa Centrală', 'Central African CFA franc', 'Franc CFA central-african', 'CF', 'expert'],
  ['td', 'Chad', 'Ciad', 'N\'Djamena', 'N\'Djamena', 'AF', 'Central Africa', 'Africa Centrală', 'Central African CFA franc', 'Franc CFA central-african', 'TD', 'hard'],
  ['km', 'Comoros', 'Comore', 'Moroni', 'Moroni', 'AF', 'East Africa', 'Africa de Est', 'Comorian franc', 'Franc comorian', 'KM', 'expert'],
  ['cg', 'Republic of the Congo', 'Republica Congo', 'Brazzaville', 'Brazzaville', 'AF', 'Central Africa', 'Africa Centrală', 'Central African CFA franc', 'Franc CFA central-african', 'CG', 'hard'],
  ['cd', 'DR Congo', 'RD Congo', 'Kinshasa', 'Kinshasa', 'AF', 'Central Africa', 'Africa Centrală', 'Congolese franc', 'Franc congolez', 'CD', 'hard'],
  ['ci', 'Ivory Coast', 'Coasta de Fildeș', 'Yamoussoukro', 'Yamoussoukro', 'AF', 'West Africa', 'Africa de Vest', 'West African CFA franc', 'Franc CFA vest-african', 'CI', 'expert'],
  ['dj', 'Djibouti', 'Djibouti', 'Djibouti', 'Djibouti', 'AF', 'East Africa', 'Africa de Est', 'Djiboutian franc', 'Franc djiboutian', 'DJ', 'hard'],
  ['eg', 'Egypt', 'Egipt', 'Cairo', 'Cairo', 'AF', 'North Africa', 'Africa de Nord', 'Egyptian pound', 'Liră egipteană', 'EG', 'easy'],
  ['gq', 'Equatorial Guinea', 'Guineea Ecuatorială', 'Malabo', 'Malabo', 'AF', 'Central Africa', 'Africa Centrală', 'Central African CFA franc', 'Franc CFA central-african', 'GQ', 'expert'],
  ['er', 'Eritrea', 'Eritreea', 'Asmara', 'Asmara', 'AF', 'East Africa', 'Africa de Est', 'Eritrean nakfa', 'Nakfa eritreeană', 'ER', 'expert'],
  ['sz', 'Eswatini', 'Eswatini', 'Mbabane', 'Mbabane', 'AF', 'Southern Africa', 'Africa Australă', 'Swazi lilangeni', 'Lilangeni', 'SZ', 'expert'],
  ['et', 'Ethiopia', 'Etiopia', 'Addis Ababa', 'Addis Abeba', 'AF', 'East Africa', 'Africa de Est', 'Ethiopian birr', 'Birr etiopian', 'ET', 'medium'],
  ['ga', 'Gabon', 'Gabon', 'Libreville', 'Libreville', 'AF', 'Central Africa', 'Africa Centrală', 'Central African CFA franc', 'Franc CFA central-african', 'GA', 'expert'],
  ['gm', 'Gambia', 'Gambia', 'Banjul', 'Banjul', 'AF', 'West Africa', 'Africa de Vest', 'Gambian dalasi', 'Dalasi gambian', 'GM', 'expert'],
  ['gh', 'Ghana', 'Ghana', 'Accra', 'Accra', 'AF', 'West Africa', 'Africa de Vest', 'Ghanaian cedi', 'Cedi ghanez', 'GH', 'hard'],
  ['gn', 'Guinea', 'Guineea', 'Conakry', 'Conakry', 'AF', 'West Africa', 'Africa de Vest', 'Guinean franc', 'Franc guineean', 'GN', 'expert'],
  ['gw', 'Guinea-Bissau', 'Guineea-Bissau', 'Bissau', 'Bissau', 'AF', 'West Africa', 'Africa de Vest', 'West African CFA franc', 'Franc CFA vest-african', 'GW', 'expert'],
  ['ke', 'Kenya', 'Kenya', 'Nairobi', 'Nairobi', 'AF', 'East Africa', 'Africa de Est', 'Kenyan shilling', 'Șiling kenyan', 'KE', 'easy'],
  ['ls', 'Lesotho', 'Lesotho', 'Maseru', 'Maseru', 'AF', 'Southern Africa', 'Africa Australă', 'Lesotho loti', 'Loti din Lesotho', 'LS', 'expert'],
  ['lr', 'Liberia', 'Liberia', 'Monrovia', 'Monrovia', 'AF', 'West Africa', 'Africa de Vest', 'Liberian dollar', 'Dolar liberian', 'LR', 'expert'],
  ['ly', 'Libya', 'Libia', 'Tripoli', 'Tripoli', 'AF', 'North Africa', 'Africa de Nord', 'Libyan dinar', 'Dinar libian', 'LY', 'medium'],
  ['mg', 'Madagascar', 'Madagascar', 'Antananarivo', 'Antananarivo', 'AF', 'East Africa', 'Africa de Est', 'Malagasy ariary', 'Ariary malgaș', 'MG', 'hard'],
  ['mw', 'Malawi', 'Malawi', 'Lilongwe', 'Lilongwe', 'AF', 'East Africa', 'Africa de Est', 'Malawian kwacha', 'Kwacha din Malawi', 'MW', 'expert'],
  ['ml', 'Mali', 'Mali', 'Bamako', 'Bamako', 'AF', 'West Africa', 'Africa de Vest', 'West African CFA franc', 'Franc CFA vest-african', 'ML', 'hard'],
  ['mr', 'Mauritania', 'Mauritania', 'Nouakchott', 'Nouakchott', 'AF', 'West Africa', 'Africa de Vest', 'Mauritanian ouguiya', 'Ouguiya mauritanian', 'MR', 'expert'],
  ['mu', 'Mauritius', 'Mauritius', 'Port Louis', 'Port Louis', 'AF', 'East Africa', 'Africa de Est', 'Mauritian rupee', 'Rupie mauritiană', 'MU', 'hard'],
  ['ma', 'Morocco', 'Maroc', 'Rabat', 'Rabat', 'AF', 'North Africa', 'Africa de Nord', 'Moroccan dirham', 'Dirham marocan', 'MA', 'medium'],
  ['mz', 'Mozambique', 'Mozambic', 'Maputo', 'Maputo', 'AF', 'Southern Africa', 'Africa Australă', 'Mozambican metical', 'Metical mozambican', 'MZ', 'hard'],
  ['na', 'Namibia', 'Namibia', 'Windhoek', 'Windhoek', 'AF', 'Southern Africa', 'Africa Australă', 'Namibian dollar', 'Dolar namibian', 'NA', 'hard'],
  ['ne', 'Niger', 'Niger', 'Niamey', 'Niamey', 'AF', 'West Africa', 'Africa de Vest', 'West African CFA franc', 'Franc CFA vest-african', 'NE', 'expert'],
  ['ng', 'Nigeria', 'Nigeria', 'Abuja', 'Abuja', 'AF', 'West Africa', 'Africa de Vest', 'Nigerian naira', 'Naira nigeriană', 'NG', 'medium'],
  ['rw', 'Rwanda', 'Rwanda', 'Kigali', 'Kigali', 'AF', 'East Africa', 'Africa de Est', 'Rwandan franc', 'Franc rwandez', 'RW', 'hard'],
  ['st', 'São Tomé and Príncipe', 'São Tomé și Príncipe', 'São Tomé', 'São Tomé', 'AF', 'Central Africa', 'Africa Centrală', 'Dobra', 'Dobra', 'ST', 'expert'],
  ['sn', 'Senegal', 'Senegal', 'Dakar', 'Dakar', 'AF', 'West Africa', 'Africa de Vest', 'West African CFA franc', 'Franc CFA vest-african', 'SN', 'medium'],
  ['sc', 'Seychelles', 'Seychelles', 'Victoria', 'Victoria', 'AF', 'East Africa', 'Africa de Est', 'Seychellois rupee', 'Rupie din Seychelles', 'SC', 'expert'],
  ['sl', 'Sierra Leone', 'Sierra Leone', 'Freetown', 'Freetown', 'AF', 'West Africa', 'Africa de Vest', 'Sierra Leonean leone', 'Leone', 'SL', 'expert'],
  ['so', 'Somalia', 'Somalia', 'Mogadishu', 'Mogadiscio', 'AF', 'East Africa', 'Africa de Est', 'Somali shilling', 'Șiling somalez', 'SO', 'hard'],
  ['za', 'South Africa', 'Africa de Sud', 'Pretoria', 'Pretoria', 'AF', 'Southern Africa', 'Africa Australă', 'South African rand', 'Rand sud-african', 'ZA', 'easy'],
  ['ss', 'South Sudan', 'Sudanul de Sud', 'Juba', 'Juba', 'AF', 'East Africa', 'Africa de Est', 'South Sudanese pound', 'Liră sud-sudaneză', 'SS', 'expert'],
  ['sd', 'Sudan', 'Sudan', 'Khartoum', 'Khartoum', 'AF', 'North Africa', 'Africa de Nord', 'Sudanese pound', 'Liră sudaneză', 'SD', 'hard'],
  ['tz', 'Tanzania', 'Tanzania', 'Dodoma', 'Dodoma', 'AF', 'East Africa', 'Africa de Est', 'Tanzanian shilling', 'Șiling tanzanian', 'TZ', 'hard'],
  ['tg', 'Togo', 'Togo', 'Lomé', 'Lomé', 'AF', 'West Africa', 'Africa de Vest', 'West African CFA franc', 'Franc CFA vest-african', 'TG', 'expert'],
  ['tn', 'Tunisia', 'Tunisia', 'Tunis', 'Tunis', 'AF', 'North Africa', 'Africa de Nord', 'Tunisian dinar', 'Dinar tunisian', 'TN', 'medium'],
  ['ug', 'Uganda', 'Uganda', 'Kampala', 'Kampala', 'AF', 'East Africa', 'Africa de Est', 'Ugandan shilling', 'Șiling ugandez', 'UG', 'hard'],
  ['zm', 'Zambia', 'Zambia', 'Lusaka', 'Lusaka', 'AF', 'Southern Africa', 'Africa Australă', 'Zambian kwacha', 'Kwacha zambiană', 'ZM', 'hard'],
  ['zw', 'Zimbabwe', 'Zimbabwe', 'Harare', 'Harare', 'AF', 'Southern Africa', 'Africa Australă', 'Zimbabwean gold', 'Aur zimbabwian', 'ZW', 'hard'],

  // North America & Caribbean (23)
  ['ag', 'Antigua and Barbuda', 'Antigua și Barbuda', 'Saint John\'s', 'Saint John\'s', 'NA', 'Caribbean', 'Caraibe', 'East Caribbean dollar', 'Dolar est-caraib', 'AG', 'expert'],
  ['bs', 'Bahamas', 'Bahamas', 'Nassau', 'Nassau', 'NA', 'Caribbean', 'Caraibe', 'Bahamian dollar', 'Dolar din Bahamas', 'BS', 'hard'],
  ['bb', 'Barbados', 'Barbados', 'Bridgetown', 'Bridgetown', 'NA', 'Caribbean', 'Caraibe', 'Barbadian dollar', 'Dolar din Barbados', 'BB', 'hard'],
  ['bz', 'Belize', 'Belize', 'Belmopan', 'Belmopan', 'NA', 'Central America', 'America Centrală', 'Belize dollar', 'Dolar din Belize', 'BZ', 'expert'],
  ['ca', 'Canada', 'Canada', 'Ottawa', 'Ottawa', 'NA', 'Northern America', 'America de Nord', 'Canadian dollar', 'Dolar canadian', 'CA', 'easy'],
  ['cr', 'Costa Rica', 'Costa Rica', 'San José', 'San José', 'NA', 'Central America', 'America Centrală', 'Costa Rican colón', 'Colón costarican', 'CR', 'medium'],
  ['cu', 'Cuba', 'Cuba', 'Havana', 'Havana', 'NA', 'Caribbean', 'Caraibe', 'Cuban peso', 'Peso cubanez', 'CU', 'easy'],
  ['dm', 'Dominica', 'Dominica', 'Roseau', 'Roseau', 'NA', 'Caribbean', 'Caraibe', 'East Caribbean dollar', 'Dolar est-caraib', 'DM', 'expert'],
  ['do', 'Dominican Republic', 'Republica Dominicană', 'Santo Domingo', 'Santo Domingo', 'NA', 'Caribbean', 'Caraibe', 'Dominican peso', 'Peso dominican', 'DO', 'medium'],
  ['sv', 'El Salvador', 'El Salvador', 'San Salvador', 'San Salvador', 'NA', 'Central America', 'America Centrală', 'US dollar', 'Dolar american', 'SV', 'medium'],
  ['gd', 'Grenada', 'Grenada', 'St. George\'s', 'St. George\'s', 'NA', 'Caribbean', 'Caraibe', 'East Caribbean dollar', 'Dolar est-caraib', 'GD', 'expert'],
  ['gt', 'Guatemala', 'Guatemala', 'Guatemala City', 'Ciudad de Guatemala', 'NA', 'Central America', 'America Centrală', 'Guatemalan quetzal', 'Quetzal guatemalez', 'GT', 'hard'],
  ['ht', 'Haiti', 'Haiti', 'Port-au-Prince', 'Port-au-Prince', 'NA', 'Caribbean', 'Caraibe', 'Haitian gourde', 'Gourde haitian', 'HT', 'hard'],
  ['hn', 'Honduras', 'Honduras', 'Tegucigalpa', 'Tegucigalpa', 'NA', 'Central America', 'America Centrală', 'Honduran lempira', 'Lempira din Honduras', 'HN', 'hard'],
  ['jm', 'Jamaica', 'Jamaica', 'Kingston', 'Kingston', 'NA', 'Caribbean', 'Caraibe', 'Jamaican dollar', 'Dolar jamaican', 'JM', 'medium'],
  ['mx', 'Mexico', 'Mexic', 'Mexico City', 'Ciudad de México', 'NA', 'Northern America', 'America de Nord', 'Mexican peso', 'Peso mexican', 'MX', 'easy'],
  ['ni', 'Nicaragua', 'Nicaragua', 'Managua', 'Managua', 'NA', 'Central America', 'America Centrală', 'Nicaraguan córdoba', 'Córdoba din Nicaragua', 'NI', 'hard'],
  ['pa', 'Panama', 'Panama', 'Panama City', 'Ciudad de Panamá', 'NA', 'Central America', 'America Centrală', 'Panamanian balboa', 'Balboa panamez', 'PA', 'medium'],
  ['kn', 'Saint Kitts and Nevis', 'Saint Kitts și Nevis', 'Basseterre', 'Basseterre', 'NA', 'Caribbean', 'Caraibe', 'East Caribbean dollar', 'Dolar est-caraib', 'KN', 'expert'],
  ['lc', 'Saint Lucia', 'Sfânta Lucia', 'Castries', 'Castries', 'NA', 'Caribbean', 'Caraibe', 'East Caribbean dollar', 'Dolar est-caraib', 'LC', 'expert'],
  ['vc', 'Saint Vincent and the Grenadines', 'Sfântul Vincențiu și Grenadinele', 'Kingstown', 'Kingstown', 'NA', 'Caribbean', 'Caraibe', 'East Caribbean dollar', 'Dolar est-caraib', 'VC', 'expert'],
  ['tt', 'Trinidad and Tobago', 'Trinidad și Tobago', 'Port of Spain', 'Port of Spain', 'NA', 'Caribbean', 'Caraibe', 'Trinidad and Tobago dollar', 'Dolar din Trinidad și Tobago', 'TT', 'hard'],
  ['us', 'United States', 'Statele Unite ale Americii', 'Washington, D.C.', 'Washington, D.C.', 'NA', 'Northern America', 'America de Nord', 'US dollar', 'Dolar american', 'US', 'easy'],

  // South America (12)
  ['ar', 'Argentina', 'Argentina', 'Buenos Aires', 'Buenos Aires', 'SA', 'Southern Cone', 'Conul Sudic', 'Argentine peso', 'Peso argentinian', 'AR', 'easy'],
  ['bo', 'Bolivia', 'Bolivia', 'Sucre', 'Sucre', 'SA', 'Andean region', 'Regiunea Andină', 'Bolivian boliviano', 'Boliviano', 'BO', 'hard'],
  ['br', 'Brazil', 'Brazilia', 'Brasília', 'Brasília', 'SA', 'Eastern South America', 'America de Sud de Est', 'Brazilian real', 'Real brazilian', 'BR', 'easy'],
  ['cl', 'Chile', 'Chile', 'Santiago', 'Santiago', 'SA', 'Southern Cone', 'Conul Sudic', 'Chilean peso', 'Peso chilian', 'CL', 'easy'],
  ['co', 'Colombia', 'Columbia', 'Bogotá', 'Bogotá', 'SA', 'Andean region', 'Regiunea Andină', 'Colombian peso', 'Peso columbian', 'CO', 'easy'],
  ['ec', 'Ecuador', 'Ecuador', 'Quito', 'Quito', 'SA', 'Andean region', 'Regiunea Andină', 'US dollar', 'Dolar american', 'EC', 'medium'],
  ['gy', 'Guyana', 'Guyana', 'Georgetown', 'Georgetown', 'SA', 'Northern South America', 'America de Sud de Nord', 'Guyanese dollar', 'Dolar guianez', 'GY', 'expert'],
  ['py', 'Paraguay', 'Paraguay', 'Asunción', 'Asunción', 'SA', 'Southern Cone', 'Conul Sudic', 'Paraguayan guaraní', 'Guaraní paraguayan', 'PY', 'hard'],
  ['pe', 'Peru', 'Peru', 'Lima', 'Lima', 'SA', 'Andean region', 'Regiunea Andină', 'Peruvian sol', 'Sol peruvian', 'PE', 'easy'],
  ['sr', 'Suriname', 'Surinam', 'Paramaribo', 'Paramaribo', 'SA', 'Northern South America', 'America de Sud de Nord', 'Surinamese dollar', 'Dolar surinamez', 'SR', 'expert'],
  ['uy', 'Uruguay', 'Uruguay', 'Montevideo', 'Montevideo', 'SA', 'Southern Cone', 'Conul Sudic', 'Uruguayan peso', 'Peso uruguayan', 'UY', 'medium'],
  ['ve', 'Venezuela', 'Venezuela', 'Caracas', 'Caracas', 'SA', 'Northern South America', 'America de Sud de Nord', 'Venezuelan bolívar', 'Bolívar venezuelean', 'VE', 'medium'],

  // Oceania (14)
  ['au', 'Australia', 'Australia', 'Canberra', 'Canberra', 'OC', 'Australasia', 'Australasia', 'Australian dollar', 'Dolar australian', 'AU', 'easy'],
  ['fj', 'Fiji', 'Fiji', 'Suva', 'Suva', 'OC', 'Melanesia', 'Melanezia', 'Fijian dollar', 'Dolar fijian', 'FJ', 'hard'],
  ['ki', 'Kiribati', 'Kiribati', 'South Tarawa', 'Tarawa de Sud', 'OC', 'Micronesia', 'Micronezia', 'Australian dollar', 'Dolar australian', 'KI', 'expert'],
  ['mh', 'Marshall Islands', 'Insulele Marshall', 'Majuro', 'Majuro', 'OC', 'Micronesia', 'Micronezia', 'US dollar', 'Dolar american', 'MH', 'expert'],
  ['fm', 'Micronesia', 'Micronezia', 'Palikir', 'Palikir', 'OC', 'Micronesia', 'Micronezia', 'US dollar', 'Dolar american', 'FM', 'expert'],
  ['nr', 'Nauru', 'Nauru', 'Yaren', 'Yaren', 'OC', 'Micronesia', 'Micronezia', 'Australian dollar', 'Dolar australian', 'NR', 'expert'],
  ['nz', 'New Zealand', 'Noua Zeelandă', 'Wellington', 'Wellington', 'OC', 'Australasia', 'Australasia', 'New Zealand dollar', 'Dolar neozeelandez', 'NZ', 'easy'],
  ['pw', 'Palau', 'Palau', 'Ngerulmud', 'Ngerulmud', 'OC', 'Micronesia', 'Micronezia', 'US dollar', 'Dolar american', 'PW', 'expert'],
  ['pg', 'Papua New Guinea', 'Papua Noua Guinee', 'Port Moresby', 'Port Moresby', 'OC', 'Melanesia', 'Melanezia', 'Papua New Guinean kina', 'Kina', 'PG', 'expert'],
  ['ws', 'Samoa', 'Samoa', 'Apia', 'Apia', 'OC', 'Polynesia', 'Polinezia', 'Samoan tālā', 'Tālā', 'WS', 'expert'],
  ['sb', 'Solomon Islands', 'Insulele Solomon', 'Honiara', 'Honiara', 'OC', 'Melanesia', 'Melanezia', 'Solomon Islands dollar', 'Dolar din Insulele Solomon', 'SB', 'expert'],
  ['to', 'Tonga', 'Tonga', 'Nukuʻalofa', 'Nukuʻalofa', 'OC', 'Polynesia', 'Polinezia', 'Tongan paʻanga', 'Paʻanga', 'TO', 'expert'],
  ['tv', 'Tuvalu', 'Tuvalu', 'Funafuti', 'Funafuti', 'OC', 'Polynesia', 'Polinezia', 'Australian dollar', 'Dolar australian', 'TV', 'expert'],
  ['vu', 'Vanuatu', 'Vanuatu', 'Port Vila', 'Port Vila', 'OC', 'Melanesia', 'Melanezia', 'Vanuatu vatu', 'Vatu din Vanuatu', 'VU', 'expert'],
];

// All 41 Romanian counties (județe) + their administrative seats
const RO_COUNTIES: [id: string, county: string, seat: string, abbr: string][] = [
  ['ab', 'Alba', 'Alba Iulia', 'AB'], ['ar', 'Arad', 'Arad', 'AR'], ['ag', 'Argeș', 'Pitești', 'AG'],
  ['bc', 'Bacău', 'Bacău', 'BC'], ['bh', 'Bihor', 'Oradea', 'BH'], ['bn', 'Bistrița-Năsăud', 'Bistrița', 'BN'],
  ['bt', 'Botoșani', 'Botoșani', 'BT'], ['bv', 'Brașov', 'Brașov', 'BV'], ['br', 'Brăila', 'Brăila', 'BR'],
  ['bz', 'Buzău', 'Buzău', 'BZ'], ['cs', 'Caraș-Severin', 'Reșița', 'CS'], ['cl', 'Călărași', 'Călărași', 'CL'],
  ['cj', 'Cluj', 'Cluj-Napoca', 'CJ'], ['ct', 'Constanța', 'Constanța', 'CT'], ['cv', 'Covasna', 'Sfântu Gheorghe', 'CV'],
  ['db', 'Dâmbovița', 'Târgoviște', 'DB'], ['dj', 'Dolj', 'Craiova', 'DJ'], ['gl', 'Galați', 'Galați', 'GL'],
  ['gr', 'Giurgiu', 'Giurgiu', 'GR'], ['gj', 'Gorj', 'Târgu Jiu', 'GJ'], ['hr', 'Harghita', 'Miercurea Ciuc', 'HR'],
  ['hd', 'Hunedoara', 'Deva', 'HD'], ['il', 'Ialomița', 'Slobozia', 'IL'], ['is', 'Iași', 'Iași', 'IS'],
  ['if', 'Ilfov', 'Buftea', 'IF'], ['mm', 'Maramureș', 'Baia Mare', 'MM'], ['mh', 'Mehedinți', 'Drobeta-Turnu Severin', 'MH'],
  ['ms', 'Mureș', 'Târgu Mureș', 'MS'], ['nt', 'Neamț', 'Piatra Neamț', 'NT'], ['ot', 'Olt', 'Slatina', 'OT'],
  ['ph', 'Prahova', 'Ploiești', 'PH'], ['sm', 'Satu Mare', 'Satu Mare', 'SM'], ['sj', 'Sălaj', 'Zalău', 'SJ'],
  ['sb', 'Sibiu', 'Sibiu', 'SB'], ['sv', 'Suceava', 'Suceava', 'SV'], ['tr', 'Teleorman', 'Alexandria', 'TR'],
  ['tm', 'Timiș', 'Timișoara', 'TM'], ['tl', 'Tulcea', 'Tulcea', 'TL'], ['vs', 'Vaslui', 'Vaslui', 'VS'],
  ['vl', 'Vâlcea', 'Râmnicu Vâlcea', 'VL'], ['vn', 'Vrancea', 'Focșani', 'VN'],
];

function buildGeography(lang: AppLanguage): TriviaQuestion[] {
  const CAT = 'Geography';
  const out: TriviaQuestion[] = [];
  const namesPool = COUNTRIES.map((c) => (lang === 'ro' ? c[2] : c[1]));
  const capsPool = COUNTRIES.map((c) => (lang === 'ro' ? c[4] : c[3]));
  const subsPool = Array.from(new Set(COUNTRIES.map((c) => (lang === 'ro' ? c[7] : c[6]))));
  const currsPool = Array.from(new Set(COUNTRIES.map((c) => (lang === 'ro' ? c[9] : c[8]))));
  const codesPool = COUNTRIES.map((c) => c[10]);

  for (const c of COUNTRIES) {
    const [id, en, ro, capEn, capRo, cont, subEn, subRo, currEn, currRo, code, diff] = c;
    const name = lang === 'ro' ? ro : en;
    const cap = lang === 'ro' ? capRo : capEn;
    const contName = lang === 'ro' ? CONT_RO[cont] : CONT_EN[cont];
    const sub = lang === 'ro' ? subRo : subEn;
    const curr = lang === 'ro' ? currRo : currEn;

    // 1. Capital of country
    if (name !== cap) {
      out.push(
        makeQuestion({
          id: `mb-geo-${id}-cap-${lang}`,
          category: CAT,
          difficulty: diff,
          language: lang,
          text:
            lang === 'ro'
              ? `Care este capitala statului ${name}?`
              : `What is the capital city of ${name}?`,
          correct: cap,
          distractors: pickDistractors(cap, capsPool, `geo-cap-${id}-${lang}`),
          explanation:
            lang === 'ro'
              ? `${cap} este capitala oficială a statului ${name} (${contName}).`
              : `${cap} is the official capital of ${name}, located in ${contName}.`,
        })
      );

      // 2. Country from capital
      out.push(
        makeQuestion({
          id: `mb-geo-${id}-rcap-${lang}`,
          category: CAT,
          difficulty: diff === 'easy' ? 'medium' : diff,
          language: lang,
          text:
            lang === 'ro'
              ? `${cap} este capitala cărei țări?`
              : `${cap} is the capital of which country?`,
          correct: name,
          distractors: pickDistractors(name, namesPool, `geo-rcap-${id}-${lang}`),
          explanation:
            lang === 'ro'
              ? `Orașul ${cap} este capitala statului ${name}.`
              : `${cap} serves as the capital city of ${name}.`,
        })
      );
    }

    // 3. Continent
    out.push(
      makeQuestion({
        id: `mb-geo-${id}-cont-${lang}`,
        category: CAT,
        difficulty: diff === 'expert' ? 'hard' : 'easy',
        language: lang,
        text:
          lang === 'ro'
            ? `Pe ce continent se află ${name}?`
            : `On which continent is ${name} located?`,
        correct: contName,
        distractors: pickDistractors(
          contName,
          lang === 'ro' ? ALL_CONT_RO : ALL_CONT_EN,
          `geo-cont-${id}-${lang}`
        ),
        explanation:
          lang === 'ro'
            ? `${name} face parte din continentul ${contName} (regiunea ${sub}).`
            : `${name} lies in ${contName}, within the ${sub} region.`,
      })
    );

    // 4. Geographic subregion
    out.push(
      makeQuestion({
        id: `mb-geo-${id}-sub-${lang}`,
        category: CAT,
        difficulty: diff === 'easy' ? 'medium' : 'hard',
        language: lang,
        text:
          lang === 'ro'
            ? `În ce regiune geografică este situat statul ${name}?`
            : `Which geographic region contains ${name}?`,
        correct: sub,
        distractors: pickDistractors(sub, subsPool, `geo-sub-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} este încadrat geografic în regiunea ${sub}.`
            : `${name} belongs to the ${sub} geographic region.`,
      })
    );

    // 5. Official currency
    out.push(
      makeQuestion({
        id: `mb-geo-${id}-curr-${lang}`,
        category: CAT,
        difficulty: diff === 'easy' ? 'medium' : 'expert',
        language: lang,
        text:
          lang === 'ro'
            ? `Care este moneda oficială utilizată în ${name}?`
            : `What is the official currency used in ${name}?`,
        correct: curr,
        distractors: pickDistractors(curr, currsPool, `geo-curr-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Moneda oficială a statului ${name} este ${curr}.`
            : `The official currency of ${name} is the ${curr}.`,
      })
    );

    // 6. ISO alpha-2 country code
    out.push(
      makeQuestion({
        id: `mb-geo-${id}-iso-${lang}`,
        category: CAT,
        difficulty: diff === 'easy' ? 'medium' : 'expert',
        language: lang,
        text:
          lang === 'ro'
            ? `Care este codul ISO de două litere pentru ${name}?`
            : `What is the two-letter ISO country code for ${name}?`,
        correct: code,
        distractors: pickDistractors(code, codesPool, `geo-iso-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Codul internațional ISO 3166-1 alpha-2 pentru ${name} este ${code}.`
            : `The ISO 3166-1 alpha-2 country code for ${name} is ${code}.`,
      })
    );
  }

  // Romanian counties for both EN and RO (different county seat & abbreviation angles)
  const seatsPool = RO_COUNTIES.map((x) => x[2]);
  const countyNames = RO_COUNTIES.map((x) => x[1]);
  const abbrPool = RO_COUNTIES.map((x) => x[3]);

  for (const [id, county, seat, abbr] of RO_COUNTIES) {
    if (county !== seat) {
      out.push(
        makeQuestion({
          id: `mb-geo-roct-${id}-seat-${lang}`,
          category: CAT,
          difficulty: 'medium',
          language: lang,
          text:
            lang === 'ro'
              ? `Care este reședința județului ${county} din România?`
              : `What is the county seat of ${county} County in Romania?`,
          correct: seat,
          distractors: pickDistractors(seat, seatsPool, `geo-roct-seat-${id}-${lang}`),
          explanation:
            lang === 'ro'
              ? `Municipiul ${seat} este reședința județului ${county} (${abbr}).`
              : `${seat} is the administrative seat of ${county} County (${abbr}) in Romania.`,
        })
      );

      out.push(
        makeQuestion({
          id: `mb-geo-roct-${id}-rc-${lang}`,
          category: CAT,
          difficulty: 'hard',
          language: lang,
          text:
            lang === 'ro'
              ? `${seat} este reședința cărui județ din România?`
              : `${seat} is the administrative seat of which Romanian county?`,
          correct: county,
          distractors: pickDistractors(county, countyNames, `geo-roct-rc-${id}-${lang}`),
          explanation:
            lang === 'ro'
              ? `${seat} este reședința oficială a județului ${county}.`
              : `${seat} serves as the capital of ${county} County.`,
        })
      );
    }

    out.push(
      makeQuestion({
        id: `mb-geo-roct-${id}-ab-${lang}`,
        category: CAT,
        difficulty: 'hard',
        language: lang,
        text:
          lang === 'ro'
            ? `Ce indicativ auto corespunde județului ${county} din România?`
            : `Which two-letter license-plate code represents ${county} County in Romania?`,
        correct: abbr,
        distractors: pickDistractors(abbr, abbrPool, `geo-roct-ab-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Județul ${county} (reședința ${seat}) folosește indicativul ${abbr}.`
            : `${county} County (seat: ${seat}) uses the code ${abbr}.`,
      })
    );
  }

  return out;
}

export const GEOGRAPHY_MEGA_EN = buildGeography('en');
export const GEOGRAPHY_MEGA_RO = buildGeography('ro');
