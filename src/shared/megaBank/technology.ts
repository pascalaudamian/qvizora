import type { AppLanguage, DifficultyLevel, TriviaQuestion } from '../types';
import { makeQuestion, pickDistractors, pickYearOptions } from './engine';

// Programming languages & runtimes (45 × 4 = 180)
const LANGS: [id: string, name: string, creator: string, year: number, useEn: string, useRo: string, ext: string][] = [
  ['py', 'Python', 'Guido van Rossum', 1991, 'AI, scripting & data science', 'IA, scripting și știința datelor', '.py'],
  ['js', 'JavaScript', 'Brendan Eich', 1995, 'Web interactivity & Node.js', 'Interactivitate web și Node.js', '.js'],
  ['ts', 'TypeScript', 'Microsoft (Anders Hejlsberg)', 2012, 'Typed JavaScript at scale', 'JavaScript tipizat la scară largă', '.ts'],
  ['java', 'Java', 'James Gosling', 1995, 'Enterprise & Android apps', 'Aplicații enterprise și Android', '.java'],
  ['c', 'C', 'Dennis Ritchie', 1972, 'Operating systems & firmware', 'Sisteme de operare și firmware', '.c'],
  ['cpp', 'C++', 'Bjarne Stroustrup', 1983, 'Game engines & high performance', 'Motoare de jocuri și performanță', '.cpp'],
  ['cs', 'C#', 'Microsoft (Anders Hejlsberg)', 2000, '.NET apps & Unity games', 'Aplicații .NET și jocuri Unity', '.cs'],
  ['go', 'Go', 'Google (Griesemer, Pike, Thompson)', 2009, 'Cloud services & concurrency', 'Servicii cloud și concurență', '.go'],
  ['rust', 'Rust', 'Graydon Hoare', 2010, 'Memory-safe systems software', 'Software de sistem sigur ca memorie', '.rs'],
  ['swift', 'Swift', 'Apple (Chris Lattner)', 2014, 'iOS & macOS applications', 'Aplicații iOS și macOS', '.swift'],
  ['kt', 'Kotlin', 'JetBrains', 2011, 'Modern Android development', 'Dezvoltare modernă Android', '.kt'],
  ['php', 'PHP', 'Rasmus Lerdorf', 1995, 'Server-side web backends', 'Backend-uri web pe server', '.php'],
  ['rb', 'Ruby', 'Yukihiro Matsumoto', 1995, 'Web apps via Rails', 'Aplicații web prin Rails', '.rb'],
  ['sql', 'SQL', 'Donald Chamberlin & Raymond Boyce', 1974, 'Relational database queries', 'Interogări baze de date relaționale', '.sql'],
  ['r', 'R', 'Ross Ihaka & Robert Gentleman', 1993, 'Statistical computing', 'Calcul statistic și grafice', '.r'],
  ['dart', 'Dart', 'Google', 2011, 'Cross-platform Flutter apps', 'Aplicații cross-platform Flutter', '.dart'],
  ['scala', 'Scala', 'Martin Odersky', 2004, 'Functional & OOP on JVM', 'Funcțional și OOP pe JVM', '.scala'],
  ['hs', 'Haskell', 'Simon Peyton Jones committee', 1990, 'Pure functional programming', 'Programare pur funcțională', '.hs'],
  ['lua', 'Lua', 'PUC-Rio (Ierusalimschy et al.)', 1993, 'Embedded game scripting', 'Scripting integrat în jocuri', '.lua'],
  ['perl', 'Perl', 'Larry Wall', 1987, 'Text processing & sysadmin', 'Procesare text și administrare', '.pl'],
  ['elixir', 'Elixir', 'José Valim', 2011, 'Fault-tolerant distributed apps', 'Aplicații distribuite tolerate la erori', '.ex'],
  ['erl', 'Erlang', 'Ericsson (Joe Armstrong)', 1986, 'Telecom & high availability', 'Telecom și disponibilitate înaltă', '.erl'],
  ['clj', 'Clojure', 'Rich Hickey', 2007, 'Lisp dialect on the JVM', 'Dialect Lisp pe JVM', '.clj'],
  ['zig', 'Zig', 'Andrew Kelley', 2016, 'Minimal C replacement systems', 'Sisteme minimale alternativă la C', '.zig'],
  ['julia', 'Julia', 'Jeff Bezanson et al.', 2012, 'Scientific numerical computing', 'Calcul numeric științific', '.jl'],
  ['matlab', 'MATLAB', 'Cleve Moler', 1984, 'Matrix math & simulations', 'Calcul matricial și simulări', '.m'],
  ['sh', 'Bash', 'Brian Fox', 1989, 'Unix shell automation', 'Automatizare shell Unix', '.sh'],
  ['ps', 'PowerShell', 'Microsoft (Jeffrey Snover)', 2006, 'Windows & cloud automation', 'Automatizare Windows și cloud', '.ps1'],
  ['sol', 'Solidity', 'Gavin Wood & Christian Reitwiessner', 2014, 'Ethereum smart contracts', 'Contracte inteligente Ethereum', '.sol'],
  ['groovy', 'Groovy', 'James Strachan', 2003, 'JVM scripting & Gradle builds', 'Scripting JVM și build-uri Gradle', '.groovy'],
  ['fs', 'F#', 'Don Syme', 2005, 'Functional-first .NET language', 'Limbaj funcțional pe .NET', '.fs'],
  ['ocaml', 'OCaml', 'INRIA (Xavier Leroy et al.)', 1996, 'Compilers & static analysis', 'Compilatoare și analiză statică', '.ml'],
  ['lisp', 'Lisp', 'John McCarthy', 1958, 'Early AI & symbolic computing', 'AI timpuriu și calcul simbolic', '.lisp'],
  ['cobol', 'COBOL', 'Grace Hopper committee', 1959, 'Banking & mainframe systems', 'Sisteme bancare și mainframe', '.cob'],
  ['fort', 'Fortran', 'John Backus (IBM)', 1957, 'Scientific supercomputing', 'Supercalcul științific', '.f90'],
  ['pas', 'Pascal', 'Niklaus Wirth', 1970, 'Structured programming education', 'Educație în programare structurată', '.pas'],
  ['delphi', 'Object Pascal', 'Borland', 1995, 'Desktop rapid application dev', 'Dezvoltare rapidă aplicații desktop', '.dfm'],
  ['html', 'HTML', 'Tim Berners-Lee', 1993, 'Web document structure', 'Structura documentelor web', '.html'],
  ['css', 'CSS', 'Håkon Wium Lie', 1996, 'Web page visual styling', 'Stilizare vizuală pagini web', '.css'],
  ['gql', 'GraphQL', 'Facebook (Lee Byron et al.)', 2015, 'Typed API query language', 'Limbaj tipizat interogare API', '.graphql'],
  ['objc', 'Objective-C', 'Brad Cox & Tom Love', 1984, 'Legacy Apple OS apps', 'Aplicații Apple clasice', '.m'],
  ['mojo', 'Mojo', 'Modular (Chris Lattner)', 2023, 'High-speed AI kernels', 'Kernele AI de mare viteză', '.mojo'],
  ['nim', 'Nim', 'Andreas Rumpf', 2008, 'Compiled Python-like syntax', 'Sintaxă tip Python compilată', '.nim'],
  ['ada', 'Ada', 'Jean Ichbiah', 1980, 'Aerospace & safety-critical', 'Aerospațial și sisteme critice', '.adb'],
  ['prolog', 'Prolog', 'Alain Colmerauer', 1972, 'Logic rule programming', 'Programare logică pe reguli', '.pl'],
];

