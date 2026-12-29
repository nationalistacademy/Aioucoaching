#!/usr/bin/env python3
"""BS Face-to-Face part 4: Computer Science 5117, Computer Science (WDC) 5118,
Health and Physical Education 5063."""

CS_SCHEME_EARLY = {
    1: [
        ("CS3504", "Computer Programming"),
        ("CS3503", "Applications of Information & Communication Technologies"),
        ("MATH3516", "Discrete Mathematics"),
        ("ENGL3505", "Functional English"),
        ("MATH3502", "Calculus-I (IDS I)"),
        ("MGT3504", "Introduction to Management"),
    ],
    2: [
        ("CS3506", "Object Oriented Programming"),
        ("MATH3512", "Linear Algebra (IDS II)"),
        ("CS3509", "Digital Logic Design"),
        ("MATH3509", "Calculus-II"),
        ("URD3503", "Pakistani Adab-1"),
        ("TFSR3502", "Fehm e Quran I"),
        ("PKST3501", "Pakistan Studies"),
    ],
    3: [
        ("CS4521", "Data Structures and Algorithms"),
        ("CS4523", "Artificial Intelligence"),
        ("CS4524", "Computer Networks"),
        ("CS4525", "Software Engineering"),
        ("SOC3503", "Civics and Community Engagement"),
        ("TFSR4501", "Fehm e Quran II"),
        ("ENVS4501", "Basics of Environmental Science"),
    ],
    4: [
        ("CS4542", "Computer Organization & Architecture"),
        ("ITHD3501/HADH3501", "Islamic Studies/Ethics"),
        ("CS4527", "Theory of Automata"),
        ("PKST3502", "Ideology and Constitution of Pakistan"),
        ("ENGL3504", "Expository Writing"),
        ("MGT3503", "Entrepreneurship"),
        ("CS5502", "Operating Systems"),
    ],
    5: [
        ("CS3507", "Database Systems"),
        ("PHY4509", "Applied Physics (IDS III)"),
        ("STAT4509", "Statistics and Probability (IDS IV)"),
        ("CS6507", "Internship/Field Experience"),
    ],
    6: [
        ("CS4522", "Information Security"),
        ("SERT3501", "Seerat-e-Tayyaba"),
    ],
    7: [
        ("CS5515", "Cloud Computing"),
        ("CS6525", "Mobile Application Development"),
        ("CS6501", "Final Year Project – I"),
    ],
    8: [
        ("CS6504", "Final Year Project – II"),
        ("CS6502", "Analysis and Design of Algorithm"),
    ],
}

CS_SE = [
    ("CS5529", "Software Requirement Engineering"),
    ("CS5528", "Software Construction and Development"),
    ("CS5532", "Software Re-Engineering"),
    ("CS5533", "Software Quality and Testing"),
    ("CS5534", "DevOps Principles and Practices"),
    ("CS6524", "Software Project Management"),
    ("CS5531", "Software Design and Architecture"),
    ("CS5535", "Formal Methods and Design"),
    ("CS5506", "Parallel and Distributed Computing"),
    ("CS6526", "Advanced Topics in Software Engineering"),
    ("CS6512", "Human Computer Interaction"),
    ("CS5501", "Machine Learning"),
    ("CS6527", "Internet of Things and Its Applications"),
    ("CS6528", "Green Software Engineering"),
    ("CS6529", "Cross-platform Application Development"),
]
CS_DS = [
    ("CS4538", "Introduction to Data Science"),
    ("CS5536", "Computational Statistics"),
    ("CS5537", "Data Engineering"),
    ("CS5521", "Big Data Analytics"),
    ("CS4516", "Data Mining"),
    ("CS5538", "Information Retrieval"),
    ("CS6514", "Data Visualization"),
    ("CS5539", "Business Intelligence"),
    ("CS5501", "Machine Learning"),
    ("CS6530", "Tools & Techniques in Data Science"),
    ("CS6531", "Deep Learning"),
    ("CS6532", "Generative AI"),
    ("CS6521", "Natural Language Processing"),
    ("CS6516", "Computer Vision"),
    ("CS6533", "Data Ethics & Security"),
]
CS_AI = [
    ("CS4540", "Programming for AI"),
    ("CS5522", "Knowledge Representation and Reasoning"),
    ("CS5501", "Machine Learning"),
    ("CS4516", "Data Mining"),
    ("CS6531", "Deep Learning"),
    ("CS6519", "Reinforcement Learning"),
    ("CS6516", "Computer Vision"),
    ("CS6521", "Natural Language Processing"),
    ("CS6532", "Generative AI"),
    ("CS5540", "Agentic AI"),
    ("CS5541", "Optimization Techniques"),
    ("CS6534", "Stochastic Processes"),
    ("CS6535", "Machine Learning Operations (MLOps)"),
    ("CS6536", "Speech Processing"),
    ("CS6537", "Evolutionary Computing & Swarm Intelligence"),
]
CS_CYBER = [
    ("CS4541", "Information Assurance"),
    ("CS6509", "Network Security"),
    ("CS5542", "Ethics in Cyber Security"),
    ("CS5523", "Secure Software Design and Development"),
    ("CS5543", "Cloud Security"),
    ("CS5544", "Embedded Systems Security"),
    ("CS5545", "Applied Cryptography"),
    ("CS5546", "Quantum Security"),
    ("CS5547", "Blockchain and Web 3 Security"),
    ("CS5548", "Cyber Threat Intelligence"),
    ("CS5549", "Open-Source Intelligence Techniques"),
    ("CS5550", "Artificial Intelligence for Cyber Security"),
    ("CS5551", "Digital Forensics and Incident Response"),
    ("CS6538", "Vulnerability Assessment and Penetration Testing"),
    ("CS6539", "Malware Analysis and Reverse Engineering"),
    ("CS6540", "IoT Security"),
    ("CS5527", "Wireless and Mobile Security"),
    ("CS6541", "Security Orchestration, Automation and Response"),
    ("CS6542", "Security Analytics and DevSecOps"),
    ("CS6543", "Cyber Security Policy and Governance"),
    ("CS6544", "Usable Security and Privacy"),
]
CS_IT = [
    ("CS5552", "Data Communication"),
    ("CS5553", "Wireless and Mobile Networks"),
    ("CS5512", "Cyber Security"),
    ("CS6509", "Network Security"),
    ("CS5554", "Ethical Hacking and Penetration Testing"),
    ("CS6545", "Security Policies and Compliance"),
    ("CS5519", "System & Network Administration"),
    ("CS6546", "Email Systems and Server Management"),
    ("CS6508", "Information Technology Infrastructure"),
    ("CS6547", "Cloud Infrastructure and Services"),
    ("CS5518", "Database Administration & Management"),
    ("CS5507", "Web Technologies"),
    ("CS6548", "Technology Lifecycle Planning"),
    ("CS6549", "IT Project Management"),
    ("CS6550", "Systems Analysis and Design"),
]
CS_POOL = CS_SE + CS_DS + CS_AI + CS_CYBER + CS_IT


