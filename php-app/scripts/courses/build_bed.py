#!/usr/bin/env python3
"""Build B.Ed-level course rows from the official AIOU Autumn 2026 B.Ed prospectus.

Source: https://online.aiou.edu.pk/live_site/admission/Prospectus/Autumn_2026/BED%20All%20(16072026).pdf
Part 1: B.Ed 1.5 years (5008, 5082), B.Ed 2.5 years ETE (5616),
B.Ed 4 years ETE (5074, 5619).
"""
import json

SRC = ("https://online.aiou.edu.pk/live_site/admission/Prospectus/Autumn_2026/"
       "BED%20All%20(16072026).pdf")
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


# ETE clusters as printed in the 2.5/4-year ETE schemes (semester 2, 3 and 4)
ETE_S2 = [
    ("6468", "English-I"), ("6469", "English-II"),
    ("6473", "Islamic Studies-I"), ("6474", "Islamic Studies-II"),
    ("6478", "Urdu-I"), ("6479", "Urdu-II"),
    ("6488", "Pakistan Studies-I"), ("6489", "Pakistan Studies-II"),
    ("6483", "Home Economics-I"), ("6484", "Home Economics-II"),
]
ETE_S3 = [
    ("6470", "English-III"), ("6471", "English-IV"),
    ("6475", "Islamic Studies-III"), ("6476", "Islamic Studies-IV"),
    ("6480", "Urdu-III"), ("6481", "Urdu-IV"),
    ("6490", "Pakistan Studies-III"), ("6491", "Pakistan Studies-IV"),
    ("6485", "Home Economics-III"), ("6486", "Home Economics-IV"),
]
ETE_S4 = [
    ("6493", "Teaching of English"), ("6497", "Teaching of Islamic Studies"),
    ("6494", "Teaching of Urdu"), ("6496", "Teaching of Home Economics"),
    ("6495", "Teaching of Pakistan Studies"),
]

# ---------------- B.Ed (1.5 Years) 5008 ----------------
block('5008', 1, [
    ("8601", "General Methods of Teaching (Professional)"),
    ("8602", "Educational Assessment and Evaluation (Professional)"),
    ("8603", "Curriculum Development (Foundation)"),
    ("8604", "Research Methods in Education (Professional)"),
    ("8605", "Educational Leadership and Management (Professional)"),
    ("8606", "Citizenship Education and Community Engagement"),
])
block('5008', 2, [
    ("6996", "Supervised School Observation"),
    ("8611", "Critical Thinking and Reflective Practices (Professional)"),
])
block('5008', 3, [
    ("6997", "Teaching Practice"),
    ("8609", "Philosophy of Education (Foundation)"),
    ("8610", "Human Development and Learning (Foundation)"),
    ("8612", "Professionalism in Teaching (Professional)"),
    ("8613", "Research Project (Content Embedded) (Professional)"),
    ("8614", "Educational Statistics (Professional)"),
])
# Areas of Specialization Courses (4 courses from one area; semester not printed per row)
block('5008', None, [
    # Area 1: Leadership and Management
    ("8615", "Management Strategies in Educational Institutions"),
    ("8616", "School Administration and Supervision"),
    ("8617", "Plan Implementation and Educational Management"),
    ("8618", "School Leadership"),
    # Area 2: Educational Technology and Evaluation
    ("8619", "Educational Technology"),
    ("8620", "Computers in Education"),
    ("8621", "Broadcast Media"),
    ("8622", "Non Broadcast Media"),
    # Area 3: Teacher Education
    ("8623", "Elementary Education"),
    ("8624", "Secondary Education"),
    ("8625", "Higher Education"),
    ("8626", "Teacher Education in Pakistan"),
    # Area 4: Science Education
    ("8627", "Foundation of Science Education"),
    ("8628", "Assessment in Science Education"),
    ("8629", "Laboratory Organization, Management and Safety Methods"),
    ("8638", "General Science in Schools"),
    # Area 6: Reading
    ("8634", "Foundations of Reading"),
    ("8635", "Teaching Reading"),
    ("8636", "Reading Difficulties"),
    ("8637", "Reading Assessment"),
])

# ---------------- B.Ed (1.5 Years) Special Education 5082 ----------------
block('5082', 1, [
    ("8609", "Philosophy of Education"),
    ("8601", "General methods of Teaching"),
    ("8602", "Educational Assessment and Evaluation"),
    ("8603", "Curriculum Development"),
    ("8606", "Citizenship Education and Community Engagement"),
    ("8610", "Human Development and Learning"),
])
block('5082', 2, [
    ("8631", "Introduction to Special Education"),
    ("8327", "Supervised School Observations in Special Education"),
    ("8451", "Organization and Management of Special Schools"),
    ("6413", "Introduction to Inclusive Education"),
    ("8604", "Research Methods in Education"),
    ("8650", "Assistive Technologies for Special Needs"),
])
block('5082', 3, [
    ("8452", "Research Project: Special Education"),
    ("8699", "Supervised Teaching Practice in Special Education"),
])
for spec in [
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
]:
    block('5082', 3, spec)