// HTTP Status Codes (38 × 3 = 114)
const HTTP_CODES: [code: string, nameEn: string, nameRo: string, clsEn: string, clsRo: string][] = [
  ['100', 'Continue', 'Continuare', '1xx Informational', '1xx Informativ'],
  ['101', 'Switching Protocols', 'Schimbare protocoale', '1xx Informational', '1xx Informativ'],
  ['200', 'OK', 'Succes (OK)', '2xx Success', '2xx Succes'],
  ['201', 'Created', 'Creat', '2xx Success', '2xx Succes'],
  ['202', 'Accepted', 'Acceptat', '2xx Success', '2xx Succes'],
  ['204', 'No Content', 'Fără conținut', '2xx Success', '2xx Succes'],
  ['206', 'Partial Content', 'Conținut parțial', '2xx Success', '2xx Succes'],
  ['301', 'Moved Permanently', 'Mutat permanent', '3xx Redirection', '3xx Redirecționare'],
  ['302', 'Found (Temporary Redirect)', 'Găsit (redirecționare temporară)', '3xx Redirection', '3xx Redirecționare'],
  ['304', 'Not Modified', 'Nemodificat', '3xx Redirection', '3xx Redirecționare'],
  ['307', 'Temporary Redirect', 'Redirecționare temporară', '3xx Redirection', '3xx Redirecționare'],
  ['308', 'Permanent Redirect', 'Redirecționare permanentă', '3xx Redirection', '3xx Redirecționare'],
  ['400', 'Bad Request', 'Cerere invalidă', '4xx Client Error', '4xx Eroare client'],
  ['401', 'Unauthorized', 'Neautorizat', '4xx Client Error', '4xx Eroare client'],
  ['402', 'Payment Required', 'Plată necesară', '4xx Client Error', '4xx Eroare client'],
  ['403', 'Forbidden', 'Interzis', '4xx Client Error', '4xx Eroare client'],
  ['404', 'Not Found', 'Negăsit', '4xx Client Error', '4xx Eroare client'],
  ['405', 'Method Not Allowed', 'Metodă nepermisă', '4xx Client Error', '4xx Eroare client'],
  ['406', 'Not Acceptable', 'Neacceptabil', '4xx Client Error', '4xx Eroare client'],
  ['408', 'Request Timeout', 'Expirare timp cerere', '4xx Client Error', '4xx Eroare client'],
  ['409', 'Conflict', 'Conflict', '4xx Client Error', '4xx Eroare client'],
  ['410', 'Gone', 'Eliminat definitiv', '4xx Client Error', '4xx Eroare client'],
  ['411', 'Length Required', 'Lungime necesară', '4xx Client Error', '4xx Eroare client'],
  ['413', 'Payload Too Large', 'Conținut prea mare', '4xx Client Error', '4xx Eroare client'],
  ['414', 'URI Too Long', 'URI prea lung', '4xx Client Error', '4xx Eroare client'],
  ['415', 'Unsupported Media Type', 'Tip media neacceptat', '4xx Client Error', '4xx Eroare client'],
  ['418', 'I\'m a teapot', 'Sunt un ceainic', '4xx Client Error', '4xx Eroare client'],
  ['422', 'Unprocessable Entity', 'Entitate neprocesabilă', '4xx Client Error', '4xx Eroare client'],
  ['426', 'Upgrade Required', 'Upgrade necesar', '4xx Client Error', '4xx Eroare client'],
  ['429', 'Too Many Requests', 'Prea multe cereri', '4xx Client Error', '4xx Eroare client'],
  ['451', 'Unavailable For Legal Reasons', 'Indisponibil din motive legale', '4xx Client Error', '4xx Eroare client'],
  ['500', 'Internal Server Error', 'Eroare internă de server', '5xx Server Error', '5xx Eroare server'],
  ['501', 'Not Implemented', 'Neimplementat', '5xx Server Error', '5xx Eroare server'],
  ['502', 'Bad Gateway', 'Gateway invalid', '5xx Server Error', '5xx Eroare server'],
  ['503', 'Service Unavailable', 'Serviciu indisponibil', '5xx Server Error', '5xx Eroare server'],
  ['504', 'Gateway Timeout', 'Expirare timp gateway', '5xx Server Error', '5xx Eroare server'],
  ['505', 'HTTP Version Not Supported', 'Versiune HTTP neacceptată', '5xx Server Error', '5xx Eroare server'],
  ['507', 'Insufficient Storage', 'Stocare insuficientă', '5xx Server Error', '5xx Eroare server'],
];

// Ports & network protocols (35 × 3 = 105)
const PORTS: [port: string, proto: string, purposeEn: string, purposeRo: string, transport: string][] = [
  ['20', 'FTP-Data', 'File transfer data stream', 'Flux de date FTP', 'TCP'],
  ['21', 'FTP', 'File transfer control commands', 'Comenzi de control FTP', 'TCP'],
  ['22', 'SSH', 'Encrypted remote shell & SFTP', 'Shell securizat de la distanță și SFTP', 'TCP'],
  ['23', 'Telnet', 'Unencrypted legacy remote terminal', 'Terminal la distanță necriptat', 'TCP'],
  ['25', 'SMTP', 'Outgoing email relay between servers', 'Transmitere email între servere', 'TCP'],
  ['53', 'DNS', 'Domain name resolution to IP', 'Rezoluție nume domeniu în IP', 'UDP/TCP'],
  ['67', 'DHCP Server', 'Dynamic IP assignment server port', 'Port server alocare dinamică IP', 'UDP'],
  ['68', 'DHCP Client', 'Dynamic IP assignment client port', 'Port client alocare dinamică IP', 'UDP'],
  ['69', 'TFTP', 'Trivial file transfer protocol', 'Protocol simplu transfer fișiere', 'UDP'],
  ['80', 'HTTP', 'Unencrypted web traffic', 'Trafic web necriptat', 'TCP'],
  ['110', 'POP3', 'Email download (legacy)', 'Descărcare email (clasic)', 'TCP'],
  ['123', 'NTP', 'Network clock synchronization', 'Sincronizare ceas în rețea', 'UDP'],
  ['143', 'IMAP', 'Synchronized remote email access', 'Acces sincronizat la email', 'TCP'],
  ['161', 'SNMP', 'Network device monitoring', 'Monitorizare dispozitive de rețea', 'UDP'],
  ['389', 'LDAP', 'Directory service queries', 'Interogări servicii director', 'TCP'],
  ['443', 'HTTPS', 'TLS-encrypted web traffic', 'Trafic web criptat TLS', 'TCP/UDP'],
  ['445', 'SMB', 'Windows file sharing', 'Partajare fișiere Windows', 'TCP'],
  ['465', 'SMTPS', 'Implicit TLS email submission', 'Trimitere email cu TLS implicit', 'TCP'],
  ['514', 'Syslog', 'Centralized system log messages', 'Mesaje centralizate jurnal sistem', 'UDP'],
  ['587', 'SMTP Submission', 'Authenticated outgoing email', 'Trimitere email autentificată', 'TCP'],
  ['636', 'LDAPS', 'TLS-encrypted directory service', 'Serviciu director criptat TLS', 'TCP'],
  ['993', 'IMAPS', 'TLS-encrypted IMAP email', 'Email IMAP criptat TLS', 'TCP'],
  ['995', 'POP3S', 'TLS-encrypted POP3 email', 'Email POP3 criptat TLS', 'TCP'],
  ['1433', 'MSSQL', 'Microsoft SQL Server default port', 'Port implicit Microsoft SQL Server', 'TCP'],
  ['1521', 'Oracle DB', 'Oracle Database listener port', 'Port implicit Oracle Database', 'TCP'],
  ['1883', 'MQTT', 'Lightweight IoT messaging', 'Mesagerie ușoară pentru IoT', 'TCP'],
  ['2049', 'NFS', 'Network File System mounting', 'Montare sistem fișiere în rețea', 'TCP/UDP'],
  ['3000', 'Dev Server', 'Common Node.js/React dev port', 'Port uzual dev Node.js/React', 'TCP'],
  ['3306', 'MySQL', 'MySQL / MariaDB database port', 'Port implicit MySQL / MariaDB', 'TCP'],
  ['3389', 'RDP', 'Windows Remote Desktop Protocol', 'Protocol Remote Desktop Windows', 'TCP'],
  ['5432', 'PostgreSQL', 'PostgreSQL database default port', 'Port implicit PostgreSQL', 'TCP'],
  ['5672', 'AMQP', 'RabbitMQ message broker port', 'Port broker mesaje RabbitMQ', 'TCP'],
  ['6379', 'Redis', 'Redis in-memory data store', 'Stocare în memorie Redis', 'TCP'],
  ['8080', 'HTTP-Alt', 'Alternate HTTP / proxy port', 'Port alternativ HTTP / proxy', 'TCP'],
  ['27017', 'MongoDB', 'MongoDB default database port', 'Port implicit MongoDB', 'TCP'],
];

