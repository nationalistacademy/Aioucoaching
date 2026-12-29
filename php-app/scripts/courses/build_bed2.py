#!/usr/bin/env python3
"""B.Ed prospectus part 2: Science Education (5617, 5621, 5076),
Secondary Teacher Education (5620, 5075), School Leadership and Management (5077, 5622)."""

SCI_CLUSTERS = [
    # Biology
    ("6451", "Biology-I"), ("6452", "Biology-II"), ("6453", "Biology-III"),
    ("6454", "Biology-IV"), ("6455", "Teaching of Biology"),
    # Chemistry
    ("6456", "Chemistry-I"), ("6457", "Chemistry-II"), ("6458", "Chemistry-III"),
    ("6459", "Chemistry-IV"), ("6460", "Teaching of English"),
    # Mathematics
    ("6446", "Mathematics-I"), ("6447", "Mathematics-II"), ("6448", "Mathematics-III"),
    ("6449", "Mathematics-IV"), ("6450", "Teaching of Mathematics"),
    # Physics
    ("6441", "Physics-I"), ("6442", "Physics-II"), ("6443", "Physics-III"),
    ("6444", "Physics-IV"), ("6445", "Teaching of Physics"),
    # General Science (content courses have no printed numeric code)
    ("", "Integrated School Science-I"), ("", "Integrated School Science-II"),
    ("", "Integrated School Science-III"), ("", "Integrated School Science-IV"),
    ("6414", "Teaching of General Science"),
]

SEC_CLUSTERS = [
    # Urdu
    ("8659", "Urdu-I"), ("8660", "Pakistani Adab-I"),
    ("8661", "Tareekh-e- Adab-e- Urdu-I"), ("8662", "Tareekh-e- Adab-e- Urdu-II"),
    ("8639", "Tadreeseat-e- Urdu"),
    # English
    ("6468", "English I"), ("6469", "English II"), ("6470", "English III"),
    ("6471", "English IV"), ("6493", "Teaching of English"),
    # Pakistan Studies
    ("8663", "Geography of Pakistan-I"), ("8664", "Geography of Pakistan-II"),
    ("8665", "Ideological Foundations of Pakistan"), ("8666", "Foreign Policy of Pakistan-I"),
    ("8640", "Teaching of Pakistan Studies"),
    # Islamic Studies
    ("8667", "Islamiat-I"), ("8669", "Seerat-e- Tayyaba - I"), ("8668", "Islamiat-II"),
    ("8670", "Seerat-e- Tayyaba - II"), ("6497", "Teaching of Islamic Studies"),
    # Home Economics
    ("6483", "Home Economics I"), ("6484", "Home Economics II"),
    ("6485", "Home Economics III"), ("6486", "Home Economics IV"),
    ("6496", "Teaching of Home Economics"),
]


