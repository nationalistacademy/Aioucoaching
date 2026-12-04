const items = document.querySelectorAll('.bubble-item');
  const dots = document.querySelectorAll('.page-dot');

  items.forEach((item, i) => {
    item.addEventListener('click', () => {
      items.forEach(el => el.classList.remove('active'));
      dots.forEach(el => el.classList.remove('lit'));

      item.classList.add('active');
      dots[i].classList.add('lit');

      const bubble = item.querySelector('.bubble');
      const ripple = document.createElement('div');
      ripple.className = 'ripple';
      bubble.appendChild(ripple);
      setTimeout(() => ripple.remove(), 1000);
    });
  });
      
