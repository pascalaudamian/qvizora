import type { AppLanguage, DifficultyLevel, TriviaQuestion } from '../types';
import { makeQuestion, pickDistractors, pickNumberDistractors } from './engine';

type ElementRow = [
  z: number,
  sym: string,
  en: string,
  ro: string,
  family: 'alkali' | 'alkaline' | 'transition' | 'post' | 'metalloid' | 'nonmetal' | 'halogen' | 'noble' | 'lanthanide' | 'actinide',
  period: number
];

const FAMILY_EN: Record<ElementRow[4], string> = {
  alkali: 'Alkali metal',
  alkaline: 'Alkaline earth metal',
  transition: 'Transition metal',
  post: 'Post-transition metal',
  metalloid: 'Metalloid',
  nonmetal: 'Reactive nonmetal',
  halogen: 'Halogen',
  noble: 'Noble gas',
  lanthanide: 'Lanthanide',
  actinide: 'Actinide',
};
const FAMILY_RO: Record<ElementRow[4], string> = {
  alkali: 'Metal alcalin',
  alkaline: 'Metal alcalino-pământos',
  transition: 'Metal de tranziție',
  post: 'Metal post-tranziție',
  metalloid: 'Metaloid',
  nonmetal: 'Nemetal reactiv',
  halogen: 'Halogen',
  noble: 'Gaz nobil',
  lanthanide: 'Lantanid',
  actinide: 'Actinid',
};
const FAMILIES_EN = Object.values(FAMILY_EN);
const FAMILIES_RO = Object.values(FAMILY_RO);

// All 118 IUPAC chemical elements
const ELEMENTS: ElementRow[] = [
  [1, 'H', 'Hydrogen', 'Hidrogen', 'nonmetal', 1], [2, 'He', 'Helium', 'Heliu', 'noble', 1],
  [3, 'Li', 'Lithium', 'Litiu', 'alkali', 2], [4, 'Be', 'Beryllium', 'Beriliu', 'alkaline', 2],
  [5, 'B', 'Boron', 'Bor', 'metalloid', 2], [6, 'C', 'Carbon', 'Carbon', 'nonmetal', 2],
  [7, 'N', 'Nitrogen', 'Azot', 'nonmetal', 2], [8, 'O', 'Oxygen', 'Oxigen', 'nonmetal', 2],
  [9, 'F', 'Fluorine', 'Fluor', 'halogen', 2], [10, 'Ne', 'Neon', 'Neon', 'noble', 2],
  [11, 'Na', 'Sodium', 'Sodiu', 'alkali', 3], [12, 'Mg', 'Magnesium', 'Magneziu', 'alkaline', 3],
  [13, 'Al', 'Aluminum', 'Aluminiu', 'post', 3], [14, 'Si', 'Silicon', 'Siliciu', 'metalloid', 3],
  [15, 'P', 'Phosphorus', 'Fosfor', 'nonmetal', 3], [16, 'S', 'Sulfur', 'Sulf', 'nonmetal', 3],
  [17, 'Cl', 'Chlorine', 'Clor', 'halogen', 3], [18, 'Ar', 'Argon', 'Argon', 'noble', 3],
  [19, 'K', 'Potassium', 'Potasiu', 'alkali', 4], [20, 'Ca', 'Calcium', 'Calciu', 'alkaline', 4],
  [21, 'Sc', 'Scandium', 'Scandiu', 'transition', 4], [22, 'Ti', 'Titanium', 'Titan', 'transition', 4],
  [23, 'V', 'Vanadium', 'Vanadiu', 'transition', 4], [24, 'Cr', 'Chromium', 'Crom', 'transition', 4],
  [25, 'Mn', 'Manganese', 'Mangan', 'transition', 4], [26, 'Fe', 'Iron', 'Fier', 'transition', 4],
  [27, 'Co', 'Cobalt', 'Cobalt', 'transition', 4], [28, 'Ni', 'Nickel', 'Nichel', 'transition', 4],
  [29, 'Cu', 'Copper', 'Cupru', 'transition', 4], [30, 'Zn', 'Zinc', 'Zinc', 'transition', 4],
  [31, 'Ga', 'Gallium', 'Galiu', 'post', 4], [32, 'Ge', 'Germanium', 'Germaniu', 'metalloid', 4],
  [33, 'As', 'Arsenic', 'Arsen', 'metalloid', 4], [34, 'Se', 'Selenium', 'Seleniu', 'nonmetal', 4],
  [35, 'Br', 'Bromine', 'Brom', 'halogen', 4], [36, 'Kr', 'Krypton', 'Kripton', 'noble', 4],
  [37, 'Rb', 'Rubidium', 'Rubidiu', 'alkali', 5], [38, 'Sr', 'Strontium', 'Stronțiu', 'alkaline', 5],
  [39, 'Y', 'Yttrium', 'Ytriu', 'transition', 5], [40, 'Zr', 'Zirconium', 'Zirconiu', 'transition', 5],
  [41, 'Nb', 'Niobium', 'Niobiu', 'transition', 5], [42, 'Mo', 'Molybdenum', 'Molibden', 'transition', 5],
  [43, 'Tc', 'Technetium', 'Tehnețiu', 'transition', 5], [44, 'Ru', 'Ruthenium', 'Ruteniu', 'transition', 5],
  [45, 'Rh', 'Rhodium', 'Rodiu', 'transition', 5], [46, 'Pd', 'Palladium', 'Paladiu', 'transition', 5],
  [47, 'Ag', 'Silver', 'Argint', 'transition', 5], [48, 'Cd', 'Cadmium', 'Cadmiu', 'transition', 5],
  [49, 'In', 'Indium', 'Indiu', 'post', 5], [50, 'Sn', 'Tin', 'Staniu', 'post', 5],
  [51, 'Sb', 'Antimony', 'Stibiu', 'metalloid', 5], [52, 'Te', 'Tellurium', 'Telur', 'metalloid', 5],
  [53, 'I', 'Iodine', 'Iod', 'halogen', 5], [54, 'Xe', 'Xenon', 'Xenon', 'noble', 5],
  [55, 'Cs', 'Cesium', 'Cesiu', 'alkali', 6], [56, 'Ba', 'Barium', 'Bariu', 'alkaline', 6],
  [57, 'La', 'Lanthanum', 'Lantan', 'lanthanide', 6], [58, 'Ce', 'Cerium', 'Ceriu', 'lanthanide', 6],
  [59, 'Pr', 'Praseodymium', 'Praseodim', 'lanthanide', 6], [60, 'Nd', 'Neodymium', 'Neodim', 'lanthanide', 6],
  [61, 'Pm', 'Promethium', 'Promețiu', 'lanthanide', 6], [62, 'Sm', 'Samarium', 'Samariu', 'lanthanide', 6],
  [63, 'Eu', 'Europium', 'Europiu', 'lanthanide', 6], [64, 'Gd', 'Gadolinium', 'Gadoliniu', 'lanthanide', 6],
  [65, 'Tb', 'Terbium', 'Terbiu', 'lanthanide', 6], [66, 'Dy', 'Dysprosium', 'Disprosiu', 'lanthanide', 6],
  [67, 'Ho', 'Holmium', 'Holmiu', 'lanthanide', 6], [68, 'Er', 'Erbium', 'Erbiu', 'lanthanide', 6],
  [69, 'Tm', 'Thulium', 'Tuliu', 'lanthanide', 6], [70, 'Yb', 'Ytterbium', 'Yterbiu', 'lanthanide', 6],
  [71, 'Lu', 'Lutetium', 'Lutețiu', 'lanthanide', 6], [72, 'Hf', 'Hafnium', 'Hafniu', 'transition', 6],
  [73, 'Ta', 'Tantalum', 'Tantal', 'transition', 6], [74, 'W', 'Tungsten', 'Wolfram', 'transition', 6],
  [75, 'Re', 'Rhenium', 'Reniu', 'transition', 6], [76, 'Os', 'Osmium', 'Osmiu', 'transition', 6],
  [77, 'Ir', 'Iridium', 'Iridiu', 'transition', 6], [78, 'Pt', 'Platinum', 'Platină', 'transition', 6],
  [79, 'Au', 'Gold', 'Aur', 'transition', 6], [80, 'Hg', 'Mercury', 'Mercur', 'transition', 6],
  [81, 'Tl', 'Thallium', 'Taliu', 'post', 6], [82, 'Pb', 'Lead', 'Plumb', 'post', 6],
  [83, 'Bi', 'Bismuth', 'Bismut', 'post', 6], [84, 'Po', 'Polonium', 'Poloniu', 'post', 6],
  [85, 'At', 'Astatine', 'Astatin', 'halogen', 6], [86, 'Rn', 'Radon', 'Radon', 'noble', 6],
  [87, 'Fr', 'Francium', 'Franciu', 'alkali', 7], [88, 'Ra', 'Radium', 'Radiu', 'alkaline', 7],
  [89, 'Ac', 'Actinium', 'Actiniu', 'actinide', 7], [90, 'Th', 'Thorium', 'Toriu', 'actinide', 7],
  [91, 'Pa', 'Protactinium', 'Protactiniu', 'actinide', 7], [92, 'U', 'Uranium', 'Uraniu', 'actinide', 7],
  [93, 'Np', 'Neptunium', 'Neptuniu', 'actinide', 7], [94, 'Pu', 'Plutonium', 'Plutoniu', 'actinide', 7],
  [95, 'Am', 'Americium', 'Americiu', 'actinide', 7], [96, 'Cm', 'Curium', 'Curiu', 'actinide', 7],
  [97, 'Bk', 'Berkelium', 'Berkeliu', 'actinide', 7], [98, 'Cf', 'Californium', 'Californiu', 'actinide', 7],
  [99, 'Es', 'Einsteinium', 'Einsteiniu', 'actinide', 7], [100, 'Fm', 'Fermium', 'Fermiu', 'actinide', 7],
  [101, 'Md', 'Mendelevium', 'Mendeleviu', 'actinide', 7], [102, 'No', 'Nobelium', 'Nobeliu', 'actinide', 7],
  [103, 'Lr', 'Lawrencium', 'Lawrenciu', 'actinide', 7], [104, 'Rf', 'Rutherfordium', 'Rutherfordiu', 'transition', 7],
  [105, 'Db', 'Dubnium', 'Dubniu', 'transition', 7], [106, 'Sg', 'Seaborgium', 'Seaborgiu', 'transition', 7],
  [107, 'Bh', 'Bohrium', 'Bohriu', 'transition', 7], [108, 'Hs', 'Hassium', 'Hasiu', 'transition', 7],
  [109, 'Mt', 'Meitnerium', 'Meitneriu', 'transition', 7], [110, 'Ds', 'Darmstadtium', 'Darmstadtiu', 'transition', 7],
  [111, 'Rg', 'Roentgenium', 'Roentgeniu', 'transition', 7], [112, 'Cn', 'Copernicium', 'Coperniciu', 'transition', 7],
  [113, 'Nh', 'Nihonium', 'Nihoniu', 'post', 7], [114, 'Fl', 'Flerovium', 'Fleroviu', 'post', 7],
  [115, 'Mc', 'Moscovium', 'Moscoviu', 'post', 7], [116, 'Lv', 'Livermorium', 'Livermoriu', 'post', 7],
  [117, 'Ts', 'Tennessine', 'Tennesin', 'halogen', 7], [118, 'Og', 'Oganesson', 'Oganeson', 'noble', 7],
];

