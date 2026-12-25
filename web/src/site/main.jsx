import '@fontsource-variable/geist/index.css';
import './tailwind.css';
import { hydrateRoot } from 'react-dom/client';
import { Site } from './Site.jsx';

hydrateRoot(document.getElementById('root'), <Site {...JSON.parse(document.getElementById('data').textContent)} />);
