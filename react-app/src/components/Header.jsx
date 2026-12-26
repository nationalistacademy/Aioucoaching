const LINKS = [
  ['home', 'Home'],
  ['tools', 'Study Tools'],
  ['about', 'About']
];

export default function Header({ route }) {
  return (
    <header className="site-header">
      <div className="container bar">
        <a className="brand" href="#/home">AIOU <span>Coaching</span></a>
        <nav aria-label="Primary">
          <ul className="nav">
            {LINKS.map(([key, label]) => (
              <li key={key}>
                <a href={`#/${key}`} aria-current={route === key ? 'page' : undefined}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
