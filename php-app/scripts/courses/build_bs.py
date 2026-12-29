#!/usr/bin/env python3
"""Build BS-level course rows from the official AIOU Autumn 2026 BS ODL prospectus.

Batch 1: Department of Business Administration / Department of Commerce (ODL).
Sources: bs_odl.pdf pages 17-38 (scheme of studies pages).
"""
import json

SRC = ("https://online.aiou.edu.pk/live_site/admission/Prospectus/Autumn_2026/"
       "BS%20ODL%20Final%20Prospectus%20(03092026).pdf")
CHECKED = "2026-12-29"

portal = json.load(open('/tmp/bs-pros/bookmap.json'))


def book(code):
    def look(k):
        k = k.strip()
        if k in portal:
            return portal[k]
        if k.isdigit() and k.zfill(4) in portal:
            return portal[k.zfill(4)]
        return ""
    # Key suffix "#N" marks a repeated printed code; the printed code is the part before '#'.
    norm = code.replace(' ', '').split('#')[0]
    r = look(norm)
    if r:
        return r
    for part in norm.split('/'):
        r = look(part)
        if r:
            return r
    return ""


rows = []


def add(prog, sem, code, title):
    rows.append({
        "course_code": code,
        "title": title,
        "programme_code": prog,
        "semester": sem,
        "source_url": SRC,
        "checked_on": CHECKED,
        "book_url": book(code),
    })


def block(prog, sem, items):
    for code, title in items:
        add(prog, sem, code, title)


URDU_ELECTIVES = [
    ("6594", "پشتو تہذیب، ثقافت اور زبان و ادب"),
    ("6595", "سندھی تہذیب، ثقافت اور زبان و ادب"),
    ("6596", "بلوچ تہذیب، ثقافت اور زبان و ادب"),
    ("6597", "پنجابی تہذیب، ثقافت اور زبان و ادب"),
]