// Algorithms & Data Structures (40 × 3 = 120)
const ALGOS: [id: string, name: string, bigO: string, roleEn: string, roleRo: string, catEn: string, catRo: string][] = [
  ['bsearch', 'Binary Search', 'O(log n)', 'Find element in sorted array by halving', 'Căutare într-un tablou sortat prin înjumătățire', 'Searching', 'Căutare'],
  ['lsearch', 'Linear Search', 'O(n)', 'Scan items sequentially one by one', 'Parcurgere secvențială element cu element', 'Searching', 'Căutare'],
  ['quicks', 'Quicksort', 'O(n log n) avg', 'Divide-and-conquer pivot-based sorting', 'Sortare divide-et-impera cu pivot', 'Sorting', 'Sortare'],
  ['merges', 'Mergesort', 'O(n log n)', 'Stable divide-and-merge sorting', 'Sortare stabilă prin interclasare', 'Sorting', 'Sortare'],
  ['heaps', 'Heapsort', 'O(n log n)', 'In-place sorting using a binary heap', 'Sortare pe loc folosind heap binar', 'Sorting', 'Sortare'],
  ['bubbles', 'Bubble Sort', 'O(n²)', 'Adjacent swap sorting for learning', 'Sortare educațională prin interschimbări vecine', 'Sorting', 'Sortare'],
  ['inserts', 'Insertion Sort', 'O(n²)', 'Efficient for tiny or nearly sorted arrays', 'Eficientă pentru liste mici sau aproape sortate', 'Sorting', 'Sortare'],
  ['selects', 'Selection Sort', 'O(n²)', 'Repeatedly picks smallest remaining element', 'Alege repetat cel mai mic element rămas', 'Sorting', 'Sortare'],
  ['counts', 'Counting Sort', 'O(n + k)', 'Non-comparison integer frequency sort', 'Sortare fără comparații după frecvență', 'Sorting', 'Sortare'],
  ['radixs', 'Radix Sort', 'O(d·(n + k))', 'Digit-by-digit non-comparison sorting', 'Sortare cifră cu cifră fără comparații', 'Sorting', 'Sortare'],
  ['bfs', 'Breadth-First Search', 'O(V + E)', 'Shortest path in unweighted graphs using queue', 'Cel mai scurt drum în graf neponderat cu coadă', 'Graph', 'Grafuri'],
  ['dfs', 'Depth-First Search', 'O(V + E)', 'Explore branches deeply via stack/recursion', 'Explorare în adâncime cu stivă/recursie', 'Graph', 'Grafuri'],
  ['dijk', 'Dijkstra', 'O((V+E) log V)', 'Shortest path with non-negative weights', 'Drum minim cu ponderi nenegative', 'Graph', 'Grafuri'],
  ['bellm', 'Bellman-Ford', 'O(V·E)', 'Shortest path handling negative edge weights', 'Drum minim care suportă ponderi negative', 'Graph', 'Grafuri'],
  ['floyd', 'Floyd-Warshall', 'O(V³)', 'All-pairs shortest paths via DP', 'Drumuri minime între toate perechile (PD)', 'Graph', 'Grafuri'],
  ['astar', 'A* Search', 'O(E) heuristic', 'Heuristic-guided shortest path search', 'Căutare drum minim ghidată euristic', 'Graph', 'Grafuri'],
  ['krusk', 'Kruskal', 'O(E log E)', 'Minimum spanning tree via sorted edges', 'Arbore parțial minim prin sortarea muchiilor', 'Graph', 'Grafuri'],
  ['prim', 'Prim', 'O(E log V)', 'Minimum spanning tree growing from vertex', 'Arbore parțial minim crescut dintr-un nod', 'Graph', 'Grafuri'],
  ['topo', 'Topological Sort', 'O(V + E)', 'Linear ordering of a directed acyclic graph', 'Ordonare liniară a unui DAG', 'Graph', 'Grafuri'],
  ['tarjan', 'Tarjan SCC', 'O(V + E)', 'Finds strongly connected components', 'Găsește componentele tare conexe', 'Graph', 'Grafuri'],
  ['kmp', 'KMP String Search', 'O(n + m)', 'Pattern matching using prefix function', 'Potrivire șiruri cu funcție prefix', 'Strings', 'Șiruri'],
  ['rabin', 'Rabin-Karp', 'O(n + m) avg', 'Substring search using rolling hash', 'Căutare subșir cu rolling hash', 'Strings', 'Șiruri'],
  ['huff', 'Huffman Coding', 'O(n log n)', 'Lossless prefix-free data compression', 'Compresie fără pierderi cu coduri prefix', 'Compression', 'Compresie'],
  ['arr', 'Array Access', 'O(1)', 'Direct indexed element lookup in memory', 'Acces direct pe index în memorie', 'Data Structure', 'Structură de date'],
  ['hmap', 'Hash Map Lookup', 'O(1) avg', 'Key-value lookup via hash function', 'Acces cheie-valoare prin funcție hash', 'Data Structure', 'Structură de date'],
  ['stack', 'Stack (LIFO)', 'O(1) push/pop', 'Last-in, first-out linear collection', 'Colecție liniară ultimul intrat, primul ieșit', 'Data Structure', 'Structură de date'],
  ['queue', 'Queue (FIFO)', 'O(1) enqueue', 'First-in, first-out linear buffer', 'Colecție liniară primul intrat, primul ieșit', 'Data Structure', 'Structură de date'],
  ['llist', 'Linked List Insert', 'O(1) head', 'Nodes linked via pointers', 'Noduri legate prin pointeri', 'Data Structure', 'Structură de date'],
  ['bst', 'Balanced BST (AVL)', 'O(log n)', 'Self-balancing ordered binary tree', 'Arbore binar ordonat auto-echilibrat', 'Data Structure', 'Structură de date'],
  ['trie', 'Trie (Prefix Tree)', 'O(L)', 'Fast word prefix lookup of length L', 'Căutare rapidă pe prefix de lungime L', 'Data Structure', 'Structură de date'],
  ['heap', 'Binary Heap Peek', 'O(1)', 'Priority queue returning min/max root', 'Coadă cu prioritate pentru minim/maxim', 'Data Structure', 'Structură de date'],
  ['dsu', 'Union-Find (DSU)', 'O(α(n))', 'Disjoint set merging with path compression', 'Mulțimi disjuncte cu compresie de drum', 'Data Structure', 'Structură de date'],
  ['bloom', 'Bloom Filter', 'O(k)', 'Probabilistic set membership without false negatives', 'Test probabilistic fără fals-negative', 'Data Structure', 'Structură de date'],
  ['segt', 'Segment Tree', 'O(log n)', 'Range query and point update tree', 'Interogări pe intervale și actualizări', 'Data Structure', 'Structură de date'],
  ['fenw', 'Fenwick Tree (BIT)', 'O(log n)', 'Compact prefix sum update structure', 'Structură compactă pentru sume prefix', 'Data Structure', 'Structură de date'],
  ['lru', 'LRU Cache', 'O(1)', 'Evicts least recently used entry', 'Elimină elementul folosit cel mai rar', 'Caching', 'Cache'],
  ['lzw', 'LZW Compression', 'O(n)', 'Dictionary compression used in GIF', 'Compresie cu dicționar folosită la GIF', 'Compression', 'Compresie'],
  ['diffie', 'Diffie-Hellman', 'Key exchange', 'Shared secret over insecure channel', 'Schimb de cheie pe canal nesigur', 'Cryptography', 'Criptografie'],
  ['rsa', 'RSA Encryption', 'Asymmetric', 'Public-key crypto based on prime factoring', 'Criptare cu cheie publică pe factorizare', 'Cryptography', 'Criptografie'],
  ['sha', 'SHA-256', '256-bit hash', 'Cryptographic one-way message digest', 'Funcție hash criptografică unidirecțională', 'Cryptography', 'Criptografie'],
];

