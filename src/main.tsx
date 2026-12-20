import React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { BrowserRouter, useLocation } from 'react-router-dom'
import App from './App'
import './styles.css'
import './rebrand.css'
import './completion.css'
import { applyPublicContentSnapshot, loadPublicContent, type PublicContentSnapshot } from './lib/public-content'

declare global{interface Window{__PAWREXIO_DATA__?:PublicContentSnapshot}}
if(window.__PAWREXIO_DATA__)applyPublicContentSnapshot(window.__PAWREXIO_DATA__)

function ReadyApp(){
  const {pathname}=useLocation()
  const admin=pathname==='/admin'||pathname.startsWith('/admin/')
  const [version,setVersion]=React.useState(0)
  React.useEffect(()=>{
    if(admin)return
    let active=true
    void loadPublicContent().then(()=>{if(active)setVersion(value=>value+1)})
    return()=>{active=false}
  },[admin])
  return <App key={version}/>
}
hydrateRoot(document.getElementById('root')!,
  <React.StrictMode><BrowserRouter><ReadyApp /></BrowserRouter></React.StrictMode>
)
