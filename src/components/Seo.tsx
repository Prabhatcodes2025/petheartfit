import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { GA_MEASUREMENT_ID } from '../config'
import { resolvePageSeo } from '../seo'

let lastTrackedPath = ''

function upsertMeta(doc: Document, selector: string, key: 'name' | 'property', keyValue: string, content: string) {
  const matches = [...doc.head.querySelectorAll(selector)] as HTMLMetaElement[]
  let element = matches.shift() || null
  matches.forEach(duplicate => duplicate.remove())
  if (!element) {
    element = doc.createElement('meta')
    element.setAttribute(key, keyValue)
    doc.head.appendChild(element)
  }
  element.content = content
}

export function applyPageSeo(doc: Document, pathname: string) {
  const seo = resolvePageSeo(pathname)
  doc.title = seo.title
  upsertMeta(doc, 'meta[name="description"]', 'name', 'description', seo.description)
  upsertMeta(doc, 'meta[name="robots"]', 'name', 'robots', seo.robots)
  upsertMeta(doc, 'meta[property="og:type"]', 'property', 'og:type', seo.ogType)
  upsertMeta(doc, 'meta[property="og:site_name"]', 'property', 'og:site_name', 'Pawrexio')
  upsertMeta(doc, 'meta[property="og:title"]', 'property', 'og:title', seo.ogTitle)
  upsertMeta(doc, 'meta[property="og:description"]', 'property', 'og:description', seo.ogDescription)
  upsertMeta(doc, 'meta[property="og:image"]', 'property', 'og:image', seo.image)
  upsertMeta(doc, 'meta[property="og:image:alt"]', 'property', 'og:image:alt', seo.imageAlt)
  upsertMeta(doc, 'meta[property="og:url"]', 'property', 'og:url', seo.canonical)
  upsertMeta(doc, 'meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image')
  upsertMeta(doc, 'meta[name="twitter:title"]', 'name', 'twitter:title', seo.title)
  upsertMeta(doc, 'meta[name="twitter:description"]', 'name', 'twitter:description', seo.description)
  upsertMeta(doc, 'meta[name="twitter:image"]', 'name', 'twitter:image', seo.image)
  const matches = [...doc.head.querySelectorAll('link[rel="canonical"]')] as HTMLLinkElement[]
  let canonical = matches.shift() || null
  matches.forEach(duplicate => duplicate.remove())
  if (!canonical) {
    canonical = doc.createElement('link')
    canonical.rel = 'canonical'
    doc.head.appendChild(canonical)
  }
  canonical.href = seo.canonical
  let script = doc.head.querySelector('#pawrexio-schema') as HTMLScriptElement | null
  if (!script) {
    script = doc.createElement('script')
    script.id = 'pawrexio-schema'
    script.type = 'application/ld+json'
    doc.head.appendChild(script)
  }
  script.text = JSON.stringify(seo.schemas)
  return seo.title
}

export function Seo() {
  const { pathname } = useLocation()
  useEffect(() => {
    const title = applyPageSeo(document, pathname)
    if (lastTrackedPath !== pathname) {
      window.gtag?.('config', GA_MEASUREMENT_ID, { page_path: pathname, page_title: title })
      lastTrackedPath = pathname
    }
  }, [pathname])
  return null
}
