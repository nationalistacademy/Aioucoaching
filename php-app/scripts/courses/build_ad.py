import json

ODL_URL = "https://online.aiou.edu.pk/live_site/admission/Prospectus/Autumn_2026/AD%20odl%20Autumn%202026%20(15072026).pdf"
SCI_URL = "https://online.aiou.edu.pk/live_site/admission/Prospectus/Autumn_2026/AD%20in%20Science%20(13072026).pdf"
BA_URL  = "https://online.aiou.edu.pk/live_site/admission/Prospectus/Autumn_2026/BA%20(20082026).pdf"
CHECKED = "2026-12-28"

portal = json.load(open('/tmp/ad-portal-map.json'))

def book(code):
    def look(k):
        k = k.strip()
        if k in portal:
            return portal[k]
        if k.isdigit() and k.zfill(4) in portal:
            return portal[k.zfill(4)]
        return ""
    norm = code.replace(' ', '')
    r = look(norm)
    if r:
        return r
    for part in norm.split('/'):
        r = look(part)
        if r:
            return r
    return ""

rows = []

def add(prog, sem, code, title, url):
    rows.append((prog, sem, code, title, url))

# 5615 ADE
P='5615'; U=ODL_URL
for t in [('6411','Foundations of Education'),('8277','Quantitative Reasoning-I'),('9378','Ideology and Constitution of Pakistan'),('9382','Functional English'),('9384','Application of Information & Communication Technologies'),('9401/5437','Islamic Studies OR Ethics (For Non-Muslims student only)')]: add(P,1,t[0],t[1],U)
for t in [('6402','Educational Psychology & Guidance'),('6416','Urdu'),('8278','Quantitative Reasoning-II'),('9381','Expository Writing'),('9389','Basics of Environmental Sciences'),('9410','Introduction to Sociology: Culture and Society')]: add(P,2,t[0],t[1],U)
for t in [('5026','Entrepreneurship'),('6400','General Methods of Teaching'),('6403','Classroom Management'),('6996','Supervised School Observation'),('9385','Civics and Community Engagement'),('9374','Pakistan Studies')]: add(P,3,t[0],t[1],U)
for t in [('6404','General Science'),('6407','Classroom Assessment'),('6997','Teaching Practice'),('8612','Professionalism in Teaching'),('8655','Curriculum and Instruction')]: add(P,4,t[0],t[1],U)

# 4020 Instructional Design
P='4020'; U=ODL_URL
for t in [('9382','Functional English'),('9378','Ideology and Constitution of Pakistan'),('9424','Quantitative Reasoning-I'),('5902','Introduction to Instructional Design'),('9384','Application of Information and Communication Technology'),('9385','Civics & community Engagement')]: add(P,1,t[0],t[1],U)
for t in [('9383','Quantitative Reasoning-II'),('9675','Computer Programming'),('9389','Basics of Environmental Sciences'),('6403','Classroom Management'),('6402','Educational Psychology & Guidance')]: add(P,2,t[0],t[1],U)
for t in [('9381','Expository Writing'),('5904','Introduction to Web Based Instructions'),('9677','Artificial Intelligence'),('5026','Entrepreneurship'),('8427','Organizational Behavior'),('5903','Instructional Designs: Theories and Models')]: add(P,3,t[0],t[1],U)
for t in [('9401/5437','Islamic Studies/Ethics'),('9678','Introduction to Open Educational Resources'),('9679','Object Oriented Programming'),('9680','Learning Management Systems and Organizations'),('9403','Pakistani Adab-I')]: add(P,4,t[0],t[1],U)

# 4019 Commerce
P='4019'; U=ODL_URL
for t in [('9833','Functional English'),('416/418','Islamiat / Ethics (for Non-Muslim)'),('9836','Quantitative Reasoning-I'),('438','Principles of Accounting'),('463','Fundamentals of Business')]: add(P,1,t[0],t[1],U)
for t in [('9837','Expository Writing'),('417','Pakistan Studies'),('9839','Introduction to Psychology'),('9840','Application of Information and Communication Technologies'),('1413','Financial Accounting'),('9841','Quantitative Reasoning-II')]: add(P,2,t[0],t[1],U)
for t in [('9842','Basics of Environmental Sciences'),('9843','Entrepreneurship'),('1414','Fundamentals of Money & Banking'),('1428','Commercial Geography'),('460','Business Law'),('9844','Ideology and Constitution of Pakistan')]: add(P,3,t[0],t[1],U)
for t in [('9845','Literature of Pakistani Languages'),('9846','Civics and Community Engagement'),('456','Business Taxation'),('9847','Introduction to E-Commerce'),('481','Auditing'),('462','Cost Accounting')]: add(P,4,t[0],t[1],U)