// SI Units & Physical Quantities (30 entries)
const SI_UNITS: [id: string, qtyEn: string, qtyRo: string, unit: string, sym: string, fieldEn: string, fieldRo: string][] = [
  ['len', 'Length', 'Lungime', 'Meter', 'm', 'Mechanics', 'Mecanică'],
  ['mass', 'Mass', 'Masă', 'Kilogram', 'kg', 'Mechanics', 'Mecanică'],
  ['time', 'Time', 'Timp', 'Second', 's', 'Mechanics', 'Mecanică'],
  ['curr', 'Electric current', 'Curent electric', 'Ampere', 'A', 'Electromagnetism', 'Electromagnetism'],
  ['temp', 'Thermodynamic temperature', 'Temperatură termodinamică', 'Kelvin', 'K', 'Thermodynamics', 'Termodinamică'],
  ['amt', 'Amount of substance', 'Cantitate de substanță', 'Mole', 'mol', 'Chemistry', 'Chimie'],
  ['lum', 'Luminous intensity', 'Intensitate luminoasă', 'Candela', 'cd', 'Optics', 'Optică'],
  ['force', 'Force', 'Forță', 'Newton', 'N', 'Mechanics', 'Mecanică'],
  ['pres', 'Pressure', 'Presiune', 'Pascal', 'Pa', 'Mechanics', 'Mecanică'],
  ['ener', 'Energy', 'Energie', 'Joule', 'J', 'Physics', 'Fizică'],
  ['pow', 'Power', 'Putere', 'Watt', 'W', 'Physics', 'Fizică'],
  ['freq', 'Frequency', 'Frecvență', 'Hertz', 'Hz', 'Waves', 'Unde'],
  ['chg', 'Electric charge', 'Sarcină electrică', 'Coulomb', 'C', 'Electromagnetism', 'Electromagnetism'],
  ['volt', 'Electric potential', 'Tensiune electrică', 'Volt', 'V', 'Electromagnetism', 'Electromagnetism'],
  ['cap', 'Capacitance', 'Capacitate electrică', 'Farad', 'F', 'Electromagnetism', 'Electromagnetism'],
  ['res', 'Electrical resistance', 'Rezistență electrică', 'Ohm', 'Ω', 'Electromagnetism', 'Electromagnetism'],
  ['cond', 'Electrical conductance', 'Conductanță electrică', 'Siemens', 'S', 'Electromagnetism', 'Electromagnetism'],
  ['flux', 'Magnetic flux', 'Flux magnetic', 'Weber', 'Wb', 'Electromagnetism', 'Electromagnetism'],
  ['bfld', 'Magnetic flux density', 'Inducție magnetică', 'Tesla', 'T', 'Electromagnetism', 'Electromagnetism'],
  ['ind', 'Inductance', 'Inductanță', 'Henry', 'H', 'Electromagnetism', 'Electromagnetism'],
  ['lflux', 'Luminous flux', 'Flux luminos', 'Lumen', 'lm', 'Optics', 'Optică'],
  ['illum', 'Illuminance', 'Iluminare', 'Lux', 'lx', 'Optics', 'Optică'],
  ['rad', 'Radioactivity', 'Radioactivitate', 'Becquerel', 'Bq', 'Nuclear physics', 'Fizică nucleară'],
  ['dose', 'Absorbed radiation dose', 'Doză absorbită de radiație', 'Gray', 'Gy', 'Nuclear physics', 'Fizică nucleară'],
  ['eqd', 'Equivalent radiation dose', 'Doză echivalentă de radiație', 'Sievert', 'Sv', 'Nuclear physics', 'Fizică nucleară'],
  ['cat', 'Catalytic activity', 'Activitate catalitică', 'Katal', 'kat', 'Biochemistry', 'Biochimie'],
  ['ang', 'Plane angle', 'Unghi plan', 'Radian', 'rad', 'Geometry', 'Geometrie'],
  ['sang', 'Solid angle', 'Unghi solid', 'Steradian', 'sr', 'Geometry', 'Geometrie'],
  ['mom', 'Momentum', 'Impuls mecanic', 'kg·m/s', 'p', 'Mechanics', 'Mecanică'],
  ['ent', 'Entropy', 'Entropie', 'J/K', 'S', 'Thermodynamics', 'Termodinamică'],
];

