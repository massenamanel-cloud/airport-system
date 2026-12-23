import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './console.css';
import { Console } from './Aoc';

// the full operations suite (kept for reference; the pitch shows the simple console)
createRoot(document.getElementById('root')!).render(<Console />);
