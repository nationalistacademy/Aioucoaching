const sidebar = document.getElementById('sidebar'),
    toast = document.getElementById('toast');
let timer;

function notify(s) {
    toast.textContent = s;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('show'), 1500)
}
document.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    notify(b.dataset.name + ' selected')
}));
document.querySelectorAll('[data-message]').forEach(b => b.addEventListener('click', () => notify(b.dataset.message)));
document.querySelectorAll('.submenu a').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    notify(a.textContent + ' opened')
}));
document.getElementById('add').addEventListener('click', () => {
    const n = prompt('Project name?');
    if (!n || !n.trim()) return;
    const row = document.createElement('div');
    row.className = 'project';
    row.innerHTML = '<i class="project-dot green"></i><span class="project-name"></span><b class="count">0</b>';
    row.querySelector('.project-name').textContent = n.trim();
    document.querySelector('.projects').append(row);
    notify('Project added')
});
document.getElementById('upgrade').addEventListener('click', () => notify('Upgrade selected'));
document.getElementById('search').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('.nav-item').forEach(b => b.style.display = b.dataset.name.toLowerCase().includes(q) ? 'flex' : 'none')
});
document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        sidebar.classList.add('keyboard-open');
        document.getElementById('search').focus()
    }
});
      
