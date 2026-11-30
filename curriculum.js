/* Starter guide shown to students. Course codes and titles follow the NUC Computing CCMAS (2023) B.Sc. Computer Science list
   (a selection). "use", projects and careers are editorial guidance: review them with lecturers and edit to suit your school. */
window.GUIDE = (() => {
  const c = (id, code, title, level, use) => ({ id, code, title, level, use });
  const courses = [
    c('cos101','COS 101','Introduction to Computing Sciences',100,'Gives you the map of computing, so you can tell which kind of problem you are looking at.'),
    c('cos102','COS 102','Problem Solving',100,'Breaking a messy request into small steps is how every software feature begins.'),
    c('mth101','MTH 101','Elementary Mathematics I',100,'Sets, functions and algebra sit underneath conditions, queries and algorithms.'),
    c('sta111','STA 111','Descriptive Statistics',100,'Turns raw records into summaries and charts that help someone decide.'),
    c('cos201','COS 201','Computer Programming I',200,'Lets you turn a solution into something a computer can run.'),
    c('cos202','COS 202','Computer Programming II',200,'Helps you organise larger programs so they can grow without falling apart.'),
    c('csc203','CSC 203','Discrete Structures',200,'Logic, sets and graphs help you model rules, permissions and connections.'),
    c('ift211','IFT 211','Digital Logic Design',200,'Shows how hardware makes decisions, the starting point for embedded devices.'),
    c('ift212','IFT 212','Computer Architecture and Organisation',200,'Explains why some programs are slow and how memory and processors affect them.'),
    c('sen201','SEN 201','Introduction to Software Engineering',200,'Guides you from a client’s need to planned, tested and maintained software.'),
    c('ent211','ENT 211','Entrepreneurship and Innovation',200,'Helps you check whether people want what you are building.'),
    c('csc301','CSC 301','Data Structures',300,'Choosing how to store data decides how fast search, queues and routes can be.'),
    c('csc308','CSC 308','Operating Systems',300,'Explains processes, files and memory, which you meet when running software on servers.'),
    c('csc309','CSC 309','Artificial Intelligence',300,'Introduces ways for software to search, predict and recommend.'),
    c('cyb201','CYB 201','Introduction to Cybersecurity and Strategy',300,'Helps you protect accounts and data in everything you build.'),
    c('dts304','DTS 304','Data Management I',300,'Keeps records accurate, linked and easy to query.'),
    c('ict305','ICT 305','Data Communication System and Network',300,'Explains how devices and applications reach each other.'),
    c('csc322','CSC 322','Computer Science Innovation and New Technologies',300,'Practises judging new tools by the problem they solve.'),
    c('csc401','CSC 401','Algorithms and Complexity Analysis',400,'Tells you whether a solution will still work when users and data multiply.'),
    c('csc402','CSC 402','Ethics and Legal Issues in Computer Science',400,'Shapes how you handle consent, privacy and responsibility.'),
    c('ins401','INS 401','Project Management',400,'Helps a team agree on scope, time and who does what.'),
    c('cos409','COS 409','Research Methodology and Technical Report Writing',400,'Helps you gather evidence and explain your decisions clearly.')
  ];
  const s = (course, text) => ({ course, text });
  const projects = [
    { id:'enrol', title:'Course registration guide', problem:'New students get confused when registering courses.', careers:['product','frontend'],
      steps:[s('cos101','Identify what goes in, what happens and what comes out'), s('cos102','Draw the steps and decisions as a flowchart'), s('cos102','Test your guide with another student and fix unclear steps')] },
    { id:'studylog', title:'Weekly study time report', problem:'Students rarely know where their study time goes.', careers:['data'],
      steps:[s('sta111','Record your own study hours for two weeks'), s('sta111','Summarise and chart the results'), s('mth101','Write the formulas you used so another person can repeat them')] },
    { id:'gpa', title:'Grade point calculator', problem:'Students want to see how scores affect their grade point average.', careers:['backend','frontend'],
      steps:[s('mth101','Write the grade and average rules from your school handbook'), s('cos102','Turn the rules into clear steps with test cases'), s('cos201','Program the calculator and test boundary values')] },
    { id:'portfolio', title:'Personal portfolio website', problem:'Employers need one place to see what you can do.', careers:['frontend','fullstack'],
      steps:[s('cos102','List who will visit and what they need to find'), s('sen201','Sketch the pages and write the requirements'), s('cos201','Build the pages and their interactions'), s('cos409','Write a short case study for one piece of work'), s('ict305','Publish it and connect it to a web address')] },
    { id:'results', title:'Department results portal', problem:'Students and staff need accurate results with the right access.', careers:['backend','fullstack','security'],
      steps:[s('sen201','Interview users and agree what each role may do'), s('dts304','Design tables for students, courses and scores'), s('cos202','Build the application in clear modules'), s('mth101','Implement and test the grade calculations'), s('cyb201','Protect sign-in and restrict each record'), s('csc402','Decide what personal data to keep and who may see it')] },
    { id:'market', title:'Campus marketplace', problem:'Students want a safer way to buy and sell on campus.', careers:['fullstack','product','backend'],
      steps:[s('ent211','Ask students how they trade today and what goes wrong'), s('ins401','Choose the smallest useful version and a timeline'), s('dts304','Design users, listings and messages'), s('cos202','Build listing, search and contact features'), s('cyb201','Add account protection and abuse reporting')] },
    { id:'routes', title:'Campus route finder', problem:'New students struggle to find the quickest way between places.', careers:['backend','fullstack'],
      steps:[s('csc203','Model places and paths as a graph'), s('csc301','Choose structures to store the graph'), s('csc401','Implement shortest paths and measure the speed'), s('cos201','Let a user pick a start and destination')] },
    { id:'insights', title:'Study pattern dashboard', problem:'A student wants to understand how study time relates to progress.', careers:['data','ai'],
      steps:[s('csc402','Get consent and remove identifying details'), s('sta111','Summarise and chart the records'), s('dts304','Store and query the data'), s('csc309','Test a simple prediction against unseen records'), s('cos409','Report findings and their limits')] },
    { id:'network', title:'Computer lab network plan', problem:'A lab needs organised, reliable and protected connections.', careers:['network','security'],
      steps:[s('ict305','Plan addresses and the network layout'), s('ift212','List the hardware and its limits'), s('csc308','Set up shared accounts and file permissions'), s('cyb201','Identify risks and add protections')] },
    { id:'monitor', title:'Server health monitor', problem:'A team needs to know when a computer is running out of resources.', careers:['network','backend'],
      steps:[s('csc308','Read processor, memory and disk activity'), s('cos201','Write a program that records readings'), s('ict305','Send readings from another machine'), s('sta111','Chart trends and choose alert limits')] },
    { id:'sensor', title:'Classroom occupancy sensor', problem:'Students need to know whether a study room is free.', careers:['embedded','network'],
      steps:[s('ift211','Design the circuit logic'), s('ift212','Choose a suitable microcontroller'), s('cos201','Program the sensor behaviour'), s('ict305','Send the status to a web page'), s('csc402','Check that no one is identified or tracked')] }
  ];
  const careers = [
    { id:'frontend', title:'Frontend developer', does:'Builds the screens people use.' },
    { id:'backend', title:'Backend developer', does:'Builds the logic, data and services behind an application.' },
    { id:'fullstack', title:'Full-stack developer', does:'Works across screens and services.' },
    { id:'data', title:'Data analyst', does:'Turns records into answers for decisions.' },
    { id:'ai', title:'AI and machine learning', does:'Builds and evaluates systems that predict or generate.' },
    { id:'security', title:'Cybersecurity', does:'Finds and reduces risks to systems and data.' },
    { id:'network', title:'Networks and infrastructure', does:'Keeps machines connected and services running.' },
    { id:'embedded', title:'Embedded systems', does:'Programs devices that sense and control.' },
    { id:'product', title:'Product and project roles', does:'Helps teams decide what to build and deliver it.' }
  ];
  return { courses, projects, careers };
})();
