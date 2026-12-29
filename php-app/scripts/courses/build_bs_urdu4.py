# BS Urdu (5056, 5602, 5594), PDF pages 247-256.
# Printed titles combine the Urdu title and the English gloss as printed.

U_S1 = [
    ("9424", "Quantative Reasoning"),
    ("9389", "Basic of Environmental Sciences"),
    ("9015", "اردو اصطلاحات (Literary Terms)"),
    ("9382", "Functional English"),
    ("9002", "اردو زبان: تشکیل و ارتقا (Urdu language: Formation & Evolutions)"),
]
U_S2 = [
    ("5026", "Entrepreneurship"),
    ("9384", "Application of information Communication and Technology"),
    ("9036", "نثری اصناف: تعارف و تفہیم (Prosaic Genres: Introduction and Comprehension)"),
    ("9401/5437", "اسلامیات/اخلاقیات (Islamic Studies and Ethics)"),
    ("9381", "Expository Writing"),
    ("9383", "Quantitive Reasonoing-II"),
]
U_S3 = [
    ("9105", "Islamic History (570-661 AD) Prophet Muhammad (SAW) & Pious Caliphate"),
    ("8411", "Introduction to Psychology"),
    ("9037", "شعری اصناف: تعارف و تفہیم (Poetical Genres: Introduction and Comprehension)"),
    ("9378", "Ideology & Constitution of Pakistan"),
    ("9385", "Civics and Community Engagement"),
    ("9374", "Pakistan Studies"),
]
U_S4 = [
    ("9008", "تحریر و انشا (عملی تربیت) Writing and Composition (Practical Training)"),
    ("9010", "اردو زبان: قواعد و املا (Urdu Language: Grammar and Orthography)"),
    ("9013", "تاریخ ادب اردو اور ادبی تحریکیں (History of Urdu Literature and Literary Movements)"),
    ("9014", "بیان و بدیع و عروض (Rhetoric & Prosody)"),
    ("9024", "لغت نویسی کا فن اور اردو میں لغت نویسی کی روایت (Art of Lexicography and Tradition of Lexicography in Urdu)"),
    ("9011", "اردو داستان اور ناول: فکری و فنی مباحث (Urdu Dastan and Novel: Thematic and Formalistic Debates)"),
]
U_S5 = [
    ("9163", "Pakistan Perspectives of Gender Studies"),
    ("9012", "اردو غزل کا فکری و فنی مطالعہ (Urdu Ghazal: Thematic and Formalistic Debates)"),
    ("9006", "پاکستانی زبانوں کا ادب (Literature of Pakistani Language)"),
    ("9017", "اردو ناول کا ارتقا: بیسویں صدی تا حال (Revolution of Urdu Novel: 20th Century to Present)"),
    ("9403", "پاکستانی ادب-I (Pakistani Literature-I)"),
    ("9487", "فہم القرآن (تجوید، ترجمہ اور تفسیر)"),
]
U_S6 = [
    ("9410", "Introduction to Sociology: Culture and Society"),
    ("9021", "اصول تحقیق و تدوین (Principal of Research and Editing)"),
    ("9016", "اردو افسانہ اور ڈرامہ (Urdu Short Story and Drama)"),
    ("9488", "سیرت طیبہ"),
    ("9019", "اردو نثر کے اسالیب (Styles in Urdu Prose)"),
    ("9028", "اردو تنقید (Urdu Criticism)"),
    ("9022", "میر کا خصوصی مطالعہ (Specific Study of Meer)"),
]
U_S7 = [
    ("9357", "Archaeology of Pakistan Internship"),
    ("9034", "Internship"),
    ("9035", "Capstone Project"),
    ("9018", "اردو نظم: فکری و فنی مطالعہ (Urdu Poem: Thematic and Formalistic Study)"),
    ("9023", "عالمی کلاسیک (World Classic)"),
]
U_S8 = [
    ("6594", "پشتو تہذیب، ثقافت اور زبان و ادب (Pashto Civilization, Culture & Language and Literature)"),
    ("6595", "سندھی تہذیب، ثقافت اور زبان و ادب (Sindhi Civilization, Culture & Language and Literature)"),
    ("6596", "بلوچی تہذیب، ثقافت اور زبان و ادب (Balochi Civilization, Culture & Language and Literature)"),
    ("6597", "پنجابی تہذیب، ثقافت اور زبان و ادب (Punjabi Civilization, Culture & Language and Literature)"),
    ("9004", "فارسی زبان و ادب (Persian Language and Literature)"),
    ("9020", "لسانیات (Linguistics)"),
    ("9025", "غالب کی فکری و فنی جہات (Creative and Philosophical Dimensions of Ghalib)"),
    ("9027", "اقبال کا خصوصی مطالعہ (Specific Study of Allama Iqbal)"),
    ("9029", "ادب اور صحافت (Literature and Journalism)"),
]


def add_blocks_4(block):
    # ---- 5056 BS Urdu, 4 years
    for sem, rows in enumerate([U_S1, U_S2, U_S3, U_S4, U_S5, U_S6, U_S7, U_S8], start=1):
        block('5056', sem, rows)

    # ---- 5602 BS Urdu (2 years): printed semesters 1-4
    for sem, rows in enumerate([U_S5, U_S6, U_S7, U_S8], start=1):
        block('5602', sem, rows)

    # ---- 5594 BS Urdu (2.5 years): printed semesters are 4-8 of the scheme
    for sem, rows in enumerate([U_S4, U_S5, U_S6, U_S7, U_S8], start=4):
        block('5594', sem, rows)