// Curated Astronomy, Biology, Chemistry, Physics & Medicine facts (55 entries × 3–4 angles)
const SCI_FACTS: [id: string, termEn: string, termRo: string, defEn: string, defRo: string, branchEn: string, branchRo: string, diff: DifficultyLevel][] = [
  ['mito', 'Mitochondrion', 'Mitocondria', 'Organelle generating ATP energy for eukaryotic cells', 'Organitul celular care produce energie sub formă de ATP', 'Biology', 'Biologie', 'easy'],
  ['ribo', 'Ribosome', 'Ribozomul', 'Molecular complex that synthesizes proteins from mRNA', 'Complexul molecular care sintetizează proteine pe baza ARNm', 'Biology', 'Biologie', 'medium'],
  ['chloro', 'Chloroplast', 'Cloroplastul', 'Plant organelle where photosynthesis occurs', 'Organitul vegetal în care are loc fotosinteza', 'Biology', 'Biologie', 'easy'],
  ['dna', 'DNA', 'ADN', 'Double-helix molecule carrying genetic instructions', 'Molecula în dublu helix care stochează informația genetică', 'Genetics', 'Genetică', 'easy'],
  ['rna', 'RNA', 'ARN', 'Single-stranded nucleic acid aiding protein synthesis', 'Acid nucleic monocatenar implicat în sinteza proteinelor', 'Genetics', 'Genetică', 'medium'],
  ['xylem', 'Xylem', 'Xilemul', 'Plant vascular tissue transporting water upward from roots', 'Țesutul vegetal care transportă apa și mineralele de la rădăcini', 'Botany', 'Botanică', 'hard'],
  ['phloem', 'Phloem', 'Floemul', 'Plant tissue conducting sugars produced in leaves', 'Țesutul vegetal care distribuie substanțele organice din frunze', 'Botany', 'Botanică', 'hard'],
  ['insulin', 'Insulin', 'Insulina', 'Pancreatic hormone that lowers blood glucose', 'Hormon pancreatic care scade nivelul glucozei din sânge', 'Medicine', 'Medicină', 'medium'],
  ['glucagon', 'Glucagon', 'Glucagonul', 'Pancreatic hormone that raises blood glucose levels', 'Hormon pancreatic care crește nivelul glucozei din sânge', 'Medicine', 'Medicină', 'hard'],
  ['hemog', 'Hemoglobin', 'Hemoglobina', 'Iron-containing protein in red blood cells carrying oxygen', 'Proteina cu fier din globulele roșii care transportă oxigenul', 'Biology', 'Biologie', 'medium'],
  ['melan', 'Melanin', 'Melanina', 'Pigment determining skin, hair, and eye color', 'Pigmentul responsabil pentru culoarea pielii, părului și ochilor', 'Biology', 'Biologie', 'easy'],
  ['dopam', 'Dopamine', 'Dopamina', 'Neurotransmitter linked to motivation and reward signaling', 'Neurotransmițător asociat cu motivația și recompensa', 'Neuroscience', 'Neuroștiințe', 'medium'],
  ['serot', 'Serotonin', 'Serotonina', 'Neurotransmitter regulating mood, sleep, and appetite', 'Neurotransmițător care reglează dispoziția și somnul', 'Neuroscience', 'Neuroștiințe', 'medium'],
  ['adren', 'Adrenaline', 'Adrenalina', 'Hormone triggering the fight-or-flight stress response', 'Hormon care declanșează reacția rapidă de tip luptă sau fugi', 'Physiology', 'Fiziologie', 'easy'],
  ['osmos', 'Osmosis', 'Osmoza', 'Diffusion of water across a semipermeable membrane', 'Difuzia apei printr-o membrană semipermeabilă', 'Biology', 'Biologie', 'medium'],
  ['mitos', 'Mitosis', 'Mitoza', 'Cell division producing two identical diploid cells', 'Diviziunea celulară care produce două celule identice', 'Biology', 'Biologie', 'medium'],
  ['meios', 'Meiosis', 'Meioza', 'Cell division producing four haploid gametes', 'Diviziunea celulară care generează patru gameți haploizi', 'Biology', 'Biologie', 'medium'],
  ['fiss', 'Nuclear fission', 'Fisiune nucleară', 'Splitting a heavy atomic nucleus to release energy', 'Divizarea unui nucleu atomic greu cu eliberare de energie', 'Physics', 'Fizică', 'medium'],
  ['fus', 'Nuclear fusion', 'Fuziune nucleară', 'Combining light atomic nuclei, powering stars like the Sun', 'Unirea nucleelor atomice ușoare, sursa energiei stelelor', 'Astrophysics', 'Astrofizică', 'medium'],
  ['subl', 'Sublimation', 'Sublimare', 'Phase transition directly from solid to gas', 'Trecerea directă a unei substanțe din stare solidă în gazoasă', 'Chemistry', 'Chimie', 'medium'],
  ['depo', 'Deposition', 'Desublimare', 'Phase transition directly from gas to solid', 'Trecerea directă a unui gaz în stare solidă', 'Chemistry', 'Chimie', 'hard'],
  ['entrop', 'Entropy', 'Entropie', 'Thermodynamic measure of disorder in a system', 'Măsură termodinamică a gradului de dezordine dintr-un sistem', 'Thermodynamics', 'Termodinamică', 'hard'],
  ['enthal', 'Enthalpy', 'Entalpie', 'Total heat content of a system at constant pressure', 'Conținutul total de căldură al unui sistem la presiune constantă', 'Thermodynamics', 'Termodinamică', 'expert'],
  ['refrac', 'Refraction', 'Refracție', 'Bending of light when passing between media of different densities', 'Devierea luminii la trecerea între medii optice diferite', 'Optics', 'Optică', 'medium'],
  ['diffr', 'Diffraction', 'Difracție', 'Bending of waves around obstacles or through narrow slits', 'Ocolirea obstacolelor de către unde la trecerea prin fante', 'Optics', 'Optică', 'hard'],
  ['doppl', 'Doppler effect', 'Efectul Doppler', 'Change in wave frequency due to relative source motion', 'Modificarea frecvenței percepute a unei unde din cauza mișcării', 'Physics', 'Fizică', 'medium'],
  ['berno', 'Bernoulli principle', 'Principiul lui Bernoulli', 'Faster-moving fluids exert lower static pressure', 'Un fluid cu viteză mai mare exercită o presiune statică mai mică', 'Fluid physics', 'Fizica fluidelor', 'hard'],
  ['supern', 'Supernova', 'Supernovă', 'Cataclysmic explosion marking the death of a massive star', 'Explozia uriașă de la sfârșitul vieții unei stele masive', 'Astronomy', 'Astronomie', 'easy'],
  ['pulsar', 'Pulsar', 'Pulsar', 'Rapidly spinning magnetized neutron star emitting beams', 'Stea neutronică aflată în rotație rapidă care emite radiații', 'Astronomy', 'Astronomie', 'hard'],
  ['quas', 'Quasar', 'Quasar', 'Luminous active galactic nucleus powered by a black hole', 'Nucleu galactic extrem de luminos alimentat de o gaură neagră', 'Astronomy', 'Astronomie', 'hard'],
  ['nebula', 'Nebula', 'Nebuloasă', 'Giant interstellar cloud of gas and dust', 'Nor uriaș interstelar alcătuit din gaz și praf cosmic', 'Astronomy', 'Astronomie', 'easy'],
  ['aphel', 'Aphelion', 'Afeliu', 'Point in an orbit farthest from the Sun', 'Punctul de pe orbită cel mai îndepărtat de Soare', 'Astronomy', 'Astronomie', 'hard'],
  ['perih', 'Perihelion', 'Periheliu', 'Point in an orbit closest to the Sun', 'Punctul de pe orbită cel mai apropiat de Soare', 'Astronomy', 'Astronomie', 'hard'],
  ['exop', 'Exoplanet', 'Exoplanetă', 'Planet orbiting a star outside our Solar System', 'Planetă care orbitează o stea din afara Sistemului Solar', 'Astronomy', 'Astronomie', 'easy'],
  ['catal', 'Catalyst', 'Catalizator', 'Substance accelerating a reaction without being consumed', 'Substanță care accelerează o reacție fără a se consuma', 'Chemistry', 'Chimie', 'medium'],
  ['isotop', 'Isotope', 'Izotop', 'Atoms of the same element with different neutron counts', 'Atomi ai aceluiași element cu număr diferit de neutroni', 'Chemistry', 'Chimie', 'medium'],
  ['coval', 'Covalent bond', 'Legătură covalentă', 'Chemical bond formed by sharing electron pairs', 'Legătură chimică formată prin punere în comun de electroni', 'Chemistry', 'Chimie', 'medium'],
  ['ionic', 'Ionic bond', 'Legătură ionică', 'Bond formed by electrostatic attraction of opposite ions', 'Legătură formată prin atracția dintre ioni cu sarcini opuse', 'Chemistry', 'Chimie', 'medium'],
  ['avog', 'Avogadro constant', 'Numărul lui Avogadro', 'Number of particles in one mole (~6.022 × 10²³)', 'Numărul de particule dintr-un mol (~6,022 × 10²³)', 'Chemistry', 'Chimie', 'hard'],
  ['tecton', 'Plate tectonics', 'Tectonica plăcilor', 'Theory describing moving lithospheric plates on Earth', 'Teoria care explică mișcarea plăcilor litosferice ale Pământului', 'Geology', 'Geologie', 'easy'],
  ['magma', 'Magma', 'Magma', 'Molten rock located beneath the Earth’s surface', 'Rocă topită aflată sub suprafața Pământului', 'Geology', 'Geologie', 'easy'],
  ['basalt', 'Basalt', 'Bazaltul', 'Dark fine-grained volcanic rock common on ocean floors', 'Rocă vulcanică închisă la culoare frecventă pe fundul oceanelor', 'Geology', 'Geologie', 'hard'],
  ['granit', 'Granite', 'Granitul', 'Coarse-grained igneous rock forming continental crust', 'Rocă magmatică cu granulație mare specifică scoarței continentale', 'Geology', 'Geologie', 'medium'],
  ['photon', 'Photon', 'Fotonul', 'Massless quantum particle of electromagnetic radiation', 'Cuanta fără masă de repaus a radiației electromagnetice', 'Quantum physics', 'Fizică cuantică', 'medium'],
  ['gluon', 'Gluon', 'Gluonul', 'Boson mediating the strong nuclear force between quarks', 'Bosonul care mediază forța nucleară tare dintre quarci', 'Quantum physics', 'Fizică cuantică', 'expert'],
  ['boson', 'Higgs boson', 'Bosonul Higgs', 'Particle associated with the field giving mass to fermions', 'Particula asociată câmpului care conferă masă particulelor', 'Quantum physics', 'Fizică cuantică', 'hard'],
  ['vitc', 'Vitamin C', 'Vitamina C', 'Ascorbic acid; deficiency historically causes scurvy', 'Acid ascorbic; carența severă provoacă scorbut', 'Medicine', 'Medicină', 'medium'],
  ['vitd', 'Vitamin D', 'Vitamina D', 'Fat-soluble vitamin synthesized in skin via sunlight', 'Vitamină liposolubilă sintetizată în piele sub acțiunea soarelui', 'Medicine', 'Medicină', 'easy'],
  ['vita', 'Vitamin A', 'Vitamina A', 'Essential vitamin supporting vision and retinal health', 'Vitamină esențială pentru sănătatea retinei și a vederii', 'Medicine', 'Medicină', 'medium'],
  ['vitk', 'Vitamin K', 'Vitamina K', 'Vitamin crucial for proper blood clotting', 'Vitamină esențială pentru coagularea normală a sângelui', 'Medicine', 'Medicină', 'hard'],
  ['epig', 'Epigenetics', 'Epigenetica', 'Study of heritable gene activity changes without DNA edits', 'Studiul modificărilor expresiei genelor fără schimbarea ADN-ului', 'Genetics', 'Genetică', 'expert'],
  ['symb', 'Symbiosis', 'Simbioza', 'Close biological interaction between two different species', 'Interacțiune biologică strânsă între două specii diferite', 'Ecology', 'Ecologie', 'easy'],
  ['homeo', 'Homeostasis', 'Homeostazia', 'Ability of organisms to maintain stable internal conditions', 'Capacitatea organismului de a-și menține echilibrul intern', 'Physiology', 'Fiziologie', 'medium'],
  ['albedo', 'Albedo', 'Albedo', 'Measure of how strongly a surface reflects solar radiation', 'Gradul în care o suprafață reflectă radiația solară', 'Climatology', 'Climatologie', 'expert'],
  ['coriol', 'Coriolis effect', 'Efectul Coriolis', 'Apparent deflection of moving air caused by Earth’s rotation', 'Devierea aparentă a maselor de aer datorită rotației Pământului', 'Meteorology', 'Meteorologie', 'hard'],
];