# ---------------------------------------------------------------- 5055 BBA 4 years
block('5055', 1, [
    ("9382", "Functional English"),
    ("9389", "Basics of Environmental Sciences"),
    ("9424", "Quantitative Reasoning"),
    ("5418", "Financial Accounting"),
    ("5402", "Fundamentals of Business"),
])
block('5055', 2, [
    ("9381", "Expository Writing"),
    ("9401/5437", "Islamiat / Ethics (for Non-Muslim)"),
    ("9384", "Application of information and communication Technologies"),
    ("8407", "Principles of Marketing"),
    ("5419", "Advanced Accounting"),
    ("5414", "Principles of Management"),
])
block('5055', 3, [
    ("9378", "Ideology and Constitution of Pakistan"),
    ("5026", "Entrepreneurship"),
    ("9383", "Quantitative Reasoning -II"),
    ("8425", "Human Resource Management"),
    ("9385", "Civics and Community Engagement"),
    ("8411", "Introduction to psychology"),
])
block('5055', 4, [
    ("9006", "Literature of Pakistani Languages"),
    ("5413", "Business Law"),
    ("8594", "Introduction to Business Finance"),
    ("8418", "Production & Operations Management"),
    ("5410", "Cost Accounting"),
    ("9374", "Pak. Studies"),
])
block('5055', 5, [
    ("8593", "Fundamentals of Money and Banking"),
    ("8431", "Business Research"),
    ("8423", "Marketing Management"),
    ("9301", "Principles of Microeconomics"),
    ("5011", "Total Quality Management"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
])
block('5055', 6, [
    ("9302", "Principles of Macroeconomics"),
    ("8438", "Training and Development"),
    ("8422", "Financial Management"),
    ("8430", "Project Management"),
    ("8427", "Organizational Behavior"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5055', 7, [
    ("5017", "Corporate Governance"),
    ("8446", "Capstone Project"),
    ("8447", "Internship"),
    ("8428", "Consumer Behavior"),
    ("8596", "Strategic Management"),
    ("5417", "Auditing"),
])
block('5055', 8, [
    ("8441", "Financial Markets and Institutions"),
    ("5055", "Taxation Management"),
    ("5435", "Advertising and Sales Promotion"),
    ("8437", "Human Resource Development"),
    ("8436", "Distribution Channels"),
] + URDU_ELECTIVES)

# ---------------------------------------------------------------- 5593 BBA 2.5 years
block('5593', None, [
    ("5418", "Financial Accounting"),
    ("5402", "Fundamentals of Business"),
    ("5414", "Principles of Management"),
    ("8594", "Introduction to Business Finance"),
    ("8425", "Human Resource Management"),
    ("8407", "Principles of Marketing"),
])
block('5593', 1, [
    ("8593", "Fundamentals of Money and Banking"),
    ("8431", "Business Research"),
    ("8423", "Marketing Management"),
    ("9301", "Principles of Microeconomics"),
    ("5011", "Total Quality Management"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
])
block('5593', 2, [
    ("9302", "Principles of Macroeconomics"),
    ("8438", "Training and Development"),
    ("8422", "Financial Management"),
    ("8430", "Project Management"),
    ("8427", "Organizational Behavior"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5593', 3, [
    ("5017", "Corporate Governance"),
    ("8446", "Capstone Project"),
    ("8447", "Internship"),
    ("8428", "Consumer Behavior"),
    ("8596", "Strategic Management"),
    ("5417", "Auditing"),
])
block('5593', 4, [
    ("8441", "Financial Markets and Institutions"),
    ("5055", "Taxation Management"),
    ("5435", "Advertising and Sales Promotion"),
    ("8437", "Human Resource Development"),
    ("8436", "Distribution Channels"),
] + URDU_ELECTIVES)

# ---------------------------------------------------------------- 5601 BBA 2 years (AD based)
block('5601', 1, [
    ("8593", "Fundamentals of Money and Banking"),
    ("8431", "Business Research"),
    ("8423", "Marketing Management"),
    ("9301", "Principles of Microeconomics"),
    ("5011", "Total Quality Management"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
])
block('5601', 2, [
    ("9302", "Principles of Macroeconomics"),
    ("8438", "Training and Development"),
    ("8422", "Financial Management"),
    ("8430", "Project Management"),
    ("8427", "Organizational Behavior"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5601', 3, [
    ("5017", "Corporate Governance"),
    ("8446", "Capstone Project"),
    ("8447", "Internship"),
    ("8428", "Consumer Behaviour"),
    ("8596", "Strategic Management"),
    ("5417", "Auditing"),
])
block('5601', 4, [
    ("8441", "Financial Markets and Institutions"),
    ("5055", "Taxation Management"),
    ("5435", "Advertising and Sales Promotion"),
    ("8437", "Human Resource Development"),
    ("8436", "Distribution Channels"),
] + URDU_ELECTIVES)

# ---------------------------------------------------------------- 5084 BS Accounting & Finance 4 years
block('5084', 1, [
    ("9382", "Functional English"),
    ("9401/5437", "Islamiat / Ethics (for Non-Muslim)"),
    ("9424", "Quantitative Reasoning-I"),
    ("5401", "Principles of Accounting"),
    ("5402", "Fundamentals of Business"),
])
block('5084', 2, [
    ("9381", "Expository Writing"),
    ("9374", "Pakistan Studies"),
    ("8411", "Introduction to Psychology"),
    ("9384", "Application of Information and Communication Technologies"),
    ("5418", "Financial Accounting"),
    ("9383", "Quantitative Reasoning -II"),
])
block('5084', 3, [
    ("9389", "Basics of Environmental Sciences"),
    ("5026", "Entrepreneurship"),
    ("8593", "Fundamentals of Money & Banking"),
    ("5419", "Advanced Accounting"),
    ("5413", "Business Law"),
    ("9378", "Ideology and constitution of Pakistan"),
])
block('5084', 4, [
    ("9006", "Literature of Pakistani Languages"),
    ("9385", "Civics and Community Engagement"),
    ("8594", "Introduction to Business Finance"),
    ("5445", "Business Taxation"),
    ("5410", "Cost Accounting"),
    ("5417", "Auditing"),
])
block('5084', 5, [
    ("5040", "Financial Management"),
    ("5059", "Advanced Financial Accounting"),
    ("5479", "Bank Operations Management"),
    ("9335", "Economics"),
    ("5054", "Money & Capital Markets"),
])
block('5084', 6, [
    ("8595", "Commercial Geography"),
    ("5031", "Managerial Accounting"),
    ("5421", "Islamic Banking"),
    ("5055", "Taxation Management"),
    ("5478", "Non-Banking Financial Institution’s"),
])
block('5084', 7, [
    ("5062", "Financial Reporting-I"),
    ("5061", "Public Sector Accounting"),
    ("8569", "Internship"),
    ("5480", "Corporate Law"),
    ("5414", "Principles of Management"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
])
block('5084', 8, [
    ("5063", "Financial Reporting-II"),
    ("5589", "Financial Statements Analysis"),
    ("8597", "Capstone Project"),
    ("8533", "Advanced Auditing"),
    ("5060", "E-Commerce"),
    ("9488", "Seerat-e- Tayyaba"),
])

# ---------------------------------------------------------------- 5631 BS A&F 2.5 years (BA/BSc/Non-Commerce AD based)
block('5631', 1, [
    ("5401", "Principles of Accounting"),
    ("8593", "Fundamentals of Money & Banking"),
    ("8594", "Introduction to Business Finance"),
    ("5445", "Business Taxation"),
    ("5410", "Cost Accounting"),
    ("5417", "Auditing"),
])
block('5631', 2, [
    ("5418", "Financial Accounting"),
    ("5055", "Taxation Management"),
    ("5479", "Bank Operations Management"),
    ("9335", "Economics"),
    ("5040", "Financial Management"),
    ("5054", "Money & Capital Markets"),
])
block('5631', 3, [
    ("8595", "Commercial Geography"),
    ("5031", "Managerial Accounting"),
    ("5059", "Advanced Financial Accounting"),
    ("5421", "Islamic Banking"),
    ("5478", "Non-Banking Financial Institution’s"),
])
block('5631', 4, [
    ("5062", "Financial Reporting-I"),
    ("5061", "Public Sector Accounting"),
    ("8569", "Internship"),
    ("5480", "Corporate Law"),
    ("5414", "Principles of Management"),
    ("9487", "Fahm-e - Quran (Tajwid, Translation and Tafsir)"),
])
block('5631', 5, [
    ("5063", "Financial Reporting-II"),
    ("5589", "Financial Statements Analysis"),
    ("8597", "Capstone Project"),
    ("8533", "Advanced Auditing"),
    ("5060", "E-Commerce"),
    ("9488", "Seerat-e- Tayyaba"),
])

# ---------------------------------------------------------------- 5632 BS A&F 2 years (AD based)
block('5632', 1, [
    ("5040", "Financial Management"),
    ("5059", "Advanced Financial Accounting"),
    ("5479", "Bank Operations Management"),
    ("9335", "Economics"),
    ("5054", "Money & Capital Markets"),
])
block('5632', 2, [
    ("8595", "Commercial Geography"),
    ("5031", "Managerial Accounting"),
    ("5421", "Islamic Banking"),
    ("5055", "Taxation Management"),
    ("5478", "Non-Banking Financial Institution’s"),
])
block('5632', 3, [
    ("5062", "Financial Reporting-I"),
    ("5061", "Public Sector Accounting"),
    ("8569", "Internship"),
    ("5480", "Corporate Law"),
    ("5414", "Principles of Management"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
])
block('5632', 4, [
    ("5063", "Financial Reporting-II"),
    ("5589", "Financial Statements Analysis"),
    ("8597", "Capstone Project"),
    ("8533", "Advanced Auditing"),
    ("5060", "E-Commerce"),
    ("9489", "Seerat-e- Tayyaba"),
])

# ---------------------------------------------------------------- 5637 BS E-Commerce 4 years (HSSC based)
block('5637', 1, [
    ("9382", "Functional English"),
    ("9801/9802", "Islamist/ Ethics (for non-Muslims)"),
    ("9424", "Quantitative Reasoning-I"),
    ("9384", "Application of Information and Communication Technologies"),
    ("5402", "Fundamentals of Business"),
    ("9489", "Fahm-E- Quran-I"),
])
block('5637', 2, [
    ("9381", "Expository Writing"),
    ("9806", "Pakistan Studies"),
    ("9810", "Economics"),
    ("5401", "Financial Accounting"),
    ("5481", "E-Commerce: Strengths and Innovation"),
    ("9383", "Quantitative Reasoning-II"),
    ("9490", "Fahm-E- Quran-II"),
])
block('5637', 3, [
    ("9389", "Basics of Environmental Sciences"),
    ("9805", "Entrepreneurship"),
    ("8593", "Introduction to Money & Banking"),
    ("5482", "E-Commerce Web Development"),
    ("5410", "Cost Accounting"),
    ("9804", "Ideology and Constitution of Pakistan"),
])
block('5637', 4, [
    ("9825", "Literature of Pakistani Languages"),
    ("9803", "Civics and Community Engagement"),
    ("5483", "Digital Marketing & Analysis"),
    ("5445", "Business Taxation"),
    ("5484", "Business Data Analysis & Visualization"),
    ("5485", "Store Management In E-Commerce"),
])
block('5637', 5, [
    ("5486", "Warehouse & Fulfilment Management in E-commerce"),
    ("5487", "Data Science & Analytics in E- Commerce"),
    ("5488", "Search Engine Optimization & Marketing"),
    ("5489", "Financial Management & Modelling"),
    ("9808", "Introduction to Psychology"),
])
block('5637', 6, [
    ("9807", "Introduction to Sociology: Culture & Society"),
    ("5490", "Logistics Management in E- Commerce"),
    ("5491", "Trade Policies & Regulatory Framework"),
    ("5492", "Digital Accounting"),
    ("5493", "Introduction to financial Technology (Fintech)"),
])
block('5637', 7, [
    ("5494", "Artificial Intelligence in E- Commerce"),
    ("5495", "Internship"),
    ("5496", "Cybersecurity and Digital Transaction"),
    ("5414", "Principles of Management"),
    ("5421", "Islamic Banking"),
    ("9488", "Seerat-e- Tayyaba"),
])
block('5637', 8, [
    ("5497", "Data Privacy and Ethics in E-Commerce"),
    ("5498", "Enterprise Resource Planning"),
    ("5499", "Capstone Project"),
    ("5439", "Blockchain Techniques & Crypto Currencies"),
    ("8595", "Commercial Geography"),
])

# ---------------------------------------------------------------- 5061 BS Economics 4 years (FA/FSc based)
block('5061', 1, [
    ("9382", "Functional English"),
    ("9401/5437", "Islamic Studies/Ethics (for Non-Muslim)"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9424", "Quantitative Reasoning"),
    ("9335", "Economics"),
])
block('5061', 2, [
    ("9381", "Expository Writing"),
    ("9385", "Civics and Community Engagement"),
    ("9383", "Quantitative Reasoning -II"),
    ("8411", "Introduction to Psychology"),
    ("9389", "Basics of Environmental Sciences"),
    ("9301", "Principles of Microeconomics"),
])
block('5061', 3, [
    ("6410", "Arts Crafts & Calligraphy"),
    ("5026", "Entrepreneurship"),
    ("9384", "Application of Information and Communication Technologies"),
    ("9302", "Principles of Macroeconomics"),
    ("9317", "Issues in Pakistan Economy"),
    ("9374", "Pak. Studies"),
])
block('5061', 4, [
    ("9303", "Intermediate Microeconomics"),
    ("9304", "Intermediate Macroeconomics"),
    ("9309", "Introduction to Statistics for Economists"),
    ("9311", "Introduction to Mathematical Economics"),
    ("9315", "Development Economics"),
    ("9322", "Monetary Economics"),
])
block('5061', 5, [
    ("9305", "Microeconomic Analysis"),
    ("9306", "Macroeconomic Analysis"),
    ("9312", "Intermediate Mathematical Economics"),
    ("5401", "Principles of Accounting"),
    ("9310", "Intermediate Statistics for Economists"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5061', 6, [
    ("9307", "General Equilibrium & Welfare Economics"),
    ("9308", "Macroeconomic Dynamics"),
    ("9313", "Fundamentals of Econometrics"),
    ("9321", "Islamic Economics"),
    ("5054", "Money and Capital Markets"),
    ("9488", "Seerat-E-Tayyaba"),
])
block('5061', 7, [
    ("9320", "Public Sector Economics"),
    ("9314", "Econometric Methods & Techniques"),
    ("9319", "International Trade Theory &Policy"),
    ("9331", "Agricultural Economics"),
    ("5402", "Fundamentals of Business"),
    ("9336", "Internship"),
])
block('5061', 8, [
    ("9318", "Research Methodology"),
    ("9326", "Population Economics"),
    ("9332", "Institutional Economics"),
    ("9328", "Energy Economics"),
    ("5414", "Principles of Management"),
    ("9337", "Capstone Project"),
])

# ---------------------------------------------------------------- 5599 BS Economics 2.5 years (BA/BSc/other AD based)
block('5599', 1, [
    ("9303", "Intermediate Microeconomics"),
    ("9304", "Intermediate Macroeconomics"),
    ("9309", "Introduction to Statistics for Economists"),
    ("9311", "Introduction to Mathematical Economics"),
    ("9315", "Development Economics"),
    ("9322", "Monetary Economics"),
])
block('5599', 2, [
    ("9305", "Microeconomic Analysis"),
    ("9306", "Macroeconomic Analysis"),
    ("9312", "Intermediate Mathematical Economics"),
    ("5401", "Principles of Accounting"),
    ("9310", "Intermediate Statistics for Economists"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5599', 3, [
    ("9307", "General Equilibrium & Welfare Economics"),
    ("9308", "Macroeconomic Dynamics"),
    ("9313", "Fundamentals of Econometrics"),
    ("9321", "Islamic Economics"),
    ("5054", "Money and Capital Markets"),
    ("9488", "Seerat-E-Tayyaba"),
])
block('5599', 4, [
    ("9320", "Public Sector Economics"),
    ("9314", "Econometric Methods & Techniques"),
    ("9319", "International Trade Theory &Policy"),
    ("9331", "Agricultural Economics"),
    ("5402", "Fundamentals of Business"),
    ("9336", "Internship"),
])
block('5599', 5, [
    ("9318", "Research Methodology"),
    ("9326", "Population Economics"),
    ("9332", "Institutional Economics"),
    ("9328", "Energy Economics"),
    ("5414", "Principles of Management"),
    ("9337", "Capstone Project"),
])

# ---------------------------------------------------------------- 5607 BS Economics 2 years (AD based)
block('5607', 1, [
    ("9305", "Microeconomic Analysis"),
    ("9306", "Macroeconomic Analysis"),
    ("9312", "Intermediate Mathematical Economics"),
    ("5401", "Principles of Accounting"),
    ("9310", "Intermediate Statistics for Economists"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5607', 2, [
    ("9307", "General Equilibrium & Welfare Economics"),
    ("9308", "Macroeconomic Dynamics"),
    ("9313", "Fundamentals of Econometrics"),
    ("9321", "Islamic Economics"),
    ("5054", "Money and Capital Markets"),
    ("9488", "Seerat-E-Tayyaba"),
])
block('5607', 3, [
    ("9320", "Public Sector Economics"),
    ("9314", "Econometric Methods & Techniques"),
    ("9319", "International Trade Theory &Policy"),
    ("9331", "Agricultural Economics"),
    ("5402", "Fundamentals of Business"),
    ("9336", "Internship"),
])
block('5607', 4, [
    ("9318", "Research Methodology"),
    ("9326", "Population Economics"),
    ("9332", "Institutional Economics"),
    ("9328", "Energy Economics"),
    ("5414", "Principles of Management"),
    ("9337", "Capstone Project"),
])

# ---------------------------------------------------------------- 5086 BS Gender and Women Studies 4 years (FA/FSc based)
block('5086', 1, [
    ("9382", "Functional English"),
    ("9389", "Basics of Environmental Sciences"),
    ("9424", "Quantitative Reasoning - I"),
    ("9162", "Perspective of Gender Studies"),
    ("9170", "Social Construction of Gender"),
])
block('5086', 2, [
    ("9381", "Expository Writing"),
    ("9401/5437", "Islamiat / Ethics (for Non-Muslim)"),
    ("9384", "Application of Information and Communication Technologies"),
    ("9383", "Quantitative Reasoning -II"),
    ("9165", "Women and Media"),
    ("9168", "Perspective of Women Rights in Islam"),
    ("9374", "Pak. Studies"),
])
block('5086', 3, [
    ("9410", "Introduction to Sociology"),
    ("9378", "Ideology and Constitution"),
    ("5026", "Entrepreneurship"),
    ("9006", "Literature of Pakistani Languages"),
    ("9385", "Civics and Community Engagement"),
    ("9160", "Gender & Development"),
])
block('5086', 4, [
    ("9151", "Psychology of Gender"),
    ("9161", "Women and Development"),
    ("9171", "Men & Masculinities"),
    ("9173", "Women’s Movements in Global Perspective"),
    ("9176", "Feminist Philosophy"),
    ("9181", "Gender & Religion"),
])
block('5086', 5, [
    ("9158", "Feminism in Islam"),
    ("9447", "Sociology of Gender"),
    ("9174", "Gender & International Relations"),
    ("9175", "Gender and Law"),
    ("9436", "Community Development"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
])
block('5086', 6, [
    ("9488", "Seerat-e-Tayyaba"),
    ("9433", "Sociology of Child Rights & Child Development"),
    ("9156", "Applied statistics in Gender Studies"),
    ("9163", "Pakistani Perspective of Gender Studies"),
    ("9169", "Introduction to Anthropology"),
    ("9178", "Gender & Policy Planning"),
])
block('5086', 7, [
    ("9185", "Internship"),
    ("9201", "Soft Skills (Personality Development)"),
    ("9157", "Feminist Debates on Gender Inequalities"),
    ("9167", "Women & Environment"),
    ("9172", "Gender & Post-Colonial Studies"),
])
block('5086', 8, [
    ("8308", "Lifespan Development of women: Psychosocial Context"),
    ("9164", "Changing Role of Urban Women"),
    ("9155", "Research Methods in Gender Studies"),
    ("9186", "Capstone Project"),
    ("9204", "Information Literacy"),
])

# ---------------------------------------------------------------- 5633 BS Gender and Women Studies 2.5 years (BA/BSc based)
block('5633', 1, [
    ("9151", "Psychology of Gender"),
    ("9161", "Women and Development"),
    ("9171", "Men & Masculinities"),
    ("9173", "Women’s Movements in Global Perspective"),
    ("9176", "Feminist Philosophy"),
    ("9181", "Gender & Religion"),
])
block('5633', 2, [
    ("9158", "Feminism in Islam"),
    ("9447", "Sociology of Gender"),
    ("9174", "Gender & International Relations"),
    ("9175", "Gender and Law"),
    ("9436", "Community Development"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
])
block('5633', 3, [
    ("9488", "Seerat-e-Tayyaba"),
    ("9433", "Sociology of Child Rights & Child Development"),
    ("9156", "Applied statistics in Gender Studies"),
    ("9163", "Pakistani Perspective of Gender Studies"),
    ("9169", "Introduction to Anthropology"),
    ("9178", "Gender & Policy Planning"),
])
block('5633', 4, [
    ("9185", "Internship/Field Experience"),
    ("9201", "Soft Skills (Personality Development)"),
    ("9157", "Feminist Debates on Gender Inequalities"),
    ("9167", "Women & Environment"),
    ("9172", "Gender & post-colonial studies"),
])
block('5633', 5, [
    ("8308", "Lifespan Development of women: Psychosocial Context"),
    ("9164", "Changing Role of Urban Women"),
    ("9155", "Research Methods in Gender Studies"),
    ("9186", "Capstone Project"),
    ("9204", "Information Literacy"),
])

# ---------------------------------------------------------------- 5634 BS Gender and Women Studies 2 years (AD based)
block('5634', 1, [
    ("9158", "Feminism in Islam"),
    ("9447", "Sociology of Gender"),
    ("9174", "Gender & International Relations"),
    ("9175", "Gender and Law"),
    ("9436", "Community Development"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
])
block('5634', 2, [
    ("9488", "Seerat-e-Tayyaba"),
    ("9433", "Sociology of Child Rights & Child Development"),
    ("9156", "Applied statistics in Gender Studies"),
    ("9163", "Pakistani Perspective of Gender Studies"),
    ("9169", "Introduction to Anthropology"),
    ("9178", "Gender & Policy Planning"),
])
block('5634', 3, [
    ("9185", "Internship/Field Experience"),
    ("9201", "Soft Skills (Personality Development)"),
    ("9157", "Feminist Debates on Gender Inequalities"),
    ("9167", "Women & Environment"),
    ("9172", "Gender & Post-Colonial Studies"),
])
block('5634', 4, [
    ("8308", "Lifespan Development of Women: Psychosocial Context"),
    ("9164", "Changing Role of Urban Women"),
    ("9155", "Research Methods in Gender Studies"),
    ("9186", "Capstone Project"),
    ("9204", "Information Literacy"),
])

# ---------------------------------------------------------------- 5058 BS English 4 years (FA/FSc based)
block('5058', 1, [
    ("9424", "Quantitative Reasoning-I"),
    ("9389", "Basics of Environmental Sciences"),
    ("9006", "Literature of Pakistani Languages"),
    ("9382", "Functional English"),
    ("9410", "Introduction to Sociology, Culture & Society"),
    ("9401/5437", "Islamiat /Ethics"),
])
block('5058', 2, [
    ("5026", "Entrepreneurship"),
    ("9384", "Application of Information and Communication Technologies"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9381", "Expository Writing"),
    ("9383", "Quantitative Reasoning – II"),
    ("9385", "Civics and Community Engagement"),
])
block('5058', 3, [
    ("9416", "English Literature"),
    ("9051", "Introduction to Linguistics"),
    ("9052", "History of English Language"),
    ("9053", "History of English Literature"),
    ("9054", "Classical Poetry"),
    ("9374", "Pak. Studies"),
])
block('5058', 4, [
    ("9055", "Psycholinguistics"),
    ("9056", "Phonetics & Phonology"),
    ("9057", "Classical Drama"),
    ("9058", "Classical Novel"),
    ("9061", "Sociolinguistics"),
    ("9077", "Morphology"),
])
block('5058', 5, [
    ("9163", "Pakistani Perspectives of Gender Studies"),
    ("9062", "Stylistics"),
    ("9063", "Romantic Poetry"),
    ("9064", "Prose"),
    ("9065", "Semantics"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5058', 6, [
    ("9066", "Syntax"),
    ("9068", "Modern Poetry"),
    ("9069", "Modern Novel"),
    ("9078", "Research Methodology"),
    ("9082", "Internship"),
    ("9263", "Public Relations"),
    ("9488", "Seerat- e- Tayyaba"),
])
block('5058', 7, [
    ("9067", "Discourse Analysis"),
    ("9070", "Modern Drama"),
    ("9071", "Pragmatics"),
    ("9074", "Criticism"),
    ("9083", "Capstone Project"),
    ("9448", "Human Rights"),
])
block('5058', 8, [
    ("9075", "Post Colonial Literature"),
    ("9076", "Pakistani Literature in English"),
    ("9079", "American Literature"),
    ("9080", "Testing and Evaluation"),
] + URDU_ELECTIVES)

# ---------------------------------------------------------------- 5596 BS English 2.5 years (BA/BSc based)
block('5596', 1, [
    ("9055", "Psycholinguistics"),
    ("9056", "Phonetics & Phonology"),
    ("9057", "Classical Drama"),
    ("9058", "Classical Novel"),
    ("9061", "Sociolinguistics"),
    ("9077", "Morphology"),
])
block('5596', 2, [
    ("9163", "Pakistani Perspectives of Gender Studies"),
    ("9062", "Stylistics"),
    ("9063", "Romantic Poetry"),
    ("9064", "Prose"),
    ("9065", "Semantics"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5596', 3, [
    ("9066", "Syntax"),
    ("9068", "Modern Poetry"),
    ("9069", "Modern Novel"),
    ("9078", "Research Methodology"),
    ("9082", "Internship"),
    ("9263", "Public Relations"),
    ("9488", "Seerat- e- Tayyaba"),
])
block('5596', 4, [
    ("9067", "Discourse Analysis"),
    ("9070", "Modern Drama"),
    ("9071", "Pragmatics"),
    ("9074", "Criticism"),
    ("9083", "Capstone Project"),
    ("9448", "Human Rights"),
])
block('5596', 5, [
    ("9075", "Post Colonial Literature"),
    ("9076", "Pakistani Literature in English"),
    ("9079", "American Literature"),
    ("9080", "Testing and Evaluation"),
] + URDU_ELECTIVES)

# ---------------------------------------------------------------- 5604 BS English 2 years (AD based)
block('5604', 1, [
    ("9163", "Pakistani Perspectives of Gender Studies"),
    ("9062", "Stylistics"),
    ("9063", "Romantic Poetry"),
    ("9064", "Prose"),
    ("9065", "Semantics"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5604', 2, [
    ("9066", "Syntax"),
    ("9068", "Modern Poetry"),
    ("9069", "Modern Novel"),
    ("9078", "Research Methodology"),
    ("9082", "Internship"),
    ("9263", "Public Relations"),
    ("9488", "Seerat- e- Tayyaba"),
])
block('5604', 3, [
    ("9067", "Discourse Analysis"),
    ("9070", "Modern Drama"),
    ("9071", "Pragmatics"),
    ("9074", "Criticism"),
    ("9448", "Human Rights"),
    ("9083", "Capstone Project"),
])
block('5604', 4, [
    ("9075", "Post Colonial Literature"),
    ("9076", "Pakistani Literature in English"),
    ("9079", "American Literature"),
    ("9080", "Testing and Evaluation"),
] + URDU_ELECTIVES)

# ---------------------------------------------------------------- 5085 BS History 4 years (FA/FSc based)
block('5085', 1, [
    ("9382", "Functional English"),
    ("9401/5437", "Islamiat / Ethics (for Non-Muslim)"),
    ("9101", "Introduction to History"),
    ("9424", "Quantitative Reasoning-1"),
    ("9374", "Pakistan Studies"),
])
block('5085', 2, [
    ("9381", "Expository Writing"),
    ("9385", "Civics and Community Engagement"),
    ("9403", "Pakistan Adab-1"),
    ("9199", "Pakistan and the World Affairs: Issues and Challenges"),
    ("9384", "Application of Information and Communication Technologies"),
    ("9410", "Introduction to sociology culture society"),
])
block('5085', 3, [
    ("9389", "Basics of Environmental Sciences"),
    ("5026", "Entrepreneurship"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9383", "Quantitative Reasoning -II"),
    ("9197", "Afghanistan: History and Politics"),
    ("9105", "Islamic History (570-661 AD) (Prophet Muhammad S.A.W & Pious Caliphate)"),
])
block('5085', 4, [
    ("9139", "Ancient History of India"),
    ("9115", "Methods in Historical Research"),
    ("9141", "Sultanate of Delhi (712-1526)"),
    ("9142", "Mughals in India (1526-1707 AD)"),
    ("9143", "Rise and Consolidation of British Power in India"),
    ("9144", "History of Umayyads"),
])
block('5085', 5, [
    ("9114", "Historiography"),
    ("9147", "History of Later Mughals"),
    ("9117", "History of Pakistan I (1947-1971)"),
    ("9146", "Muslim Struggle for Independence"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
    ("9172", "Gender & post-colonial studies"),
])
block('5085', 6, [
    ("9191", "Punjab: History and Politics"),
    ("9192", "Khyber Pakhtunkhwa: History and Politics"),
    ("9193", "Sindh: History and Politics"),
    ("9194", "Balochistan History and Politics"),
    ("9488", "Seerat-e-Tayyaba"),
    ("9317", "Issues in Pakistan Economy"),
])
block('5085', 7, [
    ("9196", "Saudi Arabia: History and Politics"),
    ("9485", "Internship"),
    ("9122", "History of Pakistan II (1971-2008)"),
    ("9119", "Muslim Political Thought in South Asia"),
    ("9222", "Archives, Records, and Information Management"),
])
block('5085', 8, [
    ("9198", "India: History and Politics"),
    ("9486", "Capstone Project"),
    ("9128", "History of Europe (1789-1919)"),
    ("9130", "History of Ottoman Empire (1299-1924)"),
    ("9446", "Conflict Resolution"),
    ("9129", "Muslim Rule in Spain"),
])

# ---------------------------------------------------------------- 5635 BS History 2.5 years (BA/BSc/other AD based)
block('5635', None, [
    ("9139", "Ancient History of India"),
    ("9115", "Methods in Historical Research"),
    ("9141", "Sultanate of Delhi (712-1526)"),
    ("9142", "Mughals in India (1526-1707 AD)"),
    ("9143", "Rise and Consolidation of British Power in India"),
    ("9144", "History of Umayyads"),
])
block('5635', 1, [
    ("5679", "Historiography"),
    ("9147", "History of Later Mughals"),
    ("9117", "History of Pakistan I (1947-1971)"),
    ("9146", "Muslim Struggle for Independence"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
    ("9172", "Gender & post-colonial studies"),
])
block('5635', 2, [
    ("9191", "Punjab: History and Politics"),
    ("9192", "Khyber Pakhtunkhwa: History and Politics"),
    ("9193", "Sindh: History and Politics"),
    ("9194", "Balochistan History and Politics"),
    ("9488", "Seerat-e-Tayyaba"),
    ("9317", "Issues in Pakistan Economy"),
])
block('5635', 3, [
    ("9196", "Saudi Arabia: History and Politics"),
    ("9485", "Internship"),
    ("9122", "History of Pakistan II (1971-2008)"),
    ("9119", "Muslim Political Thought in South Asia"),
    ("9222", "Archives, Records, and Information Management"),
])
block('5635', 4, [
    ("9198", "India: History and Politics"),
    ("9486", "Capstone Project"),
    ("9128", "History of Europe (1789-1919)"),
    ("9130", "History of Ottoman Empire (1299-1924)"),
    ("9446", "Conflict Resolution"),
    ("9129", "Muslim Rule in Spain"),
])

# ---------------------------------------------------------------- 5636 BS History 2 years (AD based)
block('5636', 1, [
    ("9114", "Historiography"),
    ("9147", "History of Later Mughals"),
    ("9117", "History of Pakistan I (1947-1971)"),
    ("9146", "Muslim Struggle for Independence"),
    ("9487", "Fahm-e -Quran (Tajwid, Translation and Tafsir)"),
    ("9172", "Gender & post-colonial studies"),
])
block('5636', 2, [
    ("9191", "Punjab: History and Politics"),
    ("9192", "Khyber Pakhtunkhwa: History and Politics"),
    ("9193", "Sindh: History and Politics"),
    ("9194", "Balochistan History and Politics"),
    ("9488", "Seerat-e-Tayyaba"),
    ("9317", "Issues in Pakistan Economy"),
])
block('5636', 3, [
    ("9196", "Saudi Arabia: History and Politics"),
    ("9485", "Internship"),
    ("9122", "History of Pakistan II (1971-2008)"),
    ("9119", "Muslim Political Thought in South Asia"),
    ("9222", "Archives, Records, and Information Management"),
])
block('5636', 4, [
    ("9198", "India: History and Politics"),
    ("9486", "Capstone Project"),
    ("9128", "History of Europe (1789-1919)"),
    ("9130", "History of Ottoman Empire (1299-1924)"),
    ("9446", "Conflict Resolution"),
    ("9129", "Muslim Rule in Spain"),
])

# ---------------------------------------------------------------- 5054 BS Mass Communication 4 years
block('5054', 1, [
    ("9382", "Functional English"),
    ("9410", "Introduction to Sociology, Culture and Society"),
    ("9424", "Quantitative Reasoning"),
    ("9006", "Literature of Pakistani Languages"),
    ("9263", "Public Relations"),
])
block('5054', 2, [
    ("9381", "Expository Writing"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9401/5437", "Islamist/Ethics"),
    ("9383", "Quantitative Reasoning-II"),
    ("9269", "Advertising"),
    ("9374", "Pakistan Studies"),
])
block('5054', 3, [
    ("5026", "Entrepreneurship"),
    ("9385", "Civics and Community Engagement"),
    ("9389", "Basics of Environmental Sciences"),
    ("9384", "Application of Information and Communication Technologies"),
    ("9266", "Language Skills & Communicative Abilities"),
    ("9272", "Development Support Communication"),
])
block('5054', 4, [
    ("9270", "Process & Effects of Mass Communication-I"),
    ("9271", "Process & Effects of Mass Communication-II"),
    ("9261", "Print Media-I"),
    ("9262", "Print Media-II"),
    ("9267", "Electronic Media-I"),
    ("9268", "Electronic Media-II"),
])
block('5054', 5, [
    ("9275", "Basic Concepts in Social Sciences-I"),
    ("9281", "Media Ethics & Laws-I"),
    ("9264", "National and International Current Affairs-I"),
    ("9273", "Advance Theories & Strategies of Communication-I"),
    ("5414", "Principles of Management"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5054', 6, [
    ("9276", "Basic Concepts in Social Sciences-II"),
    ("9282", "Media Ethics and Laws-II"),
    ("9265", "National and International Current Affairs-II"),
    ("9274", "Advance Theories & Strategies of Communication-II"),
    ("9277", "Research Methods in Mass Communication-I"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5054', 7, [
    ("9241", "Introduction to Film &Theatre"),
    ("9278", "Research Methods in Mass Communication-II"),
    ("5409", "Business Communication"),
    ("9247", "Visual Communication"),
    ("9248", "Online Journalism"),
])
block('5054', 8, [
    ("9245", "Capstone Project"),
    ("9242", "Environmental Communication"),
    ("9243", "International Communication"),
    ("9244", "Media Management"),
    ("9246", "Internship"),
])

# ---------------------------------------------------------------- 5641 BS Mass Communication 2.5 years (BA/BSc/other AD based)
block('5641', 1, [
    ("9270", "Process & Effects of Mass Communication-I"),
    ("9271", "Process & Effects of Mass Communication-II"),
    ("9261", "Print Media-I"),
    ("9262", "Print Media-II"),
    ("9267", "Electronic Media-I"),
    ("9268", "Electronic Media-II"),
])
block('5641', 2, [
    ("9275", "Basic Concepts in Social Sciences-I"),
    ("9281", "Media Ethics & Laws-I"),
    ("9264", "National and International Current Affairs-I"),
    ("9273", "Advance Theories & Strategies of Communication-I"),
    ("5414", "Principles of Management"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5641', 3, [
    ("9276", "Basic Concepts in Social Sciences-II"),
    ("9282", "Media Ethics and Laws-II"),
    ("9265", "National and International Current Affairs-II"),
    ("9274", "Advance Theories & Strategies of Communication-II"),
    ("9277", "Research Methods in Mass Communication-I"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5641', 4, [
    ("9241", "Introduction to Film & Theatre"),
    ("9278", "Research Methods in Mass Communication-II"),
    ("5409", "Business Communication"),
    ("9247", "Visual Communication"),
    ("9248", "Online Journalism"),
])
block('5641', 5, [
    ("9245", "Capstone Project"),
    ("9242", "Environmental Communication"),
    ("9243", "International Communication"),
    ("9244", "Media Management"),
    ("9246", "Internship"),
])

# ---------------------------------------------------------------- 5057 BS Pakistan Studies 4 years
block('5057', 1, [
    ("9424", "Quantitative Reasoning"),
    ("9105", "Islamic History (570-661AD) (Prophet Muhammad S.A.W. & Pious Caliphate)"),
    ("9359", "Pakistani Languages and Literature – I"),
    ("9382", "Functional English"),
    ("9384", "Application of Information Communication & Technologies"),
])
block('5057', 2, [
    ("5026", "Entrepreneurship"),
    ("9341", "Evolution of Muslim Civilizations in the Sub-Continent"),
    ("9401/5437", "Islamiat / Ethics"),
    ("9381", "Expository Writing"),
    ("9389", "Basics of Environmental Sciences"),
    ("9374", "Pakistan Studies"),
])
block('5057', 3, [
    ("9383", "Quantitative Reasoning-II"),
    ("9342", "Muslim Struggle in British India (1858-1947)"),
    ("5402", "Fundamentals of Business"),
    ("9364", "Pakistani Languages and Literature- II"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9385", "Civics and Community Engagement"),
])
block('5057', 4, [
    ("9343", "Political and Constitutional Evolution in Pakistan"),
    ("9351", "Geography of Pakistan-I"),
    ("9357", "Archaeology of Pakistan"),
    ("9358", "Genesis of Pakistan Movement"),
    ("9369", "Minorities and Human Rights in Pakistan"),
    ("9376", "Developing Research Reports"),
])
block('5057', 5, [
    ("9487", "Fahm-e-Quran (Tajwid, Translation & Tafsir)"),
] + URDU_ELECTIVES + [
    ("9353", "Geography of Pakistan II"),
    ("9352", "Ideological Foundations of Pakistan"),
    ("9356", "Pakistani Society and Culture -I"),
    ("9344", "Foreign Policy of Pakistan"),
])
block('5057', 6, [
    ("9488", "Seerat-e-Tayyaba"),
    ("9410", "Introduction to Sociology: Culture and Society"),
    ("9368", "Urbanization in Pakistan"),
    ("9360", "Political and Constitutional Development in Pakistan- I"),
    ("9361", "Pakistani Society and Culture- II"),
    ("9379", "Internship"),
])
block('5057', 7, [
    ("9362", "Public Administration"),
    ("9365", "Political and Constitutional Development in Pakistan- II"),
    ("9264", "National and International Current Affairs-I"),
    ("9366", "Cultural Diversity of Pakistan"),
    ("9375", "Research for Development"),
    ("9380", "Capstone Project"),
])
block('5057', 8, [
    ("9317", "Issues in the Pakistan’s Economy"),
    ("9363", "Pakistan and Neighbours"),
    ("9371", "Political Parties and Pressure Groups in Pakistan"),
    ("9373", "Constitutional Development: The Politics of Amendment"),
    ("9377", "Natural Resource of Pakistan and their Management"),
    ("9201", "Soft Skills (Personality Development)"),
])

# ---------------------------------------------------------------- 5595 BS Pakistan Studies 2.5 years (BA/BSc/14 years education based)
block('5595', 1, [
    ("9343", "Political and Constitutional Evolution in Pakistan"),
    ("9351", "Geography of Pakistan-I"),
    ("9357", "Archaeology of Pakistan"),
    ("9358", "Genesis of Pakistan Movement"),
    ("9369", "Minorities and Human Rights in Pakistan"),
    ("9376", "Developing Research Reports"),
])
block('5595', 2, [
    ("9487", "Fahm-e-Quran (Tajwid, Translation & Tafsir)"),
] + URDU_ELECTIVES + [
    ("9353", "Geography of Pakistan II"),
    ("9352", "Ideological Foundations of Pakistan"),
    ("9356", "Pakistani Society and Culture -I"),
    ("9344", "Foreign Policy of Pakistan"),
])
block('5595', 3, [
    ("9488", "Seerat-e-Tayyaba"),
    ("9410", "Introduction to Sociology: Culture and Society"),
    ("9368", "Urbanization in Pakistan"),
    ("9360", "Political and Constitutional Development in Pakistan- I"),
    ("9361", "Pakistani Society and Culture- II"),
    ("9379", "Internship"),
])
block('5595', 4, [
    ("9362", "Public Administration"),
    ("9365", "Political and Constitutional Development in Pakistan- II"),
    ("9264", "National and International Current Affairs-I"),
    ("9366", "Cultural Diversity of Pakistan"),
    ("9375", "Research for Development"),
    ("9380", "Capstone Project"),
])
block('5595', 5, [
    ("9317", "Issues in the Pakistan’s Economy"),
    ("9363", "Pakistan and Neighbours"),
    ("9371", "Political Parties and Pressure Groups in Pakistan"),
    ("9373", "Constitutional Development: The Politics of Amendment"),
    ("9377", "Natural Resource of Pakistan and their Management"),
    ("9201", "Soft Skills (Personality Development)"),
])

# ---------------------------------------------------------------- 5603 BS Pakistan Studies 2 years (AD based)
block('5603', 1, [
    ("9487", "Fahm-e-Quran (Tajwid, Translation & Tafsir)"),
] + URDU_ELECTIVES + [
    ("9353", "Geography of Pakistan II"),
    ("9352", "Ideological Foundations of Pakistan"),
    ("9356", "Pakistani Society and Culture -I"),
    ("9344", "Foreign Policy of Pakistan"),
])
block('5603', 2, [
    ("9488", "Seerat-e-Tayyaba"),
    ("9410", "Introduction to Sociology: Culture and Society"),
    ("9368", "Urbanization in Pakistan"),
    ("9360", "Political and Constitutional Development in Pakistan- I"),
    ("9361", "Pakistani Society and Culture- II"),
    ("9379", "Internship"),
])
block('5603', 3, [
    ("9362", "Public Administration"),
    ("9365", "Political and Constitutional Development in Pakistan- II"),
    ("9264", "National and International Current Affairs-I"),
    ("9366", "Cultural Diversity of Pakistan"),
    ("9375", "Research for Development"),
    ("9380", "Capstone Project"),
])
block('5603', 4, [
    ("9317", "Issues in the Pakistan’s Economy"),
    ("9363", "Pakistan and Neighbours"),
    ("9371", "Political Parties and Pressure Groups in Pakistan"),
    ("9373", "Constitutional Development: The Politics of Amendment"),
    ("9377", "Natural Resource of Pakistan and their Management"),
    ("9201", "Soft Skills (Personality Development)"),
])

# ---------------------------------------------------------------- 5115 BS Psychology 4 years
block('5115', 1, [
    ("9382", "Functional English"),
    ("9389", "Basics of Environmental Science"),
    ("9801/9802", "Islamic Studies/Ethics"),
    ("9424", "Quantitative Reasoning I"),
    ("9806", "Pakistan Studies"),
    ("8411", "Introduction to Psychology"),
])
block('5115', 2, [
    ("9381", "Expository Writing"),
    ("9384", "Applications of Information and Communication Technology"),
    ("9803", "Civics and Community Engagement"),
    ("9383", "Quantitative Reasoning II"),
    ("9804", "Ideology and Constitution of Pakistan"),
    ("9891", "Ethics in Psychology"),
    ("9489", "Fahm-E-Quran-I"),
])
block('5115', 3, [
    ("9807", "Introduction to Sociology, Culture and Society"),
    ("9805", "Entrepreneurship"),
    ("9828", "Pakistani Adab I"),
    ("9615", "Theories of Personality"),
    ("9892", "Behavioral Neuroscience"),
    ("9617", "Experimental Psychology"),
    ("9490", "Fahm-E-Quran-II"),
])
block('5115', 4, [
    ("9631", "Cognitive Psychology"),
    ("9619", "Developmental Psychology"),
    ("9151", "Psychology of Gender"),
    ("9609", "Social Psychology"),
    ("9618", "Schools and Perspectives in Psychology"),
    ("9633", "Positive Psychology"),
    ("9488", "Seerat-e Tayyaba"),
])
block('5115', 5, [
    ("9893", "Sports Psychology"),
    ("9622", "Counselling Psychology"),
    ("9894", "Psychopathology"),
    ("9895", "Psychological Testing"),
    ("9006", "Literature of Pakistani Languages"),
])
block('5115', 6, [
    ("9636", "Environmental Psychology"),
    ("9896", "Statistics & Data Analysis"),
    ("9625", "Clinical Psychology"),
    ("9897", "Psychology & Emerging Technologies"),
    ("9898", "Nutrition and Mental Health"),
    ("6403", "Classroom Management"),
])
block('5115', 7, [
    ("9628", "Trauma Psychology"),
    ("9629", "Cross-Cultural Psychology"),
    ("9630", "Industrial and Organizational Psychology"),
    ("6308", "Educational Psychology"),
    ("9455", "Advanced Research Methods"),
    ("9632", "Internship"),
])
block('5115', 8, [
    ("9635", "Forensic Psychology"),
    ("9634", "Health Psychology"),
    ("9899", "Peace Psychology"),
    ("8427", "Organizational Behavior"),
    ("9446", "Conflict Resolution"),
    ("9637", "Capstone Project"),
])

# ---------------------------------------------------------------- 5060 BS Sociology 4 years
block('5060', 1, [
    ("9382", "Functional English"),
    ("9410", "Introduction to Sociology: Culture & Society"),
    ("9263", "Public Relations"),
    ("9424", "Quantitative Reasoning"),
    ("9006", "Literature of Pakistani Languages"),
])
block('5060', 2, [
    ("9381", "Expository Writing"),
    ("9389", "Basics of Environmental Sciences"),
    ("9460", "Anthropology"),
    ("9384", "Application of Information and Communication Technologies"),
    ("5026", "Entrepreneurship"),
    ("9401/5437", "Islamic Studies/ Ethics"),
])
block('5060', 3, [
    ("9385", "Civics and community engagement"),
    ("9383", "Quantitative Reasoning II"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9447", "Sociology of Gender"),
    ("9411", "Population Studies"),
    ("9448", "Human Rights"),
    ("9374", "Pak. Studies"),
])
block('5060', 4, [
    ("9444", "Social change and Social Institutions"),
    ("9459", "Introduction to Criminology"),
    ("9445", "Social Stratification"),
    ("9433", "Sociology of Child Rights and Child Development"),
    ("9446", "Conflict Resolution"),
    ("9612", "Population and Development"),
])
block('5060', 5, [
    ("9451", "Development Studies"),
    ("9449", "Social Psychology"),
    ("9351", "Geography of Pakistan-I"),
    ("9450", "Methods of Social Research"),
    ("9434", "Sociological Theory-I"),
    ("9487", "Fahm-E-Quran (Tajwid, Translation & Tafsir)"),
])
block('5060', 6, [
    ("9453", "Sociology of Deviance"),
    ("9454", "Sociology of Health"),
    ("9435", "Sociological Theory-II"),
    ("9456", "Urban Sociology"),
    ("9201", "Soft Skills"),
    ("9488", "Seerat-E-Tayyaba"),
])
block('5060', 7, [
    ("9458", "Rural Sociology"),
    ("9455", "Advance Research Methods"),
    ("9171", "Men and Masculinities"),
    ("9386", "Mass Communication"),
    ("9464", "Internship"),
])
block('5060', 8, [
    ("9436", "Community Development"),
    ("8411", "Introduction to Psychology"),
    ("9452", "Introduction to Social Work"),
    ("9461", "Capstone Project"),
    ("9463", "Introduction to Globalization"),
])

# ---------------------------------------------------------------- 5598 BS Sociology 2.5 years (BA/BSc/other AD based)
block('5598', None, [
    ("9444", "Social change and Social Institutions"),
    ("9459", "Introduction to Criminology"),
    ("9445", "Social Stratification"),
    ("9433", "Sociology of Child Rights and Child Development"),
    ("9446", "Conflict Resolution"),
    ("9612", "Population and Development"),
])
block('5598', 2, [
    ("9451", "Development Studies"),
    ("9449", "Social Psychology"),
    ("9351", "Geography of Pakistan-I"),
    ("9450", "Methods of Social Research"),
    ("9434", "Sociological Theory-I"),
    ("9487", "Fahm-E-Quran (Tajwid, Translation & Tafsir)"),
])
block('5598', 3, [
    ("9453", "Sociology of Deviance"),
    ("9454", "Sociology of Health"),
    ("9435", "Sociological Theory-II"),
    ("9456", "Urban Sociology"),
    ("9201", "Soft Skills"),
    ("9488", "Seerat-E-Tayyaba"),
])
block('5598', 4, [
    ("9458", "Rural Sociology"),
    ("9455", "Advance Research Methods"),
    ("9171", "Men and Masculinities"),
    ("9386", "Mass Communication"),
    ("9464", "Internship"),
])
block('5598', 5, [
    ("9436", "Community Development"),
    ("8411", "Introduction to Psychology"),
    ("9452", "Introduction to Social Work"),
    ("9461", "Capstone Project"),
    ("9463", "Introduction to Globalization"),
])

# ---------------------------------------------------------------- 5606 BS Sociology 2 years (AD based)
block('5606', 1, [
    ("9451", "Development Studies"),
    ("9449", "Social Psychology"),
    ("9351", "Geography of Pakistan-I"),
    ("9450", "Methods of Social Research"),
    ("9434", "Sociological Theory-I"),
    ("9487", "Fahm-E-Quran (Tajwid, Translation & Tafsir)"),
])
block('5606', 2, [
    ("9453", "Sociology of Deviance"),
    ("9454", "Sociology of Health"),
    ("9435", "Sociological Theory-II"),
    ("9456", "Urban Sociology"),
    ("9201", "Soft Skills"),
    ("9488", "Seerat-E-Tayyaba"),
])
block('5606', 3, [
    ("9458", "Rural Sociology"),
    ("9455", "Advance Research Methods"),
    ("9171", "Men and Masculinities"),
    ("9386", "Mass Communication"),
    ("9464", "Internship"),
])
block('5606', 4, [
    ("9436", "Community Development"),
    ("8411", "Introduction to Psychology"),
    ("9452", "Introduction to Social Work"),
    ("9461", "Capstone Project"),
    ("9463", "Introduction to Globalization"),
])

# ---------------------------------------------------------------- 5100 BS Political Science 4 years
block('5100', 1, [
    ("9382", "Functional English"),
    ("9389", "Basics of Environmental Science"),
    ("9801/9802", "Islamic Studies/Ethics"),
    ("9424", "Quantitative Reasoning -I"),
    ("9571", "Introduction to Political Science I"),
    ("9570", "Introduction to International Relations"),
])
block('5100', 2, [
    ("9381", "Expository Writing"),
    ("9805", "Entrepreneurship"),
    ("9383", "Quantitative Reasoning II"),
    ("9572", "Introduction to Political Science II"),
    ("9384", "Applications for Information and Communication Technology"),
    ("9306", "Pakistan Studies"),
])
block('5100', 3, [
    ("9810", "Economics"),
    ("9803", "Civics and Community Engagement"),
    ("9828", "Pakistani Adab"),
    ("9535", "Political System (Developed)"),
    ("9804", "Ideology and Constitution of Pakistan"),
    ("9536", "Western Political Thought-I"),
    ("9489", "Fahm-E-Quran -I (Tajwid, Translation, and Tafsir)"),
])
block('5100', 4, [
    ("9537", "Political System (Developing)"),
    ("9576", "Foreign Policy Analysis"),
    ("9538", "Political Ideologies"),
    ("9539", "Western Political Thought-II"),
    ("9598", "Muslim Political Thought"),
    ("9490", "Fahm-E-Quran -II (Tajwid, Translation, and Tafsir)"),
])
block('5100', 5, [
    ("9580", "Regional & International organization"),
    ("9581", "Foreign policy of Major Powers (UK, USA, Russia)"),
    ("9807", "Introduction to Sociology"),
    ("9574", "Comparative Politics"),
    ("9578", "Government and Politics in Pakistan"),
])
block('5100', 6, [
    ("9540", "Public Policy & Governance"),
    ("9575", "Diplomacy: Theory and Practice"),
    ("9586", "Foreign Policy of Pakistan"),
    ("9488", "Seerat-e-Tayyaba"),
    ("9547", "Issues in Global Politics"),
    ("9548", "Political Economy of Pakistan"),
])
block('5100', 7, [
    ("9549", "Research, Methodology"),
    ("9174", "Conflict Resolution"),
    ("9596", "Local Government System"),
    ("9594", "Internship"),
    ("9583", "Political Geography"),
])
block('5100', 8, [
    ("9595", "Capstone Project"),
    ("9597", "Democracy in the age of AI"),
    ("9317", "Issue in Pakistan Economy"),
    ("9593", "International Political Economy"),
    ("9584", "Politics of South Asia"),
])

# ---------------------------------------------------------------- 5087 BS International Relations 4 years
block('5087', 1, [
    ("9382", "Functional English"),
    ("9389", "Basics of Environmental Science"),
    ("9401/5437", "Islamic Studies/Ethics"),
    ("9570", "Introduction to International Relations"),
    ("9424", "Quantitative Reasoning-I"),
])
block('5087', 2, [
    ("9381", "Expository Writing"),
    ("9384", "Application of Information and Communication Technologies"),
    ("5026", "Entrepreneurship"),
    ("9383", "Quantitative Reasoning-II"),
    ("9571", "Introduction to Political Science-I"),
    ("9374", "Pakistan Studies"),
])
block('5087', 3, [
    ("9335", "Economics"),
    ("9385", "Civics and Community Engagement"),
    ("9403", "Pakistani Adab I"),
    ("9573", "Introduction to Law"),
    ("9572", "Introduction to Political Science-II"),
    ("9378", "Ideology and Constitution of Pakistan"),
])
block('5087', 4, [
    ("9574", "International Relations: 1648-1945"),
    ("9575", "Diplomacy: Theory and Practice"),
    ("9576", "Foreign Policy Analysis"),
    ("9577", "Theories of International Relations"),
    ("9578", "Government and Politics of Pakistan"),
    ("9579", "Regional and International Organizations"),
])
block('5087', 5, [
    ("9580", "International Relations Since 1945"),
    ("9581", "Foreign Policy of Major Powers"),
    ("9410", "Introduction to Sociology"),
    ("9582", "Defense and Strategic Studies"),
    ("9583", "Political Geography"),
    ("9487", "Fahm-E-Quran (Tajwid, Translation, and Tafsir)"),
])
block('5087', 6, [
    ("9584", "Politics of South Asia"),
    ("9585", "Introduction to Conflict Studies"),
    ("9586", "Foreign Policy of Pakistan"),
    ("9263", "Public Relations"),
    ("9488", "Seerat-e-Tayyaba"),
    ("9599", "Academic Writing and Research Methods"),
    ("9487#2", "Fahm-e-Quran II"),
])
block('5087', 7, [
    ("9588", "Human Rights: Theory and Practice"),
    ("9174", "Conflict Resolution"),
    ("9589", "Arms Control and Disarmament"),
    ("9590", "Religion and Politics in South Asia"),
    ("9594", "Internship"),
    ("9587", "Pak-China Relations"),
])
block('5087', 8, [
    ("9595", "Capstone Project"),
    ("9591", "Introduction to Peace Studies"),
    ("9592", "Contemporary Issues in International Politics"),
    ("9593", "International Political Economy"),
    ("5414", "Principle of Management"),
])

# ---------------------------------------------------------------- 5639 BS International Relations 2.5 years
block('5639', 1, [
    ("9574", "International Relations 1648-1945"),
    ("9570", "Introduction to International Relations"),
    ("9576", "Foreign Policy Analysis"),
    ("9577", "Theories of International Relations"),
    ("9571", "Introduction to Political Science-I"),
    ("9579", "International and Regional Organizations"),
])
block('5639', 2, [
    ("9580", "International Relations Since 1945"),
    ("9581", "Foreign Policy of Major Powers"),
    ("9410", "Introduction to Sociology"),
    ("9582", "Defence and Strategic Studies"),
    ("9583", "Political Geography"),
    ("9489", "Fahm-E-Quran -I (Tajwid, Translation, and Tafsir)"),
])
block('5639', 3, [
    ("9584", "Politics of South Asia"),
    ("9585", "Introduction to Conflict Studies"),
    ("9586", "Foreign Policy of Pakistan"),
    ("9263", "Public Relations"),
    ("9488", "Seerat-e-Tayyaba"),
    ("9599", "Academic Writing & Research Methods"),
    ("9490", "Fahm-E-Quran -II (Tajwid, Translation, and Tafsir)"),
])
block('5639', 4, [
    ("9588", "Human Rights: Theory and Practice"),
    ("9174", "Conflict Resolution"),
    ("9589", "Arms Control and Disarmament"),
    ("9590", "Religion and Politics in South Asia"),
    ("9594", "Internship"),
    ("9587", "Pak-China Relations"),
])
block('5639', 5, [
    ("9595", "Capstone Project"),
    ("9591", "Introduction to Peace Studies"),
    ("9592", "Contemporary Issues in International Politics"),
    ("9593", "International Political Economy"),
    ("5414", "Principle of Management"),
])

# ---------------------------------------------------------------- 5640 BS International Relations 2 years
block('5640', 1, [
    ("9580", "International Relations Since 1945"),
    ("9581", "Foreign Policy of Major Powers"),
    ("9410", "Introduction to Sociology"),
    ("9582", "Defence and Strategic Studies"),
    ("9583", "Political Geography"),
    ("9487", "Fahm-E-Quran -I (Tajwid, Translation, and Tafsir)"),
])
block('5640', 2, [
    ("9584", "Politics of South Asia"),
    ("9585", "Introduction to Conflict Studies"),
    ("9586", "Foreign Policy of Pakistan"),
    ("9263", "Public Relations"),
    ("9488", "Seerat-e-Tayyaba"),
    ("UNALLOCATED-1", "Academic Writing & Research Methods"),
    ("UNALLOCATED-2", "Fahm-E-Quran -II (Tajwid, Translation, and Tafsir)"),
])
block('5640', 3, [
    ("9588", "Human Rights: Theory and Practice"),
    ("9174", "Conflict Resolution"),
    ("9589", "Arms Control and Disarmament"),
    ("9590", "Religion and Politics in South Asia"),
    ("9594", "Internship"),
    ("9587", "Pak-China Relations"),
])
block('5640', 4, [
    ("9595", "Capstone Project"),
    ("9591", "Introduction to Peace Studies"),
    ("9592", "Contemporary Issues in International Politics"),
    ("9593", "International Political Economy"),
    ("5414", "Principle of Management"),
])

# ---------------------------------------------------------------- 5059 BS Library and Information Sciences 4 years
block('5059', 1, [
    ("9382", "Functional English"),
    ("9401/5437", "Islamic Studies/Ethics"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9424", "Quantitative Reasoning-I"),
    ("9388", "Arabic"),
])
block('5059', 2, [
    ("9381", "Expository Writing"),
    ("9385", "Civics and Community Engagement"),
    ("9410", "Introduction to Sociology, Culture and Society"),
    ("9383", "Quantitative Reasoning-II"),
    ("9384", "Application of Information and Communication Technologies"),
    ("9374", "Pakistan Studies"),
])
block('5059', 3, [
    ("9389", "Basics of Environmental Sciences"),
    ("5026", "Entrepreneurship"),
    ("9201", "Soft Skills (Personality Development)"),
    ("9203", "Information Architecture"),
    ("9218", "Management Basics for Information Professionals"),
    ("9222", "Archives Records, and Information Management"),
])
block('5059', 4, [
    ("9202", "Introduction to Library and Information Professions"),
    ("9205", "Planning Library Building, Space and Services"),
    ("9206", "Collection Development and Management"),
    ("9208", "Classification and Subject Headings"),
    ("9209", "Cataloguing and RDA"),
    ("9230", "Information Literacy Instruction"),
])
block('5059', 5, [
    ("5401", "Principles of Accounting"),
    ("9210", "Integrated Library Automation Systems"),
    ("9211", "Library Public Services"),
    ("9231", "Library Website: Design and Development"),
    ("9213", "Library and Database Technology"),
    ("9214", "Modern Information Retrieval Systems"),
    ("9487", "Fahm-e-Quran"),
])
block('5059', 6, [
    ("8411", "Introduction to Psychology"),
    ("9215", "Communication Skills for Information Professionals"),
    ("9216", "Developing Digital Library"),
    ("9217", "Emerging Trends in Library and Information Services"),
    ("9219", "Library Analytics and Big Data"),
    ("9220", "Library Security and Safety"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5059', 7, [
    ("5402", "Fundamentals of Business"),
    ("9221", "Marketing of Library and Information Services"),
    ("9223", "Knowledge Management"),
    ("9232", "Artificial Intelligence in Libraries"),
    ("9233", "Internship"),
])
block('5059', 8, [
    ("9263", "Public Relations"),
    ("9226", "Research Methodology in Library and Information Sciences"),
    ("9228", "Evaluation of Library and Information Services"),
    ("9229", "Project Management in Libraries, Archives and Museums"),
    ("9234", "Capstone Project (LIS)"),
])

# ---------------------------------------------------------------- 5597 BS Library and Information Sciences 2.5 years
block('5597', 1, [
    ("9202", "Introduction to Library and Information Professions"),
    ("9205", "Planning Library Building, Space and Services"),
    ("9206", "Collection Development and Management"),
    ("9208", "Classification and Subject Headings"),
    ("9209", "Cataloguing and RDA"),
    ("9230", "Information Literacy Instruction"),
])
block('5597', 2, [
    ("5401", "Principles of Accounting"),
    ("9210", "Integrated Library Automation Systems"),
    ("9211", "Library Public Services"),
    ("9231", "Library Website: Design and Development"),
    ("9213", "Library and Database Technology"),
    ("9214", "Modern Information Retrieval Systems"),
    ("9487", "Fahm-e-Quran"),
])
block('5597', 3, [
    ("8411", "Introduction to Psychology"),
    ("9215", "Communication Skills for Information Professionals"),
    ("9216", "Developing Digital Library"),
    ("9217", "Emerging Trends in Library and Information Services"),
    ("9219", "Library Analytics and Big Data"),
    ("9220", "Library Security and Safety"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5597', 4, [
    ("5402", "Fundamentals of Business"),
    ("9221", "Marketing of Library and Information Services"),
    ("9223", "Knowledge Management"),
    ("9232", "Artificial Intelligence in Libraries"),
    ("9233", "Internship"),
])
block('5597', 5, [
    ("9263", "Public Relations"),
    ("9226", "Research Methodology in Library and Information Sciences"),
    ("9228", "Evaluation of Library and Information Services"),
    ("9229", "Project Management in Libraries, Archives and Museums"),
    ("9234", "Capstone Project (LIS)"),
])

# ---------------------------------------------------------------- 5605 BS Library and Information Sciences 2 years (AD based)
block('5605', 1, [
    ("5401", "Principles of Accounting"),
    ("9210", "Integrated Library Automation Systems"),
    ("9211", "Library Public Services"),
    ("9231", "Library Website: Design and Development"),
    ("9213", "Library and Database Technology"),
    ("9214", "Modern Information Retrieval Systems"),
    ("9487", "Fahme- Quran (Tawid, Translaton and Tafseer)"),
])
block('5605', 2, [
    ("8411", "Introduction to Psychology"),
    ("9215", "Communication Skills for Information Professionals"),
    ("9216", "Developing Digital Library"),
    ("9217", "Emerging Trends in Library and Information Services"),
    ("9219", "Library Analytics and Big Data"),
    ("9220", "Library Security and Safety"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5605', 3, [
    ("5402", "Fundamentals of Business"),
    ("9221", "Marketing of Library and Information Services"),
    ("9223", "Knowledge Management"),
    ("9232", "Artificial Intelligence in Libraries"),
    ("9233", "Internship"),
])
block('5605', 4, [
    ("9263", "Public Relations"),
    ("9226", "Research Methodology in Library and Information Sciences"),
    ("9228", "Evaluation of Library and Information Services"),
    ("9229", "Project Management in Libraries, Archives and Museums"),
    ("9234", "Capstone Project (LIS)"),
])

# ---------------------------------------------------------------- 5099 BS Instructional Design and Technology 4 years
block('5099', 1, [
    ("9382", "Functional English"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9424", "Quantitative Reasoning-I"),
    ("5902", "Introduction to Instructional Design"),
    ("9384", "Application of Information and Communication Technology"),
    ("9385", "Civics & community Engagement"),
])
block('5099', 2, [
    ("9383", "Quantitative Reasoning-II"),
    ("9675", "Computer Programming"),
    ("9389", "Basics of Environmental Sciences"),
    ("6403", "Classroom Management"),
    ("6402", "Educational Psychology & Guidance"),
])
block('5099', 3, [
    ("9381", "Expository Writing"),
    ("5904", "Introduction to Web Based Instructions"),
    ("9677", "Artificial Intelligence"),
    ("5026", "Entrepreneurship"),
    ("8427", "Organizational Behavior"),
    ("5903", "Instructional Designs: Theories and Models"),
])
block('5099', 4, [
    ("9401/5437", "Islamic Studies/Ethics"),
    ("9678", "Introduction to Open Educational Resources"),
    ("9679", "Object Oriented Programming"),
    ("9680", "Learning Management Systems and Organizations"),
    ("9403", "Pakistani Adab-I"),
])
block('5099', 5, [
    ("6461", "Educational Research and statistics"),
    ("6405", "Education in Pakistan"),
    ("9681", "Mobile Application Development"),
    ("9682", "Developing Instructional Media"),
    ("8655", "Curriculum and Instruction"),
    ("9683", "Web Design 1 (Web Design & Development)"),
])
block('5099', 6, [
    ("9684", "Web Design 2 (Web Design & Development)"),
    ("9685", "Trends and Issues in Instructional Design"),
    ("9686", "Visual and Verbal Communication in Instructional Design"),
    ("9687", "Cyber Security"),
    ("5906", "Ethical use of Instructional Material (Proper Usage of Resources)"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5099', 7, [
    ("9689", "System Approach to Designing Instructional Materials"),
    ("5905", "Instructional Strategies and Assessment Methods"),
    ("9691", "Multi-Media Applications in Education"),
    ("9692", "Internship (Software House)"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5099', 8, [
    ("8656", "Future Challenges in Education"),
    ("9694", "Capstone Project"),
    ("6411", "Foundations in Education"),
    ("5901", "Learning Styles and Learning Environment"),
    ("9696", "Human Computer interaction"),
])

# ---------------------------------------------------------------- 5638 BS Instructional Design and Technology 2.5 years
block('5638', None, [
    ("Cs 3002", "Computer programming"),
    ("8257", "Introduction to Instructional Design"),
    ("Cs 4003", "Artificial Intelligence"),
    ("8269", "Learning Management systems and Organizations"),
    ("4334", "Introduction to Web Based Instructions"),
])
block('5638', 5, [
    ("6461", "Educational Research and statistics"),
    ("6405", "Education in Pakistan"),
    ("9681", "Mobile Application Development"),
    ("9682", "Developing Instructional Media"),
    ("8655", "Curriculum and Instruction"),
    ("9683", "Web Design 1 (Web Design & Development)"),
])
block('5638', 6, [
    ("9684", "Web Design 2 (Web Design & Development)"),
    ("9685", "Trends and Issues in Instructional Design"),
    ("9686", "Visual and Verbal Communication in Instructional Design"),
    ("9687", "Cyber Security"),
    ("9688", "Ethical use of Instructional Material (Proper Usage of Resources)"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5638', 7, [
    ("9689", "System Approach to Designing Instructional Materials"),
    ("9690", "Instructional Strategies and Assessment Methods"),
    ("9691", "Multi-Media Applications in Education"),
    ("9692", "Internship (Software House)"),
    ("9693", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5638', 8, [
    ("8656", "Future Challenges in Education"),
    ("9694", "Capstone Project"),
    ("6411", "Foundations in Education"),
    ("9695", "Learning Styles and Learning Environment"),
    ("9696", "Human Computer interaction"),
])

# ---------------------------------------------------------------- 5073 BS Early Childhood Care and Education 4 years
block('5073', 1, [
    ("9001", "Basics of Urdu// Bunyaadi Urdu"),
    ("9384", "Application of Information and Communication Technologies"),
    ("9410", "Introduction to Sociology, Culture and Society"),
    ("8277", "Quantitative Reasoning-1"),
    ("9382", "Functional English"),
])
block('5073', 2, [
    ("9401/5437", "Islamic Studies/ Ethics"),
    ("9389", "Basics of Environmental Sciences"),
    ("8278", "Quantitative Reasoning-2"),
    ("9381", "Expository Writing"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("8271", "Home School and Community Relations"),
])
block('5073', 3, [
    ("9385", "Civics and Community Engagement"),
    ("5026", "Entrepreneurship"),
    ("1626", "Child Development"),
    ("1625", "Early Childhood Curriculum"),
    ("9443", "Introduction to Education"),
    ("8290", "Health, Safety and Nutrition in Early Years"),
    ("9487", "Fahm- e – Quran I"),
])
block('5073', 4, [
    ("8282", "Overview of Early Childhood Care & Education in Pakistan"),
    ("8286", "Foundations of ECCE"),
    ("8283", "Language & Literacy Development"),
    ("8289", "Organization of ECCE Environment"),
    ("8280", "Arts and Crafts in Early Childhood Education"),
    ("9374", "Pakistan Studies"),
    ("9489", "Fahm- e – Quran II"),
])
block('5073', 5, [
    ("6484", "Home Economics"),
    ("8291", "Teaching Reading & Writing"),
    ("8293", "Applied Research"),
    ("8288", "Technology in ECE Classroom"),
    ("8292", "Behavior and Family Dynamics in Early Years"),
    ("9487#2", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5073', 6, [
    ("8273", "Children’s Literature"),
    ("8272", "Play-Based Learning in ECE"),
    ("8285", "Professional Ethics in Early Childhood Education"),
    ("8284", "Formative Assessment"),
    ("8274", "Material Development in ECCE"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5073', 7, [
    ("6413", "Inclusive Education"),
    ("8281", "Children Rights"),
    ("8287", "ECCE in Comparative Perspective"),
    ("8611", "Critical Thinking & Reflective Practices"),
    ("8339", "Capstone Project"),
])
block('5073', 8, [
    ("8343", "Design for Children"),
    ("8605", "Educational Leadership and Management"),
    ("8279", "Introduction to Entrepreneurship in ECCE"),
    ("8276", "Internship"),
    ("8301", "Performance Management in ECCE"),
])

# ---------------------------------------------------------------- 5080 BS Agricultural Extension (ODL) 4 years
block('5080', 1, [
    ("9382", "Functional English"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9401/5437", "Islamic Studies / Ethics"),
    ("9424", "Quantitative Reasoning-I"),
    ("9403", "Pakistani Adab-1"),
])
block('5080', 2, [
    ("9410", "Introduction to Sociology, Culture and Society"),
    ("9385", "Civics and Community Engagement"),
    ("9381", "Expository Writing"),
    ("9383", "Quantitative Reasoning-II"),
    ("9384", "Application of Information and Communication Technologies"),
    ("9374", "Pakistan Studies"),
])
block('5080', 3, [
    ("5026", "Entrepreneurship"),
    ("9389", "Basics of Environmental Sciences"),
    ("7902", "Introductory Soil Science"),
    ("7903", "Basic Agriculture"),
    ("7905", "Introductory Horticulture"),
    ("7909", "Communication and Leadership Skills in Agricultural Extension"),
])
block('5080', 4, [
    ("7900", "Introduction to Agricultural Extension"),
    ("7901", "Introduction to Rural Development"),
    ("7904", "Introduction to Communication in Agricultural Extension"),
    ("7906", "Introduction to Program Evaluation"),
    ("7908", "Introduction to Agricultural Economics"),
    ("7907", "Animal Science"),
])
block('5080', 5, [
    ("9252", "Concepts of Mass Communication"),
    ("7910", "Adult Learning"),
    ("9315", "Development Economics"),
    ("7913", "History and Philosophy of Agricultural Extension"),
    ("7915", "Rural Development Programmes in Pakistan"),
    ("7917", "Agriculture Technology Transfer"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5080', 6, [
    ("9458", "Rural Sociology"),
    ("7911", "Introduction to Extension Education Methods"),
    ("7912", "Rural Youth in Agricultural Development"),
    ("7914", "Poverty Alleviation and Sustainable Development"),
    ("7916", "Agriculture Extension Program Development"),
    ("7920", "Internship"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5080', 7, [
    ("7919", "Participatory approaches in Agriculture Extension"),
    ("7921", "Research Methodology"),
    ("7923", "Food Security and Agricultural Extension"),
    ("9406", "Human Resource Management"),
    ("7927", "Capstone Project"),
])
block('5080', 8, [
    ("7918", "Biodiversity and Agricultural Extension"),
    ("7922", "Agricultural Extension and Gender Studies"),
    ("7924", "Introduction to Cyber Extension"),
    ("7926", "Agricultural Advertising"),
    ("7925", "Agricultural Journalism"),
])

# ---------------------------------------------------------------- 5081 BS Rural Development (ODL) 4 years
block('5081', 1, [
    ("9382", "Functional English"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9401/5437", "Islamic Studies / Ethics"),
    ("9424", "Quantitative Reasoning-I"),
    ("9403", "Pakistani Adab-1"),
])
block('5081', 2, [
    ("9410", "Introduction to Sociology, Culture and Society"),
    ("9385", "Civics and Community Engagement"),
    ("9381", "Expository Writing"),
    ("9383", "Quantitative Reasoning-II"),
    ("9384", "Application of Information and Communication Technologies"),
    ("9374", "Pakistan Studies"),
])
block('5081', 3, [
    ("5026", "Entrepreneurship"),
    ("9389", "Basics of Environmental Sciences"),
    ("7902", "Introductory Soil Science"),
    ("7903", "Basic Agriculture"),
    ("7905", "Introductory Horticulture"),
    ("7909", "Communication and Leadership Skills in Agricultural Extension"),
])
block('5081', 4, [
    ("7900", "Introduction to Agricultural Extension"),
    ("7901", "Introduction to Rural Development"),
    ("7904", "Introduction to Communication in Agricultural Extension"),
    ("7906", "Introduction to Program Evaluation"),
    ("7908", "Introduction to Agricultural Economics"),
    ("7907", "Animal Science"),
])
block('5081', 5, [
    ("9252", "Concepts of Mass Communication"),
    ("7910", "Adult Learning"),
    ("9315", "Development Economics"),
    ("7911", "Introduction to Extension Education Methods"),
    ("7915", "Rural Development Programmes in Pakistan"),
    ("7917", "Agriculture Technology Transfer"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
])
block('5081', 6, [
    ("9458", "Rural Sociology"),
    ("7912", "Rural Youth in Agricultural Development"),
    ("7914", "Poverty Alleviation and Sustainable Development"),
    ("7928", "Devolution and Development"),
    ("7929", "Environment and Development"),
    ("7920", "Internship"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5081', 7, [
    ("7919", "Participatory approaches in Agriculture Extension"),
    ("7921", "Research Methodology"),
    ("7923", "Food Security and Agricultural Extension"),
    ("9406", "Human Resource Management"),
    ("7932", "Capstone Project"),
])
block('5081', 8, [
    ("7931", "Gender and Rural Development"),
    ("7930", "Agricultural Development Problems of Pakistan"),
    ("7924", "Introduction to Cyber Extension"),
    ("7926", "Agricultural Advertising"),
    ("7925", "Agricultural Journalism"),
])

# ---------------------------------------------------------------- 5098 BS Environmental Studies 4 years
block('5098', 1, [
    ("9382", "Functional English"),
    ("9401/5437", "Islamic Studies/ Ethics"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("9424", "Quantitative Reasoning-1"),
    ("9403", "Pakistani Adeb-1"),
    ("9389", "Basics of Environmental Sciences"),
])
block('5098', 2, [
    ("9381", "Expository Writing"),
    ("9385", "Civics and Community Engagement"),
    ("9383", "Quantitative Reasoning 11"),
    ("9384", "Application of Information and Communication Technologies"),
    ("4201", "Geographical Profile of Pakistan-1"),
    ("4202", "Introduction to Environmental Pollution"),
    ("9374", "Pakistan Studies"),
])
block('5098', 3, [
    # Prospectus renders this table broken: only a partial row plus 4204 and 4205 are visible.
    ("", "Profile of Pakistan 11"),
    ("4204", "Classical Sociological Theories"),
    ("4205", "Urban Ecology"),
])
block('5098', 4, [
    ("4206", "Toxic Pollutants in Environment"),
    ("4207", "Fundamentals of Ecology"),
    ("4208", "Sustainability"),
    ("4209", "Forest Management"),
    ("4210", "Blue Economy"),
    ("4211", "Environmental Profile of Pakistan"),
])
block('5098', 5, [
    ("9169", "Introduction to Anthropology"),
    ("4212", "Gender & Environment"),
    ("9411", "Population Studies"),
    ("4213", "Public Health and Environment"),
    ("4214", "Principles and Applications of Waste Management"),
    ("9487", "Fahm-e-Quran (Tajwid, Translation & Tafsir)"),
])
block('5098', 6, [
    ("4215", "Social and Community Forestry"),
    ("4216", "Climate change"),
    ("4217", "Introduction to geology"),
    ("4218", "Environment and Society"),
    ("4219", "Global Environmental Issues"),
    ("4220", "Alternate energy Resources"),
    ("9488", "Seerat-e-Tayyaba"),
])
block('5098', 7, [
    ("4221", "Environmental Education"),
    ("4222", "Environmental Economics and policies"),
    ("4223", "Natural Capital"),
    ("4224", "Biodiversity management and. Conservation"),
    ("4225", "Environmental Governance"),
    ("9404", "Public Relations"),
])
block('5098', 8, [
    ("4226", "Environmental Impact Assessment"),
    ("4227", "Research methods in environmental Studies"),
    ("4228", "Capstone Project"),
    ("4229", "Sustainable Production and Consumption"),
    ("4230", "Internship"),
])

# ---------------------------------------------------------------- 5119 BSCS (ODL) 4 years
block('5119', 1, [
    ("CS3002", "Computer Programming"),
    ("CS3003", "Applications of Information & Communication Technologies"),
    ("MATH3005", "Discrete Mathematics"),
    ("ENGL3001", "Functional English"),
    ("MATH3004", "Calculus-I (IDS I)"),
    ("MGT3003", "Introduction to Management"),
])
block('5119', 2, [
    ("CS3004", "Object Oriented Programming"),
    ("MATH3007", "Linear Algebra (IDS II)"),
    ("CS3007", "Digital Logic Design"),
    ("MATH3006", "Calculus-II"),
    ("URD3001", "Pakistani Adab-1"),
    ("TFSR3002", "Fehm e Quran I"),
    ("PKST3003", "Pakistan Studies"),
])
block('5119', 3, [
    ("CS4001", "Data Structures and Algorithms"),
    ("CS4003", "Artificial Intelligence"),
    ("CS4004", "Computer Networks"),
    ("CS4005", "Software Engineering"),
    ("SOC3002", "Civics and Community Engagement"),
    ("TFSR4001", "Fehm e Quran II"),
    ("ENVS4001", "Basics of Environmental Science"),
])
block('5119', 4, [
    ("CS4010", "Computer Organization & Architecture"),
    ("ITHC3010/HADH3009", "Islamic Studies/Ethics"),
    ("CS5010", "Theory of Automata"),
    ("PKST3001", "Ideology and Constitution of Pakistan"),
    ("ENGL3002", "Expository Writing"),
    ("MGT3002", "Entrepreneurship"),
    ("CS5001", "Operating Systems"),
])
block('5119', 5, [
    ("CS3005", "Database Systems"),
    ("ELECTIVE-1", "Domain Elective 1"),
    ("PHY4001", "Applied Physics (IDS III)"),
    ("STAT4001", "Statistics and Probability (IDS IV)"),
    ("CS6005", "Internship/Field Experience"),
])
block('5119', 6, [
    ("CS4002", "Information Security"),
    ("ELECTIVE-2", "Domain Elective 2"),
    ("ELECTIVE-3", "Domain Elective 3"),
    ("ELECTIVE-4", "Domain Elective 4"),
    ("SERT3001", "Seerat-e-Tayyaba"),
])
block('5119', 7, [
    ("CS6008", "Cloud Computing"),
    ("ELECTIVE-5", "Domain Elective 5"),
    ("ELECTIVE-6", "Domain Elective 6"),
    ("CS6009", "Mobile Application Development"),
    ("CS6001", "Final Year Project – I"),
])
block('5119', 8, [
    ("CS6006", "Final Year Project – II"),
    ("CS5004", "Analysis and Design of Algorithm"),
    ("ELECTIVE-7", "Domain Elective 7"),
    ("ELECTIVE-8", "Domain Elective 8"),
])

# ---------------------------------------------------------------- 5120 BSCS (ODL) WDC 4 years
block('5120', 1, [
    ("CS3002", "Computer Programming"),
    ("CS3003", "Applications of Information & Communication Technologies"),
    ("MATH3005", "Discrete Mathematics"),
    ("ENGL3001", "Functional English"),
    ("MATH3004", "Calculus-I (IDS I)"),
    ("MGT3003", "Introduction to Management"),
    ("MATH3001", "Pre-Calculus-I"),
])
block('5120', 2, [
    ("CS3004", "Object Oriented Programming"),
    ("MATH3007", "Linear Algebra (IDS II)"),
    ("CS3006", "Digital Logic Design"),
    ("MATH3006", "Calculus-II"),
    ("MATH3003", "Pre-Calculus-II"),
    ("URD3001", "Pakistani Adab-1"),
    ("TFSR3002", "Fehm e Quran I"),
    ("PKST3003", "Pakistan Studies"),
])
block('5120', 3, [
    ("CS4001", "Data Structures and Algorithms"),
    ("CS4003", "Artificial Intelligence"),
    ("CS4004", "Computer Networks"),
    ("CS4005", "Software Engineering"),
    ("SOC3001", "Civics and Community Engagement"),
    ("TFSR4001", "Fehm e Quran II"),
    ("ENVS4001", "Basics of Environmental Science"),
])
block('5120', 4, [
    ("CS4010", "Computer Organization & Architecture"),
    ("ITHC3009/HADH3008", "Islamic Studies/Ethics"),
    ("CS5010", "Theory of Automata"),
    ("PKST3001", "Ideology and Constitution of Pakistan"),
    ("ENGL3002", "Expository Writing"),
    ("MGT3002", "Entrepreneurship"),
    ("CS5001", "Operating Systems"),
])
block('5120', 5, [
    ("CS3005", "Database Systems"),
    ("ELECTIVE-1", "Domain Elective 1"),
    ("PHY4001", "Applied Physics (IDS III)"),
    ("STAT4001", "Statistics and Probability (IDS IV)"),
    ("CS6005", "Internship/Field Experience"),
])
block('5120', 6, [
    ("CS4002", "Information Security"),
    ("ELECTIVE-2", "Domain Elective 2"),
    ("ELECTIVE-3", "Domain Elective 3"),
    ("ELECTIVE-4", "Domain Elective 4"),
    ("SERT3001", "Seerat-e-Tayyaba"),
])
block('5120', 7, [
    ("CS6008", "Cloud Computing"),
    ("ELECTIVE-5", "Domain Elective 5"),
    ("ELECTIVE-6", "Domain Elective 6"),
    ("CS6009", "Mobile Application Development"),
    ("CS6001", "Final Year Project – I"),
])
block('5120', 8, [
    ("CS6006", "Final Year Project – II"),
    ("CS5004", "Analysis and Design of Algorithm"),
    ("ELECTIVE-7", "Domain Elective 7"),
    ("ELECTIVE-8", "Domain Elective 8"),
])

# ---------------------------------------------------------------- 5042 BS Islamic Finance 4 years
block('5042', 1, [
    ("9382", "Functional English"),
    ("9424", "Quantitative Reasoning-I"),
    ("9410", "Introduction to Sociology Culture and Society"),
    ("9401/5437", "Islamic studies/ Ethics (for non-Muslim)"),
    ("9384", "Application of Information and Communication Technologies"),
])
block('5042', 2, [
    ("9381", "Expository Writing"),
    ("9389", "Basics of Environmental Sciences"),
    ("9383", "Quantitative Reasoning-II"),
    ("9378", "Ideology & Constitution of Pakistan"),
    ("5026", "Entrepreneurship"),
    ("9385", "Civics and Community Engagement"),
])
block('5042', 3, [
    ("4930", "Universal Principles of Personality Development"),
    ("8407", "Principles of Marketing"),
    ("9302", "Principles of Macroeconomics"),
    ("5401", "Principles of Accounting"),
    ("9301", "Principles of Microeconomics"),
    ("9374", "Pakistan Studies"),
])
block('5042', 4, [
    ("1901", "Objective of Sharia"),
    ("1913", "Islamic Economic System"),
    ("2951", "Introduction to Fiqh"),
    ("2953", "Principles of Islamic Jurisprudence"),
    ("3971", "Islamic Law of Business contracts"),
    ("8593", "Fundamentals of Money and Banking"),
])
block('5042', 5, [
    ("2952", "Study of Selected Ayat and Ahadith Related to Ahkam-I"),
    ("8594", "Introduction to Business Finance"),
    ("1909", "Social System of Islam"),
    ("5479", "Bank Operations Management"),
    ("3977", "Fundamentals of Islamic Capital and money markets"),
    ("3979", "Insurance and Takaful Management"),
])
block('5042', 6, [
    ("5418", "Financial Accounting"),
    ("3970", "Islamic Banking: Theory and Practice"),
    ("3972", "AAOIFI’S Shariah Standards -I"),
    ("3976", "Shariah Governance in Islamic Financial Institutions"),
    ("3978", "Risk Management in Islamic Banking"),
])
block('5042', 7, [
    ("4935", "Fahm-e-Quran (Tajwid, Translation & Tafseer)"),
    ("3973", "Islamic Assets and funds management"),
    ("3974", "AAOIFI’S Shariah Standards -2"),
    ("3982", "Internship"),
    ("3985", "Capstone Project"),
])
block('5042', 8, [
    ("3900", "Seerat-e-Tayyeba"),
    ("3975", "Current issues in Islamic finance"),
    ("3980", "Product Development in Islamic Banks"),
    ("3981", "Management of Islamic Financial Institutions"),
])

# ---------------------------------------------------------------- 5624 BS Islamic Finance 2.5 years
IF_CORE_1 = [
    ("1901", "Objective of Sharia"),
    ("1913", "Islamic Economic System"),
    ("2951", "Introduction to Fiqh"),
    ("2953", "Principles of Islamic Jurisprudence"),
    ("3971", "Islamic Law of Business contracts"),
    ("8593", "Fundamentals of Money and Banking"),
]
IF_CORE_2 = [
    ("2952", "Study of Selected Ayat and Ahadith Related to Ahkam-I"),
    ("8594", "Introduction to Business Finance"),
    ("1909", "Social System of Islam"),
    ("5479", "Bank Operations Management"),
    ("3977", "Fundamentals of Islamic Capital and money markets"),
    ("3979", "Insurance and Takaful Management"),
]
IF_CORE_3 = [
    ("5418", "Financial Accounting"),
    ("3970", "Islamic Banking: Theory and Practice"),
    ("3972", "AAOIFI’S Shariah Standards -I"),
    ("3976", "Shariah Governance in Islamic Financial Institutions"),
    ("3978", "Risk Management in Islamic Banking"),
]
IF_CORE_4 = [
    ("4935", "Fahm-e-Quran (Tajwid, Translation & Tafseer)"),
    ("3973", "Islamic Assets and funds management"),
    ("3974", "AAOIFI’S Shariah Standards -2"),
    ("3982", "Internship"),
    ("3985", "Capstone Project"),
]
IF_CORE_5 = [
    ("3900", "Seerat-e-Tayyeba"),
    ("3975", "Current issues in Islamic finance"),
    ("3980", "Product Development in Islamic Banks"),
    ("3981", "Management of Islamic Financial Institutions"),
]
block('5624', 1, IF_CORE_1)
block('5624', 2, IF_CORE_2)
block('5624', 3, IF_CORE_3)
block('5624', 4, IF_CORE_4)
block('5624', 5, IF_CORE_5)

# ---------------------------------------------------------------- 5627 BS Islamic Finance 2 years
block('5627', 1, IF_CORE_2)
block('5627', 2, IF_CORE_3)
block('5627', 3, IF_CORE_4)
block('5627', 4, IF_CORE_5)

# ------------------------------------------------ Urdu-medium section (PDF pages 211-256)
# 5034 BS Islamic Studies (General), 4 years
block('5034', 1, [
    ("9382", "Functional English"),
    ("9424", "Quantitative Reasoning-I"),
    ("9138", "جدید دنیائے اسلام"),
    ("9401/5437", "اسلاميات / اخلاقیات (غیر مسلموں کیلئے)"),
    ("9384", "Application of Information and Communication Technologies"),
])
block('5034', 2, [
    ("9381", "Expository Writing"),
    ("9389", "Basics of Environmental Sciences"),
    ("9383", "Quantitative Reasoning-II"),
    ("9378", "Ideology & Constitution of Pakistan"),
    ("5026", "Entrepreneurship"),
    ("9385", "Civics and Community Engagement"),
])
block('5034', 3, [
    ("4930", "تعبیر شخصیت کے عالمگیر اصول"),
    ("1909", "اسلام کا معاشرتی نظام"),
    ("1910", "اسلامی اخلاق و تصوف"),
    ("1911", "دعوت و ارشاد"),
    ("1920", "اسلام اور سائنس"),
    ("9374", "مطالعہ پاکستان"),
])
block('5034', 4, [
    ("1951", "تعارف قرآن"),
    ("2900", "تعارف حدیث"),
    ("2951", "تعارف فقہ"),
    ("4934", "سیرت النبیﷺ کا موضوعاتی مطالعہ"),
    ("1902", "مطالعہ مذاہب عالم"),
    ("1919", "عربی قواعد"),
])
block('5034', 5, [
    ("1901", "مقاصد شریعہ"),
    ("1904", "اسلام میں اختلاف کے اصول و آداب"),
    ("1906", "تاریخ افکار و علوم اسلامی"),
    ("1908", "اسلامی تحریکات عہد جدید میں"),
    ("1913", "اسلام کا معاشی نظام"),
    ("4931", "تاریخ اسلام"),
])
block('5034', 6, [
    ("1921", "فلسفہ و علم الکلام"),
    ("2953", "اصول فقہ"),
    ("1981", "اسلام اور اشتراکیت"),
    ("1912", "اسلامی و مغربی تہذیب و افکار، تاریخی تناظر میں"),
    ("1907", "اسلام کا سیاسی نظام"),
])
block('5034', 7, [
    ("4935", "فہم قرآن (تجوید، ترجمہ اور تفسیر)"),
    ("1905", "عربی ادب"),
    ("1916", "اسلامی ادارے"),
    ("4932", "انٹرن شپ"),
    ("4933", "Capstone Project"),
])
block('5034', 8, [
    ("3900", "سیرت طیبہ"),
    ("1915", "معاصر اسلامی فقہی مسائل"),
    ("1918", "مطالعہ اسلامی نصوص"),
])
# 5034 elective pool (printed under "تفصیل اختیاری مضامین"; one of these is chosen in semester 8)
block('5034', None, [
    ("1922", "اصول تحقیق و تدوین"),
    ("3903", "حقوق الرسولﷺ"),
    ("1953", "علوم القرآن"),
    ("4951", "بین المذاہب ہم آہنگی اور رواداری کے رہنما اصول"),
])

# 5035 BS Islamic Studies (Quran & Tafsir), 4 years
block('5035', 1, [
    ("9382", "Functional English"),
    ("9424", "Quantitative Reasoning-I"),
    ("9138", "جدید دنیائے اسلام"),
    ("9401/5437", "اسلاميات / اخلاقیات (غیر مسلموں کیلئے)"),
    ("9384", "Application of Information and Communication Technologies"),
])
block('5035', 2, [
    ("9381", "Expository Writing"),
    ("9389", "Basics of Environmental Sciences"),
    ("9383", "Quantitative Reasoning-II"),
    ("9378", "Ideology & Constitution of Pakistan"),
    ("5026", "Entrepreneurship"),
    ("9385", "Civics and Community Engagement"),
])
block('5035', 3, [
    ("1952", "قرآنی عربی"),
    ("1953", "علوم القرآن 1"),
    ("1955", "سورۃ النساء اور سورۃ المائدہ کا موضوعاتی مطالعہ"),
    ("1960", "علوم القرآن 2"),
    ("1966", "علم التجوید"),
    ("9374", "مطالعہ پاکستان"),
])
block('5035', 4, [
    ("1951", "تعارف قرآن"),
    ("2900", "تعارف حدیث"),
    ("2951", "تعارف فقہ"),
    ("4934", "سیرت النبیﷺ کا موضوعاتی مطالعہ"),
    ("1902", "مطالعہ مذاہب عالم"),
    ("1919", "عربی قواعد"),
])
block('5035', 5, [
    ("2953", "اصول فقہ"),
    ("1954", "اصول تفسیر"),
    ("1956", "تاریخ تفسیر"),
    ("1964", "منتخب تفاسیر کے مقدمات کا مطالعہ"),
    ("1970", "منتخب قرآنی موضوعات کا مطالعہ"),
    ("2901", "قواعد و مصطلحات حدیث"),
])
block('5035', 6, [
    ("1973", "اصول تحقیق"),
    ("1957", "فقہ القرآن 1"),
    ("1965", "فقہ القرآن 2"),
    ("1961", "تفسیر کے اسالیب و مناہج"),
    ("1911", "دعوت و ارشاد"),
])
block('5035', 7, [
    ("4935", "فہم قرآن (تجوید، ترجمہ اور تفسیر)"),
    ("3900", "سیرت طیبہ"),
    ("4936", "انٹرن شپ"),
    ("4937", "Capstone Project"),
])
block('5035', 8, [
    ("1958", "قرآن اور مستشرقین"),
    ("1963", "برصغیر پاک وہند کے منتخب عربی و اردو تفاسیر: تعارف و خصوصیات"),
    ("1968", "منتخب قرآنی آیات کا تفسیری ادب کی روشنی میں تقابلی مطالعہ 1"),
    ("1969", "منتخب قرآنی آیات کا تفسیری ادب کی روشنی میں تقابلی مطالعہ 2"),
    ("1972", "قصص القرآن"),
])

# 5036 BS Islamic Studies (Hadith & Ulum al-Hadith), 4 years
block('5036', 1, [
    ("9382", "Functional English"),
    ("9424", "Quantitative Reasoning-I"),
    ("9138", "جدید دنیائے اسلام"),
    ("9401/5437", "اسلاميات / اخلاقیات (غیر مسلموں کیلئے)"),
    ("9384", "Application of Information and Communication Technologies"),
])
block('5036', 2, [
    ("9381", "Expository Writing"),
    ("9389", "Basics of Environmental Sciences"),
    ("9383", "Quantitative Reasoning-II"),
    ("9378", "Ideology & Constitution of Pakistan"),
    ("5026", "Entrepreneurship"),
    ("9385", "Civics and Community Engagement"),
])
block('5036', 3, [
    ("2901", "قواعد و مصطلحیات حدیث"),
    ("2902", "مطالعہ متن حدیث"),
    ("1901", "مقاصد شریعہ"),
    ("1920", "اسلام اور سائنس"),
    ("1953", "علوم القرآن"),
    ("9374", "مطالعہ پاکستان"),
])
block('5036', 4, [
    ("1951", "تعارف قرآن"),
    ("2900", "تعارف حدیث"),
    ("2951", "تعارف فقہ"),
    ("4934", "سیرت النبیﷺ کا موضوعاتی مطالعہ"),
    ("1902", "مطالعہ مذاہب عالم"),
    ("1919", "عربی قواعد"),
])
block('5036', 5, [
    ("1954", "اصول تفسیر"),
    ("2953", "اصول فقہ"),
    ("1952", "قرآنی عربی"),
    ("2903", "علوم الحدیث"),
    ("2905", "فقہ السنہ (عبادات)"),
])
block('5036', 6, [
    ("2958", "مطالعہ متون فقہ اسلامی"),
    ("3903", "حقوق الرسولﷺ"),
    ("2904", "تاریخ حدیث-1"),
    ("2952", "منتخب آیات الاحکام اور احادیث الاحکام کا مطالعہ-I"),
    ("2906", "مصادر حدیث کا مطالعہ-1"),
])
block('5036', 7, [
    ("4935", "فہم قرآن (تجوید، ترجمہ اور تفسیر)"),
    ("2907", "مطالعہ متن حدیث-II"),
    ("2908", "مصادر حدیث-II"),
    ("2910", "تاریخ حدیث-II"),
    ("2912", "فقہ الحدیث"),
    ("2914", "انٹرن شپ"),
])
block('5036', 8, [
    ("3900", "سیرت طیبہ"),
    ("2909", "فقہ السنہ-II (معاملات)"),
    ("2911", "برصغیر میں مطالعہ حدیث"),
    ("2915", "Capstone Project"),
])

URDU_SEM1 = [
    ("9382", "Functional English"),
    ("9424", "Quantitative Reasoning-I"),
    ("9138", "جدید دنیائے اسلام"),
    ("9401/5437", "اسلاميات / اخلاقیات (غیر مسلموں کیلئے)"),
    ("9384", "Application of Information and Communication Technologies"),
]
URDU_SEM2 = [
    ("9381", "Expository Writing"),
    ("9389", "Basics of Environmental Sciences"),
    ("9383", "Quantitative Reasoning-II"),
    ("9378", "Ideology & Constitution of Pakistan"),
    ("5026", "Entrepreneurship"),
    ("9385", "Civics and Community Engagement"),
]
URDU_SEM4 = [
    ("1951", "تعارف قرآن"),
    ("2900", "تعارف حدیث"),
    ("2951", "تعارف فقہ"),
    ("4934", "سیرت النبیﷺ کا موضوعاتی مطالعہ"),
    ("1902", "مطالعہ مذاہب عالم"),
    ("1919", "عربی قواعد"),
]

# 5037 BS Islamic Studies (Seerat Studies), 4 years
block('5037', 1, URDU_SEM1)
block('5037', 2, URDU_SEM2)
block('5037', 3, [
    ("3920", "تعارف علوم اسلامیہ II"),
    ("3953", "مطالعہ قرآن حکیم، ترجمہ و تفسیر (البقرۃ/آل عمران)"),
    ("3905", "شمائل الرسولﷺ"),
    ("3909", "سیرت طیبہ کا موضوعاتی مطالعہ (دعوتی و اخلاقی پہلو)"),
    ("3910", "سیرت النبیﷺ قرآن کی روشنی میں"),
    ("9374", "مطالعہ پاکستان"),
])
block('5037', 4, URDU_SEM4)
block('5037', 5, [
    ("4931", "تاریخ اسلام"),
    ("2902", "مطالعہ متن حدیث"),
    ("1960", "علوم القرآن 2"),
    ("2953", "اصول فقہ"),
    ("1952", "قرآنی عربی"),
])
block('5037', 6, [
    ("3903", "حقوق الرسولﷺ"),
    ("3921", "عقیدہ و علم الکلام"),
    ("1901", "مقاصد شریعہ"),
    ("2952", "منتخب آیات الاحکام اور احادیث الاحکام کا مطالعہ-I"),
    ("3922", "انٹرن شپ"),
])
block('5037', 7, [
    ("3900", "سیرت طیبہ"),
    ("3923", "صحابہؓ اور اہل بیت کے مناقب وخدمات"),
    ("3911", "سیرت نگاری کے اسالیب و رجحانات"),
    ("3908", "جغرافیہ سیرت"),
    ("3924", "Capstone Project"),
])
block('5037', 8, [
    ("4935", "فہم قرآن (تجوید، ترجمہ اور تفسیر)"),
    ("3925", "رسول اکرمﷺ کی سیاسی زندگی"),
    ("3907", "دلائل اور معجزات رسولﷺ"),
    ("3913", "سیرت اور مستشرقین"),
    ("3904", "فقه السيرة النبوية"),
])

# 5083 BS Islamic Studies (Islamic Law and Jurisprudence), 4 years
block('5083', 1, URDU_SEM1)
block('5083', 2, URDU_SEM2)
block('5083', 3, [
    ("2960", "اسلام اور انسانی حقوق"),
    ("2952", "منتخب آیات الاحکام اور احادیث الاحکام کا مطالعہ-I"),
    ("2970", "اسلامی ریاست اور نظام حکومت کے بنیادی اصول و تصورات"),
    ("2954", "اسلام کا بین الاقوامی قانون"),
    ("2965", "اسلام کا نظام قضاء"),
    ("9374", "مطالعہ پاکستان"),
])
block('5083', 4, URDU_SEM4)
block('5083', 5, [
    ("4905", "القواعد التطبيقية-1"),
    ("2974", "تاریخ و تعارف اصول فقہ"),
    ("2957", "فقہ الجنایات"),
    ("2962", "فقہ المعاملات-1"),
    ("9335", "معاشیات"),
])
block('5083', 6, [
    ("2968", "اسلام کا قانون زکوٰۃ و عشر"),
    ("2958", "مطالعہ متون فقہ اسلامی (از ہدایہ، کتاب النکاح، الطلاق)"),
    ("2964", "منتخب آیات الاحکام اور احادیث الاحکام کا مطالعہ-II"),
    ("2953", "اصول فقہ"),
    ("2972", "اصول تحقیق"),
])
block('5083', 7, [
    ("3900", "سیرت طیبہ"),
    ("2961", "اسلام کا قانون وراثت و وصیت"),
    ("2963", "فقہ المعاملات-II"),
    ("2975", "انٹرن شپ"),
    ("2976", "Capstone Project"),
])
block('5083', 8, [
    ("4935", "فہم قرآن (تجوید، ترجمہ اور تفسیر)"),
    ("2967", "ملکیت اراضی، مزارعت، مساقات اور شرکت کا اسلامی قانون"),
    ("2969", "نظریات فقہیہ اور قواعد فقہیہ کا تعارف"),
    ("2955", "معاصر فقہی مسائل"),
    ("2971", "منتخب مصادر فقہ و اصول فقہ کا تعارف"),
])

# 5040 BS Islamic Studies (Comparative Religion), 4 years
block('5040', 1, URDU_SEM1)
block('5040', 2, URDU_SEM2)
block('5040', 3, [
    ("1953", "علوم القرآن"),
    ("2903", "علوم الحدیث"),
    ("2953", "اصول فقہ"),
    ("1910", "اسلامی اخلاق اور تصوف"),
    ("3921", "عقیدہ و علم الکلام"),
    ("9374", "مطالعہ پاکستان"),
])
block('5040', 4, URDU_SEM4)
block('5040', 5, [
    ("1913", "اسلام کا اقتصادی نظام"),
    ("2965", "اسلام کا نظام قضاء"),
    ("1909", "اسلام کا معاشرتی نظام"),
    ("1905", "عربی ادب"),
    ("4951", "بین المذاہب ہم آہنگی اور رواداری کے رہنما اصول"),
])
block('5040', 6, [
    ("4955", "بین المذاہب تعلقات: نظریہ اسلام کے نصوص کا مطالعہ"),
    ("4962", "اختلاف کے آداب اور بین المسالک ہم آہنگی"),
    ("4956", "مطالعہ مذاہب عالم میں مسلمانوں کا منہج و اسلوب"),
    ("4952", "انسانی حقوق اور اسلام"),
    ("4954", "سیرت رسول ﷺ کی روشنی میں بین المذاہب ہم آہنگی"),
])
block('5040', 7, [
    ("4935", "فہم قرآن (تجوید، ترجمہ اور تفسیر)"),
    ("4953", "مذاہب عالم کی مشترکہ تعلیمات"),
    ("4960", "مسلم مفکرین کی مطالعہ مذاہب میں خدمات-I"),
    ("4957", "مطالعہ یہودیت"),
    ("4958", "مطالعہ مسیحیت"),
])
block('5040', 8, [
    ("3900", "سیرت طیبہ"),
    ("4959", "ہندوستانی مذاہب کا مطالعہ"),
    ("4961", "مسلم مفکرین کی مطالعہ مذاہب میں خدمات-II"),
    ("4963", "انٹرن شپ"),
    ("4964", "Capstone Project"),
])

# 5038 BS Islamic Studies (Dars-e-Nizami), 4 years
block('5038', 1, URDU_SEM1)
block('5038', 2, URDU_SEM2)
block('5038', 3, [
    ("3920", "تعارف علوم اسلامیہ II"),
    ("2904", "تاریخ حدیث-1"),
    ("2953", "اصول فقہ"),
    ("3909", "سیرت طیبہ کا موضوعاتی مطالعہ (دعوتی و اخلاقی پہلو)"),
    ("3953", "مطالعہ قرآن حکیم، ترجمہ و تفسیر (البقرۃ/آل عمران)"),
    ("9374", "مطالعہ پاکستان"),
])
block('5038', 4, URDU_SEM4)
block('5038', 5, [
    ("2902", "مطالعہ متن حدیث"),
    ("3959", "فلسفه شریعت اسلامی (ابتدا تا بحث ششم)"),
    ("3962", "فقہ المعاملات"),
    ("3963", "فقہ العبادات"),
    ("4931", "تاریخ اسلام"),
])
block('5038', 6, [
    ("3903", "حقوق الرسولﷺ"),
    ("1901", "مقاصد شریعہ"),
    ("2964", "منتخب آیات الاحکام اور احادیث الاحکام کا مطالعہ-II"),
    ("3921", "عقیدہ و علم الکلام"),
    ("3964", "منطق کی ابتداء"),
])
block('5038', 7, [
    ("3900", "سیرت طیبہ"),
    ("1955", "سورۃ النساء اور سورۃ المائدۃ کا موضوعاتی مطالعہ"),
    ("1960", "علوم القرآن 2"),
    ("3966", "انٹرن شپ"),
    ("3965", "Capstone Project"),
])
block('5038', 8, [
    ("4935", "فہم قرآن (تجوید، ترجمہ اور تفسیر)"),
    ("3955", "مطالعہ متن حدیث صحیح مسلم"),
    ("3956", "مطالعہ متن حدیث (ابواب الطہارۃ، الصلوۃ، جامع ترمذی و شمائل ترمذی)"),
    ("3957", "مطالعہ متن حدیث (سنن النسائی، الطلاق، ربیعہ، قضاء ابن ماجہ، کتاب النکاح)"),
    ("3960", "مطالعہ متن حدیث"),
])

from build_bs_urdu2 import add_blocks_1, add_blocks_2
from build_bs_urdu3 import add_blocks_3
from build_bs_urdu4 import add_blocks_4
add_blocks_1(block)
add_blocks_2(block)
add_blocks_3(block)
add_blocks_4(block)

from build_bs_f2f import add_blocks_f2f, make_add as f2f_make_add
from build_bs_f2f2 import add_blocks_f2f2
from build_bs_f2f3 import add_blocks_f2f3
from build_bs_f2f4 import add_blocks_f2f4
add_blocks_f2f(rows, book)
f2f_add = f2f_make_add(rows, book)


def f2f_block(prog, sem, items):
    for code, title in items:
        f2f_add(prog, sem, code, title)


add_blocks_f2f2(f2f_block)
add_blocks_f2f3(f2f_block)
add_blocks_f2f4(f2f_block)

out = '/tmp/php-site-wt/php-app/src/courses/bs.json'
with open(out, 'w', encoding='utf-8') as f:
    json.dump(rows, f, ensure_ascii=False, indent=2)
print('rows', len(rows))
missing = sorted(set(r['course_code'] for r in rows if not r['book_url']))
print('no book', len(missing), missing)
