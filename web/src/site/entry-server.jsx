import { renderToString } from 'react-dom/server';
import { Site } from './Site.jsx';

export const render = (data) => renderToString(<Site {...data} />);
