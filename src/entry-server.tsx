import {renderToString} from 'react-dom/server'
import {App} from './App'
export {routes,notFound} from './routes'
export {pageTags} from './metadata'
export {profile,projects,experiments} from './content'

export function render(url:string){
  return renderToString(<App url={url}/>)
}
