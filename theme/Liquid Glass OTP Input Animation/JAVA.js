const otp = document.querySelector('#otp'),
    input = document.querySelector('#code'),
    slots = [...document.querySelectorAll('.slot')],
    hint = document.querySelector('#hint'),
    canvas = document.querySelector('#liquid'),
    ctx = canvas.getContext('2d');
let value = '',
    points = [],
    ripples = [],
    success = false;

function resize() {
    let r = otp.getBoundingClientRect(),
        d = devicePixelRatio || 1;
    canvas.width = r.width * d;
    canvas.height = r.height * d;
    canvas.style.width = r.width + 'px';
    canvas.style.height = r.height + 'px';
    ctx.setTransform(d, 0, 0, d, 0, 0);
    points = slots.map(s => {
        let b = s.getBoundingClientRect(),
            o = otp.getBoundingClientRect();
        return {
            x: b.left + b.width / 2 - o.left,
            y: b.top + b.height / 2 - o.top
        }
    })
}

function render() {
    resize();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let d = devicePixelRatio || 1;
    ctx.save();
    ctx.scale(1 / d, 1 / d);
    let pts = points.slice(0, value.length);
    if (pts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
            let p = pts[i],
                q = pts[i - 1];
            ctx.quadraticCurveTo((q.x + p.x) / 2, (q.y + p.y) / 2, p.x, p.y)
        }
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(220,193,139,.65)';
        ctx.shadowColor = '#d4b574';
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#fff8df';
        ctx.stroke()
    }
    for (let p of pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#e8d4a7';
        ctx.shadowColor = '#e4c27a';
        ctx.shadowBlur = 16;
        ctx.fill();
        ctx.shadowBlur = 0
    }
    ripples = ripples.filter(a => a.t < 1);
    ripples.forEach(a => {
        a.t += .025;
        let p = points[Math.min(a.i, points.length - 1)];
        if (!p) return;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5 + a.t * 24, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(220,193,139,${(1 - a.t) * .5})`;
        ctx.lineWidth = 1.5;
        ctx.stroke()
    });
    ctx.restore();
    requestAnimationFrame(render)
}

function update() {
    value = input.value.replace(/\D/g, '').slice(0, 6);
    input.value = value;
    slots.forEach((s, i) => {
        s.classList.toggle('filled', !!value[i]);
        s.classList.toggle('active', i === value.length && value.length < 6);
        s.querySelector('span').textContent = value[i] || ''
    });
    if (value.length) {
        ripples.push({
            i: value.length - 1,
            t: 0
        })
    }
    hint.className = 'hint';
    hint.textContent = value.length ? 'Keep going — the liquid follows each digit.' : 'Enter your 6-digit verification code';
    if (value.length === 6) {
        if (value === '123456') {
            success = true;
            hint.className = 'hint success';
            hint.textContent = '✓ Verified — liquid glass sealed';
            slots.forEach(s => s.style.borderColor = '#d8c08b');
        } else {
            hint.className = 'hint error';
            hint.textContent = 'Incorrect code — try again';
            otp.classList.add('shake');
            setTimeout(() => otp.classList.remove('shake'), 420);
            setTimeout(clear, 850)
        }
    }
}

function clear() {
    input.value = '';
    value = '';
    success = false;
    slots.forEach(s => s.style.borderColor = '');
    update();
    input.focus()
}
input.addEventListener('input', update);
document.querySelector('#clear').addEventListener('click', clear);
document.querySelector('#demo').addEventListener('click', () => {
    input.value = '123456';
    update()
});
otp.addEventListener('click', () => input.focus());
window.addEventListener('resize', resize);
resize();
render();
      