// Notable Scientists & Breakthroughs (40 entries × 3 angles = 120)
const SCIENTISTS: [id: string, name: string, workEn: string, workRo: string, year: number, fieldEn: string, fieldRo: string][] = [
  ['newton', 'Isaac Newton', 'Laws of motion and universal gravitation', 'Legile mișcării și atracția universală', 1687, 'Physics', 'Fizică'],
  ['einstein', 'Albert Einstein', 'Special theory of relativity', 'Teoria relativității restrânse', 1905, 'Physics', 'Fizică'],
  ['curie', 'Marie Curie', 'Discovery of polonium and radium', 'Descoperirea poloniului și radiului', 1898, 'Chemistry', 'Chimie'],
  ['darwin', 'Charles Darwin', 'On the Origin of Species and natural selection', 'Originea speciilor și selecția naturală', 1859, 'Biology', 'Biologie'],
  ['mendel', 'Gregor Mendel', 'Foundational laws of genetic inheritance', 'Legile fundamentale ale eredității', 1866, 'Genetics', 'Genetică'],
  ['mendeleev', 'Dmitri Mendeleev', 'First widely adopted periodic table', 'Tabelul periodic al elementelor', 1869, 'Chemistry', 'Chimie'],
  ['pasteur', 'Louis Pasteur', 'Pasteurization and germ theory advances', 'Pasteurizarea și vaccinul antirabic', 1885, 'Microbiology', 'Microbiologie'],
  ['fleming', 'Alexander Fleming', 'Discovery of penicillin', 'Descoperirea penicilinei', 1928, 'Medicine', 'Medicină'],
  ['faraday', 'Michael Faraday', 'Electromagnetic induction', 'Inducția electromagnetică', 1831, 'Physics', 'Fizică'],
  ['maxwell', 'James Clerk Maxwell', 'Unified equations of electromagnetism', 'Ecuațiile unificate ale electromagnetismului', 1865, 'Physics', 'Fizică'],
  ['galileo', 'Galileo Galilei', 'Discovery of Jupiter’s four largest moons', 'Descoperirea celor patru mari sateliți ai lui Jupiter', 1610, 'Astronomy', 'Astronomie'],
  ['kepler', 'Johannes Kepler', 'Laws of planetary motion', 'Legile mișcării planetelor', 1609, 'Astronomy', 'Astronomie'],
  ['hubble', 'Edwin Hubble', 'Observational evidence for an expanding universe', 'Dovezi privind expansiunea universului', 1929, 'Cosmology', 'Cosmologie'],
  ['bohr', 'Niels Bohr', 'Quantized atomic model of hydrogen', 'Modelul atomic cuantificat al hidrogenului', 1913, 'Physics', 'Fizică'],
  ['heisen', 'Werner Heisenberg', 'Uncertainty principle in quantum mechanics', 'Principiul incertitudinii în mecanica cuantică', 1927, 'Quantum physics', 'Fizică cuantică'],
  ['schrod', 'Erwin Schrödinger', 'Fundamental wave equation of quantum mechanics', 'Ecuația de undă din mecanica cuantică', 1926, 'Quantum physics', 'Fizică cuantică'],
  ['dirac', 'Paul Dirac', 'Prediction of antimatter (the positron)', 'Predicția existenței antimateriei', 1928, 'Physics', 'Fizică'],
  ['planck', 'Max Planck', 'Quantum hypothesis of energy radiation', 'Ipoteza cuantelor de energie', 1900, 'Physics', 'Fizică'],
  ['rutherf', 'Ernest Rutherford', 'Discovery of the atomic nucleus', 'Descoperirea nucleului atomic', 1911, 'Physics', 'Fizică'],
  ['tesla', 'Nikola Tesla', 'Alternating current induction motor', 'Motorul cu inducție de curent alternativ', 1888, 'Engineering', 'Inginerie'],
  ['lavois', 'Antoine Lavoisier', 'Law of conservation of mass in chemistry', 'Legea conservării masei în chimie', 1789, 'Chemistry', 'Chimie'],
  ['jenner', 'Edward Jenner', 'First smallpox vaccine', 'Primul vaccin împotriva variolei', 1796, 'Immunology', 'Imunologie'],
  ['koch', 'Robert Koch', 'Identification of the tuberculosis bacterium', 'Identificarea bacilului tuberculozei', 1882, 'Bacteriology', 'Bacteriologie'],
  ['frankl', 'Rosalind Franklin', 'Photo 51 X-ray diffraction image of DNA', 'Fotografia 51 de difracție cu raze X a ADN-ului', 1952, 'Biophysics', 'Biofizică'],
  ['salk', 'Jonas Salk', 'Inactivated polio vaccine', 'Vaccinul antipoliomielitic inactivat', 1955, 'Medicine', 'Medicină'],
  ['wegener', 'Alfred Wegener', 'Continental drift hypothesis', 'Ipoteza derivei continentelor', 1912, 'Geology', 'Geologie'],
  ['hawking', 'Stephen Hawking', 'Theoretical prediction of Hawking radiation', 'Predicția teoretică a radiației Hawking', 1974, 'Cosmology', 'Cosmologie'],
  ['paulesc', 'Nicolae Paulescu', 'Discovery of pancreatin (early insulin work)', 'Descoperirea pancreinei (precursor al insulinei)', 1921, 'Physiology', 'Fiziologie'],
  ['vuia', 'Traian Vuia', 'First powered self-propelled monoplane takeoff', 'Primul zbor cu un monoplan autopropulsat', 1906, 'Aviation', 'Aviație'],
  ['coanda', 'Henri Coandă', 'Discovery of the Coandă fluid-jet effect', 'Descoperirea efectului Coandă', 1910, 'Aerodynamics', 'Aerodinamică'],
  ['aslan', 'Ana Aslan', 'Development of Gerovital H3 therapy', 'Dezvoltarea tratamentului Gerovital H3', 1951, 'Gerontology', 'Gerontologie'],
  ['palade', 'George Emil Palade', 'Nobel-winning discovery of ribosomes', 'Descoperirea ribozomilor (Premiul Nobel)', 1955, 'Cell biology', 'Biologie celulară'],
  ['linnae', 'Carl Linnaeus', 'Binomial nomenclature for biological species', 'Nomenclatura binară a speciilor', 1753, 'Taxonomy', 'Taxonomie'],
  ['higgs', 'Peter Higgs', 'Prediction of the Higgs mechanism and boson', 'Predicția bosonului Higgs', 1964, 'Particle physics', 'Fizica particulelor'],
  ['bell', 'Jocelyn Bell Burnell', 'First observation of a radio pulsar', 'Prima observare a unui pulsar radio', 1967, 'Astronomy', 'Astronomie'],
  ['rubin', 'Vera Rubin', 'Galaxy rotation curves indicating dark matter', 'Curbele de rotație ale galaxiilor și materia întunecată', 1970, 'Astrophysics', 'Astrofizică'],
  ['doudna', 'Jennifer Doudna', 'CRISPR-Cas9 programmable gene editing', 'Editarea genetică CRISPR-Cas9', 2012, 'Genetics', 'Genetică'],
  ['goodal', 'Jane Goodall', 'Tool-use discovery in wild chimpanzees', 'Observarea folosirii uneltelor la cimpanzei', 1960, 'Primatology', 'Primatologie'],
  ['pascal', 'Blaise Pascal', 'Law of pressure transmission in fluids', 'Legea transmiterii presiunii în fluide', 1647, 'Fluid physics', 'Fizica fluidelor'],
  ['archim', 'Archimedes', 'Principle of buoyancy in liquids', 'Principiul forței arhimedice în lichide', -240, 'Physics', 'Fizică'],
];

