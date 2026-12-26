import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Tools from './pages/Tools.jsx';
import About from './pages/About.jsx';

const ROUTES = { home: Home, tools: Tools, about: About };

function currentRoute() {
  const key = window.location.hash.replace('#/', '').replace('#', '');
  return ROUTES[key] ? key : 'home';
}

export default function App() {
  const [route, setRoute] = useState(currentRoute);

  useEffect(() => {
    const onHash = () => {
      setRoute(currentRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const Page = ROUTES[route];
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header route={route} />
      <main id="main" tabIndex={-1}>
        <Page />
      </main>
      <Footer />
    </>
  );
}
