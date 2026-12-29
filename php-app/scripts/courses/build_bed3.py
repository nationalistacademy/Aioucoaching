#!/usr/bin/env python3
"""B.Ed prospectus part 3: Special Education (5078, 5630),
Distance and Non-Formal Education (5623, 5079)."""
from build_bed2 import SEC_CLUSTERS

SPED_SPECS = [
    [("8465", "Introduction to Intellectual Disability"),
     ("8466", "Teaching of Children with Intellectual Disability-I"),
     ("8467", "Teaching of Children with Intellectual Disability-II"),
     ("8468", "Assessment of Children with Intellectual Disability")],
    [("8469", "General Introduction to Hearing impairment"),
     ("8470", "Speech and Hearing"),
     ("8471", "Audiology and Audiometry"),
     ("8472", "Psychology of Deafness and Child Development")],
    [("8473", "Special Education for the Visually Handicapped Children"),
     ("8474", "Braille Practical Course-Urdu"),
     ("8475", "Braille Practical Course-English"),
     ("8476", "Independence Training for the visually handicapped")],
    [("8461", "Introduction to Physical and Health Impairment"),
     ("8462", "Educational Intervention for Physical and Health Impairment"),
     ("8463", "Therapeutic Management for Physical and Health Impairment"),
     ("8464", "Educational Adaptation for Children with Physical and Health Impairment")],
]

# Content cluster table printed on page 65 (B.Ed 4 Years Special Education 5078)
SPED_CLUSTERS_5078 = [
    # Urdu
    ("6478", "Urdu-I"), ("6479", "Urdu-II"), ("6480", "Urdu-III"), ("6481", "Urdu-IV"),
    ("8639", "Tadreeseat-e-Urdu"),
    # Islamic Studies
    ("6473", "Islamic Studies-I"), ("6474", "Islamic Studies-II"),
    ("6475", "Islamic Studies-III"), ("6476", "Islamic Studies-IV"),
    ("6497", "Islamic Studies"),
    # English (titles printed as "English-I" for all four courses)
    ("6468", "English-I"), ("6469", "English-I"), ("6470", "English-I"), ("6471", "English-I"),
    ("6593", "Teaching of English"),
    # Pakistan Studies
    ("6488", "Pakistan Studies-I"), ("6489", "Pakistan Studies-II"),
    ("6490", "Pakistan Studies-III"), ("6491", "Pakistan Studies-IV"),
    ("8640", "Teaching of Pakistan Studies"),
    # Physics
    ("6441", "Physics-I"), ("6442", "Physics-II"), ("6443", "Physics-III"),
    ("6444", "Physics-IV"), ("6445", "Physics"),
    # Mathematics
    ("6446", "Mathematics-I"), ("6447", "Mathematics-II"), ("6448", "Mathematics-III"),
    ("6449", "Mathematics-IV"), ("6450", "Teaching of Mathematics"),
    # Biology
    ("6451", "Biology-I"), ("6452", "Biology-II"), ("6453", "Biology-III"),
    ("6454", "Biology-IV"), ("6455", "Teaching of Biology"),
    # Chemistry
    ("6456", "Chemistry-I"), ("6457", "Chemistry-II"), ("6458", "Chemistry-III"),
    ("6459", "Chemistry-IV"), ("6460", "Chemistry"),
]

