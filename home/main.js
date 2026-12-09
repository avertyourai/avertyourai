import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/700.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './home.css';
import eagleSvg from '../src/eagle.js';
import { startRain } from '../src/rain.js';

document.querySelector('#eagle').innerHTML = eagleSvg;

startRain(document.querySelector('#rain'));
