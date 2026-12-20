import { createRoot } from 'react-dom/client';
import { Brand } from './components/Brand';
import './theme/tokens.css';
import './style.css';

function App() {
  return <main><section className="welcome"><header><Brand /></header><div className="welcome-content"><h1>بيتنا</h1><p>كل أمور بيتك في مكان واحد</p><small>v0.1.0 · Initial version</small></div></section></main>;
}

createRoot(document.getElementById('root')!).render(<App />);
