/* PREVIEW content used by local.js: topics, check questions and learning links.
   Written for this product: have lecturers review the topics and questions. Your backend keeps its own
   question bank and never sends correct answers to the browser. Open every link before adding it. */
(() => {
if (window.CONFIG.mode !== 'local') return;

/* each topic: [slug, label, 'keyword|keyword', question, question]
   each question: [text, correct answer, wrong answer, wrong answer] (shuffled when shown) */
const RAW = {
cos101: [
 ['parts','Hardware and software','hardware|software|peripheral|input device|output device|motherboard|components of a computer',
  ['Which of these is software?','A web browser','A keyboard','A memory chip'],
  ['Which part carries out a program’s instructions?','The processor','The monitor','The power cable']],
 ['data','How computers represent data','binary|number system|bits|bytes|hexadecimal|ascii|data representation',
  ['What is the binary number 101 in decimal?','5','3','101'],
  ['How many bits are in one byte?','8','4','16']],
 ['net','The internet and computing areas','internet|world wide web|history of computing|generations of computers|applications of computers|web browser',
  ['How do the internet and the web differ?','The web is a service that runs on the internet','They are two names for one cable','The internet only exists inside the web'],
  ['What does a web browser do?','Requests pages and displays them','Stores every website','Supplies the electricity for a network']]
],
cos102: [
 ['algo','Algorithms and pseudocode','algorithm|pseudocode|problem solving|problem-solving|step by step',
  ['What must a good algorithm eventually do?','Finish with a result','Run forever','Use as many steps as possible'],
  ['What is pseudocode?','A plain outline of the steps in a program','Code that has been encrypted','An error in a program']],
 ['flow','Flowcharts','flowchart|flow chart|flow diagram|decision box|flowcharting',
  ['Which flowchart shape usually shows a decision?','Diamond','Rectangle','Oval'],
  ['What do the arrows in a flowchart show?','The order of the steps','The size of the data','The name of the author']],
 ['control','Decisions and repetition','loop|iteration|selection|repetition|control structure|if statement|conditional',
  ['A total starts at 0 and a loop adds 2 three times. What is the total?','6','2','5'],
  ['Which structure chooses between two paths?','Selection, such as if and else','Sequence only','A comment']]
],
mth101: [
 ['sets','Sets','set theory|union|intersection|subset|venn|universal set',
  ['A = {1, 2, 3} and B = {3, 4}. What is the intersection of A and B?','{3}','{1, 2, 3, 4}','{1, 2}'],
  ['What is the union of {1, 2} and {2, 3}?','{1, 2, 3}','{2}','{1, 3}']],
 ['algebra','Equations and functions','quadratic|equation|polynomial|inequality|indices|logarithm|functions',
  ['What are the solutions of x² − 5x + 6 = 0?','x = 2 and x = 3','x = −2 and x = −3','x = 1 and x = 6'],
  ['If f(x) = 2x + 1, what is f(4)?','9','8','7']],
 ['trig','Trigonometry and sequences','trigonometry|sine|cosine|tangent|arithmetic progression|geometric progression|binomial|sequences and series',
  ['What is the value of sin 90°?','1','0','0.5'],
  ['Which number comes next: 3, 6, 12, 24?','48','36','30']]
],
sta111: [
 ['centre','Mean, median and mode','median|mean|central tendency|averages|modal',
  ['What is the median of 7, 3 and 9?','7','3','9'],
  ['What is the mean of 2, 4 and 9?','5','4','9']],
 ['spread','Measures of spread','variance|standard deviation|dispersion|quartile|interquartile',
  ['What is the range of 4, 10 and 6?','6','10','4'],
  ['What does a larger standard deviation suggest?','The values are more spread out','The values are all equal','There are fewer values']],
 ['present','Presenting data','histogram|bar chart|pie chart|frequency distribution|frequency table|presentation of data|sampling',
  ['Which chart shows how often values fall into number ranges?','A histogram','A flowchart','An organisation chart'],
  ['What is the frequency of a value?','How many times it occurs','How large it is','Its distance from zero']]
],
cos201: [
 ['vars','Variables and data types','variable|data type|integer|string|operator|declaration|assignment statement',
  ['x is set to 5, then x = x + 2 runs. What is x?','7','5','2'],
  ['Which of these is a string?','"42" written inside quotation marks','42 without quotation marks','true']],
 ['control','Conditions and loops','for loop|while loop|if statement|conditional|control flow|iteration|looping',
  ['i starts at 0 and increases by 1. How many times does a loop run while i < 3?','3','2','4'],
  ['When does the else part of an if statement run?','When the condition is false','Every time','Before the condition is checked']],
 ['func','Functions and arrays','function|parameter|return value|arrays|array|recursion',
  ['In C, Java, Python and JavaScript, what is the index of the first item in an array or list?','0','1','−1'],
  ['What is a parameter?','A named input to a function','A kind of loop','A saved file']]
],
cos202: [
 ['classes','Classes and objects','classes|objects|classes and objects|object-oriented|object oriented|constructor|instance',
  ['What is an object?','An instance created from a class','A comment in the code','A type of file only'],
  ['What is a constructor used for?','Setting up a new object','Deleting the program','Drawing a flowchart']],
 ['oop','Inheritance and encapsulation','inheritance|encapsulation|polymorphism|subclass|superclass|abstraction',
  ['What does encapsulation do?','Controls access to an object’s data through its methods','Copies every object twice','Removes the need for functions'],
  ['What does a subclass get from its superclass?','Attributes and behaviour it can reuse or change','Nothing at all','Only the file name']],
 ['errors','Exceptions and files','exception|try catch|error handling|file handling|file input|file output|debugging',
  ['What is exception handling for?','Responding to errors that occur while a program runs','Making a program longer','Choosing screen colours'],
  ['Why close a file after using it?','To release it and make sure writes are saved','To delete its contents','To rename it']]
],
csc203: [
 ['logic','Logic','propositional logic|truth table|predicate|logical connective|proposition|boolean logic',
  ['When is "p AND q" true?','Only when both p and q are true','When either one is true','Only when both are false'],
  ['What is NOT (true)?','false','true','undefined by logic']],
 ['sets','Sets, relations and functions','relation|set theory|injective|surjective|cartesian product|equivalence relation',
  ['How many subsets does a set with 3 items have?','8','3','6'],
  ['What must a function do for each input in its domain?','Give exactly one output','Give two outputs','Give no output']],
 ['graphs','Graphs and trees','graph theory|vertices|vertex|edges|trees|directed graph|adjacency',
  ['What does a graph consist of?','Vertices and edges','Rows and fonts','Loops and strings'],
  ['How many edges does a tree with 5 vertices have?','4','5','6']]
],
ift211: [
 ['gates','Logic gates','logic gate|logic gates|nand|nor gate|xor|inverter',
  ['When does an AND gate output 1?','When all its inputs are 1','When any input is 1','When all inputs are 0'],
  ['When does a two-input XOR gate output 1?','When the inputs differ','When the inputs match','Never']],
 ['bool','Boolean algebra','boolean algebra|karnaugh|de morgan|minterm|maxterm|boolean expression',
  ['Using Boolean algebra, what is A + A?','A','2A','0'],
  ['Which equals NOT (A AND B)?','(NOT A) OR (NOT B)','(NOT A) AND (NOT B)','A OR B']],
 ['circuits','Combinational and sequential circuits','flip-flop|flip flop|multiplexer|adder|combinational|sequential circuit|register|counter circuit',
  ['What can a flip-flop store?','One bit','One file','One byte'],
  ['What does a half adder produce?','A sum and a carry','Only a product','A memory address']]
],
ift212: [
 ['cpu','The processor and instructions','processor|instruction set|fetch execute|fetch-execute|arithmetic logic unit|control unit|pipelining|pipeline',
  ['What is the first stage of the basic instruction cycle?','Fetch','Store','Print'],
  ['Which unit performs addition and comparisons?','The arithmetic logic unit','The power supply','The keyboard controller']],
 ['memory','The memory hierarchy','cache|memory hierarchy|ram|rom|main memory|virtual memory|secondary storage',
  ['Which is usually fastest to access?','A processor register','Main memory','A hard disk'],
  ['Why does a computer use cache?','To keep frequently used data close to the processor','To store files permanently','To cool the processor']],
 ['io','Input, output and buses','bus|interrupt|input/output|i/o|dma|direct memory access|peripherals',
  ['What does an interrupt do?','Signals the processor that something needs attention','Erases memory','Increases screen size'],
  ['What is a bus in a computer?','A shared path that carries signals between parts','A storage disk','A programming language']]
],
sen201: [
 ['reqs','Requirements','requirement|requirements|stakeholder|use case|user story|requirements elicitation',
  ['Which is a testable requirement?','The system must reject a score above 100','The system should be nice','Users will love the system'],
  ['Why speak to stakeholders?','To learn what the software needs to do','To avoid writing tests','To choose a font']],
 ['process','Development processes and design','software process|waterfall|agile|scrum|design pattern|software design|uml|life cycle|lifecycle',
  ['How does an agile approach usually deliver software?','In small increments with regular feedback','All at once after several years','Without talking to users'],
  ['What does modular design help with?','Changing one part with less effect on others','Making every part depend on every other part','Removing the need to test']],
 ['testing','Testing and maintenance','testing|unit test|integration test|maintenance|version control|verification|validation',
  ['What does a unit test check?','A small piece of code on its own','The company’s sales','Only the screen layout'],
  ['Why use version control?','To track changes and recover earlier versions','To speed up the processor','To replace requirements']]
],
ent211: [
 ['problem','Finding a real problem','opportunity|problem identification|customer discovery|market research|entrepreneurship|target customer',
  ['What is the best first question about a new idea?','Who has this problem, and how do they cope now?','What colour is the logo?','How large is the office?'],
  ['Which gives stronger evidence of need?','People describing a recent time the problem cost them','Friends saying the idea sounds cool','The founder liking it']],
 ['model','Business model and value','business model|value proposition|revenue|pricing|cost structure|business plan|lean canvas',
  ['What is a value proposition?','Why a customer would choose the product','The founder’s salary','The number of rooms in the office'],
  ['A product earns ₦500 per sale and costs ₦300 to deliver. What is left per sale before other costs?','₦200','₦800','₦300']],
 ['mvp','Testing and launching','minimum viable product|prototype|mvp|idea validation|startup|launch|pitch',
  ['What is a minimum viable product for?','Learning from real users with the least necessary work','Shipping every possible feature','Avoiding feedback'],
  ['An early test shows that no one wants a feature. What is sensible?','Use the evidence to change or drop it','Hide the result','Build more of it']]
],
csc301: [
 ['linear','Lists, stacks and queues','linked list|stack|queue|array list|fifo|lifo',
  ['Which structure serves first in, first out?','A queue','A stack','A set'],
  ['Which item does a stack remove first?','The one added most recently','The one added first','The smallest one']],
 ['trees','Trees and graphs','binary tree|binary search tree|heap|tree traversal|graph traversal|breadth-first|depth-first',
  ['In a binary search tree, where do smaller keys go?','To the left','To the right','Always at the root'],
  ['Which search of a graph visits near vertices before far ones?','Breadth-first search','Depth-first search','Binary search']],
 ['hash','Hashing, searching and sorting','hash table|hashing|sorting|binary search|merge sort|quick sort|quicksort|collision',
  ['What is a hash table good at?','Finding a value by its key quickly on average','Keeping items sorted automatically','Using no memory'],
  ['What is a hash collision?','Two keys mapping to the same position','Two programs closing','A table with no keys']]
],
csc308: [
 ['process','Processes and scheduling','processes|process management|process scheduling|scheduling|thread|context switch|cpu scheduling',
  ['What is a process?','A program that is running','A network cable','A folder'],
  ['What does the scheduler decide?','Which ready task runs next','What the user types','The screen brightness']],
 ['memory','Memory management','paging|virtual memory|segmentation|memory management|page fault|swapping',
  ['What does virtual memory give a process?','Its own view of memory addresses','A second keyboard','A faster network'],
  ['What causes a page fault?','Accessing a page that is not currently in memory','Closing a window','Saving a file name']],
 ['sync','Files, concurrency and deadlock','file system|deadlock|semaphore|mutex|synchronisation|synchronization|concurrency|critical section',
  ['Why use a lock between threads?','To protect shared data from conflicting changes','To make the disk larger','To hide the program'],
  ['What is a deadlock?','Tasks waiting on each other so none can continue','A deleted file','A very fast loop']]
],
csc309: [
 ['search','Search and problem solving','heuristic|state space|search algorithm|a* search|minimax|intelligent agent',
  ['What is a heuristic in search?','An estimate that guides the search','A guaranteed final answer','A type of database'],
  ['Which search expands the shallowest unexplored states first?','Breadth-first search','Depth-first search','Random guessing']],
 ['knowledge','Knowledge and reasoning','knowledge representation|inference|expert system|reasoning|bayes|rule-based',
  ['What does an inference step do?','Derives a new conclusion from known facts and rules','Deletes the facts','Prints the code'],
  ['Which parts does a rule-based expert system combine?','A knowledge base and an inference engine','A monitor and a printer','A router and a switch']],
 ['learning','Machine learning','machine learning|supervised|unsupervised|training data|classification|neural network|regression|overfitting',
  ['What does supervised learning use?','Examples with known answers','No data at all','Only the screen layout'],
  ['Why test a model on data it has not seen?','To estimate how well it generalises','To make training slower','To hide its errors']]
],
cyb201: [
 ['basics','Security principles and threats','confidentiality|integrity|availability|threat|vulnerability|security risk|malware|phishing|social engineering',
  ['What does confidentiality protect?','Information from people not allowed to see it','The speed of a computer','The colour of a page'],
  ['What is phishing?','Tricking someone into revealing information or acting unsafely','Repairing a network','Compressing a file']],
 ['access','Authentication and access control','authentication|authorisation|authorization|access control|password|multi-factor|two-factor|privilege',
  ['What does authentication check?','Who someone is','What a page looks like','How large a file is'],
  ['What is least privilege?','Giving only the access a task needs','Giving everyone administrator access','Removing all passwords']],
 ['crypto','Encryption and defence','cryptography|encryption|decryption|hashing|firewall|digital signature|incident response',
  ['How should passwords be stored?','As salted, slow hashes','As plain text','In the web address'],
  ['What does a firewall do?','Filters network traffic according to rules','Writes passwords for users','Cools a server']]
],
dts304: [
 ['keys','Tables and keys','relational model|primary key|foreign key|database|entity relationship|er diagram|relation schema',
  ['What does a primary key do?','Identifies each row uniquely','Encrypts a table','Sorts the whole database'],
  ['What does a foreign key do?','Links a row to a key in another table','Deletes rows','Names the database']],
 ['sql','SQL queries','sql|select statement|join|query|queries|group by|where clause',
  ['Which keyword filters rows?','WHERE','PAINT','OPEN'],
  ['What does a JOIN do?','Combines rows from related tables','Deletes a table','Renames a column']],
 ['design','Normalisation and transactions','normalisation|normalization|normal form|transaction|acid|functional dependency|redundancy',
  ['What does normalisation mainly reduce?','Repeated data','The number of users','Screen size'],
  ['What happens if a transaction is rolled back?','Its changes are undone','It is saved twice','The database is deleted']]
],
ict305: [
 ['models','Network models and protocols','osi|tcp/ip|protocol|layers|tcp|udp|data communication|transmission',
  ['Which protocol provides ordered, reliable delivery?','TCP','UDP','HTML'],
  ['What is a protocol?','An agreed set of rules for communication','A type of cable only','A user account']],
 ['address','IP addressing','ip address|subnet|subnetting|ipv4|ipv6|cidr|network mask',
  ['How many usable host addresses does an IPv4 /26 network have?','62','64','30'],
  ['What is the subnet mask for /24?','255.255.255.0','255.255.0.0','255.0.0.0']],
 ['devices','Devices and services','router|network switch|switches|dns|dhcp|lan|wan|routing|network topology',
  ['Which device forwards traffic between networks?','A router','A monitor','A keyboard'],
  ['What does DNS do?','Translates domain names into records such as IP addresses','Charges devices','Encrypts every disk']]
],
csc322: [
 ['landscape','Emerging technologies','emerging technologies|cloud computing|internet of things|blockchain|artificial reality|virtual reality|quantum computing|edge computing',
  ['What does cloud computing provide?','Computing resources over a network on demand','Weather forecasts only','A replacement for electricity'],
  ['What is the Internet of Things?','Physical devices that sense or act and exchange data','A list of websites','A type of printer paper']],
 ['evaluate','Judging a new tool','technology evaluation|feasibility|adoption|trade-off|technology assessment',
  ['What should come first when judging a new tool?','The problem it needs to solve','How popular its name is','The colour of its website'],
  ['How can a claim about a tool be checked fairly?','A small experiment with a clear measure','Repeating the advertisement','Asking only its seller']],
 ['innovation','Innovation practice','innovation|prototyping|design thinking|research and development|intellectual property',
  ['What is a prototype for?','Testing an idea early','Proving no changes are needed','Replacing user feedback'],
  ['In design thinking, what does the empathy stage focus on?','Understanding the people affected','Writing the final code','Setting the sale price']]
],
csc401: [
 ['bigo','Complexity analysis','big o|time complexity|space complexity|asymptotic|complexity analysis|worst case',
  ['What does Big O notation describe?','How cost grows as input size grows','The number of code comments','The screen resolution'],
  ['What is the time cost of checking every item once in a list of n items?','O(n)','O(1)','O(log n)']],
 ['design','Algorithm design methods','divide and conquer|dynamic programming|greedy|backtracking|recurrence',
  ['What does divide and conquer do?','Splits a problem into smaller ones and combines the results','Deletes half the answers','Tries inputs at random only'],
  ['When is dynamic programming useful?','When smaller subproblems repeat','When there is no problem','Only for drawing graphics']],
 ['classic','Searching, graphs and hard problems','shortest path|dijkstra|np-complete|np complete|spanning tree|binary search',
  ['What does binary search require?','Sorted data','Data with no numbers','Exactly ten items'],
  ['What kind of edge weights does Dijkstra’s algorithm require?','Non-negative weights','Negative weights only','No weights may be equal']]
],
csc402: [
 ['privacy','Privacy and data protection','privacy|data protection|consent|personal data|surveillance|ndpr',
  ['Which follows data minimisation?','Collecting only what the purpose needs','Collecting everything in case it is useful','Sharing data by default'],
  ['What should informed consent be?','Freely given with a clear explanation','Assumed from silence','Hidden in unrelated text']],
 ['law','Law and intellectual property','intellectual property|copyright|patent|software licence|software license|cybercrime|legal',
  ['What does copyright generally protect in software?','The expression, such as the source code','Every idea anyone may have','The electricity used'],
  ['What does an open-source licence set out?','The terms for using, changing and sharing the code','That no terms exist','The price of the computer']],
 ['ethics','Professional ethics','ethics|ethical|professional conduct|code of conduct|responsibility|bias',
  ['You find a flaw that exposes user records. What is the responsible step?','Report it to those who can fix it without exploiting it','Download the records to prove it','Post the records online'],
  ['Why check an automated decision system for bias?','It may treat groups unfairly','Bias makes the code shorter','Checks are only for hardware']]
],
ins401: [
 ['plan','Scope and planning','project scope|work breakdown|project charter|milestone|deliverable|project planning|stakeholder',
  ['What does project scope describe?','What is and is not included','Only the team name','The office furniture'],
  ['What is a milestone?','A significant point used to track progress','A programming error','A payment card']],
 ['schedule','Scheduling and cost','gantt|critical path|project schedule|cost estimation|budget|pert',
  ['What happens if a task on the critical path is delayed, with nothing else changed?','The finish date is delayed','The project finishes earlier','Nothing can ever be affected'],
  ['What does a Gantt chart show?','Tasks across time','Database keys','Network addresses']],
 ['team','Teams, risk and agile work','risk management|agile|scrum|sprint|project team|communication plan',
  ['What is a project risk?','An uncertain event that could affect the project','A finished task','A team member’s name'],
  ['What is a sprint in Scrum?','A fixed period for producing a usable increment','A race between computers','The final report']]
],
cos409: [
 ['question','Research questions and literature','research question|literature review|hypothesis|problem statement|research gap',
  ['Which is a focused research question?','How does reminder timing affect attendance in one department?','Is technology good?','What is everything about computers?'],
  ['What is a literature review for?','Showing what is known and where the gap is','Copying other work','Listing favourite books']],
 ['method','Methods and data','methodology|qualitative|quantitative|survey|questionnaire|sampling|experiment|research design',
  ['Which is quantitative data?','The number of minutes spent on a task','A description of how a person felt','A free-text opinion'],
  ['Why describe your method clearly?','So others can judge and repeat the work','To make the report longer','To hide the results']],
 ['report','Technical writing and citation','technical report|citation|referencing|plagiarism|abstract|apa|ieee',
  ['What does an abstract do?','Summarises the work briefly','Lists every source in full','Replaces the results'],
  ['When must a source be cited?','When its ideas or words are used','Only when copying a whole book','Never for websites']]
]};

const topics = Object.entries(RAW).flatMap(([course, list]) => list.map(([slug, label, keys, ...questions]) =>
  ({ id:`${course}.${slug}`, course, label, keys:keys.split('|'), questions })));

/* [id, course, title, provider, url, cost]. Add 'paid' only for resources that ask for payment. */
const resources = [
 ['cs50','cos101','CS50x: Introduction to Computer Science','Harvard University','https://cs50.harvard.edu/x/','free'],
 ['cs50p','cos102','CS50P: Introduction to Programming with Python','Harvard University','https://cs50.harvard.edu/python/','free'],
 ['algebra','mth101','College Algebra 2e (open textbook)','OpenStax','https://openstax.org/books/college-algebra-2e/pages/preface','free'],
 ['stats','sta111','Free statistics course','freeCodeCamp','https://www.freecodecamp.org/news/free-statistics-course/','free'],
 ['jsarr','cos201','Array methods','The Modern JavaScript Tutorial','https://javascript.info/array-methods','free'],
 ['cs50p2','cos201','CS50P: Introduction to Programming with Python','Harvard University','https://cs50.harvard.edu/python/','free'],
 ['javamooc','cos202','Java Programming (no longer updated)','University of Helsinki','https://java-programming.mooc.fi/','free'],
 ['javaudemy','cos202','Java programming masterclass','Udemy','https://www.udemy.com/course/java-the-complete-java-developer-course/','paid'],
 ['discrete','csc203','6.042J Mathematics for Computer Science','MIT OpenCourseWare','https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/','free'],
 ['n2t','ift211','Nand to Tetris: build a computer','Nand2Tetris','https://www.nand2tetris.org/','free'],
 ['n2t2','ift212','Nand to Tetris: build a computer','Nand2Tetris','https://www.nand2tetris.org/','free'],
 ['n2tc','ift212','Build a Modern Computer from First Principles','Coursera','https://www.coursera.org/learn/build-a-computer','paid'],
 ['swcon','sen201','6.005 Software Construction','MIT OpenCourseWare','https://ocw.mit.edu/courses/6-005-software-construction-spring-2016/','free'],
 ['yc','ent211','Startup School','Y Combinator','https://www.startupschool.org/','free'],
 ['dsa','csc301','6.006 Introduction to Algorithms','MIT OpenCourseWare','https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/','free'],
 ['dsaudemy','csc301','Master the Coding Interview: Data Structures and Algorithms','Udemy','https://www.udemy.com/course/master-the-coding-interview-data-structures-algorithms/','paid'],
 ['ostep','csc308','Operating Systems: Three Easy Pieces','Remzi and Andrea Arpaci-Dusseau','https://pages.cs.wisc.edu/~remzi/OSTEP/','free'],
 ['cs50ai','csc309','CS50 Introduction to Artificial Intelligence with Python','Harvard University','https://cs50.harvard.edu/ai/','free'],
 ['mlspec','csc309','Machine Learning Specialization','Coursera','https://www.coursera.org/specializations/machine-learning-introduction','paid'],
 ['cs50sec','cyb201','CS50 Introduction to Cybersecurity','Harvard University','https://cs50.harvard.edu/cybersecurity/','free'],
 ['gcyber','cyb201','Google Cybersecurity Professional Certificate','Coursera','https://www.coursera.org/professional-certificates/google-cybersecurity','paid'],
 ['reldb','dts304','Database design course (video)','freeCodeCamp on YouTube','https://youtu.be/26ls5lNiijk','free'],
 ['sqljoin','dts304','SQL queries with joins','SQLBolt','https://sqlbolt.com/lesson/select_queries_with_joins','free'],
 ['sqlboot','dts304','The Complete SQL Bootcamp','Udemy','https://www.udemy.com/course/the-complete-sql-bootcamp/','paid'],
 ['subnet','ict305','Subnetting Mastery','Practical Networking','https://www.practicalnetworking.net/stand-alone/subnetting-mastery/','free'],
 ['ipudemy','ict305','IP Addressing and Subnetting','Udemy','https://www.udemy.com/course/ip-addressing-subnetting/','paid'],
 ['algo2','csc401','6.046J Design and Analysis of Algorithms','MIT OpenCourseWare','https://ocw.mit.edu/courses/6-046j-design-and-analysis-of-algorithms-spring-2015/','free'],
 ['markkula','csc402','Ethics in Technology Practice','Markkula Center, Santa Clara University','https://www.scu.edu/ethics-in-technology-practice/','free'],
 ['scrum','ins401','The Scrum Guide','Scrum Guides','https://scrumguides.org/scrum-guide.html','free'],
 ['gpm','ins401','Google Project Management Professional Certificate','Coursera','https://www.coursera.org/professional-certificates/google-project-management','paid'],
 ['techwrite','cos409','Technical Writing courses','Google for Developers','https://developers.google.com/tech-writing','free']
].map(([id, course, title, provider, url, cost]) => ({ id, course, title, provider, url, cost }));

window.BANK = { topics, resources };
})();