# Content cluster table printed on page 69 (B.Ed 4 Years Special Education 5630)
SPED_CLUSTERS_5630 = [
    # Urdu
    ("6478", "Urdu-I"), ("6479", "Urdu-II"), ("6480", "Urdu-III"), ("6481", "Urdu-IV"),
    ("8639", "Tadreeseat-e-Urdu"),
    # Islamic Studies
    ("6473", "Islamic Studies-I"), ("6474", "Islamic Studies-II"),
    ("6475", "Islamic Studies-III"), ("6476", "Islamic Studies-IV"),
    ("6497", "Islamic Studies"),
    # English
    ("6468", "English-I"), ("6469", "English-I"), ("6470", "English-I"), ("64670", "English-I"),
    ("6493", "Teaching of English"),
    # Pakistan Studies
    ("6488", "Pakistan Studies-I"), ("6489", "Pakistan Studies-II"),
    ("6490", "Pakistan Studies-III"), ("6491", "Pakistan Studies-IV"),
    ("8640", "Teaching of Pakistan Studies"),
    # Physics
    ("6441", "Physics-I"), ("6442", "Physics-II"), ("6443", "Physics-III"),
    ("6444", "Physics-IV"), ("6445", "Physics"),
    # Mathematics
    ("6446", "Mathematics-I"), ("6447", "Mathematics-II"), ("6448", "Mathematics-III"),
    ("6449", "Mathematics-IV"), ("6450", "Teaching of Mathematics"),
    # Biology
    ("6450", "Biology-I"), ("6451", "Biology-II"), ("6452", "Biology-III"),
    ("6453", "Biology-IV"), ("6454", "Teaching of Biology"),
    # Chemistry
    ("6456", "Chemistry-I"), ("6457", "Chemistry-II"), ("6458", "Chemistry-III"),
    ("6459", "Chemistry-IV"), ("6460", "Chemistry"),
]


