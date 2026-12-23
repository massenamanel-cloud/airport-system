import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './link.css';
import { Link } from './Link';

createRoot(document.getElementById('root')!).render(<Link />);
