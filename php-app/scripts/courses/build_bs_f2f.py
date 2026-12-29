#!/usr/bin/env python3
"""Build BS Face-to-Face course rows from the official AIOU Autumn 2026 BS F2F prospectus.

Source: https://online.aiou.edu.pk/live_site/admission/Prospectus/Autumn_2026/BS%20F2F%20Final%20Prospectus.pdf
Part 1: Department of Biology (pages 3-17) and Department of Chemistry (pages 19-26).
"""

SRC = ("https://online.aiou.edu.pk/live_site/admission/Prospectus/Autumn_2026/"
       "BS%20F2F%20Final%20Prospectus.pdf")
CHECKED = "2026-12-29"


def make_add(rows, book):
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
    return add


def add_blocks_f2f(rows, book):
    add = make_add(rows, book)

    def block(prog, sem, items):
        for code, title in items:
            add(prog, sem, code, title)

    # ---------------- BS Biochemistry (4 Years) 5048 ----------------
    block('5048', 1, [
        ("BIO3507", "Cell Biology"),
        ("ITHC3501/HADH3501", "Islamic studies/Ethics"),
        ("PKST3502", "Ideology & constitution of Pakistan"),
        ("MATH3508", "Quantitative Reasoning-I"),
        ("ENGL3505", "Functional English"),
        ("URD3503", "Pakistani Adab-1"),
        ("Bio 3509", "Introductory Biochemistry"),
    ])
    block('5048', 2, [
        ("ENGL3504", "Expository Writing"),
        ("BIO 3510", "Fundamentals of Microbiology"),
        ("SOC3503", "Civics and Community Engagement"),
        ("CS3503", "Application of Information communication & Technologies"),
        ("MATH4505", "Quantitative Reasoning II"),
        ("SOC3506", "Introduction to Sociology"),
        ("PKST 3501", "Pakistan Studies"),
    ])
    block('5048', 3, [
        ("CHEM3501", "Inorganic Chemistry"),
        ("BIO4508", "Diversity of Plants"),
        ("BIO4509", "Diversity of Animals"),
        ("ENVS4501", "Basics of Environmental science"),
        ("MGT3503", "Entrepreneurship"),
        ("BIO4504", "Genetics and Evolution"),
    ])
    block('5048', 4, [
        ("CHEM3502", "Organic Chemistry"),
        ("BIO4505", "Biosafety; Principles and applications"),
        ("BIO4510", "Biotechnology"),
        ("BIO4506", "Animal Physiology and Ecology"),
        ("BIO4507", "Plant Physiology and Ecology"),
    ])
    block('5048', 5, [
        ("BIO5520", "Amino acids and Proteins"),
        ("BIO5521", "Carbohydrates and Lipids"),
        ("BIO5525", "Human Physiology"),
        ("BIO6525", "Immunology"),
        ("BIO5519", "Biochemical Techniques"),
        ("BIO5522", "Microbial Genetics"),
        ("TFSR3501", "Fahm-e-Quran(Tajwid, Translation & Tafsir"),
    ])
    block('5048', 6, [
        ("BIO5530", "Enzymology"),
        ("BIO5531", "Nutritional Biochemistry"),
        ("BIO5526", "Molecular Biology"),
        ("BIO6521", "Metabolism-1"),
        ("BIO5532", "Clinical Biochemistry"),
        ("SERT3501", "Seerat -e- Tayyaba"),
    ])
    block('5048', 7, [
        ("BIO6516", "Bio-membrane and Cell Signaling"),
        ("BIO6524", "Scientific Research and Report writing"),
        ("STAT3506", "Biostatistics"),
        ("BIO6523", "Bioinformatics"),
        ("BIO6522", "Metabolism 2"),
        ("Bio 3505", "Plant Bio Chemistry"),
    ])
    block('5048', 8, [
        ("BIO6519", "Capstone Project"),
        ("BIO6520", "Internship/ Field Experience"),
        ("BIO6528", "Genetic Engineering"),
        ("BIO6527", "Epidemiology"),
        ("Bio 6529", ""),
    ])

    # ---------------- BS Biochemistry (AD based 2 Years) 5587 ----------------
    block('5587', 5, [
        ("BIO5520", "Amino acids and Proteins"),
        ("BIO5521", "Carbohydrates and Lipids"),
        ("BIO5525", "Human Physiology"),
        ("BIO6525", "Immunology"),
        ("BIO5519", "Biochemical Techniques"),
        ("BIO5522", "Microbial Genetics"),
        ("TFSR3501", "Fahm-e- Quran(Tajwid, Translation & Tafsir"),
    ])
    block('5587', 6, [
        ("BIO5530", "Enzymology"),
        ("BIO5531", "Nutritional Biochemistry"),
        ("BIO5526", "Molecular Biology"),
        ("BIO6521", "Metabolism-1"),
        ("BIO5532", "Clinical Biochemistry"),
        ("SERT3501", "Seerat -e- Tayyaba"),
    ])
    block('5587', 7, [
        ("BIO6516", "Bio-membrane and Cell Signaling"),
        ("BIO6524", "Scientific Research and Report writing"),
        ("STAT3506", "Biostatistics"),
        ("BIO6523", "Bioinformatics"),
        ("BIO6522", "Metabolism 2"),
        ("Bio 3505", "Plant Bio Chemistry"),
    ])
    block('5587', 8, [
        ("BIO6519", "Capstone Project"),
        ("BIO6520", "Internship/ Field Experience"),
        ("BIO6528", "Genetic Engineering"),
        ("BIO6527", "Epidemiology"),
        ("Bio 6529", ""),
    ])

    # ---------------- BS Botany (4 Years) 5116 ----------------
    block('5116', 1, [
        ("BIO3507", "Cell Biology"),
        ("ITHC3501/HADH3501", "Islamic studies/Ethics"),
        ("PKST3502", "Ideology & constitution of Pakistan"),
        ("MATH3508", "Quantitative Reasoning"),
        ("ENGL3505", "Functional English"),
        ("URD 3503", "Pakistani Adab-1"),
        ("BIO 5511", "Phycology & Bryology"),
    ])
    block('5116', 2, [
        ("ENGL3504", "Expository Writing"),
        ("BIO3511", "Mycology"),
        ("PKST 3501", "Pakistan Studies"),
        ("SOC3503", "Civics and Community Engagement"),
        ("CS3503", "Application of Information communication & Technologies"),
        ("MATH4505", "Quantitative Reasoning II"),
        ("SOC3506", "Introduction to Sociology"),
    ])
    block('5116', 3, [
        ("BIO 4511", "Bacteriology & Virology"),
        ("BIO4508", "Diversity of Plants"),
        ("BIO4512", "Phytogeography"),
        ("ENVS4501", "Basics of Environmental science"),
        ("MGT3503", "Entrepreneurship"),
        ("BIO4504", "Genetics and Evolution"),
    ])
    block('5116', 4, [
        ("BIO 4513", "Biodiversity & Conservation"),
        ("BIO4514", "Plant Pathology"),
        ("BIO4510", "Biotechnology"),
        ("BIO 4515", "Plant Systematics, Anatomy, & Development"),
        ("BIO4507", "Plant Physiology and Ecology"),
    ])
    block('5116', 5, [
        ("BIO5509", "Diversity of Vascular Plants"),
        ("BIO5510", "Plant Anatomy"),
        ("BIO3503", "Plant Biochemistry"),
        ("BIO5534", "Principles of Genetics"),
        ("ENVS 5510", "Environmental Biology"),
        ("TFSR3501", "Fahm-e-Quran (Tajwid, Translation & Tafsir"),
    ])
    block('5116', 6, [
        ("BIO5512", "Plant Ecology -I"),
        ("BIO5513", "Plant Physiology – I"),
        ("BIO5526", "Molecular Biology"),
        ("BIO6513", "Plant Systematics"),
        ("BIO4505", "Biosafety, Principles & Applications"),
        ("BIO5535", "Plant Molecular Genetics"),
        ("SERT 3501", "Seerat -e- Tayyaba"),
    ])
    block('5116', 7, [
        ("BIO6508", "Plant Ecology -II"),
        ("BIO6509", "Plant Physiology – II"),
        ("BIO6523", "Bioinformatics"),
        ("BIO6524", "Scientific Research and Report writing"),
        ("STAT3506", "Biostatistics"),
        ("BIO6516", "Bio-membrane and cell signaling"),
    ])
    block('5116', 8, [
        ("BIO6519", "Capstone Project"),
        ("BIO6520", "Field Experience"),
        ("BIO6528", "Genetic Engineering"),
        ("BIO6512", "Ethnobotany"),
        ("BIO 6532", "Forensic Botany"),
    ])

    # ---------------- Bs Botany (AD Based 2 Years) 5585 ----------------
    block('5585', 5, [
        ("BIO5509", "Diversity of Vascular Plants"),
        ("BIO5510", "Plant Anatomy"),
        ("BIO 5511", "Phycology & Bryology"),
        ("Bio 5508", "Biodiversity and Conservation"),
        ("ENVS 3506", "Environmental Biology"),
        ("TFSR3501", "Fahm-e-Quran (Tajwid, Translation & Tafsir"),
    ])
    block('5585', 6, [
        ("BIO5512", "Plant Ecology -I"),
        ("BIO5513", "Plant Physiology – I"),
        ("BIO5526", "Molecular Biology"),
        ("BIO6513", "Plant Systematics"),
        ("Bio 5514", "Mycology and Plant Pathology"),
        ("SERT 3501", "Seerat -e- Tayyaba"),
    ])
    block('5585', 7, [
        ("BIO6508", "Plant Ecology -II"),
        ("BIO6509", "Plant Physiology – II"),
        ("BIO6523", "Bioinformatics"),
        ("BIO6524", "Scientific Research and Report writing"),
        ("STAT3506", "Biostatistics"),
        ("BIO6516", "Bio-membrane and cell signaling"),
    ])
    block('5585', 8, [
        ("BIO6519", "Capstone Project"),
        ("BIO6520", "Field Experience"),
        ("BIO6528", "Genetic Engineering"),
        ("BIO6512", "Ethnobotany"),
    ])

    # ---------------- BS Microbiology (4 Years) 5045 ----------------
    block('5045', 1, [
        ("BIO3507", "Cell Biology"),
        ("ITHC3501/HADH3501", "Islamic studies/Ethics"),
        ("PKST3502", "Ideology & constitution of Pakistan"),
        ("MATH3508", "Quantitative Reasoning-I"),
        ("ENGL3505", "Functional English"),
        ("URD3503", "Pakistani Adab-1"),
        ("Bio 3509", "Introductory Biochemistry"),
    ])
    block('5045', 2, [
        ("ENGL3504", "Expository Writing"),
        ("BIO3510", "Fundamentals of Microbiology"),
        ("SOC3503", "Civics and Community Engagement"),
        ("CS3503", "Application of Information communication & Technology (ICT)"),
        ("MATH4505", "Quantitative Reasoning II"),
        ("SOC3506", "Introduction to Sociology"),
        ("PKST3501", "Pakistan Studies"),
    ])
    block('5045', 3, [
        ("CHEM3501", "Inorganic Chemistry"),
        ("BIO4508", "Diversity of Plants"),
        ("BIO4509", "Diversity of Animals"),
        ("ENVS4501", "Basics of Environmental science"),
        ("MGT3503", "Entrepreneurship"),
        ("BIO4504", "Genetics and Evolution"),
        ("TFSR 3501", "Fahm-e-Quran"),
    ])
    block('5045', 4, [
        ("CHEM3502", "Organic Chemistry"),
        ("BIO4505", "Biosafety; Principles and applications"),
        ("BIO4510", "Biotechnology"),
        ("BIO4506", "Animal Physiology and Ecology"),
        ("BIO4507", "Plant Physiology and Ecology"),
        ("TFSR 9501", ""),
    ])
    block('5045', 5, [
        ("BIO5518", "Applied Environmental Microbiology"),
        ("BIO5522", "Microbial Genetics"),
        ("BIO5523", "Virology"),
        ("BIO5524", "Soil Microbiology"),
        ("BIO5525", "Human Physiology"),
        ("BIO5519", "Biochemical Techniques"),
        ("TFSR3501", "Fahm-e-Quran (Tajwid, Translation & Tafsir"),
    ])
    block('5045', 6, [
        ("BIO5526", "Molecular Biology"),
        ("BIO5533", "Antimicrobial and Antiviral Agents"),
        ("BIO5527", "Food and Dairy Microbiology"),
        ("BIO5528", "Microbial Anatomy and Physiology"),
        ("BIO5529", "Industrial Microbiology"),
        ("SERT3501", "Seerat -e- Tayyaba"),
    ])
    block('5045', 7, [
        ("STAT3506", "Biostatistics"),
        ("BIO6524", "Scientific Research and Report writing"),
        ("BIO6525", "Immunology"),
        ("BIO6526", "Medical Microbiology"),
        ("BIO6523", "Bioinformatics"),
        ("Bio 6530", "Vaccinology"),
    ])
    block('5045', 8, [
        ("BIO6527", "Epidemiology"),
        ("BIO6519", "Capstone Project"),
        ("BIO6520", "Field Experience/ Internship"),
        ("BIO6528", "Genetic Engineering"),
        ("BIO 6531", "Seminar 1"),
    ])

    # ---------------- BS Microbiology (2 Years) 5584 ----------------
    block('5584', 1, [
        ("BIO5518", "Applied Environmental Microbiology"),
        ("BIO5522", "Microbial Genetics"),
        ("BIO5523", "Virology"),
        ("BIO5524", "Soil Microbiology"),
        ("BIO5525", "Human Physiology"),
        ("BIO5519", "Biochemical Techniques"),
        ("TFSR3501", "Fahm-e-Quran (Tajwid, Translation & Tafsir"),
    ])
    block('5584', 2, [
        ("BIO5526", "Molecular Biology"),
        ("BIO5533", "Antimicrobial and Antiviral Agents"),
        ("BIO5527", "Food and Dairy Microbiology"),
        ("BIO5528", "Microbial Anatomy and Physiology"),
        ("BIO5529", "Industrial Microbiology"),
        ("SERT3501", "Seerat -e- Tayyaba"),
    ])
    block('5584', 3, [
        ("STAT3506", "Biostatistics"),
        ("BIO6524", "Scientific Research and Report writing"),
        ("BIO6525", "Immunology"),
        ("BIO6526", "Medical Microbiology"),
        ("BIO6523", "Bioinformatics"),
        ("Bio 6530", "Vaccinology"),
    ])
    block('5584', 4, [
        ("BIO6527", "Epidemiology"),
        ("BIO6519", "Capstone Project"),
        ("BIO6520", "Field Experience/ Internship"),
        ("BIO6528", "Genetic Engineering"),
        ("Bio 6531", "Seminar 1"),
    ])

    # ---------------- BS Chemistry (4-year programme) 5110 ----------------
    block('5110', 1, [
        ("CHEM3512", "Fundamentals of Chemistry"),
        ("BIO3509", "Introductory Biochemistry"),
        ("MATH3508", "Quantitative Reasoning-I"),
        ("URD3503", "Pakistani Adab-1"),
        ("PKST3502", "Ideology and Constitution of Pakistan"),
        ("ENGL3505", "Functional English"),
        ("ITHC3501 / HADH 3501", "Islamic Studies/Ethics"),
    ])
    block('5110', 2, [
        ("CHEM3513", "Principles of Inorganic Chemistry"),
        ("CHEM3514", "Environmental Chemistry"),
        ("MATH4505", "Quantitative Reasoning -II"),
        ("CS3503", "Application of information communication & Technologies"),
        ("ENGL3504", "Expository English"),
        ("SOC3503", "Civics and Community Engagement"),
        ("TFSR 3502", "Fehm-e-Quran I"),
    ])
    block('5110', 3, [
        ("CHEM4502", "Fuel Chemistry"),
        ("CHEM4503", "Principles of Organic Chemistry"),
        ("CHEM4504", "Principles of Polymer Chemistry"),
        ("CHEM4505", "Introduction to Nano-Chemistry"),
        ("MGT3503", "Entrepreneurship"),
        ("PKST 3501", "Pakistan Studies"),
    ])
    block('5110', 4, [
        ("CHEM4506", "Forensic Chemistry"),
        ("CHEM4507", "Industrial Chemistry"),
        ("CHEM4508", "Pharmaceutical Chemistry"),
        ("CHEM4509", "Principles of Physical Chemistry"),
        ("CMEM 4510", "Principal of Analytical Chemistry"),
        ("SOC3506", "Introduction to Sociology"),
    ])
    block('5110', 5, [
        ("CHEM5506", "Advanced Organic Chemistry"),
        ("CHEM5507", "Advanced Inorganic Chemistry"),
        ("CHEM5508", "Advanced Physical Chemistry"),
        ("CHEM5509", "Advanced Analytical Chemistry"),
        ("CHEM5510", "Computational Chemistry"),
        ("STAT3507", "Statistics for Chemists"),
    ])
    block('5110', 6, [
        ("CHEM3511", "Chemistry Lab-I"),
        ("CHEM5511", "Soil Chemistry"),
        ("ENV4501", "Basic of Environmental Science"),
        ("SERT3501", "Seerat-e-Tayyaba"),
    ])
    block('5110', 7, [
        ("CHEM6533", "Chemical Safety and Risk Management"),
        ("BIO6524", "Scientific Research and Report Writing"),
        ("CHEM6531", "Field Experience/Internship"),
    ])
    block('5110', 8, [
        ("CHEM 6534", "Artificial Intelligence in chemistry"),
        ("", "Quality Control and Assurance"),
        ("CHEM 6535", "Agricultural Chemistry"),
        ("CHEM6532", "Capstone Project"),
    ])
    # Elective pools for 5110 (printed lists, semester not printed)
    block('5110', None, [
        # List of Electives for Physical Chemistry
        ("CHEM 6511", "Chemical Kinetics"),
        ("", "Colloids & Surfactants"),
        ("CHEM 6513", "Electrochemistry"),
        ("CHEM 6526", "Molecular Spectroscopy"),
        ("CHEM 6512", "Quantum Chemistry"),
        ("", "Surface Chemistry"),
        ("", "Symmetry & Group Theory"),
        # List of Electives of Inorganic Chemistry
        ("", "Chemistry of Transition Metals"),
        ("CHEM 6506", "Coordination Chemistry"),
        ("CHEM 6522", "Group theory for Chemistry and its Applications"),
        ("", "Inorganic Polymers"),
        ("", "Lanthanide & Actinide Chemistry"),
        ("", "Main Group Chemistry"),
        ("CHEM 6521", "Organometallics Chemistry"),
        # List of Electives for Organic Chemistry
        ("", "Green Organic Synthesis"),
        ("CHEM 6501", "Heterocyclic Chemistry"),
        ("CHEM6516", "Chemistry of Natural Products"),
        ("CHEM 6503", "Spectroscopic Methods in Organic Chemistry"),
        ("CHEM6517", "Special Organic Reactions"),
        ("CHEM 6502", "Stereochemistry of Organic Compounds"),
        ("CHEM 6518", "Organic Synthesis"),
    ])

    # ---------------- BS Chemistry (BSc Based) 2.5 years 5577 ----------------
    block('5577', None, [
        ("CHEM3504", "Analytical Chemistry"),
        ("CHEM3501", "Inorganic Chemistry"),
        ("CHEM3502", "Organic Chemistry"),
        ("CHEM3503", "Physical Chemistry"),
        ("MATH3501", "Pre-Calculus"),
    ])
    block('5577', 5, [
        ("CHEM3506", "Analytical Chemistry – I"),
        ("CHEM3507", "Physical Chemistry – I"),
        ("CHEM3508", "Organic Chemistry – I"),
        ("CHEM3509", "Inorganic Chemistry – I"),
        ("CHEM3510", "Mathematics for Chemists"),
        ("CHEM3511", "Chemistry Lab – I"),
        ("TFSR3501", "Fahm-e-Quran(Tajwid, Translation & Tafsir"),
    ])
    block('5577', 6, [
        ("CHEM5501", "Analytical Chemistry – II"),
        ("CHEM5502", "Physical Chemistry – II"),
        ("CHEM5503", "Organic Chemistry – II"),
        ("CHEM5504", "Inorganic Chemistry – II"),
        ("CHEM5505", "Chemistry Lab – II"),
        ("SERT3501", "Seerat-e-Tayyaba"),
    ])
    block('5577', 7, [
        # Specialization: Organic Chemistry
        ("CHEM6501", "Heterocyclic Chemistry"),
        ("CHEM6502", "Stereochemistry of Organic Compounds"),
        ("CHEM6503", "Spectroscopic Methods in Organic Chemistry"),
        ("CHEM6504", "Advanced Organic Chemistry Lab-I"),
        ("CHEM6531", "Field Experience/Internship"),
        ("ENVS 5509", "Scientific Research and Report Writing"),
        # Specialization: Inorganic / Analytical Chemistry
        ("CHEM6506", "Coordination Chemistry"),
        ("CHEM6507", "Non-Spectroscopic Instrumental Methods of Analysis"),
        ("CHEM6508", "Basic Instrumental Methods of Analysis"),
        ("CHEM6509", "Advanced Inorganic Chemistry Lab – I"),
        ("CHEM6531", "Field Experience/Internship"),
        ("ENVS 5509", "Scientific Research and Report Writing"),
        # Specialization: Physical Chemistry
        ("CHEM6511", "Chemical Kinetics"),
        ("CHEM6512", "Quantum Chemistry"),
        ("CHEM6513", "Electrochemistry"),
        ("CHEM6514", "Advanced Physical Chemistry Lab – I"),
        ("CHEM6531", "Field Experience/Internship"),
        ("ENVS 5509", "Scientific Research and Report Writing"),
    ])
    block('5577', 8, [
        # Specialization: Organic Chemistry
        ("CHEM6516", "Chemistry of Natural Products"),
        ("CHEM6517", "Special Organic Reactions"),
        ("CHEM6518", "Organic Synthesis"),
        ("CHEM6505", "Advanced Organic Chemistry Lab – II"),
        ("CHEM6532", "Capstone Project"),
        ("ENVS4506", "Water and Wastwater Treatment"),
        # Specialization: Inorganic / Analytical Chemistry
        ("CHEM6521", "Organometallic Chemistry"),
        ("CHEM6522", "Group Theory for Chemist and Its Applications"),
        ("CHEM6523", "Advanced Environmental Chemistry"),
        ("CHEM6510", "Advanced Inorganic Chemistry Lab – II"),
        ("CHEM6532", "Capstone Project"),
        ("ENVS4506", "Water and Wastwater Treatment"),
        # Specialization: Physical Chemistry
        ("CHEM6526", "Molecular Spectroscopy"),
        ("CHEM6527", "Chemical Thermodynamics"),
        ("CHEM6528", "Surface Chemistry"),
        ("CHEM6515", "Advanced Physical Chemistry Lab – II"),
        ("CHEM6532", "Capstone Project"),
        ("ENVS4506", "Water and Wastwater Treatment"),
    ])

    # ---------------- BS Chemistry (AD Based) 2 years 5583 ----------------
    block('5583', 5, [
        ("CHEM3506", "Analytical Chemistry – I"),
        ("CHEM3507", "Physical Chemistry – I"),
        ("CHEM3508", "Organic Chemistry – I"),
        ("CHEM3509", "Inorganic Chemistry – I"),
        ("CHEM3510", "Mathematics for Chemists"),
        ("CHEM3511", "Chemistry Lab – I"),
        ("TFSR3501", "Fahm-e-Quran (Tajwid, Translation & Tafsir"),
    ])
    block('5583', 6, [
        ("CHEM5501", "Analytical Chemistry – II"),
        ("CHEM5502", "Physical Chemistry – II"),
        ("CHEM5503", "Organic Chemistry – II"),
        ("CHEM5504", "Inorganic Chemistry – II"),
        ("CHEM5505", "Chemistry Lab – II"),
        ("SERT3501", "Seerat-e-Tayyaba"),
    ])
    block('5583', 7, [
        # Specialization: Organic Chemistry
        ("CHEM6501", "Heterocyclic Chemistry"),
        ("CHEM6502", "Stereochemistry of Organic Compounds"),
        ("CHEM6503", "Spectroscopic Methods in Organic Chemistry"),
        ("CHEM6504", "Advanced Organic Chemistry Lab-I"),
        ("CHEM6531", "Field Experience/Internship"),
        ("ENVS 5509", "Scientific Research and Report Writing"),
        # Specialization: Inorganic / Analytical Chemistry
        ("CHEM6506", "Coordination Chemistry"),
        ("CHEM6507", "Non-Spectroscopic Instrumental Methods of Analysis"),
        ("CHEM6508", "Basic Instrumental Methods of Analysis"),
        ("CHEM6509", "Advanced Inorganic Chemistry Lab – I"),
        ("CHEM6531", "Field Experience/Internship"),
        ("ENVS 5509", "Scientific Research and Report Writing"),
        # Specialization: Physical Chemistry
        ("CHEM6511", "Chemical Kinetics"),
        ("CHEM6512", "Quantum Chemistry"),
        ("CHEM6513", "Electrochemistry"),
        ("CHEM6514", "Advanced Physical Chemistry Lab – I"),
        ("CHEM6531", "Field Experience/Internship"),
        ("ENVS 5509", "Scientific Research and Report Writing"),
    ])
    block('5583', 8, [
        # Specialization: Organic Chemistry
        ("CHEM6516", "Chemistry of Natural Products"),
        ("CHEM6517", "Special Organic Reactions"),
        ("CHEM6518", "Organic Synthesis"),
        ("CHEM6505", "Advanced Organic Chemistry Lab – II"),
        ("CHEM6532", "Capstone Project"),
        ("ENVS4506", "Water and Wastwater Treatment"),
        # Specialization: Inorganic / Analytical Chemistry
        ("CHEM6521", "Organometallic Chemistry"),
        ("CHEM6522", "Group Theory for Chemist and Its Applications"),
        ("CHEM6523", "Advanced Environmental Chemistry"),
        ("CHEM6510", "Advanced Inorganic Chemistry Lab – II"),
        ("CHEM6532", "Capstone Project"),
        ("ENVS4506", "Water and Wastwater Treatment"),
        # Specialization: Physical Chemistry
        ("CHEM6526", "Molecular Spectroscopy"),
        ("CHEM6527", "Chemical Thermodynamics"),
        ("CHEM6528", "Surface Chemistry"),
        ("CHEM6515", "Advanced Physical Chemistry Lab – II"),
        ("CHEM6532", "Capstone Project"),
        ("ENVS4506", "Water and Wastwater Treatment"),
    ])
