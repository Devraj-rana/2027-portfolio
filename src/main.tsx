import {createRoot,hydrateRoot} from 'react-dom/client'
import 'lenis/dist/lenis.css'
import './styles/base.css'
import './styles/hero.css'
import {App} from './App'
import {currentPath} from './runtime'
import './styles/theme.css'
import './styles/scenes.css'
import './styles/navigation.css'

const el=document.getElementById('root')!
const app=<App url={currentPath()}/>
if(el.children.length)hydrateRoot(el,app)
else createRoot(el).render(app)
