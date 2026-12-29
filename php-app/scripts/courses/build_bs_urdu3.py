# BS Arabic (Urdu-medium section), PDF pages 240-246.
# Bilingual printed titles are kept as "Arabic title / English title".

A_S1 = [
    ("9382", "Functional English"),
    ("9424", "Quantitative Reasoning-I"),
    ("9410", "Introduction to Sociology: Culture and Society"),
    ("9401/5437", "اسلاميات / اخلاقيات (غير مسلموں کیلئے)"),
    ("9384", "Application of Information and Communication Technologies"),
]
A_S2 = [
    ("9381", "Expository Writing"),
    ("9389", "Basics of Environmental Sciences"),
    ("9383", "Quantitative Reasoning-II"),
    ("9378", "Ideology & Constitution of Pakistan"),
    ("5026", "Entrepreneurship"),
    ("9385", "Civics and Community Engagement"),
]
A_S5 = [
    ("4916", "الشعر العربي الحديث (النصوص المختارة) / Modern Arabic Poetry (Selected Texts)"),
    ("4917", "النثر العربي الحديث (النصوص المختارة) / Modern Arabic Prose (Selected Texts)"),
    ("4929", "الصرف التطبيقي / Applied Morphology"),
    ("4920", "تاريخ الأدب العربي الحديث / History of Modern Arabic Literature"),
    ("1966", "علم التجويد"),
]
A_S6 = [
    ("4907", "المدخل إلى اللغة العربية / Introduction to Arabic Language"),
    ("4909", "البلاغة / Rhetoric"),
    ("4922", "طرق التدريس / Teaching Methods"),
    ("4925", "الأدب العربي في الأندلس / Arabic Literature in Spain"),
    ("1952", "قرآني عربي / Quranic Arabic"),
]
A_S7 = [
    ("4935", "فهم قرآن (تجويد، ترجمہ اور تفسیر)"),
    ("4918", "القواعد التطبيقية / Applied Grammar-II"),
    ("4924", "النقد الأدبي / Literary Criticism"),
    ("4938", "انٹرن شپ"),
    ("4939", "Capstone Project"),
]
A_S8 = [
    ("3900", "سیرت طیبہ"),
    ("4927", "منهج البحث / Research Methodology"),
    ("4908", "الإنشاء والترسل / Arabic Composition & Dictation"),
    ("4923", "الأدب المهجر / Immigrant Literature"),
    ("4926", "الأدب العربي في شبه القارة / Arabic literature in the Subcontinent"),
]


def add_blocks_3(block):
    # ---- 5041 BS Arabic, 4 years
    block('5041', 1, A_S1)
    block('5041', 2, A_S2)
    block('5041', 3, [
        ("4900", "العربية الوظيفية-1 / Functional Arabic-1"),
        ("4901", "القواعد الأساسية / Basic Arabic Grammar"),
        ("4905", "القواعد التطبيقية / Applied Grammar-I"),
        ("4910", "الأدب الديني (القرآن) / Religious Literature (Quran)"),
        ("4915", "تاريخ الأدب العربي القديم / History of Classical Arabic Literature"),
        ("9374", "مطالعة باكستان"),
    ])
    block('5041', 4, [
        ("4904", "مصادر اللغة والأدب / Sources of Language & Literature"),
        ("4906", "العربية الوظيفية-II / Functional Arabic-II"),
        ("4912", "الأدب الديني (الحديث) / Religious Literature (Hadith)"),
        ("4913", "الشعر العربي القديم (النصوص المختارة) / Classical Arabic Poetry (Selected Texts)"),
        ("4914", "النثر العربي القديم (النصوص المختارة) / Classical Arabic Prose (Selected Texts)"),
        ("1919", "عربي قواعد / Arabic Grammar"),
    ])
    block('5041', 5, A_S5)
    block('5041', 6, A_S6)
    block('5041', 7, A_S7)
    block('5041', 8, A_S8)

    # ---- 5567 BS Arabic, 2.5 years
    block('5567', 1, [
        ("4904", "مصادر اللغة والأدب / Sources of Language & Literature"),
        ("4906", "العربية الوظيفية-II / Functional Arabic-II"),
        ("4912", "الأدب الديني (الحديث) / Religious Literature (Hadith)"),
        ("4913", "الشعر العربي القديم (النصوص المختارة) / Classical Arabic Poetry (Selected Texts)"),
        ("4914", "النثر العربي القديم (النصوص المختارة) / Classical Arabic Prose (Selected Texts)"),
        ("1919", "عربي قواعد / Arabic Grammar"),
    ])
    block('5567', 2, A_S5)
    block('5567', 3, A_S6)
    block('5567', 4, A_S7)
    block('5567', 5, A_S8)

    # ---- 5574 BS Arabic, 2 years
    block('5574', 1, A_S5)
    block('5574', 2, A_S6)
    block('5574', 3, A_S7)
    block('5574', 4, A_S8)
