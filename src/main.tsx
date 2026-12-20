import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  return <main><span>YuMes · v0.1.0</span><h1>بيتنا</h1><p>كل أمور بيتك في مكان واحد</p><small>Initial version</small></main>;
}

createRoot(document.getElementById('root')!).render(<App />);