// CLI Commands: Linux, Git, Docker (45 × 3 = 135)
const CLI_CMDS: [id: string, cmd: string, tool: string, en: string, ro: string][] = [
  ['ls', 'ls -la', 'Linux', 'List all files including hidden with permissions', 'Afișează toate fișierele inclusiv ascunse și permisiuni'],
  ['cd', 'cd ..', 'Linux', 'Move up one parent directory', 'Urcă un nivel în directorul părinte'],
  ['pwd', 'pwd', 'Linux', 'Print current working directory path', 'Afișează calea directorului curent'],
  ['grep', 'grep -rn', 'Linux', 'Recursively search text with line numbers', 'Caută recursiv text afișând numărul liniei'],
  ['find', 'find . -name', 'Linux', 'Locate files matching a name pattern', 'Localizează fișiere după tipar de nume'],
  ['chmod', 'chmod +x', 'Linux', 'Grant executable permission to a file', 'Acordă permisiune de execuție unui fișier'],
  ['chown', 'chown user:group', 'Linux', 'Change file owner and group', 'Schimbă proprietarul și grupul fișierului'],
  ['ps', 'ps aux', 'Linux', 'Snapshot all running processes', 'Listează toate procesele active'],
  ['kill', 'kill -9 PID', 'Linux', 'Force-terminate process using SIGKILL', 'Oprește forțat procesul prin SIGKILL'],
  ['df', 'df -h', 'Linux', 'Show disk space usage in human units', 'Afișează spațiul pe disc în format lizibil'],
  ['du', 'du -sh', 'Linux', 'Show summarized directory size', 'Afișează dimensiunea totală a unui director'],
  ['tar', 'tar -xzvf', 'Linux', 'Extract a gzip-compressed tar archive', 'Extrage o arhivă tar comprimată gzip'],
  ['curl', 'curl -I', 'Linux', 'Fetch only HTTP response headers', 'Preia doar antetele răspunsului HTTP'],
  ['ssh', 'ssh -i key', 'Linux', 'Connect remotely using a private key', 'Conectare la distanță cu cheie privată'],
  ['scp', 'scp file host:', 'Linux', 'Securely copy files over SSH', 'Copiază sigur fișiere prin SSH'],
  ['top', 'top / htop', 'Linux', 'Live CPU and memory process monitor', 'Monitorizare live CPU și memorie'],
  ['tail', 'tail -f', 'Linux', 'Follow appended lines of a log file live', 'Urmărește live liniile noi dintr-un log'],
  ['ln', 'ln -s', 'Linux', 'Create a symbolic link (symlink)', 'Creează o legătură simbolică (symlink)'],
  ['awk', 'awk', 'Linux', 'Pattern scanning and column processing', 'Procesare coloane și tipare de text'],
  ['sed', 'sed -i', 'Linux', 'Stream editor modifying text in place', 'Editor de flux care modifică fișiere pe loc'],
  ['ginit', 'git init', 'Git', 'Initialize a new local Git repository', 'Inițializează un depozit Git local'],
  ['gclone', 'git clone', 'Git', 'Copy a remote repository locally', 'Clonează local un depozit la distanță'],
  ['gstat', 'git status', 'Git', 'Show working tree and staging changes', 'Afișează modificările și fișierele staged'],
  ['gadd', 'git add -p', 'Git', 'Interactively stage code hunks', 'Adaugă interactiv bucăți de cod în staging'],
  ['gcom', 'git commit -m', 'Git', 'Record staged snapshot with message', 'Salvează modificările staged cu mesaj'],
  ['gpush', 'git push', 'Git', 'Upload local commits to remote branch', 'Trimite commit-urile locale pe remote'],
  ['gpull', 'git pull', 'Git', 'Fetch and integrate remote changes', 'Descarcă și integrează modificările remote'],
  ['gfetch', 'git fetch', 'Git', 'Download remote refs without merging', 'Descarcă referințele remote fără merge'],
  ['gdiff', 'git diff', 'Git', 'Inspect line-by-line unstaged changes', 'Arată diferențele linie cu linie ne-staged'],
  ['glog', 'git log --oneline', 'Git', 'Compact one-line commit history', 'Istoric compact al commit-urilor pe o linie'],
  ['gbr', 'git branch', 'Git', 'List, create, or delete branches', 'Listează, creează sau șterge branch-uri'],
  ['gsw', 'git switch -c', 'Git', 'Create and switch to a new branch', 'Creează și comută pe un branch nou'],
  ['gmerge', 'git merge', 'Git', 'Combine another branch into current', 'Combină alt branch în cel curent'],
  ['greb', 'git rebase', 'Git', 'Reapply commits onto a new base commit', 'Reaplică commit-uri peste o nouă bază'],
  ['gstash', 'git stash', 'Git', 'Temporarily shelve uncommitted changes', 'Salvează temporar modificările necomise'],
  ['greset', 'git reset --hard', 'Git', 'Discard tracked edits back to target commit', 'Anulează modificările revenind la commit'],
  ['grev', 'git revert', 'Git', 'Create new commit undoing an older commit', 'Creează un commit nou care anulează altul'],
  ['gcher', 'git cherry-pick', 'Git', 'Apply a specific commit to current branch', 'Aplică un anumit commit pe branch-ul curent'],
  ['gblm', 'git blame', 'Git', 'Show last author for each file line', 'Arată autorul fiecărei linii din fișier'],
  ['dbuild', 'docker build -t', 'Docker', 'Build tagged container image from Dockerfile', 'Construiește o imagine Docker etichetată'],
  ['drun', 'docker run -d', 'Docker', 'Start container detached in background', 'Pornește containerul în fundal (detached)'],
  ['dps', 'docker ps -a', 'Docker', 'List all running and stopped containers', 'Listează toate containerele active și oprite'],
  ['dexec', 'docker exec -it', 'Docker', 'Open interactive shell inside container', 'Deschide shell interactiv în container'],
  ['dlogs', 'docker logs -f', 'Docker', 'Stream container stdout/stderr output', 'Urmărește live log-urile unui container'],
  ['dcomp', 'docker compose up', 'Docker', 'Start multi-container app stack', 'Pornește stiva multi-container definită'],
];

