import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App'
import { loadPublicContent, publicContentSnapshot } from './lib/public-content'
import { publicRoutes, resolvePageSeo } from './seo'

export async function preparePrerender(){await loadPublicContent()}
export function getPublicRoutes(){return publicRoutes()}
export function renderPage(path:string){return {appHtml:renderToString(<StaticRouter location={path}><App/></StaticRouter>),seo:resolvePageSeo(path),snapshot:publicContentSnapshot()}}