// Planets, dwarf planets & major moons (20 entries)
const BODIES: [id: string, en: string, ro: string, kindEn: string, kindRo: string, parentEn: string, parentRo: string][] = [
  ['merc', 'Mercury', 'Mercur', 'Terrestrial planet', 'Planetă telurică', 'Sun', 'Soare'],
  ['ven', 'Venus', 'Venus', 'Terrestrial planet', 'Planetă telurică', 'Sun', 'Soare'],
  ['ear', 'Earth', 'Pământ', 'Terrestrial planet', 'Planetă telurică', 'Sun', 'Soare'],
  ['mars', 'Mars', 'Marte', 'Terrestrial planet', 'Planetă telurică', 'Sun', 'Soare'],
  ['jup', 'Jupiter', 'Jupiter', 'Gas giant', 'Gigant gazos', 'Sun', 'Soare'],
  ['sat', 'Saturn', 'Saturn', 'Gas giant', 'Gigant gazos', 'Sun', 'Soare'],
  ['ura', 'Uranus', 'Uranus', 'Ice giant', 'Gigant de gheață', 'Sun', 'Soare'],
  ['nep', 'Neptune', 'Neptun', 'Ice giant', 'Gigant de gheață', 'Sun', 'Soare'],
  ['plu', 'Pluto', 'Pluto', 'Dwarf planet', 'Planetă pitică', 'Sun', 'Soare'],
  ['cer', 'Ceres', 'Ceres', 'Dwarf planet', 'Planetă pitică', 'Sun', 'Soare'],
  ['eris', 'Eris', 'Eris', 'Dwarf planet', 'Planetă pitică', 'Sun', 'Soare'],
  ['titan', 'Titan', 'Titan', 'Natural satellite', 'Satelit natural', 'Saturn', 'Saturn'],
  ['encel', 'Enceladus', 'Enceladus', 'Natural satellite', 'Satelit natural', 'Saturn', 'Saturn'],
  ['europ', 'Europa', 'Europa', 'Natural satellite', 'Satelit natural', 'Jupiter', 'Jupiter'],
  ['ganym', 'Ganymede', 'Ganymede', 'Natural satellite', 'Satelit natural', 'Jupiter', 'Jupiter'],
  ['io', 'Io', 'Io', 'Natural satellite', 'Satelit natural', 'Jupiter', 'Jupiter'],
  ['calli', 'Callisto', 'Callisto', 'Natural satellite', 'Satelit natural', 'Jupiter', 'Jupiter'],
  ['trit', 'Triton', 'Triton', 'Natural satellite', 'Satelit natural', 'Neptune', 'Neptun'],
  ['phob', 'Phobos', 'Phobos', 'Natural satellite', 'Satelit natural', 'Mars', 'Marte'],
  ['deim', 'Deimos', 'Deimos', 'Natural satellite', 'Satelit natural', 'Mars', 'Marte'],
];