// File Extensions (45 × 3 = 135)
const EXTS: [ext: string, fullEn: string, fullRo: string, catEn: string, catRo: string][] = [
  ['.json', 'JavaScript Object Notation', 'JavaScript Object Notation', 'Data', 'Date'],
  ['.yaml', 'YAML Ain\'t Markup Language', 'YAML Ain\'t Markup Language', 'Config', 'Configurare'],
  ['.toml', 'Tom\'s Obvious Minimal Language', 'Tom\'s Obvious Minimal Language', 'Config', 'Configurare'],
  ['.xml', 'Extensible Markup Language', 'Extensible Markup Language', 'Data', 'Date'],
  ['.csv', 'Comma-Separated Values', 'Valori separate prin virgulă', 'Data', 'Date'],
  ['.tsv', 'Tab-Separated Values', 'Valori separate prin tab', 'Data', 'Date'],
  ['.sql', 'Structured Query Language script', 'Script Structured Query Language', 'Database', 'Baze de date'],
  ['.sqlite', 'Embedded SQLite database file', 'Fișier bază de date SQLite', 'Database', 'Baze de date'],
  ['.parquet', 'Apache Parquet columnar dataset', 'Set date columnar Apache Parquet', 'Data', 'Date'],
  ['.md', 'Markdown plain-text markup', 'Document Markdown', 'Document', 'Document'],
  ['.pdf', 'Portable Document Format', 'Portable Document Format', 'Document', 'Document'],
  ['.docx', 'Office Open XML Word document', 'Document Word Open XML', 'Document', 'Document'],
  ['.xlsx', 'Office Open XML spreadsheet', 'Foaie calcul Excel Open XML', 'Spreadsheet', 'Tabel'],
  ['.pptx', 'Office Open XML presentation', 'Prezentare PowerPoint Open XML', 'Presentation', 'Prezentare'],
  ['.png', 'Portable Network Graphics (lossless)', 'Imagine PNG fără pierderi', 'Image', 'Imagine'],
  ['.jpg', 'JPEG lossy compressed photo', 'Fotografie JPEG comprimată', 'Image', 'Imagine'],
  ['.webp', 'WebP modern web image format', 'Format imagine web modern WebP', 'Image', 'Imagine'],
  ['.avif', 'AV1 Image File Format', 'Format imagine AVIF', 'Image', 'Imagine'],
  ['.svg', 'Scalable Vector Graphics (XML)', 'Grafică vectorială scalabilă SVG', 'Vector', 'Vector'],
  ['.gif', 'Graphics Interchange Format', 'Imagine animată GIF', 'Image', 'Imagine'],
  ['.ico', 'Favicon / Windows icon container', 'Fișier pictogramă ICO', 'Image', 'Imagine'],
  ['.mp3', 'MPEG Audio Layer III', 'Audio comprimat MP3', 'Audio', 'Audio'],
  ['.wav', 'Waveform uncompressed audio', 'Audio necomprimat WAV', 'Audio', 'Audio'],
  ['.flac', 'Free Lossless Audio Codec', 'Audio fără pierderi FLAC', 'Audio', 'Audio'],
  ['.ogg', 'Ogg Vorbis/Opus container', 'Container audio Ogg', 'Audio', 'Audio'],
  ['.mp4', 'MPEG-4 Part 14 video container', 'Container video MP4', 'Video', 'Video'],
  ['.webm', 'WebM open web video format', 'Format video web WebM', 'Video', 'Video'],
  ['.mkv', 'Matroska multimedia container', 'Container multimedia Matroska', 'Video', 'Video'],
  ['.zip', 'ZIP compressed archive', 'Arhivă comprimată ZIP', 'Archive', 'Arhivă'],
  ['.gz', 'Gzip compressed stream', 'Fișier comprimat Gzip', 'Archive', 'Arhivă'],
  ['.7z', '7-Zip LZMA high-ratio archive', 'Arhivă comprimată 7-Zip', 'Archive', 'Arhivă'],
  ['.wasm', 'WebAssembly binary module', 'Modul binar WebAssembly', 'Binary', 'Binar'],
  ['.apk', 'Android Package installer', 'Pachet instalare Android APK', 'Mobile', 'Mobil'],
  ['.ipa', 'iOS App Store package', 'Pachet aplicație iOS IPA', 'Mobile', 'Mobil'],
  ['.exe', 'Windows Portable Executable', 'Executabil Windows PE', 'Binary', 'Binar'],
  ['.dmg', 'macOS Disk Image installer', 'Imagine disc macOS DMG', 'Installer', 'Instalare'],
  ['.deb', 'Debian / Ubuntu package file', 'Pachet Debian / Ubuntu DEB', 'Package', 'Pachet'],
  ['.rpm', 'Red Hat / Fedora package file', 'Pachet Red Hat / Fedora RPM', 'Package', 'Pachet'],
  ['.pem', 'Privacy-Enhanced Mail certificate', 'Certificat / cheie criptografică PEM', 'Security', 'Securitate'],
  ['.env', 'Environment variables config file', 'Fișier variabile de mediu', 'Config', 'Configurare'],
  ['.lock', 'Deterministic dependency lockfile', 'Fișier blocare dependențe', 'Config', 'Configurare'],
  ['.ttf', 'TrueType font file', 'Fișier font TrueType', 'Font', 'Font'],
  ['.woff2', 'Web Open Font Format 2', 'Format font web WOFF2', 'Font', 'Font'],
  ['.glb', 'Binary glTF 3D scene model', 'Model 3D binar glTF', '3D', '3D'],
  ['.onnx', 'Open Neural Network Exchange model', 'Model AI deschis ONNX', 'AI', 'IA'],
];

// Tech Milestones, Companies & Protocols (60 × 4 = 240)
const MILESTONES: [id: string, name: string, maker: string, year: number, catEn: string, catRo: string][] = [
  ['www', 'World Wide Web', 'Tim Berners-Lee', 1989, 'Web', 'Web'],
  ['linux', 'Linux Kernel', 'Linus Torvalds', 1991, 'Operating System', 'Sistem de operare'],
  ['git', 'Git VCS', 'Linus Torvalds', 2005, 'DevTools', 'Dezvoltare'],
  ['docker', 'Docker', 'Solomon Hykes', 2013, 'Containers', 'Containere'],
  ['k8s', 'Kubernetes', 'Google', 2014, 'Orchestration', 'Orchestrare'],
  ['react', 'React', 'Meta (Jordan Walke)', 2013, 'Frontend', 'Frontend'],
  ['vue', 'Vue.js', 'Evan You', 2014, 'Frontend', 'Frontend'],
  ['node', 'Node.js', 'Ryan Dahl', 2009, 'Runtime', 'Runtime'],
  ['deno', 'Deno', 'Ryan Dahl', 2018, 'Runtime', 'Runtime'],
  ['bun', 'Bun', 'Jarred Sumner', 2021, 'Runtime', 'Runtime'],
  ['vite', 'Vite', 'Evan You', 2020, 'Build Tool', 'Build'],
  ['pg', 'PostgreSQL', 'Michael Stonebraker', 1996, 'Database', 'Baze de date'],
  ['mysql', 'MySQL', 'Michael Widenius & David Axmark', 1995, 'Database', 'Baze de date'],
  ['redis', 'Redis', 'Salvatore Sanfilippo', 2009, 'Cache/DB', 'Cache/BD'],
  ['mongo', 'MongoDB', 'Dwight Merriman & Eliot Horowitz', 2009, 'NoSQL DB', 'Bază NoSQL'],
  ['sqlite', 'SQLite', 'D. Richard Hipp', 2000, 'Embedded DB', 'BD integrată'],
  ['kafka', 'Apache Kafka', 'LinkedIn (Jay Kreps et al.)', 2011, 'Streaming', 'Streaming'],
  ['nginx', 'NGINX', 'Igor Sysoev', 2004, 'Web Server', 'Server web'],
  ['iphone', 'First iPhone', 'Apple', 2007, 'Hardware', 'Hardware'],
  ['ipad', 'First iPad', 'Apple', 2010, 'Hardware', 'Hardware'],
  ['andr', 'Android 1.0', 'Google / Open Handset Alliance', 2008, 'Mobile OS', 'OS mobil'],
  ['win95', 'Windows 95', 'Microsoft', 1995, 'Operating System', 'Sistem de operare'],
  ['chrome', 'Google Chrome', 'Google', 2008, 'Browser', 'Browser'],
  ['ff', 'Mozilla Firefox', 'Mozilla Foundation', 2004, 'Browser', 'Browser'],
  ['aws', 'Amazon S3', 'Amazon Web Services', 2006, 'Cloud', 'Cloud'],
  ['github', 'GitHub', 'Tom Preston-Werner et al.', 2008, 'Platform', 'Platformă'],
  ['btc', 'Bitcoin whitepaper', 'Satoshi Nakamoto', 2008, 'Blockchain', 'Blockchain'],
  ['eth', 'Ethereum', 'Vitalik Buterin', 2015, 'Blockchain', 'Blockchain'],
  ['tf', 'TensorFlow', 'Google Brain', 2015, 'AI Framework', 'Framework IA'],
  ['torch', 'PyTorch', 'Meta AI Research', 2016, 'AI Framework', 'Framework IA'],
  ['transf', 'Transformer paper', 'Vaswani et al. (Google)', 2017, 'AI Research', 'Cercetare IA'],
  ['gpt', 'ChatGPT', 'OpenAI', 2022, 'Generative AI', 'IA generativă'],
  ['vscode', 'Visual Studio Code', 'Microsoft', 2015, 'IDE', 'IDE'],
  ['figma', 'Figma', 'Dylan Field & Evan Wallace', 2016, 'Design Tool', 'Design'],
  ['slack', 'Slack', 'Stewart Butterfield', 2013, 'Collaboration', 'Colaborare'],
  ['usb', 'USB 1.0 standard', 'Compaq, Intel, Microsoft et al.', 1996, 'Hardware', 'Hardware'],
  ['wifi', 'IEEE 802.11 (Wi-Fi)', 'IEEE', 1997, 'Networking', 'Rețelistică'],
  ['bt', 'Bluetooth 1.0', 'Ericsson SIG', 1999, 'Networking', 'Rețelistică'],
  ['ethnet', 'Ethernet', 'Robert Metcalfe (Xerox)', 1973, 'Networking', 'Rețelistică'],
  ['tcpip', 'TCP/IP adoption (ARPANET)', 'Vint Cerf & Bob Kahn', 1983, 'Networking', 'Rețelistică'],
  ['tls', 'TLS 1.0', 'IETF', 1999, 'Security', 'Securitate'],
  ['oauth', 'OAuth 2.0 RFC 6749', 'IETF', 2012, 'Security', 'Securitate'],
  ['jwt', 'JWT RFC 7519', 'IETF', 2015, 'Security', 'Securitate'],
  ['grpc', 'gRPC', 'Google', 2015, 'RPC', 'RPC'],
  ['wasm', 'WebAssembly 1.0', 'W3C', 2017, 'Web Standard', 'Standard web'],
  ['enigma', 'Turing Machine paper', 'Alan Turing', 1936, 'CS Theory', 'Teorie info'],
  ['trans', 'Point-contact transistor', 'Bardeen, Brattain & Shockley', 1947, 'Electronics', 'Electronică'],
  ['ic', 'Integrated circuit', 'Jack Kilby & Robert Noyce', 1958, 'Electronics', 'Electronică'],
  ['4004', 'Intel 4004 microprocessor', 'Intel (Faggin, Hoff)', 1971, 'CPU', 'Procesor'],
  ['mouse', 'Modern computer mouse demo', 'Douglas Engelbart', 1968, 'Peripherals', 'Periferice'],
  ['email', 'First networked @ email', 'Ray Tomlinson', 1971, 'Internet', 'Internet'],
  ['dns', 'DNS specification', 'Paul Mockapetris', 1983, 'Internet', 'Internet'],
  ['rsa77', 'RSA public-key algorithm', 'Rivest, Shamir & Adleman', 1977, 'Cryptography', 'Criptografie'],
  ['aes', 'AES encryption standard', 'Daemen & Rijmen (NIST)', 2001, 'Cryptography', 'Criptografie'],
  ['http2', 'HTTP/2 RFC 7540', 'IETF', 2015, 'Web Protocol', 'Protocol web'],
  ['http3', 'HTTP/3 over QUIC', 'IETF', 2022, 'Web Protocol', 'Protocol web'],
  ['rustfmt', 'Cargo package manager', 'Rust Team', 2014, 'Build Tool', 'Build'],
  ['npm', 'npm registry', 'Isaac Schlueter', 2010, 'Package Manager', 'Manager pachete'],
  ['tw', 'Tailwind CSS', 'Adam Wathan', 2017, 'CSS Framework', 'Framework CSS'],
  ['next', 'Next.js', 'Vercel (Guillermo Rauch)', 2016, 'Web Framework', 'Framework web'],
];

