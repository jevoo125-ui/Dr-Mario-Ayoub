import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
(window as Window & { __APP_MOUNTED__?: boolean }).__APP_MOUNTED__ = true;