function buildScience(lang: AppLanguage): TriviaQuestion[] {
  const CAT = 'Science';
  const out: TriviaQuestion[] = [];
  const syms = ELEMENTS.map((e) => e[1]);
  const elNames = ELEMENTS.map((e) => (lang === 'ro' ? e[3] : e[2]));
  const periods = ['1', '2', '3', '4', '5', '6', '7'];

  for (const [z, sym, en, ro, fam, period] of ELEMENTS) {
    const name = lang === 'ro' ? ro : en;
    const famLabel = lang === 'ro' ? FAMILY_RO[fam] : FAMILY_EN[fam];
    const diff: DifficultyLevel = z <= 20 ? 'easy' : z <= 54 ? 'medium' : z <= 86 ? 'hard' : 'expert';

    // 1. Symbol of element
    out.push(
      makeQuestion({
        id: `mb-sci-el${z}-sym-${lang}`,
        category: CAT,
        difficulty: diff,
        language: lang,
        text:
          lang === 'ro'
            ? `Care este simbolul chimic al elementului ${name}?`
            : `What is the chemical symbol for ${name}?`,
        correct: sym,
        distractors: pickDistractors(sym, syms, `sci-sym-${z}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} are simbolul chimic ${sym} și numărul atomic ${z}.`
            : `${name} has chemical symbol ${sym} and atomic number ${z}.`,
      })
    );

    // 2. Element from symbol
    out.push(
      makeQuestion({
        id: `mb-sci-el${z}-rsym-${lang}`,
        category: CAT,
        difficulty: diff,
        language: lang,
        text:
          lang === 'ro'
            ? `Ce element chimic are simbolul „${sym}”?`
            : `Which chemical element has the symbol "${sym}"?`,
        correct: name,
        distractors: pickDistractors(name, elNames, `sci-rsym-${z}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Simbolul ${sym} corespunde elementului ${name} (Z=${z}).`
            : `Symbol ${sym} stands for ${name} (atomic number ${z}).`,
      })
    );

    // 3. Atomic number
    out.push(
      makeQuestion({
        id: `mb-sci-el${z}-z-${lang}`,
        category: CAT,
        difficulty: z <= 12 ? 'medium' : z <= 50 ? 'hard' : 'expert',
        language: lang,
        text:
          lang === 'ro'
            ? `Care este numărul atomic (Z) al elementului ${name}?`
            : `What is the atomic number of ${name}?`,
        correct: String(z),
        distractors: pickNumberDistractors(z, `sci-z-${z}-${lang}`, 1, 118, [1, 2, 3, 4, 5, 7, 8, 10]),
        explanation:
          lang === 'ro'
            ? `Un atom de ${name} (${sym}) conține exact ${z} protoni în nucleu.`
            : `An atom of ${name} (${sym}) contains exactly ${z} protons in its nucleus.`,
      })
    );

    // 4. Element from atomic number
    out.push(
      makeQuestion({
        id: `mb-sci-el${z}-rz-${lang}`,
        category: CAT,
        difficulty: z <= 12 ? 'medium' : z <= 50 ? 'hard' : 'expert',
        language: lang,
        text:
          lang === 'ro'
            ? `Ce element ocupă poziția ${z} în tabelul periodic?`
            : `Which element has atomic number ${z} on the periodic table?`,
        correct: name,
        distractors: pickDistractors(name, elNames, `sci-rz-${z}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Numărul atomic ${z} aparține elementului ${name} (${sym}).`
            : `Atomic number ${z} belongs to ${name} (${sym}).`,
      })
    );

    // 5. Family
    out.push(
      makeQuestion({
        id: `mb-sci-el${z}-fam-${lang}`,
        category: CAT,
        difficulty: z <= 36 ? 'medium' : 'hard',
        language: lang,
        text:
          lang === 'ro'
            ? `Din ce familie chimică face parte elementul ${name}?`
            : `To which chemical series does ${name} belong?`,
        correct: famLabel,
        distractors: pickDistractors(
          famLabel,
          lang === 'ro' ? FAMILIES_RO : FAMILIES_EN,
          `sci-fam-${z}-${lang}`
        ),
        explanation:
          lang === 'ro'
            ? `${name} (${sym}) este clasificat ca ${famLabel.toLowerCase()}.`
            : `${name} (${sym}) is classified as a ${famLabel.toLowerCase()}.`,
      })
    );

    // 6. Period
    out.push(
      makeQuestion({
        id: `mb-sci-el${z}-per-${lang}`,
        category: CAT,
        difficulty: z <= 18 ? 'medium' : 'expert',
        language: lang,
        text:
          lang === 'ro'
            ? `În ce perioadă a tabelului periodic se află ${name} (${sym})?`
            : `In which period of the periodic table is ${name} (${sym}) located?`,
        correct: String(period),
        distractors: pickDistractors(String(period), periods, `sci-per-${z}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} (Z=${z}) se află în perioada a ${period}-a a tabelului periodic.`
            : `${name} (Z=${z}) sits in period ${period} of the periodic table.`,
      })
    );
  }

  // SI Units (30 × 3 = 90)
  const unitNames = SI_UNITS.map((u) => u[3]);
  const unitSyms = SI_UNITS.map((u) => u[4]);
  const qtyPool = SI_UNITS.map((u) => (lang === 'ro' ? u[2] : u[1]));

  for (const [id, qtyEn, qtyRo, unit, sym, fieldEn, fieldRo] of SI_UNITS) {
    const qty = lang === 'ro' ? qtyRo : qtyEn;
    const field = lang === 'ro' ? fieldRo : fieldEn;
    out.push(
      makeQuestion({
        id: `mb-sci-si-${id}-u-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text:
          lang === 'ro'
            ? `Care este unitatea SI pentru ${qty.toLowerCase()}?`
            : `What is the SI unit for ${qty.toLowerCase()}?`,
        correct: unit,
        distractors: pickDistractors(unit, unitNames, `sci-si-u-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Unitatea SI pentru ${qty.toLowerCase()} este ${unit} (${sym}), utilizată în ${field.toLowerCase()}.`
            : `The SI unit for ${qty.toLowerCase()} is the ${unit} (${sym}) in ${field.toLowerCase()}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-sci-si-${id}-q-${lang}`,
        category: CAT,
        difficulty: 'hard',
        language: lang,
        text:
          lang === 'ro'
            ? `Ce mărime fizică se măsoară în ${unit} (${sym})?`
            : `Which physical quantity is measured in ${unit} (${sym})?`,
        correct: qty,
        distractors: pickDistractors(qty, qtyPool, `sci-si-q-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${unit} (${sym}) exprimă ${qty.toLowerCase()}.`
            : `The ${unit} (${sym}) measures ${qty.toLowerCase()}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-sci-si-${id}-s-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text:
          lang === 'ro'
            ? `Care este simbolul unității SI ${unit}?`
            : `What is the standard symbol for the SI unit ${unit}?`,
        correct: sym,
        distractors: pickDistractors(sym, unitSyms, `sci-si-s-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${unit} se notează standard cu simbolul ${sym}.`
            : `${unit} is denoted by the symbol ${sym}.`,
      })
    );
  }

  // Science concepts (55 × 3 = 165)
  const termPool = SCI_FACTS.map((f) => (lang === 'ro' ? f[2] : f[1]));
  const defPool = SCI_FACTS.map((f) => (lang === 'ro' ? f[4] : f[3]));
  const branchPool = Array.from(new Set(SCI_FACTS.map((f) => (lang === 'ro' ? f[6] : f[5]))));

  for (const [id, termEn, termRo, defEn, defRo, bEn, bRo, diff] of SCI_FACTS) {
    const term = lang === 'ro' ? termRo : termEn;
    const def = lang === 'ro' ? defRo : defEn;
    const branch = lang === 'ro' ? bRo : bEn;

    out.push(
      makeQuestion({
        id: `mb-sci-fc-${id}-t-${lang}`,
        category: CAT,
        difficulty: diff,
        language: lang,
        text:
          lang === 'ro'
            ? `Ce termen științific descrie: „${def}”?`
            : `Which scientific term matches: "${def}"?`,
        correct: term,
        distractors: pickDistractors(term, termPool, `sci-fc-t-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${term} (${branch}): ${def}.`
            : `${term} (${branch}): ${def}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-sci-fc-${id}-d-${lang}`,
        category: CAT,
        difficulty: diff === 'easy' ? 'medium' : diff,
        language: lang,
        text:
          lang === 'ro'
            ? `Care afirmație definește corect „${term}”?`
            : `Which statement accurately defines "${term}"?`,
        correct: def,
        distractors: pickDistractors(def, defPool, `sci-fc-d-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${term} aparține domeniului ${branch}.`
            : `${term} belongs to the field of ${branch}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-sci-fc-${id}-b-${lang}`,
        category: CAT,
        difficulty: 'easy',
        language: lang,
        text:
          lang === 'ro'
            ? `În ce ramură a științei este studiat cu precădere „${term}”?`
            : `Which branch of science primarily studies "${term}"?`,
        correct: branch,
        distractors: pickDistractors(branch, branchPool, `sci-fc-b-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${term} este un concept fundamental în ${branch.toLowerCase()}.`
            : `${term} is a core concept in ${branch.toLowerCase()}.`,
      })
    );
  }

  // Scientists (40 × 3 = 120)
  const sciNames = SCIENTISTS.map((s) => s[1]);
  const sciWorks = SCIENTISTS.map((s) => (lang === 'ro' ? s[3] : s[2]));
  const sciFields = Array.from(new Set(SCIENTISTS.map((s) => (lang === 'ro' ? s[6] : s[5]))));

  for (const [id, name, wEn, wRo, year, fEn, fRo] of SCIENTISTS) {
    const work = lang === 'ro' ? wRo : wEn;
    const field = lang === 'ro' ? fRo : fEn;
    const yStr = year < 0 ? (lang === 'ro' ? `${Math.abs(year)} î.Hr.` : `${Math.abs(year)} BCE`) : String(year);
    out.push(
      makeQuestion({
        id: `mb-sci-sc-${id}-n-${lang}`,
        category: CAT,
        difficulty: year < 1900 ? 'medium' : 'hard',
        language: lang,
        text:
          lang === 'ro'
            ? `Cine este recunoscut pentru: ${work} (${yStr})?`
            : `Who is credited with: ${work} (${yStr})?`,
        correct: name,
        distractors: pickDistractors(name, sciNames, `sci-sc-n-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} a realizat această contribuție în ${field.toLowerCase()} în ${yStr}.`
            : `${name} achieved this breakthrough in ${field.toLowerCase()} around ${yStr}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-sci-sc-${id}-w-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text:
          lang === 'ro'
            ? `Ce realizare științifică îi este atribuită lui ${name}?`
            : `Which scientific achievement is attributed to ${name}?`,
        correct: work,
        distractors: pickDistractors(work, sciWorks, `sci-sc-w-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} (${yStr}) a marcat domeniul ${field.toLowerCase()} prin: ${work}.`
            : `${name} (${yStr}) advanced ${field.toLowerCase()} with: ${work}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-sci-sc-${id}-f-${lang}`,
        category: CAT,
        difficulty: 'easy',
        language: lang,
        text:
          lang === 'ro'
            ? `În ce domeniu a activat preponderent ${name}?`
            : `In which scientific field is ${name} best known?`,
        correct: field,
        distractors: pickDistractors(field, sciFields, `sci-sc-f-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} a fost pionier în ${field.toLowerCase()} (${work}).`
            : `${name} pioneered work in ${field.toLowerCase()} (${work}).`,
      })
    );
  }

  // Astronomical bodies (20 × 2 = 40)
  const kindsPool = Array.from(new Set(BODIES.map((b) => (lang === 'ro' ? b[4] : b[3]))));
  const parentsPool = ['Sun', 'Jupiter', 'Saturn', 'Mars', 'Neptune', 'Uranus', 'Earth'].map((p) =>
    lang === 'ro' && p === 'Sun' ? 'Soare' : lang === 'ro' && p === 'Earth' ? 'Pământ' : lang === 'ro' && p === 'Mars' ? 'Marte' : lang === 'ro' && p === 'Neptune' ? 'Neptun' : p
  );

  for (const [id, en, ro, kEn, kRo, pEn, pRo] of BODIES) {
    const name = lang === 'ro' ? ro : en;
    const kind = lang === 'ro' ? kRo : kEn;
    const parent = lang === 'ro' ? pRo : pEn;
    out.push(
      makeQuestion({
        id: `mb-sci-bd-${id}-k-${lang}`,
        category: CAT,
        difficulty: 'easy',
        language: lang,
        text:
          lang === 'ro'
            ? `Ce tip de corp ceresc este ${name}?`
            : `What type of celestial body is ${name}?`,
        correct: kind,
        distractors: pickDistractors(kind, kindsPool, `sci-bd-k-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} este o ${kind.toLowerCase()} care orbitează ${parent}.`
            : `${name} is a ${kind.toLowerCase()} orbiting ${parent}.`,
      })
    );
    if (kind === (lang === 'ro' ? 'Satelit natural' : 'Natural satellite')) {
      out.push(
        makeQuestion({
          id: `mb-sci-bd-${id}-p-${lang}`,
          category: CAT,
          difficulty: 'medium',
          language: lang,
          text:
            lang === 'ro'
              ? `Ce planetă orbitează satelitul natural ${name}?`
              : `Which planet does the moon ${name} orbit?`,
          correct: parent,
          distractors: pickDistractors(parent, parentsPool, `sci-bd-p-${id}-${lang}`),
          explanation:
            lang === 'ro'
              ? `${name} este unul dintre sateliții naturali ai planetei ${parent}.`
              : `${name} is a natural satellite orbiting ${parent}.`,
        })
      );
    }
  }

  return out;
}

export const SCIENCE_MEGA_EN = buildScience('en');
export const SCIENCE_MEGA_RO = buildScience('ro');
