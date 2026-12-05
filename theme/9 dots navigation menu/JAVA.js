		lucide.createIcons();

        const btn = document.getElementById('btn');
        const menu = document.getElementById('menu');
        const themeBtn = document.getElementById('themeBtn');
        const body = document.body;
        const themeIcon = document.getElementById('themeIcon');

        // Toggle Menu
        btn.addEventListener('click', () => {
            btn.classList.toggle('active');
            menu.classList.toggle('show');
        });

        // Toggle Dark Mode
        themeBtn.addEventListener('click', () => {
            const currentTheme = body.getAttribute('data-theme');
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            body.setAttribute('data-theme', newTheme);
            
            // Update Icon
            themeIcon.setAttribute('data-lucide', newTheme === 'light' ? 'moon' : 'sun');
            lucide.createIcons();
        });
      
