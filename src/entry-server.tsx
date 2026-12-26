import {renderToString} from 'react-dom/server'
import {App} from './App'
export {routes,notFound} from './routes'
export {profile} from './content'

export function render(url:string){
  return renderToString(<App url={url}/>)
}
