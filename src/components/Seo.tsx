import { locationSlugFromPath, metadataForPath, normalizePublicPath } from '../lib/public-content'
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { faqs, locations, posts, programs, services, siteSettings } from '../data'
import { GA_MEASUREMENT_ID, SITE_URL } from '../config'

const base = SITE_URL
let lastTrackedPath = ''
const pages: Record<string, [string, string]> = {
  '/': ['Pawrexio | Professional Pet Training & Pet Care', 'Positive dog training, puppy training, cat training, grooming and dog walking for happier pets and stronger family bonds.'],
  '/about': ['About Pawrexio | Positive Pet Training & Care', 'Learn about Pawrexio’s personalised approach to pet training, behaviour guidance and everyday care.'],
  '/services': ['Pet Training & Care Services | Pawrexio', 'Explore dog training, cat training, grooming, dog walking and behaviour support from Pawrexio.'],
  '/packages': ['Pet Training Packages | Pawrexio', 'Compare puppy, basic, intermediate, smart, advanced and master pet training packages.'],
  '/locations': ['Pet Training Locations in India | Pawrexio', 'Find active Pawrexio training, behaviour, grooming and dog-walking service areas.'],
  '/gallery': ['Pet Training Gallery | Pawrexio', 'See Pawrexio pet training, puppy, cat and care sessions.'],
  '/testimonials': ['Pet Parent Feedback | Pawrexio', 'Read pet-parent feedback about Pawrexio training and care.'],
  '/feedback': ['Pet Parent Feedback | Pawrexio', 'Read pet-parent feedback about Pawrexio training and care.'],
  '/blog': ['Pet Training Blog & Guides | Pawrexio', 'Practical guidance for puppy training, dog behaviour, leash walking, grooming and cat care.'],
  '/contact': ['Contact Pawrexio | Pet Training Enquiry', 'Tell Pawrexio about your pet, location and training or care needs.'],
  '/book': ['Book a Free Pet Training Consultation | Pawrexio', 'Request a free Pawrexio consultation for dog training, cat training, grooming or dog walking.'],
  '/faq': ['Pet Training FAQs | Pawrexio', 'Answers about puppy and dog training, cat training, grooming, dog walking, home visits and Pawrexio support.'],
  '/privacy': ['Privacy Policy | Pawrexio', 'Learn how Pawrexio collects, uses and protects enquiry and service information.'],
  '/terms': ['Terms & Conditions | Pawrexio', 'Read the terms that apply to Pawrexio enquiries, appointments and pet training or care services.']
}

function upsertMeta(doc:Document, selector:string, key:'name'|'property', keyValue:string, content:string){
  const matches=[...doc.head.querySelectorAll(selector)] as HTMLMetaElement[]
  let element=matches.shift()||null
  matches.forEach(duplicate=>duplicate.remove())
  if(!element){element=doc.createElement('meta');element.setAttribute(key,keyValue);doc.head.appendChild(element)}
  element.content=content
}

export function applyPageSeo(doc:Document, pathname:string){
    const path=normalizePublicPath(pathname)
    let meta=pages[path]
    let schema:Record<string,unknown>={'@context':'https://schema.org','@type':'LocalBusiness',name:'Pawrexio',url:base,telephone:siteSettings.phone,email:siteSettings.email,address:siteSettings.address,image:`${base}/assets/real/companions.webp`}
    const slug=path.split('/').pop()
    if(path.startsWith('/services/')){const item=services.find(x=>x.slug===slug);if(item){meta=[`${item.title} | Pawrexio`,item.description];schema={'@context':'https://schema.org','@type':'Service',name:item.title,description:item.description,provider:{'@type':'Organization',name:'Pawrexio'}}}}
    else if(path.startsWith('/packages/')){const item=programs.find(x=>x.slug===slug);if(item){meta=[`${item.title} Package | Pawrexio`,item.summary];schema={'@context':'https://schema.org','@type':'Service',name:item.title,description:item.summary,provider:{'@type':'Organization',name:'Pawrexio'}}}}
    else if(locationSlugFromPath(path)){const locationSlug=locationSlugFromPath(path);const item=locations.find(x=>x.slug===locationSlug);if(item){meta=[`Pet Training in ${item.city} | Pawrexio`,item.intro];schema={'@context':'https://schema.org','@type':['LocalBusiness','ProfessionalService'],name:`Pawrexio Pet Training in ${item.city}`,description:item.intro,url:`${base}${path}`,telephone:siteSettings.phone,email:siteSettings.email,areaServed:item.city,provider:{'@type':'Organization',name:'Pawrexio'}}}}
    else if(path.startsWith('/blog/')){const item=posts.find(x=>x.slug===slug);if(item){meta=[`${item.title} | Pawrexio`,item.excerpt];schema={'@context':'https://schema.org','@type':'Article',headline:item.title,description:item.excerpt,image:`${base}${item.image}`,author:{'@type':'Organization',name:'Pawrexio'}}}}
    else if(path==='/faq')schema={'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}
    if(!meta)meta=['Pawrexio | Love, Care, Companionship','Professional pet training and care from Pawrexio.']
    const custom=metadataForPath(path);if(custom)meta=[custom.meta_title||meta[0],custom.meta_description||meta[1]]
    doc.title=meta[0]
    upsertMeta(doc,'meta[name="description"]','name','description',meta[1])
    upsertMeta(doc,'meta[property="og:title"]','property','og:title',custom?.og_title||meta[0])
    upsertMeta(doc,'meta[property="og:description"]','property','og:description',custom?.og_description||meta[1])
    upsertMeta(doc,'meta[property="og:image"]','property','og:image',custom?.og_image_url||`${base}/assets/real/companions.webp`)
    upsertMeta(doc,'meta[name="robots"]','name','robots',path.startsWith('/admin')||custom?.robots_index===false?'noindex,nofollow':'index,follow')
    const canonicalMatches=[...doc.head.querySelectorAll('link[rel="canonical"]')] as HTMLLinkElement[]
    let canonical=canonicalMatches.shift()||null
    canonicalMatches.forEach(duplicate=>duplicate.remove())
    if(!canonical){canonical=doc.createElement('link');canonical.rel='canonical';doc.head.appendChild(canonical)}
    const canonicalUrl=String(custom?.canonical_url||`${base}${path}`).replace(/^https:\/\/(?:www\.)?pawrexio\.com(?=\/|$)/i,base)
    canonical.href=canonicalUrl.startsWith('/')?base+canonicalUrl:canonicalUrl
    upsertMeta(doc,'meta[property="og:url"]','property','og:url',canonical.href)
    let script=doc.head.querySelector('#pawrexio-schema') as HTMLScriptElement|null
    if(!script){script=doc.createElement('script');script.id='pawrexio-schema';script.type='application/ld+json';doc.head.appendChild(script)}
    script.text=JSON.stringify([schema,...(path==='/'?[]:[{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:base},{'@type':'ListItem',position:2,name:meta[0].split('|')[0].trim(),item:canonical.href}]}])])
    return meta[0]
}

export function Seo(){
  const {pathname}=useLocation()
  useEffect(()=>{
    const title=applyPageSeo(document,pathname)
    if(lastTrackedPath!==pathname){window.gtag?.('config',GA_MEASUREMENT_ID,{page_path:pathname,page_title:title});lastTrackedPath=pathname}
  },[pathname])
  return null
}
