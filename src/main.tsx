import { createRoot } from 'react-dom/client';
import { App } from './App';
import { createScene } from './tree';

const scene = createScene(document.getElementById('stage')!);
createRoot(document.getElementById('root')!).render(<App scene={scene} />);