def add_blocks_bed3(block):
    # ---------------- B.Ed (4 Years) Special Education 5078 ----------------
    block('5078', 1, [
        ("9382", "Functional English"),
        ("9401/5437", "Islamic Studies/Ethics"),
        ("9378", "Ideology and Constitution of Pakistan"),
        ("8277", "Quantitative Reasoning- I"),
        ("9384", "Application of Information and Communication Technologies"),
        ("6413", "Introduction to Inclusive Education"),
    ])
    block('5078', 2, [
        ("9381", "Expository Writing"),
        ("9410", "Introduction to Sociology: Culture and Society"),
        ("6416", "Urdu"),
        ("8278", "Quantitative Reasoning- II"),
        ("9389", "Basics of Environmental Sciences"),
        ("8610", "Human Development and Learning"),
    ])
    block('5078', 3, [
        ("5026", "Entrepreneurship"),
        ("9385", "Civic and Community Engagement"),
        ("6400", "General Methods of Teaching"),
        ("6402", "Educational Psychology and Guidance"),
        ("9374", "Pakistan Studies"),
    ])
    block('5078', 4, [
        ("8631", "Introduction to Special Education"),
        ("8650", "Assistive Technologies for Children with Special Needs"),
        ("8451", "Organization and Management of Special Schools"),
        ("8325", "Vocational and Career Development for Children with Special Needs"),
        ("8324", "Involving Community for Rehabilitation"),
        ("8327", "Supervised School Observation in Special Education"),
    ])
    block('5078', 5, [
        ("9487", "Fahm-e-Quran (Tajwid, Translation & Tafsir)"),
        ("8323", "Research in Special Education"),
    ])
    block('5078', 6, [
        ("9488", "Seerat e Tayyaba"),
        ("8321", "Instructional Material Development in Special Education"),
        ("8326", "Communication Skill Development and Special Needs"),
    ])
    for spec in SPED_SPECS:
        block('5078', 6, spec)
    block('5078', 7, [
        ("8322", "Curriculum Adaptations and Differentiated Instructions"),
        ("8271", "Home School and Community Relations"),
        ("8487", "Long Term Teaching Practice"),
    ])
    block('5078', 8, [
        ("8328", "Capsto Project"),
        ("8611", "Critical Thinking and Reflective Practices"),
    ])
    block('5078', None, SPED_CLUSTERS_5078)

    # ---------------- B.Ed (4 Years) Special Education (BA/BSc/AD Based) 5630 ----------------
    block('5630', None, [
        ("8631", "Introduction to Special Education"),
        ("8450", "Assistive Technologies for Children with Special Needs"),
        ("8451", "Organization and Management of Special Schools"),
        ("8325", "Vocational and Career Development for Children with Special Needs"),
        ("8324", "Involving Community for Rehabilitation"),
        ("8327", "Supervised School Observation in Special Education"),
    ])
    block('5630', 5, [
        ("9488", "Seerat e Tayyaba"),
        ("8321", "Instructional Material Development in Special Education"),
        ("8326", "Communication Skill Development and Special Needs"),
    ])
    for spec in SPED_SPECS:
        block('5630', 5, spec)
    block('5630', 6, [
        ("9487", "Fahm-e-Quran (Tajwid, Translation & Tafsir)"),
        ("8323", "Research in Special Education"),
    ])
    block('5630', 7, [
        ("8322", "Curriculum Adaptations and Differentiated Instructions"),
        ("8271", "Home School and Community Relations"),
        ("8487", "Long Term Teaching Practice"),
    ])
    block('5630', 8, [
        ("8328", "Capstone Project"),
        ("8611", "Critical Thinking and Reflective Practices"),
    ])
    block('5630', None, SPED_CLUSTERS_5630)

    # ---------------- B.Ed (4 Years) Distance and Non Formal Education (ADE Based) 5623 ----------------
    block('5623', 5, [
        ("6309", "Non-Formal Education"),
        ("6310", "Foundations of Adult Education"),
        ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
    ])
    block('5623', 6, [
        ("6461", "Educational Research & Statistics"),
        ("9488", "Seerat-e-Tayyaba"),
    ])
    block('5623', 7, [
        ("6303", "Introduction to Multigrade Teaching"),
        ("6413", "Introduction to Inclusive Education"),
        ("8611", "Critical Thinking and Reflective Practices"),
        ("6311", "Capstone project"),
    ])
    block('5623', 8, [
        ("6412", "School, Society and Teacher"),
        ("6462", "Test Development and Evaluation"),
        ("6305", "Blended learning"),
        ("6306", "Accelerated Learning"),
        ("6307", "Long Term Teaching Practice"),
    ])
    block('5623', None, SEC_CLUSTERS)

    # ---------------- B.Ed (4 Years) Distance and Non Formal Education 5079 ----------------
    block('5079', 1, [
        ("9382", "Functional English"),
        ("9401/5437", "Islamic Studies/Ethics"),
        ("9378", "Ideology and Constitution of Pakistan"),
        ("8277", "Quantitative Reasoning- I"),
        ("9384", "Application of Information and Communication Technologies"),
        ("6411", "Foundations of Education"),
    ])
    block('5079', 2, [
        ("9381", "Exposing Writing"),
        ("9410", "Introduction to Sociology: Culture and Society"),
        ("6416", "Urdu"),
        ("8278", "Quantitative Reasoning- II"),
        ("9389", "Basics of Environmental Sciences"),
        ("6402", "Educational Psychology & Guidance"),
    ])
    block('5079', 3, [
        ("5026", "Entrepreneurship"),
        ("9385", "Civics and Community Engagement"),
        ("6400", "General Methods of Teaching"),
        ("6403", "Classroom Management"),
        ("6996", "Supervised School Observation"),
        ("9374", "Pakistan Studies"),
    ])
    block('5079', 4, [
        ("6404", "General Science"),
        ("6407", "Classroom Assessment"),
        ("8612", "Professionalism in Teaching"),
        ("8655", "Curriculum & Instruction"),
        ("6997", "Teaching Practice"),
    ])
    block('5079', 5, [
        ("6309", "Non-Formal Education"),
        ("6310", "Foundations of Adult Education"),
        ("9487", "Fahm-e-Quran (Tajwid, Translation and Tafsir)"),
    ])
    block('5079', 6, [
        ("6461", "Educational Research & Statistics"),
        ("9488", "Seerat-e-Tayyaba"),
    ])
    block('5079', 7, [
        ("6303", "Introduction to Multigrade Teaching"),
        ("6413", "Introduction to Inclusive Education"),
        ("8611", "Critical Thinking and Reflective Practices"),
        ("6311", "Capstone project"),
    ])
    block('5079', 8, [
        ("6412", "School, Society and Teacher"),
        ("6462", "Test Development and Evaluation"),
        ("6305", "Blended learning"),
        ("6306", "Accelerated Learning"),
        ("6307", "Long Term Teaching Practice"),
    ])
    block('5079', None, SEC_CLUSTERS)