def add_blocks_bed2(block):
    # ---------------- B.Ed (2.5 Years) Science Education 5617 ----------------
    block('5617', 1, [
        ("6401", "General Math and Stat"),
        ("6402", "Educational Psychology and Guidance"),
        ("6403", "Classroom Management"),
        ("6404", "General Science"),
        ("8612", "Professionalism in Teaching"),
        ("6996", "Supervised School Observation"),
    ])
    block('5617', 2, [
        ("6462", "Test Development and Evaluation"),
        ("6435", "Foundations of Science Education"),
    ])
    block('5617', 3, [
        ("8604", "Research Methods in Education"),
        ("9487", "Fahm-e-Quran (Tajwid, Translation & Tafsir)"),
    ])
    block('5617', 4, [
        ("6437", "Teaching Strategies in Science education"),
        ("6436", "Assessment in Science Education"),
        ("8675", "Capstone Project"),
        ("8611", "Critical Thinking and Reflective Practices"),
        ("9488", "Seerat e Tayyaba"),
    ])
    block('5617', 5, [
        ("6413", "Inclusive Education"),
        ("6438", "Laboratory Organization, Management and Safety Methods"),
        ("6439", "Uses of ICT in Science Education"),
        ("8341", "Science Literacy and Communication"),
        ("8682", "Long Term Internship/ Teaching Practice"),
    ])
    block('5617', None, SCI_CLUSTERS)

    # ---------------- B.Ed (4 Years) Science Education (ADE Based) 5621 ----------------
    block('5621', 5, [
        ("6401", "General Math and Stats"),
        ("6435", "Foundations of Science Education"),
        ("9487", "Fahm-e-Quran (Tajwid, Translation & Tafsir)"),
    ])
    block('5621', 6, [
        ("8604", "Research Methods in Education"),
        ("9488", "Seerat e Tayyaba"),
    ])
    block('5621', 7, [
        ("6437", "Teaching Strategies in Science education"),
        ("6436", "Assessment in Science Education"),
        ("8340", "Capstone Project"),
        ("8611", "Critical Thinking and Reflective Practices"),
    ])
    block('5621', 8, [
        ("6413", "Inclusive Education"),
        ("6438", "Laboratory Organization, Management and Safety Methods"),
        ("6439", "Uses of ICT in Science Education"),
        ("6462", "Test Development and Evaluation"),
        ("8682", "Long Term Internship/ Teaching Practice"),
    ])
    block('5621', None, SCI_CLUSTERS)

    # ---------------- B.Ed (4 Years) Science Education 5076 ----------------
    block('5076', 1, [
        ("9382", "Functional English"),
        ("9401/5437", "Islamic Studies/Ethics"),
        ("9378", "Ideology and Constitution of Pakistan"),
        ("8277", "Quantitative Reasoning-I"),
        ("9384", "Application of Information and Communication Technologies"),
        ("6411", "Foundations in Education"),
    ])
    block('5076', 2, [
        ("9381", "Expository Writing"),
        ("9410", "Introduction to Sociology: Culture and Society"),
        ("6416", "Urdu"),
        ("8278", "Quantitative Reasoning- II"),
        ("9389", "Basics of Environmental Sciences"),
        ("6402", "Educational Psychology & Guidance"),
    ])
    block('5076', 3, [
        ("5026", "Entrepreneurship"),
        ("9385", "Civics and Community Engagement"),
        ("6400", "General Methods of Teaching"),
        ("6403", "Classroom Management"),
        ("6996", "Supervised School Observation"),
        ("9374", "Pakistan Studies"),
    ])
    block('5076', 4, [
        ("6404", "General Science"),
        ("6407", "Classroom Assessment"),
        ("8612", "Professionalism in Teaching"),
        ("8655", "Curriculum & Instruction"),
        ("6997", "Teaching Practice"),
    ])
    block('5076', 5, [
        ("6401", "General Math and Stats"),
        ("6435", "Foundations of Science Education"),
        ("9487", "Fahm-e-Quran (Tajwid, Translation & Tafsir)"),
    ])
    block('5076', 6, [
        ("8604", "Research Methods in Education"),
        ("9488", "Seerat e Tayyaba"),
    ])
    block('5076', 7, [
        ("6437", "Teaching Strategies in Science education"),
        ("6436", "Assessment in Science Education"),
        ("8340", "Capstone Project"),
        ("8611", "Critical Thinking and Reflective Practices"),
    ])
    block('5076', 8, [
        ("6413", "Inclusive Education"),
        ("6438", "Laboratory Organization, Management and Safety Methods"),
        ("6439", "Uses of ICT in Science Education"),
        ("6462", "Test Development and Evaluation"),
        ("8682", "Long Term Internship/ Teaching Practice"),
    ])
    block('5076', None, SCI_CLUSTERS)

    # ---------------- B.Ed (4 Years) Secondary Teacher Education (ADE Based) 5620 ----------------
    block('5620', 5, [
        ("8624", "Secondary Education"),
        ("8653", "Adolescent Psychology"),
        ("9487", "Fahm-e- Quran (Tajwid, Translation and Tafsir)"),
    ])
    block('5620', 6, [
        ("6461", "Educational Research & Statistics"),
        ("9488", "Seerat-e-Tayyaba"),
    ])
    block('5620', 7, [
        ("8626", "Teacher Education in Pakistan"),
        ("6413", "Introduction to Inclusive Education"),
        ("6466", "Comparative Education"),
        ("8342", "Capstone Project"),
    ])
    block('5620', 8, [
        ("8611", "Critical Thinking & Reflective Practices"),
        ("8615", "Management Strategies in Educational Institutions"),
        ("8654", "Teaching and Learning Strategies"),
        ("6462", "Test Development and Evaluation"),
        ("6995", "Long Term Teaching Practice"),
    ])
    block('5620', None, SEC_CLUSTERS)

    # ---------------- B.Ed (4 Years) Secondary Teacher Education 5075 ----------------
    block('5075', 1, [
        ("9382", "Functional English"),
        ("9401/5437", "Islamic Studies/Ethics"),
        ("9378", "Ideology and Constitution of Pakistan"),
        ("8277", "Quantitative Reasoning- I"),
        ("9384", "Application of Information and Communication Technologies"),
        ("6411", "Foundations of Education"),
    ])
    block('5075', 2, [
        ("9381", "Expository Writing"),
        ("9410", "Introduction to Sociology: Culture and Society"),
        ("6416", "Urdu"),
        ("8278", "Quantitative Reasoning- II"),
        ("9389", "Basics of Environmental Sciences"),
        ("6402", "Educational Psychology & Guidance"),
    ])
    block('5075', 3, [
        ("5026", "Entrepreneurship"),
        ("9385", "Civics and Community Engagement"),
        ("6400", "General Methods of Teaching"),
        ("6403", "Classroom Management"),
        ("6996", "Supervised School Observation"),
        ("9374", "Pakistan Studies"),
    ])
    block('5075', 4, [
        ("6404", "General Science"),
        ("6407", "Classroom Assessment"),
        ("8612", "Professionalism in Teaching"),
        ("8655", "Curriculum & Instruction"),
        ("6997", "Teaching Practice"),
    ])
    block('5075', 5, [
        ("8624", "Secondary Education"),
        ("8653", "Adolescent Psychology"),
        ("9487", "Fahm-e- Quran (Tajwid, Translation and Tafsir)"),
    ])
    block('5075', 6, [
        ("6461", "Educational Research & Statistics"),
        ("9488", "Seerat-e-Tayyaba"),
    ])
    block('5075', 7, [
        ("8626", "Teacher Education in Pakistan"),
        ("6413", "Introduction to Inclusive Education"),
        ("6466", "Comparative Education"),
        ("8342", "Capstone Project"),
    ])
    block('5075', 8, [
        ("8611", "Critical Thinking & Reflective Practices"),
        ("8615", "Management Strategies in Educational Institutions"),
        ("8654", "Teaching and Learning Strategies"),
        ("6462", "Test Development and Evaluation"),
        ("6995", "Long Term Teaching Practice"),
    ])
    block('5075', None, SEC_CLUSTERS)

    # ---------------- B.Ed (4 Years) School Leadership and Management 5077 ----------------
    block('5077', 1, [
        ("9382", "Functional English"),
        ("9401/5437", "Islamic Studies/Ethics"),
        ("9378", "Ideology and Constitution of Pakistan"),
        ("8277", "Quantitative Reasoning- I"),
        ("9384", "Application of Information and Communication Technologies"),
        ("6411", "Foundations in Education"),
    ])
    block('5077', 2, [
        ("9381", "Expository Writing"),
        ("9410", "Introduction to Sociology: Culture and Society"),
        ("6416", "Urdu"),
        ("8278", "Quantitative Reasoning- II"),
        ("9389", "Basics of Environmental Sciences"),
        ("6402", "Educational Psychology & Guidance"),
    ])
    block('5077', 3, [
        ("5026", "Entrepreneurship"),
        ("9385", "Civics and Community Engagement"),
        ("6400", "General Methods of Teaching"),
        ("6403", "Classroom Management"),
        ("6996", "Supervised School Observation"),
        ("9374", "Pakistan Studies"),
    ])
    block('5077', 4, [
        ("6404", "General Science"),
        ("6407", "Classroom Assessment"),
        ("8612", "Professionalism in Teaching"),
        ("8655", "Curriculum & Instruction"),
        ("6997", "Teaching Practice"),
    ])
    block('5077', 5, [
        ("1690", "School Administration and Supervision"),
        ("8618", "School Leadership"),
        ("9487", "Fahm-e-Quran (Tajweed, Translation & Tafsir)"),
    ])
    block('5077', 6, [
        ("8684", "Education Research and Statistics"),
        ("9488", "Seerat-e-Tayyiba"),
    ])
    block('5077', 7, [
        ("8611", "Critical Thinking and Reflective Practices"),
        ("8610", "Human Development and Learning"),
        ("8697", "Capstone Project"),
        ("6466", "Comparative Education"),
    ])
    block('5077', 8, [
        ("6413", "Introduction to Inclusive Education"),
        ("8693", "ICT in School Management"),
        ("8690", "Educational Laws and Procedure"),
        ("6462", "Test Development and Evaluation"),
        ("8698", "Long-Term Teaching Practice"),
    ])
    block('5077', None, SEC_CLUSTERS)

    # ---------------- B.Ed (4 Years) School Leadership and Management (ADE Based) 5622 ----------------
    block('5622', 5, [
        ("1690", "School Administration and Supervision"),
        ("8618", "School Leadership"),
        ("9487", "Fahm-e-Quran (Tajweed, Translation & Tafsir)"),
    ])
    block('5622', 6, [
        ("8684", "Education Research and Statistics"),
        ("9488", "Seerat-e-Tayyiba"),
    ])
    block('5622', 7, [
        ("8611", "Critical Thinking and Reflective Practices"),
        ("8610", "Human Development and Learning"),
        ("8697", "Capstone Project"),
        ("6466", "Comparative Education"),
    ])
    block('5622', 8, [
        ("6413", "Introduction to Inclusive Education"),
        ("8693", "ICT in School Management"),
        ("8690", "Educational Laws and Procedure"),
        ("6462", "Test Development and Evaluation"),
        ("8698", "Long-Term Teaching Practice"),
    ])
    block('5622', None, SEC_CLUSTERS)