# ---------------- B.Ed (2.5 Years) Elementary Teacher Education 5616 ----------------
block('5616', 1, [
    ("6400", "General Methods of Teaching"),
    ("6402", "Educational Psychology and Guidance"),
    ("6403", "Classroom Management"),
    ("6407", "Classroom Assessment"),
    ("6411", "Foundations of Education"),
    ("8655", "Curriculum and Instruction"),
])
block('5616', 2, [
    ("5019", "Elementary School Management"),
    ("8336", "Elementary Teacher Education"),
    ("9487", "Fahm -e- Quran (Tajwid, Translation and Tafsir)"),
] + ETE_S2)
block('5616', 3, [
    ("6461", "Educational Research and Statistics"),
    ("6996", "Supervised School Observation"),
    ("9488", "Seerat -e- Tayyaba"),
] + ETE_S3)
block('5616', 4, [
    ("8611", "Critical Thinking and Reflective Practices"),
    ("8337", "Guidance and Counselling in Elementary Schools"),
    ("6466", "Comparative Education"),
    ("8338", "Capstone Project"),
] + ETE_S4)
block('5616', 5, [
    ("6413", "Introduction to Inclusive Education"),
    ("8635", "Teaching Reading"),
    ("5021", "Perspective of Elementary Education"),
    ("6462", "Test Development and Evaluation"),
    ("6998", "Long term Internship"),
])

# ---------------- B.Ed (4 Years) Elementary Teacher Education 5074 ----------------
block('5074', 1, [
    ("9382", "Functional English"),
    ("9401/5437", "Islamic Studies/Ethics"),
    ("9378", "Ideology and Constitution of Pakistan"),
    ("8277", "Quantitative Reasoning- I"),
    ("9384", "Application of Information and Communication Technologies"),
    ("6411", "Foundations of Education"),
])
block('5074', 2, [
    ("9381", "Expository Writing"),
    ("9410", "Introduction to Sociology: Culture and Society"),
    ("6416", "Urdu"),
    ("8278", "Quantitative Reasoning- II"),
    ("9389", "Basics of Environmental Sciences"),
    ("6402", "Educational Psychology & Guidance"),
])
block('5074', 3, [
    ("5026", "Entrepreneurship"),
    ("9385", "Civics and Community Engagement"),
    ("6400", "General Methods of Teaching"),
    ("6403", "Classroom Management"),
    ("6996", "Supervised School Observation"),
    ("9374", "Pakistan Studies"),
])
block('5074', 4, [
    ("6404", "General Science"),
    ("6407", "Classroom Assessment"),
    ("8612", "Professionalism in Teaching"),
    ("8655", "Curriculum & Instruction"),
    ("6997", "Teaching Practice"),
])
block('5074', 5, [
    ("5019", "Elementary School Management"),
    ("8336", "Elementary Teacher Education"),
    ("9487", "Fahm-e- Quran (Tajwid, Translation & Tafsir)"),
] + ETE_S2)
block('5074', 6, [
    ("6461", "Educational Research and Statistics"),
    ("9488", "Seerat-e-Tayyaba"),
] + ETE_S3)
block('5074', 7, [
    ("8611", "Critical Thinking and Reflective Practices"),
    ("8337", "Guidance and Counselling in Elementary Schools"),
    ("6466", "Comparative Education"),
    ("8338", "Capstone Project"),
] + ETE_S4)
block('5074', 8, [
    ("6413", "Introduction to Inclusive Education"),
    ("8635", "Teaching Reading"),
    ("5021", "Perspective of Elementary Education"),
    ("6462", "Test Development and Evaluation"),
    ("6998", "Long Term Internship"),
])

# ---------------- B.Ed (4 Years) Elementary Teacher Education (ADE Based) 5619 ----------------
block('5619', 5, [
    ("5019", "Elementary School Management"),
    ("8336", "Elementary Teacher Education"),
    ("9487", "Fahm-e- Quran (Tajwid, Translation & Tafsir)"),
] + ETE_S2)
block('5619', 6, [
    ("6461", "Educational Research and Statistics"),
    ("9488", "Seerat-e-Tayyaba"),
] + ETE_S3)
block('5619', 7, [
    ("8611", "Critical Thinking and Reflective Practices"),
    ("8337", "Guidance and Counselling in Elementary Schools"),
    ("6466", "Comparative Education"),
    ("8338", "Capstone Project"),
] + ETE_S4)
block('5619', 8, [
    ("6413", "Introduction to Inclusive Education"),
    ("8635", "Teaching Reading"),
    ("5021", "Perspective of Elementary Education"),
    ("6462", "Test Development and Evaluation"),
    ("6998", "Long Term Internship"),
])

from build_bed2 import add_blocks_bed2
from build_bed3 import add_blocks_bed3
add_blocks_bed2(block)
add_blocks_bed3(block)

out = '/tmp/php-site-wt/php-app/src/courses/bed.json'
with open(out, 'w', encoding='utf-8') as f:
    json.dump(rows, f, ensure_ascii=False, indent=2)
print('rows', len(rows))
missing = sorted(set(r['course_code'] for r in rows if not r['book_url']))
print('no book', len(missing), missing)
