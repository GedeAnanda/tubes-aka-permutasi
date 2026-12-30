import { createRoot } from 'react-dom/client'
import '@fontsource-variable/mona-sans/wdth.css'
import '@fontsource-variable/sofia-sans-extra-condensed/wght.css' // nomor punggung dan papan iklan di stadion
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-700.css'
import 'lenis/dist/lenis.css'
import './gaya.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<App />)