def add_blocks_f2f4(block):
    # ---------------- BS Computer Science 5117 ----------------
    for sem, items in CS_SCHEME_EARLY.items():
        block('5117', sem, items)
    block('5117', None, CS_POOL)

    # ---------------- BS Computer Science (WDC) 5118 ----------------
    block('5118', 1, [
        ("CS3504", "Computer Programming"),
        ("CS3503", "Applications of Information & Communication Technologies"),
        ("MATH3516", "Discrete Mathematics"),
        ("ENGL3505", "Functional English"),
        ("MATH3502", "Calculus-I (IDS I)"),
        ("MGT3504", "Introduction to Management"),
        ("MATH3517", "Pre-Calculus-I"),
    ])
    block('5118', 2, [
        ("CS3506", "Object Oriented Programming"),
        ("MATH3512", "Linear Algebra (IDS II)"),
        ("CS3509", "Digital Logic Design"),
        ("MATH3509", "Calculus-II"),
        ("MATH3518", "Pre-Calculus-II"),
        ("URD3503", "Pakistani Adab-1"),
        ("TFSR3502", "Fehm e Quran I"),
        ("PKST3501", "Pakistan Studies"),
    ])
    for sem in (3, 4, 5, 6, 7, 8):
        block('5118', sem, CS_SCHEME_EARLY[sem])
    block('5118', None, CS_POOL)

    # ---------------- BS Health and Physical Education 5063 ----------------
    block('5063', 1, [
        ("ENGL3505", "Functional English"),
        ("MATH3508", "Quantitative Reasoning-I"),
        ("5950", "Philosophical Basis of Physical Education"),
        ("5951", "Rules And Techniques of Games"),
        ("5952", "Games-I"),
        ("5953", "Athletics-I"),
    ])
    block('5063', 2, [
        ("ENGL3504", "Expository Writing"),
        ("ITHC3501/HADH3501", "Islamic Studies/Ethics"),
        ("ENVS4501", "Basics of Environmental Sciences"),
        ("5955", "Sports Bio Mechanics"),
        ("5956", "Games-II"),
        ("5957", "Athletics-II"),
        ("5958", "Gymnastic-I"),
    ])
    block('5063', 3, [
        ("PKST3502", "Ideology and Constitution of Pakistan"),
        ("CS3503", "Application of Information and Communication Technologies"),
        ("5959", "Talent Identification in Sports"),
        ("5961", "Games-III"),
        ("5962", "Athletics-III"),
        ("MATH4505", "Quantitative Reasoning II"),
        ("URD3503", "Urdu Adab-1"),
    ])
    block('5063', 4, [
        ("SOC3503", "Civics and Community Engagement"),
        ("5976", "Sport Psychology"),
        ("5964", "Administration and Management in Sports"),
        ("SOC3506", "Introduction to Sociology"),
        ("5967", "Games IV"),
        ("5968", "Practical Athletics-IV"),
        ("MGT3503", "Entrepreneurship"),
        ("PKST 3501", "Pak. Studies"),
    ])
    block('5063', 5, [
        ("5969", "Science of Sports Training"),
        ("6413", "Introduction to Inclusive Education"),
        ("5971", "Physical Education for Special Population"),
        ("5970", "Sports Nutrition"),
        ("5966", "Basics of Human Physiology"),
        ("5963", "Gymnastic-II"),
        ("TFSR3501", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
    ])
    block('5063', 6, [
        ("5972", "Specialization in one group of Track and Field"),
        ("9452", "Introduction to Social Work"),
        ("5973", "Research Methodology in Physical Education"),
        ("5954", "Biochemistry"),
        ("5975", "Test, Measurement, and Evaluation in Sports"),
        ("SERT3501", "Seerat-e-Tayyaba"),
        ("5947", "Internship"),
    ])
    block('5063', 7, [
        ("5978", "Common Sports Injuries & Common Treatment and Rehabilitation"),
        ("5980", "Role of Media in Sports"),
        ("5974", "Planning Sports Facilities"),
        ("8611", "Critical Thinking &amp; Reflective Practices"),
        ("5981", "Scientific Sport Coaching"),
        ("5982", "Specialization in one game"),
    ])
    block('5063', 8, [
        ("5984", "Sports Medicines"),
        ("5979", "Exercise Physiology"),
        ("8255", "Organizational Behavior"),
        ("5985", "Curriculum Development in Physical Education"),
        ("5986", "Wellness and Fitness /Fitness"),
        ("5948", "Capstone Project"),
    ])