// Cloud & DevOps / CS Acronyms (50 × 2 = 100)
const ACRONYMS: [abbr: string, full: string, domainEn: string, domainRo: string][] = [
  ['API', 'Application Programming Interface', 'Software', 'Software'],
  ['SDK', 'Software Development Kit', 'Software', 'Software'],
  ['CLI', 'Command-Line Interface', 'Systems', 'Sisteme'],
  ['GUI', 'Graphical User Interface', 'UI/UX', 'UI/UX'],
  ['IDE', 'Integrated Development Environment', 'DevTools', 'Dezvoltare'],
  ['ORM', 'Object-Relational Mapping', 'Database', 'Baze de date'],
  ['CDN', 'Content Delivery Network', 'Networking', 'Rețelistică'],
  ['DNS', 'Domain Name System', 'Internet', 'Internet'],
  ['DHCP', 'Dynamic Host Configuration Protocol', 'Networking', 'Rețelistică'],
  ['TLS', 'Transport Layer Security', 'Security', 'Securitate'],
  ['SSL', 'Secure Sockets Layer', 'Security', 'Securitate'],
  ['SSH', 'Secure Shell', 'Security', 'Securitate'],
  ['CORS', 'Cross-Origin Resource Sharing', 'Web', 'Web'],
  ['CSRF', 'Cross-Site Request Forgery', 'Security', 'Securitate'],
  ['XSS', 'Cross-Site Scripting', 'Security', 'Securitate'],
  ['RBAC', 'Role-Based Access Control', 'Security', 'Securitate'],
  ['MFA', 'Multi-Factor Authentication', 'Security', 'Securitate'],
  ['SSO', 'Single Sign-On', 'Identity', 'Identitate'],
  ['VPC', 'Virtual Private Cloud', 'Cloud', 'Cloud'],
  ['IAM', 'Identity and Access Management', 'Cloud', 'Cloud'],
  ['CI/CD', 'Continuous Integration / Continuous Delivery', 'DevOps', 'DevOps'],
  ['SLA', 'Service-Level Agreement', 'Operations', 'Operațiuni'],
  ['SLO', 'Service-Level Objective', 'Operations', 'Operațiuni'],
  ['TTL', 'Time To Live', 'Networking', 'Rețelistică'],
  ['NAT', 'Network Address Translation', 'Networking', 'Rețelistică'],
  ['VPN', 'Virtual Private Network', 'Networking', 'Rețelistică'],
  ['TCP', 'Transmission Control Protocol', 'Networking', 'Rețelistică'],
  ['UDP', 'User Datagram Protocol', 'Networking', 'Rețelistică'],
  ['DOM', 'Document Object Model', 'Web', 'Web'],
  ['SSR', 'Server-Side Rendering', 'Web', 'Web'],
  ['CSR', 'Client-Side Rendering', 'Web', 'Web'],
  ['SSG', 'Static Site Generation', 'Web', 'Web'],
  ['SPA', 'Single-Page Application', 'Web', 'Web'],
  ['PWA', 'Progressive Web App', 'Web', 'Web'],
  ['GPU', 'Graphics Processing Unit', 'Hardware', 'Hardware'],
  ['TPU', 'Tensor Processing Unit', 'AI Hardware', 'Hardware IA'],
  ['NVMe', 'Non-Volatile Memory Express', 'Storage', 'Stocare'],
  ['RAID', 'Redundant Array of Independent Disks', 'Storage', 'Stocare'],
  ['BIOS', 'Basic Input/Output System', 'Firmware', 'Firmware'],
  ['UEFI', 'Unified Extensible Firmware Interface', 'Firmware', 'Firmware'],
  ['RAM', 'Random-Access Memory', 'Hardware', 'Hardware'],
  ['ROM', 'Read-Only Memory', 'Hardware', 'Hardware'],
  ['ALU', 'Arithmetic Logic Unit', 'CPU', 'Procesor'],
  ['ACID', 'Atomicity, Consistency, Isolation, Durability', 'Database', 'Baze de date'],
  ['CRUD', 'Create, Read, Update, Delete', 'Software', 'Software'],
  ['REST', 'Representational State Transfer', 'Web API', 'API Web'],
  ['RPC', 'Remote Procedure Call', 'Distributed', 'Distribuit'],
  ['LLM', 'Large Language Model', 'AI', 'IA'],
  ['RAG', 'Retrieval-Augmented Generation', 'AI', 'IA'],
  ['NLP', 'Natural Language Processing', 'AI', 'IA'],
];