# 4030 E-Commerce
P='4030'; U=ODL_URL
for t in [('9382','Functional English'),('9801/9802','Islamist/ Ethics (for non-Muslims)'),('9424','Quantitative Reasoning-I'),('9384','Application of Information and Communication Technologies'),('5402','Fundamentals of Business'),('9489','Fahm-E-Quran-I')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9806','Pakistan Studies'),('9810','Economics'),('5401','Financial Accounting'),('5481','E-Commerce: Strengths and Innovation'),('9383','Quantitative Reasoning-II'),('9490','Fahm-E-Quran-II')]: add(P,2,t[0],t[1],U)
for t in [('9389','Basics of Environmental Sciences'),('9805','Entrepreneurship'),('8593','Introduction to Money & Banking'),('5482','E-Commerce Web Development'),('5410','Cost Accounting'),('9804','Ideology and Constitution of Pakistan')]: add(P,3,t[0],t[1],U)
for t in [('9825','Literature of Pakistani Languages'),('9803','Civics and Community Engagement'),('5483','Digital Marketing & Analysis'),('5445','Business Taxation'),('5484','Business Data Analysis & Visualization'),('5485','Store Management In E-Commerce')]: add(P,4,t[0],t[1],U)

# 4016 Economics
P='4016'; U=ODL_URL
for t in [('9382','Functional English'),('9401/5437','Islamic Studies/ Ethics (for Non-Muslim)'),('9378','Ideology and Constitution of Pakistan'),('9424','Quantitative Reasoning'),('9335','Economics')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9385','Civics and Community Engagement'),('9383','Quantitative Reasoning-II'),('8411','Introduction to Psychology'),('9389','Basics of Environmental Sciences'),('9301','Principles of Microeconomics')]: add(P,2,t[0],t[1],U)
for t in [('6410','Arts Crafts & Calligraphy'),('5026','Entrepreneurship'),('9384','Application of Information and Communication Technologies'),('9302','Principles of Macroeconomics'),('9317','Issues in Pakistan Economy'),('9374','Pakistan Studies')]: add(P,3,t[0],t[1],U)
for t in [('9303','Intermediate Microeconomics'),('9304','Intermediate Macroeconomics'),('9309','Introduction to Statistics for Economists'),('9311','Introduction to Mathematical Economics'),('9315','Development Economics'),('9322','Monetary Economics')]: add(P,4,t[0],t[1],U)

# 4009 Business Administration
P='4009'; U=ODL_URL
for t in [('9382','Functional English'),('9389','Basics of Environmental Sciences'),('9424','Quantitative Reasoning'),('5418','Financial Accounting'),('5402','Fundamentals of Business')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9401/5437','Islamiat / Ethics (for Non-Muslim)'),('9384','Application of information and communication Technologies'),('8407','Principles of Marketing'),('5419','Advanced Accounting'),('5414','Principles of Management')]: add(P,2,t[0],t[1],U)
for t in [('9378','Ideology and Constitution of Pakistan'),('5026','Entrepreneurship'),('9383','Quantitative Reasoning-II'),('8425','Human Resource Management'),('9385','Civics and Community Engagement'),('8411','Introduction to Psychology')]: add(P,3,t[0],t[1],U)
for t in [('9006','Literature of Pakistani Languages'),('5413','Business Law'),('8594','Introduction to Business Finance'),('8418','Production & Operations Management'),('5410','Cost Accounting'),('9374','Pakistan Studies')]: add(P,4,t[0],t[1],U)

# 4013 Gender
P='4013'; U=ODL_URL
for t in [('9382','Functional English'),('9389','Basics of Environmental Sciences'),('9424','Quantitative Reasoning-I'),('9162','Perspective of Gender Studies'),('9170','Social Construction of Gender')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9401/5437','Islamiat /Ethics (for Non-Muslim)'),('9384','Application of Information and Communication Technologies'),('9383','Quantitative Reasoning-II'),('9165','Women and Media'),('9168','Perspective of Women Rights in Islam'),('9374','Pakistan Studies')]: add(P,2,t[0],t[1],U)
for t in [('9410','Introduction to Sociology: Culture & Society'),('9378','Ideology and Constitution'),('5026','Entrepreneurship'),('9006','Literature of Pakistani Languages'),('9385','Civics and Community Engagement'),('9160','Gender & Development')]: add(P,3,t[0],t[1],U)
for t in [('9151','Psychology of Gender'),('9161','Women and Development'),('9171','Men & Masculinities'),("9173","Women's Movements in Global Perspective"),('9176','Feminist Philosophy'),('9181','Gender & Religion')]: add(P,4,t[0],t[1],U)

# 4014 Library
P='4014'; U=ODL_URL
for t in [('9382','Functional English'),('9401/5437','Islamic Studies/Ethics'),('9378','Ideology and Constitution of Pakistan'),('9424','Quantitative Reasoning-I'),('9388','Arabic')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9385','Civics and Community Engagement'),('9410','Introduction to Sociology, Culture and Society'),('9383','Quantitative Reasoning-II'),('9384','Application of Information and Communication Technologies'),('9374','Pakistan Studies')]: add(P,2,t[0],t[1],U)
for t in [('9389','Basics of Environmental Sciences'),('5026','Entrepreneurship'),('9201','Soft Skills (Personality Development)'),('9203','Information Architecture'),('9218','Management Basics for Information Professionals'),('9222','Archives Records, and Information Management')]: add(P,3,t[0],t[1],U)
for t in [('9202','Introduction to Library and Information Professions'),('9205','Planning Library Building, Space and Services'),('9206','Collection Development and Management'),('9208','Classification and Subject Headings'),('9209','Cataloguing and RDA'),('9230','Information Literacy Instruction')]: add(P,4,t[0],t[1],U)

# 4017 History
P='4017'; U=ODL_URL
for t in [('9382','Functional English'),('9401/5437','Islamiat / Ethics (for Non-Muslim)'),('9101','Introduction to History'),('9424','Quantitative Reasoning-I'),('9374','Pakistan Studies')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9385','Civics and Community Engagement'),('9403','Pakistan Adab-1'),('9199','Pakistan and the World Affairs: Issues and Challenges'),('9384','Application of Information and Communication Technologies'),('9410','Introduction to sociology culture society')]: add(P,2,t[0],t[1],U)
for t in [('9389','Basics of Environmental Sciences'),('5026','Entrepreneurship'),('9378','Ideology and Constitution of Pakistan'),('9383','Quantitative Reasoning-II'),('9197','Afghanistan: History and Politics'),('9105','Islamic History (570-661 AD) (Prophet Muhammad S.A.W & Pious Caliphate)')]: add(P,3,t[0],t[1],U)
for t in [('9139','Ancient History of India'),('9115','Methods in Historical Research'),('9141','Sultanate of Delhi (712-1526)'),('9142','Mughals in India (1526-1707 AD)'),('9143','Rise and Consolidation of British Power in India'),('9144','History of Umayyads')]: add(P,4,t[0],t[1],U)

# 4008 Mass Comm
P='4008'; U=ODL_URL
for t in [('9382','Functional English'),('9410','Introduction to Sociology, Culture and Society'),('9424','Quantitative Reasoning'),('9006','Literature of Pakistani Languages'),('9263','Public Relations')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9378','Ideology and Constitution of Pakistan'),('9401/5437','Islamist/ Ethics'),('9383','Quantitative Reasoning-II'),('9269','Advertising'),('9374','Pakistan Studies')]: add(P,2,t[0],t[1],U)
for t in [('5026','Entrepreneurship'),('9385','Civics and Community Engagement'),('9389','Basics of Environmental Sciences'),('9384','Application of Information and Communication Technologies'),('9266','Language Skills & Communicative Abilities'),('9272','Development Support Communication')]: add(P,3,t[0],t[1],U)
for t in [('9270','Process & Effects of Mass Communication-I'),('9271','Process & Effects of Mass Communication-II'),('9261','Print Media-I'),('9262','Print Media-II'),('9267','Electronic Media-I'),('9268','Electronic Media-II')]: add(P,4,t[0],t[1],U)

# 4011 Pakistan Studies
P='4011'; U=ODL_URL
for t in [('9424','Quantitative Reasoning-I'),('9105','Islamic History (570-661AD) (Prophet Muhammad S.A.W. & Pious Caliphate)'),('9359','Pakistani Languages and Literature – I'),('9382','Functional English'),('9384','Application of Information Communication & Technologies')]: add(P,1,t[0],t[1],U)
for t in [('5026','Entrepreneurship'),('9341','Evolution of Muslim Civilizations in the Sub-Continent'),('9401/5437','Islamiat / Ethics'),('9381','Expository Writing'),('9389','Basics of Environmental Sciences'),('9374','Pakistan Studies')]: add(P,2,t[0],t[1],U)
for t in [('9383','Quantitative Reasoning-II'),('9342','Muslim Struggle in British India (1858-1947)'),('5402','Fundamentals of Business'),('9364','Pakistani Languages and Literature- II'),('9378','Ideology and Constitution of Pakistan'),('9385','Civics and Community Engagement')]: add(P,3,t[0],t[1],U)
for t in [('9343','Political and Constitutional Evolution in Pakistan'),('9351','Geography of Pakistan-I'),('9357','Archaeology of Pakistan'),('9358','Genesis of Pakistan Movement'),('9369','Minorities and Human Rights in Pakistan'),('9376','Developing Research Reports')]: add(P,4,t[0],t[1],U)

# 4021 Political Science
P='4021'; U=ODL_URL
for t in [('9382','Functional English'),('9389','Basics of Environmental Science'),('9801/9802','Islamic Studies/Ethics'),('9424','Quantitative Reasoning-I'),('9571','Introduction to Political Science I'),('9570','Introduction to International Relations')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9805','Entrepreneurship'),('9383','Quantitative Reasoning II'),('9572','Introduction to Political Science II'),('9384','Applications for Information and Communication Technology'),('9806','Pakistan Studies')]: add(P,2,t[0],t[1],U)
for t in [('9810','Economics'),('9803','Civics and Community Engagement'),('9828','Pakistani Adab'),('9535','Political System (Developed)'),('9804','Ideology and Constitution of Pakistan'),('9536','Western Political Thought-I'),('9489','Fahm-E-Quran-I (Tajwid, Translation, and Tafsir)')]: add(P,3,t[0],t[1],U)
for t in [('9537','Political System (Developing)'),('9576','Foreign Policy Analysis'),('9538','Political Ideologies'),('9539','Western Political Thought-II'),('9598','Muslim Political Thought')]: add(P,4,t[0],t[1],U)

# 4026 Psychology
P='4026'; U=ODL_URL
for t in [('9382','Functional English'),('9389','Basics of Environmental Science'),('9801/9802','Islamic Studies/Ethics'),('9424','Quantitative Reasoning I'),('9806','Pakistan Studies'),('8411','Introduction to Psychology')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9384','Applications of Information and Communication Technology'),('9803','Civics and Community Engagement'),('9383','Quantitative Reasoning II'),('9804','Ideology and Constitution of Pakistan'),('9891','Ethics in Psychology'),('9489','Fahm-E-Quran-I')]: add(P,2,t[0],t[1],U)
for t in [('9807','Introduction to Sociology, Culture and Society'),('9805','Entrepreneurship'),('9828','Pakistani Adab I'),('9615','Theories of Personality'),('9892','Behavioral Neuroscience'),('9617','Experimental Psychology'),('9490','Fahm-E-Quran-II')]: add(P,3,t[0],t[1],U)
for t in [('9631','Cognitive Psychology'),('9619','Developmental Psychology'),('9151','Psychology of Gender'),('9609','Social Psychology'),('9618','Schools and Perspectives in Psychology'),('9633','Positive Psychology'),('9488','Seerat-e Tayyaba')]: add(P,4,t[0],t[1],U)

# 4015 Sociology
P='4015'; U=ODL_URL
for t in [('9382','Functional English'),('9410','Introduction to Sociology: Culture & Society'),('9263','Public Relations'),('9424','Quantitative Reasoning'),('9006','Literature of Pakistani Languages')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9389','Basics of Environmental Sciences'),('9460','Anthropology'),('9384','Application of Information and Communication Technologies'),('5026','Entrepreneurship'),('9401/5437','Islamic Studies/ Ethics')]: add(P,2,t[0],t[1],U)
for t in [('9452','Civics and community engagement'),('9383','Quantitative Reasoning II'),('9378','Ideology and Constitution of Pakistan'),('9447','Sociology of Gender'),('9411','Population Studies'),('9448','Human Rights'),('9374','Pakistan Studies')]: add(P,3,t[0],t[1],U)
for t in [('9444','Social change and Social Institutions'),('9459','Introduction to Criminology'),('9445','Social Stratification'),('9433','Sociology of Child Rights and Child Development'),('9446','Conflict Resolution'),('9612','Population and Development')]: add(P,4,t[0],t[1],U)

# 4018 Arabic
P='4018'; U=ODL_URL
for t in [('9382','Functional English'),('9424','Quantitative Reasoning-I'),('9410','Introduction to Sociology Culture and Society'),('9401/5437','Islamic Studies/Ethics'),('9384','Application of Information and Communication Technologies')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9389','Basics of Environmental Sciences'),('9383','Quantitative Reasoning-II'),('9378','Ideology & Constitution of Pakistan'),('5026','Entrepreneurship'),('9385','Civics and Community Engagement')]: add(P,2,t[0],t[1],U)
for t in [('4900','Functional Arabic-1'),('4901','Basic Arabic Grammar'),('4905','Applied Grammar-I'),('4910','Religious Literature (Quran)'),('4915','History of Classical Arabic Literature'),('9374','Pakistan Studies')]: add(P,3,t[0],t[1],U)
for t in [('4904','Sources of Language & Literature'),('4906','Functional Arabic-II'),('4912','Religious Literature (Hadith)'),('4913','Classical Arabic Poetry (Selected Texts)'),('4914','Classical Arabic Prose (Selected Texts)'),('1919','Arabic Grammar')]: add(P,4,t[0],t[1],U)

# 4010 Urdu
P='4010'; U=ODL_URL
for t in [('9424','Quantitative Reasoning'),('9389','Basic of Environmental Sciences'),('9015','Literary Terms'),('9382','Functional English'),('9002','Urdu language (Formation & Evolutions)')]: add(P,1,t[0],t[1],U)
for t in [('5026','Entrepreneurship'),('9384','Application of Information Communication and Technology'),('9036','Prosaic Genres: Introduction and Comprehension'),('9401/5437','Islamic Studies and Ethics'),('9381','Expository Writing'),('9383','Quantitive Reasoning-II')]: add(P,2,t[0],t[1],U)
for t in [('9105','Islamic History (570-661 AD) Prophet Muhammad (SAW) & Pious Caliphate'),('8411','Introduction to Psychology'),('9037','Poetical Genres: Introduction and Comprehension'),('9378','Ideology & Constitution of Pakistan'),('9385','Civics and Community Engagement'),('9374','Pakistan Studies')]: add(P,3,t[0],t[1],U)
for t in [('9008','Writing and Composition (Practical Training)'),('9010','Urdu Language: Grammar and Orthography'),('9013','History of Urdu Literature and Literary Movements'),('9014','Rhetoric & Prosody'),('9024','Art of Lexicography and Tradition of Lexicography in Urdu'),('9011','Urdu Dastan and Novel: Thematic and Formalistic Debates')]: add(P,4,t[0],t[1],U)

# 4022 IR
P='4022'; U=ODL_URL
for t in [('9382','Functional English'),('9389','Basics of Environmental Science'),('9401/5437','Islamic Studies/Ethics'),('9570','Introduction to International Relations'),('9424','Quantitative Reasoning-I')]: add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9384','Applications of Information and Communication Technology'),('5026','Entrepreneurship'),('9383','Quantitative Reasoning II'),('9571','Introduction to Political Science'),('9374','Pakistan Studies')]: add(P,2,t[0],t[1],U)
for t in [('9335','Economics'),('9385','Civic and Community Engagement'),('9403','Pakistani Adab I'),('9573','Introduction to Law'),('9572','Introduction to Political Science II'),('9378','Ideology and Constitution of Pakistan')]: add(P,3,t[0],t[1],U)
for t in [('9574','International Relations 1648-1945'),('9575','Diplomacy: Theory and Practice'),('9576','Foreign Policy Analysis'),('9577','Theories of International Relations'),('9578','Government and Politics in Pakistan'),('9579','International and Regional Organizations')]: add(P,4,t[0],t[1],U)

# 4012 English
P='4012'; U=ODL_URL
for t in [('9424','Quantitative Reasoning-I'),('9389','Basics of Environmental Sciences'),('9006','Literature of Pakistani Languages'),('9382','Functional English'),('9410','Introduction to Sociology, Culture & Society'),('9401/5437','Islamiat /Ethics')]: add(P,1,t[0],t[1],U)
for t in [('5026','Entrepreneurship'),('9384','Application of Information Communication & Technologies'),('9378','Ideology and Constitution of Pakistan'),('9381','Expository Writing'),('9383','Quantitative Reasoning – II'),('9385','Civics and Community Engagement')]: add(P,2,t[0],t[1],U)
for t in [('9416','English Literature'),('9051','Introduction to Linguistics'),('9052','History of English Language'),('9053','History of English Literature'),('9054','Classical Poetry'),('9374','Pak. Studies')]: add(P,3,t[0],t[1],U)
for t in [('9055','Psycholinguistics'),('9056','Phonetics & Phonology'),('9057','Classical Drama'),('9058','Classical Novel'),('9061','Sociolinguistics'),('9077','Morphology')]: add(P,4,t[0],t[1],U)

# 0475 BA Arts
P='0475'; U=BA_URL
for t in [('416','Islamiat'),
          ('418','Ethics (For Non-Muslim Students Only)'),
          ('417','Pakistan Studies'),
          ('1423','Compulsory English-I')]:
    add(P,1,t[0],t[1],U)
for t in [('1424','Compulsory English-II'),
          ('1429','Business Mathematics'),
          ('1431','Basics of Information & Communication Technology')]:
    add(P,2,t[0],t[1],U)

# 0475 elective pool (list printed on prospectus page 15; semester not fixed)
ELECTIVES = [
    ('402','Economics'),('404','Urdu'),('405','Iqbaliat'),('406','Economics of Pakistan'),
    ('407','Modern Muslim World'),('408','Arabic'),('409','Commercial Geography'),
    ('411','Sociology-I'),('412','Social & Cultural Anthropology'),('413','Sociology-II'),
    ('414','Demography'),('419','Education'),('422','Organizing Library Resources'),
    ('423','Library Services'),('426','Pakistani Adab-II'),('427','Pakistani Adab-I'),
    ('429','Mass Education/Literacy'),('430','Principles of Journalism'),('431','Reporting'),
    ('436','Seerat-e-Tayyaba'),('437','Islamiat (E)'),('438','Principles of Accounting'),
    ('444','Advance Accounting'),('449','Magazine Journalism'),('451','Public Relations'),
    ('452','Mass Communication'),('453','Radio Broadcasting'),('454','TV Broadcasting'),
    ('455','Book Editing'),('456','Business Taxation'),('458','Community Development'),
    ('460','Mercantile Law'),('461','Advertising'),('462','Cost Accounting'),
    ('463','Fundamentals of Business'),('464','Islamic Fiqh'),
    ('466','History of Libraries with Reference to Pakistan'),
    ('467','Classification and Cataloguing'),('472','Quran-e-Hakeem'),('473','Hadith'),
    ('481','Auditing'),('484','Food and Nutrition'),('485','Health and Nutrition'),
    ('487','Child Development'),('1421','Introduction to Environment'),('1430','Business Statistics'),
]
for code, title in ELECTIVES:
    add(P,None,code,title,U)

# 0480 BA Open Courses (individual courses; no semester printed)
P='0480'; U=BA_URL
OPEN_COURSES = [
    ('416','Islamiat'),('418','Ethics (For Non-Muslim Students Only)'),
    ('417','Pakistan Studies'),('1423','Compulsory English-I'),
    ('1424','Compulsory English-II'),('1429','Business Mathematics'),
] + ELECTIVES + [
    ('1431','Basics of Information & Communication Technology'),
    ('1413','Financial Accounting'),('1414','Fundamentals of Money and Banking'),
    ('1415','Introduction to Business Finance'),('1416','Business Communication'),
    ('1427','Principles of Management'),('1428','Commercial Geography'),
]
for code, title in OPEN_COURSES:
    add(P,None,code,title,U)

# 4033 AD Islamic Studies
P='4033'; U=ODL_URL
for t in [('9382','Functional English'),('9424','Quantitative Reasoning-I'),
          ('9813','جدید دنیائے اسلام'),('9801/9802','Islamic Studies/Ethics (For Non-Muslims)'),
          ('9806','Pakistan Studies'),
          ('9384','Application of Information and Communication Technologies')]:
    add(P,1,t[0],t[1],U)
for t in [('9381','Expository Writing'),('9389','Basics of Environmental Sciences'),
          ('9383','Quantitative Reasoning-II'),('9804','Ideology & Constitution of Pakistan'),
          ('9805','Entrepreneurship'),('9803','Civics and Community Engagement')]:
    add(P,2,t[0],t[1],U)
for t in [('1966','علم التجوید'),('1952','قرآنی عربی'),('1910','اسلامی اخلاق و تصوف'),
          ('4931','تاریخ اسلام'),('1926','')]:
    add(P,3,t[0],t[1],U)
for t in [('1951','تعارف قرآن'),('2900','تعارف حدیث'),('2951','تعارف فقہ'),
          ('1901','مقاصد شریعہ'),('1902','مطالعہ مذاہب عالم'),('9831','عربی قواعد')]:
    add(P,4,t[0],t[1],U)

# AD in Science (F2F) - 4028 Botany
P='4028'; U=SCI_URL
for t in [('BIO3507','Cell Biology'),('ITHC3501/HADH3501','Islamic studies/Ethics'),('PKST3502','Ideology & constitution of Pakistan'),('MATH3508','Quantitative Reasoning'),('ENGL3505','Functional English'),('URD 3503','Pakistani Adab-1'),('BIO 5511','Phycology & Bryology')]: add(P,1,t[0],t[1],U)
for t in [('ENGL3504','Expository Writing'),('BIO3511','Mycology'),('PKST 3501','Pakistan Studies'),('SOC3503','Civics and Community Engagement'),('CS3503','Application of Information communication & Technologies'),('MATH4505','Quantitative Reasoning II'),('SOC3506','Introduction to Sociology')]: add(P,2,t[0],t[1],U)
for t in [('BIO 4511','Bacteriology & Virology'),('BIO4508','Diversity of Plants'),('BIO4512','Phytogeography'),('ENVS4501','Basics of Environmental science'),('MGT3503','Entrepreneurship'),('BIO4504','Genetics and Evolution')]: add(P,3,t[0],t[1],U)
for t in [('BIO 4513','Biodiversity & Conservation'),('BIO4514','Plant Pathology'),('BIO4510','Biotechnology'),('BIO4515','Plant Systematics, Anatomy, & Development'),('BIO4507','Plant Physiology and Ecology')]: add(P,4,t[0],t[1],U)

# 4023 Chemistry
P='4023'; U=SCI_URL
for t in [('CHEM3512','Fundamentals of Chemistry'),('BIO3509','Introductory Biochemistry'),('MATH3508','Quantitative Reasoning-I'),('URD3503','Pakistani Adab-1'),('PKST3502','Ideology and Constitution of Pakistan'),('ENGL3505','Functional English'),('ITHC3501 / HADH3501','Islamic Studies/Ethics')]: add(P,1,t[0],t[1],U)
for t in [('CHEM3513','Principles of Inorganic Chemistry'),('CHEM3514','Environmental Chemistry'),('MATH4505','Quantitative Reasoning -II'),('CS3503','Application of information communication & Technologies'),('ENGL3504','Expository English'),('SOC3503','Civics and Community Engagement'),('TFSR 3502','Fehm-e-Quran')]: add(P,2,t[0],t[1],U)
for t in [('CHEM4502','Fuel Chemistry'),('CHEM4503','Principles of Organic Chemistry'),('CHEM4504','Principles of Polymer Chemistry'),('CHEM4505','Introduction to Nano-Chemistry'),('MGT3503','Entrepreneurship'),('PKST 3501','Pakistan Studies'),('TFSR 4501','Fehm-e-Quran')]: add(P,3,t[0],t[1],U)
for t in [('CHEM4506','Forensic Chemistry'),('CHEM4507','Industrial Chemistry'),('CHEM4508','Pharmaceutical Chemistry'),('CHEM4509','Principles of Physical Chemistry'),('CMEM 4510','Principal of Analytical Chemistry'),('SOC3506','Introduction to Sociology')]: add(P,4,t[0],t[1],U)

# 4005 Mathematics
P='4005'; U=SCI_URL
for t in [('ENGL3505','Functional English'),('ITHC3501/HADH3501','Islamic Studies/Ethics'),('PKST3502','Ideology and Constitution of Pakistan'),('STAT3501','Introductory Statistics'),('URD3503','Pakistani Adab-I'),('MATH3502','Calculus-I')]: add(P,1,t[0],t[1],U)
for t in [('ENGL3504','Expository Writing'),('SOC3503','Civics and Community Engagement'),('CS3503','Application of Information Communication & Technologies'),('SOC3506','Introduction to Sociology'),('MATH3509','Calculus-II'),('MATH3507','Set Theory & Logic'),('PKST3501','Pakistan Studies')]: add(P,2,t[0],t[1],U)
for t in [('MATH3508','Quantitative Reasoning-I'),('MGT3503','Entrepreneurship'),('ENVS4501','Basics of Environmental Science'),('MATH3512','Linear Algebra'),('MATH4502','Analytical Geometry'),('MATH3505','Discrete Mathematics-I')]: add(P,3,t[0],t[1],U)
for t in [('MATH4505','Quantitative Reasoning-II'),('STAT3503','Introduction to Probability and Probability Distributions'),('MATH4504','Mathematical Methods'),('MATH4503','Vector and Tensor Analysis'),('MATH3510','Computer and Scientific Applications C++'),('MATH 5503','Group Theory')]: add(P,4,t[0],t[1],U)

# 4024 Statistics
P='4024'; U=SCI_URL
for t in [('ENGL3505','Functional English'),('MATH3508','Quantitative Reasoning-I'),('ITHC3501/HADH3501','Islamic Studies/Ethics'),('STAT3501','Introductory Statistics'),('STAT 3510','Statistics Mathematics for Beginners'),('URD3503','Pakistani Adab-I'),('SERT3501','Seerat -e- Tayyab')]: add(P,1,t[0],t[1],U)
for t in [('ENGL3504','Expository Writing'),('SOC3503','Civics and community Engagement'),('MATH3502','Calculus-II'),('STAT 3503','Introduction to Probability & Probability Distributions'),('CS3503','Application of Information Communication & Technologies'),('SOC3506','Introduction to Sociology'),('PKST3502','Ideology and Constitution of Pakistan'),('TFSR3502','Fahm-e-Quran (Tajwid, Translation and Tafsir)-I')]: add(P,2,t[0],t[1],U)
for t in [('STAT4501','Basic Statistical Inference'),('STAT3507','Sampling and Sampling Distributions'),('STAT3502','Introduction to Regression Analysis and Experimental Designs'),('MATH3509','Calculus-II'),('PKST3501','Pakistan Studies'),('TFSR4501','Fahm-e-Quran (Tajwid, Translation And Tafsir)-II'),('MGT3503','Entrepreneurship')]: add(P,3,t[0],t[1],U)
for t in [('STAT4510','Data Wrangling'),('STAT6508','Data Analysis and Statistical Packages'),('STAT5505','Non-Parametric Methods'),('STAT5507','Regression Analysis'),('ENVS4501','Basics of Environmental science'),('MATH4505','Quantitative Reasoning-=II')]: add(P,4,t[0],t[1],U)

# 4025 Data Analytics
P='4025'; U=SCI_URL
for t in [('ENG 3505','Functional English'),('MATH3508','Quantitative Reasoning-I'),('URD3501','Pakistan Adab-I'),('ITHC3501/HADH3501','Islamic studies'),('STAT3510','Statical Mathematics for Beginners'),('SERT3501','Seerat-e-Tayyab'),('STAT 3511','Introduction to Data Analytics')]: add(P,1,t[0],t[1],U)
for t in [('ENGL 3504','Expository Writing'),('SOC3503','Civics and Community Engagement'),('MATH 3502','Calculus-I'),('PAKST3502','Ideology and Constitution of Pakistan'),('CS3503','Applications of ICT'),('STAT3512','Fundamentals of Programming'),('TFSR3502','Fahm ul Quran-I')]: add(P,2,t[0],t[1],U)
for t in [('TFSR4501','Fahm ul Quran-II'),('MATH3509','Calculus-ii'),('STAT3507','Sampling and Sampling Distributions'),('MGT3503','Entrepreneurship'),('STAT4511','Data Visualization'),('PKST3501','Pakistan Studies'),('STAT3503','Introduction of Probability and Probability Distributions')]: add(P,3,t[0],t[1],U)
for t in [('STAT5507','Regression analysis'),('STAT4501','Basic Statistical Inference'),('STAT4512','Simulation techniques in data Analytics'),('MATH4502','Quantitative Reasoning-II'),('STAT4510','Data Wrangling'),('ENVS4501','Basics of Environmental sciences')]: add(P,4,t[0],t[1],U)

# 4006 Physics
P='4006'; U=SCI_URL
for t in [('ENGL3505','Functional English'),('PKST3502','Ideology and Constitution of Pakistan'),('MATH3502','Calculus-I'),('URD3503','Pakistani Adab-I'),('PHY3501','Mechanics'),('ITHC3501/HADH3501','Islamic Studies or Ethics'),('CS6505','Computer Programming: C&C++')]: add(P,1,t[0],t[1],U)
for t in [('MATH3509','Calculus-II'),('ENGL3504','Expository Writing'),('PHY3505','Electricity & Magnetism'),('CS3503','Application of Information and Communication Technologies'),('SOC3506','Introduction to Sociology'),('SOC3503','Civics and Community Engagement'),('PKST 3501','Pak. Studies')]: add(P,2,t[0],t[1],U)
for t in [('MATH3512','Linear Algebra'),('PHY3509','Waves and Oscillations'),('MGT3503','Entrepreneurship'),('PHY3507','Heat and Thermodynamics'),('ENVS4501','Basics of Environmental Sciences'),('PHY4504','Laboratory for Thermodynamics and Waves'),('PHY4505','Modern Physics-I')]: add(P,3,t[0],t[1],U)
for t in [('PHY4506','Modern Physics-II'),('MATH3514','Ordinary Differential Equations'),('PHY4507','Classical Mechanics-I'),('STAT3503','Introduction to Probability & Probability Distribution'),('PHY4508','Laboratory for Geometrical Optics and Spectroscopy'),('PHY3506','Optics')]: add(P,4,t[0],t[1],U)

# 4007 Human Nutrition
P='4007'; U=SCI_URL
for t in [('EDHN 3502','Fundamentals of Human Nutrition'),('ENGL 3505','Functional English'),('ITHC3501/HADH3501','Islamic studies/ Ethics'),('PKST 3502','Ideology and constitution of Pakistan'),('MATH 3508','Quantitative reasoning'),('URD 3503','Pakistan Adab-1'),('STAT 3506','Biostatistics')]: add(P,1,t[0],t[1],U)
for t in [('EDHN 3503','Human Anatomy'),('ENGL 3504','Expository writing'),('MATH 4505','Quantitative reasoning-II'),('CS3503','Application of Information and Communication Technologies'),('SOC3503','Civic and community engagement'),('SOC3506','Introduction to Sociology'),('PKST3501','Pakistan Studies')]: add(P,2,t[0],t[1],U)
for t in [('EDHN 4501','Macronutrients in Human Nutrition'),('EDHN 4502','Dietetics-I'),('MGT 3503','Entrepreneurship'),('EDHN 4503','Essentials of Food Science & Technology'),('ENVS 4501','Basics of Environmental Sciences'),('EDHN 4504','Food Toxins & Allergens')]: add(P,3,t[0],t[1],U)
for t in [('BIO5527','Food and Dairy Microbiology'),('EDHN 4505','Dietetics-II'),('EDHN 4506','Nutrition Through the Life Cycle'),('EDHN 4507','Assessment of Nutritional Status'),('EDHN 4508','Food Analysis'),('EDHN 4509','Micronutrients in Human Nutrition')]: add(P,4,t[0],t[1],U)

courses = []
for (prog, sem, code, title, url) in rows:
    courses.append({
        "course_code": code,
        "title": title,
        "programme_code": prog,
        "semester": sem,
        "source_url": url,
        "checked_on": CHECKED,
        "book_url": book(code),
    })

import os
os.makedirs('/tmp/php-site-wt/php-app/src/courses', exist_ok=True)
with open('/tmp/php-site-wt/php-app/src/courses/associate-degree.json','w') as f:
    json.dump(courses, f, indent=2, ensure_ascii=False)

print("total courses:", len(courses))
print("empty titles:", sum(1 for c in courses if not c['title']))
print("empty book_url:", sum(1 for c in courses if not c['book_url']))
print("programmes:", len(set(c['programme_code'] for c in courses)))