function buildTechnology(lang: AppLanguage): TriviaQuestion[] {
  const CAT = 'Technology';
  const out: TriviaQuestion[] = [];

  // 1. Languages (45 × 4 = 180)
  const creators = LANGS.map((l) => l[2]);
  const langNames = LANGS.map((l) => l[1]);
  const uses = LANGS.map((l) => (lang === 'ro' ? l[5] : l[4]));
  const langExts = Array.from(new Set(LANGS.map((l) => l[6])));

  for (const [id, name, creator, year, uEn, uRo, ext] of LANGS) {
    const use = lang === 'ro' ? uRo : uEn;
    const diff: DifficultyLevel = year >= 1990 && year <= 2014 ? 'medium' : 'hard';
    out.push(
      makeQuestion({
        id: `mb-tec-lg-${id}-cr-${lang}`,
        category: CAT,
        difficulty: diff,
        language: lang,
        text: lang === 'ro' ? `Cine a creat limbajul / tehnologia ${name}?` : `Who created ${name}?`,
        correct: creator,
        distractors: pickDistractors(creator, creators, `tec-lg-cr-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} a fost creat de ${creator} în ${year} (${use}).`
            : `${name} was created by ${creator} in ${year} for ${use.toLowerCase()}.`,
      })
    );
    const yo = pickYearOptions(year, `tec-lg-yr-${id}-${lang}`, lang);
    out.push(
      makeQuestion({
        id: `mb-tec-lg-${id}-yr-${lang}`,
        category: CAT,
        difficulty: 'hard',
        language: lang,
        text: lang === 'ro' ? `În ce an a apărut pentru prima dată ${name}?` : `In what year was ${name} first released?`,
        correct: yo.correct,
        distractors: yo.distractors,
        explanation:
          lang === 'ro'
            ? `${name} a debutat în ${year}, dezvoltat de ${creator}.`
            : `${name} first appeared in ${year}, created by ${creator}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-lg-${id}-use-${lang}`,
        category: CAT,
        difficulty: 'easy',
        language: lang,
        text: lang === 'ro' ? `Pentru ce este cel mai des folosit ${name}?` : `What is ${name} primarily known for?`,
        correct: use,
        distractors: pickDistractors(use, uses, `tec-lg-use-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} (${ext}) este utilizat în special pentru: ${use}.`
            : `${name} (${ext}) is best known for: ${use}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-lg-${id}-ext-${lang}`,
        category: CAT,
        difficulty: 'easy',
        language: lang,
        text: lang === 'ro' ? `Ce extensie standard folosesc fișierele ${name}?` : `Which standard file extension is used for ${name} source files?`,
        correct: ext,
        distractors: pickDistractors(ext, langExts, `tec-lg-ext-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Fișierele sursă ${name} folosesc uzual extensia ${ext}.`
            : `${name} source files typically use the ${ext} extension.`,
      })
    );
  }

  // 2. HTTP codes (38 × 3 = 114)
  const hNames = HTTP_CODES.map((h) => (lang === 'ro' ? h[2] : h[1]));
  const hCodes = HTTP_CODES.map((h) => h[0]);
  const hClasses = Array.from(new Set(HTTP_CODES.map((h) => (lang === 'ro' ? h[4] : h[3]))));

  for (const [code, nEn, nRo, cEn, cRo] of HTTP_CODES) {
    const label = lang === 'ro' ? nRo : nEn;
    const cls = lang === 'ro' ? cRo : cEn;
    out.push(
      makeQuestion({
        id: `mb-tec-hp-${code}-n-${lang}`,
        category: CAT,
        difficulty: code === '200' || code === '404' || code === '500' ? 'easy' : 'medium',
        language: lang,
        text: lang === 'ro' ? `Ce semnifică codul HTTP ${code}?` : `What does HTTP status code ${code} mean?`,
        correct: label,
        distractors: pickDistractors(label, hNames, `tec-hp-n-${code}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Codul HTTP ${code} (${label}) face parte din clasa ${cls}.`
            : `HTTP ${code} (${label}) belongs to the ${cls} class.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-hp-${code}-c-${lang}`,
        category: CAT,
        difficulty: 'hard',
        language: lang,
        text: lang === 'ro' ? `Ce cod HTTP corespunde stării „${label}”?` : `Which HTTP status code represents "${label}"?`,
        correct: code,
        distractors: pickDistractors(code, hCodes, `tec-hp-c-${code}-${lang}`),
        explanation:
          lang === 'ro'
            ? `„${label}” este definit prin codul de stare HTTP ${code}.`
            : `"${label}" maps to HTTP status code ${code}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-hp-${code}-cl-${lang}`,
        category: CAT,
        difficulty: 'easy',
        language: lang,
        text: lang === 'ro' ? `În ce categorie intră codul HTTP ${code}?` : `Which class does HTTP status code ${code} belong to?`,
        correct: cls,
        distractors: pickDistractors(cls, hClasses, `tec-hp-cl-${code}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Codul ${code} (${label}) este clasificat ca ${cls}.`
            : `Status ${code} (${label}) is categorized under ${cls}.`,
      })
    );
  }

  // 3. Ports (35 × 3 = 105)
  const pNums = PORTS.map((p) => p[0]);
  const pProtos = PORTS.map((p) => p[1]);
  const pPurps = PORTS.map((p) => (lang === 'ro' ? p[3] : p[2]));

  for (const [port, proto, purpEn, purpRo, trans] of PORTS) {
    const purp = lang === 'ro' ? purpRo : purpEn;
    out.push(
      makeQuestion({
        id: `mb-tec-pt-${port}-p-${lang}`,
        category: CAT,
        difficulty: ['22', '80', '443'].includes(port) ? 'easy' : 'hard',
        language: lang,
        text: lang === 'ro' ? `Ce serviciu folosește implicit portul ${port}?` : `Which service uses default port ${port}?`,
        correct: proto,
        distractors: pickDistractors(proto, pProtos, `tec-pt-p-${port}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Portul ${port} (${trans}) este asociat cu ${proto}: ${purp}.`
            : `Port ${port} (${trans}) is used by ${proto}: ${purp}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-pt-${port}-n-${lang}`,
        category: CAT,
        difficulty: ['SSH', 'HTTP', 'HTTPS'].includes(proto) ? 'easy' : 'hard',
        language: lang,
        text: lang === 'ro' ? `Care este portul implicit pentru ${proto}?` : `What is the default network port for ${proto}?`,
        correct: port,
        distractors: pickDistractors(port, pNums, `tec-pt-n-${port}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${proto} funcționează implicit pe portul ${port} (${trans}).`
            : `${proto} defaults to port ${port} (${trans}).`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-pt-${port}-u-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text: lang === 'ro' ? `La ce este utilizat protocolul ${proto}?` : `What is ${proto} primarily used for?`,
        correct: purp,
        distractors: pickDistractors(purp, pPurps, `tec-pt-u-${port}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${proto} (port ${port}) asigură: ${purp}.`
            : `${proto} (port ${port}) handles: ${purp}.`,
      })
    );
  }

  // 4. Algorithms & DS (40 × 3 = 120)
  const algoNames = ALGOS.map((a) => a[1]);
  const bigOPool = Array.from(new Set(ALGOS.map((a) => a[2])));
  const algoRoles = ALGOS.map((a) => (lang === 'ro' ? a[4] : a[3]));

  for (const [id, name, bigO, rEn, rRo, cEn, cRo] of ALGOS) {
    const role = lang === 'ro' ? rRo : rEn;
    const cat = lang === 'ro' ? cRo : cEn;
    out.push(
      makeQuestion({
        id: `mb-tec-al-${id}-o-${lang}`,
        category: CAT,
        difficulty: 'hard',
        language: lang,
        text: lang === 'ro' ? `Ce complexitate temporală / tip caracterizează ${name}?` : `What time complexity or property characterizes ${name}?`,
        correct: bigO,
        distractors: pickDistractors(bigO, bigOPool, `tec-al-o-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} (${cat}) are caracteristica: ${bigO}.`
            : `${name} (${cat}) is characterized by ${bigO}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-al-${id}-r-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text: lang === 'ro' ? `Ce face „${name}” în informatică?` : `What is "${name}" used for in computer science?`,
        correct: role,
        distractors: pickDistractors(role, algoRoles, `tec-al-r-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} (${bigO}) este utilizat pentru: ${role}.`
            : `${name} (${bigO}) is used for: ${role}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-al-${id}-n-${lang}`,
        category: CAT,
        difficulty: 'hard',
        language: lang,
        text: lang === 'ro' ? `Ce algoritm/structură corespunde descrierii: ${role}?` : `Which algorithm or structure matches: ${role}?`,
        correct: name,
        distractors: pickDistractors(name, algoNames, `tec-al-n-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Răspunsul corect este ${name}, din categoria ${cat}.`
            : `The correct answer is ${name}, categorized under ${cat}.`,
      })
    );
  }

  // 5. CLI commands (45 × 3 = 135)
  const cmds = CLI_CMDS.map((c) => c[1]);
  const cmdDescs = CLI_CMDS.map((c) => (lang === 'ro' ? c[4] : c[3]));

  for (const [id, cmd, tool, dEn, dRo] of CLI_CMDS) {
    const desc = lang === 'ro' ? dRo : dEn;
    out.push(
      makeQuestion({
        id: `mb-tec-cl-${id}-d-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text: lang === 'ro' ? `Ce efect are comanda \`${cmd}\` (${tool})?` : `What does the ${tool} command \`${cmd}\` do?`,
        correct: desc,
        distractors: pickDistractors(desc, cmdDescs, `tec-cl-d-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `În ${tool}, comanda \`${cmd}\`: ${desc}.`
            : `In ${tool}, \`${cmd}\` performs: ${desc}.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-cl-${id}-c-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text: lang === 'ro' ? `Ce comandă ${tool} folosești pentru: ${desc}?` : `Which ${tool} command should you run to: ${desc}?`,
        correct: cmd,
        distractors: pickDistractors(cmd, cmds, `tec-cl-c-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Comanda corectă este \`${cmd}\`.`
            : `The matching ${tool} command is \`${cmd}\`.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-cl-${id}-t-${lang}`,
        category: CAT,
        difficulty: 'easy',
        language: lang,
        text: lang === 'ro' ? `Cărui instrument aparține comanda \`${cmd}\`?` : `Which tool owns the command \`${cmd}\`?`,
        correct: tool,
        distractors: pickDistractors(tool, ['Linux', 'Git', 'Docker', 'Kubernetes', 'npm'], `tec-cl-t-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Comanda \`${cmd}\` face parte din suita ${tool}.`
            : `\`${cmd}\` is a standard ${tool} command.`,
      })
    );
  }

  // 6. File extensions (45 × 3 = 135)
  const extNames = EXTS.map((e) => e[0]);
  const extFulls = EXTS.map((e) => (lang === 'ro' ? e[2] : e[1]));
  const extCats = Array.from(new Set(EXTS.map((e) => (lang === 'ro' ? e[4] : e[3]))));

  for (const [ext, fEn, fRo, cEn, cRo] of EXTS) {
    const full = lang === 'ro' ? fRo : fEn;
    const cat = lang === 'ro' ? cRo : cEn;
    const key = ext.replace('.', '');
    out.push(
      makeQuestion({
        id: `mb-tec-ex-${key}-f-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text: lang === 'ro' ? `Ce tip de fișier are extensia ${ext}?` : `What does the file extension ${ext} stand for?`,
        correct: full,
        distractors: pickDistractors(full, extFulls, `tec-ex-f-${key}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Extensia ${ext} indică ${full} (categorie: ${cat}).`
            : `${ext} represents ${full} (${cat}).`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-ex-${key}-e-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text: lang === 'ro' ? `Ce extensie corespunde formatului „${full}”?` : `Which extension matches "${full}"?`,
        correct: ext,
        distractors: pickDistractors(ext, extNames, `tec-ex-e-${key}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Formatul ${full} utilizează extensia ${ext}.`
            : `${full} uses the ${ext} file extension.`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-ex-${key}-c-${lang}`,
        category: CAT,
        difficulty: 'easy',
        language: lang,
        text: lang === 'ro' ? `În ce categorie intră fișierele cu extensia ${ext}?` : `Which category do ${ext} files belong to?`,
        correct: cat,
        distractors: pickDistractors(cat, extCats, `tec-ex-c-${key}-${lang}`),
        explanation:
          lang === 'ro'
            ? `Fișierele ${ext} (${full}) fac parte din categoria ${cat}.`
            : `${ext} (${full}) is categorized under ${cat}.`,
      })
    );
  }

  // 7. Milestones (60 × 3 = 180)
  const mMakers = MILESTONES.map((m) => m[2]);
  const mCats = Array.from(new Set(MILESTONES.map((m) => (lang === 'ro' ? m[5] : m[4]))));

  for (const [id, name, maker, year, cEn, cRo] of MILESTONES) {
    const cat = lang === 'ro' ? cRo : cEn;
    out.push(
      makeQuestion({
        id: `mb-tec-ms-${id}-m-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text: lang === 'ro' ? `Cine a creat sau lansat ${name}?` : `Who created or originally launched ${name}?`,
        correct: maker,
        distractors: pickDistractors(maker, mMakers, `tec-ms-m-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} (${cat}) a fost lansat de ${maker} în ${year}.`
            : `${name} (${cat}) was created by ${maker} in ${year}.`,
      })
    );
    const yo = pickYearOptions(year, `tec-ms-y-${id}-${lang}`, lang);
    out.push(
      makeQuestion({
        id: `mb-tec-ms-${id}-y-${lang}`,
        category: CAT,
        difficulty: 'hard',
        language: lang,
        text: lang === 'ro' ? `În ce an a fost lansat / publicat ${name}?` : `In what year was ${name} launched or published?`,
        correct: yo.correct,
        distractors: yo.distractors,
        explanation:
          lang === 'ro'
            ? `${name} datează din anul ${year} (${maker}).`
            : `${name} dates back to ${year} (${maker}).`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-ms-${id}-c-${lang}`,
        category: CAT,
        difficulty: 'easy',
        language: lang,
        text: lang === 'ro' ? `Din ce domeniu tehnologic face parte ${name}?` : `Which technology category best fits ${name}?`,
        correct: cat,
        distractors: pickDistractors(cat, mCats, `tec-ms-c-${id}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${name} este o referință în categoria ${cat}.`
            : `${name} belongs to the ${cat} category.`,
      })
    );
  }

  // 8. Acronyms (50 × 2 = 100)
  const acAbbrs = ACRONYMS.map((a) => a[0]);
  const acFulls = ACRONYMS.map((a) => a[1]);

  for (const [abbr, full, dEn, dRo] of ACRONYMS) {
    const dom = lang === 'ro' ? dRo : dEn;
    const key = abbr.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    out.push(
      makeQuestion({
        id: `mb-tec-ac-${key}-f-${lang}`,
        category: CAT,
        difficulty: 'easy',
        language: lang,
        text: lang === 'ro' ? `De la ce vine acronimul IT „${abbr}”?` : `What does the tech acronym "${abbr}" stand for?`,
        correct: full,
        distractors: pickDistractors(full, acFulls, `tec-ac-f-${key}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${abbr} înseamnă ${full} (${dom}).`
            : `${abbr} stands for ${full} (${dom}).`,
      })
    );
    out.push(
      makeQuestion({
        id: `mb-tec-ac-${key}-a-${lang}`,
        category: CAT,
        difficulty: 'medium',
        language: lang,
        text: lang === 'ro' ? `Ce acronim corespunde expresiei „${full}”?` : `Which acronym stands for "${full}"?`,
        correct: abbr,
        distractors: pickDistractors(abbr, acAbbrs, `tec-ac-a-${key}-${lang}`),
        explanation:
          lang === 'ro'
            ? `${full} este abreviat standard ca ${abbr}.`
            : `${full} is commonly abbreviated as ${abbr}.`,
      })
    );
  }

  // Avoid unused var lint
  void langNames;
  return out;
}

export const TECHNOLOGY_MEGA_EN = buildTechnology('en');
export const TECHNOLOGY_MEGA_RO = buildTechnology('ro');
