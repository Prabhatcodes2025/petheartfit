import { faqs, locations, posts, programs, services, siteSettings } from './data'
import { locationSlugFromPath, metadataForPath, normalizePublicPath } from './lib/public-content'
import { SITE_URL } from './config'
import { adminTitleForPath } from './lib/admin-metadata'

export type PageSeo = {
  path: string
  title: string
  description: string
  canonical: string
  robots: string
  image: string
  imageAlt: string
  ogType: 'website' | 'article'
  ogTitle: string
  ogDescription: string
  schemas: Record<string, unknown>[]
  indexable: boolean
}

const staticPages: Record<string, [string, string]> = {
  '/': ['Pawrexio | Professional Pet Training & Pet Care', 'Positive dog training, puppy training, cat training, grooming and dog walking for happier pets and stronger family bonds.'],
  '/about': ['About Pawrexio | Positive Pet Training & Care', 'Learn about Pawrexio’s personalised approach to pet training, behaviour guidance and everyday care.'],
  '/services': ['Pet Training & Care Services | Pawrexio', 'Explore dog training, cat training, grooming, dog walking and behaviour support from Pawrexio.'],
  '/packages': ['Pet Training Packages | Pawrexio', 'Compare puppy, basic, intermediate, smart, advanced and master pet training packages.'],
  '/locations': ['Pet Training Locations in India | Pawrexio', 'Find active Pawrexio training, behaviour, grooming and dog-walking service areas.'],
  '/gallery': ['Pet Training Gallery | Pawrexio', 'See Pawrexio pet training, puppy, cat and care sessions.'],
  '/testimonials': ['Pet Parent Feedback | Pawrexio', 'Read pet-parent feedback about Pawrexio training and care.'],
  '/blog': ['Pet Training Blog & Guides | Pawrexio', 'Practical guidance for puppy training, dog behaviour, leash walking, grooming and cat care.'],
  '/contact': ['Contact Pawrexio | Pet Training Enquiry', 'Tell Pawrexio about your pet, location and training or care needs.'],
  '/book': ['Book a Free Pet Training Consultation | Pawrexio', 'Request a free Pawrexio consultation for dog training, cat training, grooming or dog walking.'],
  '/faq': ['Pet Training FAQs | Pawrexio', 'Answers about puppy and dog training, cat training, grooming, dog walking, home visits and Pawrexio support.'],
  '/privacy': ['Privacy Policy | Pawrexio', 'Learn how Pawrexio collects, uses and protects enquiry and service information.'],
  '/terms': ['Terms & Conditions | Pawrexio', 'Read the terms that apply to Pawrexio enquiries, appointments and pet training or care services.']
}

const absolute = (value: string) => value.startsWith('http') ? value : `${SITE_URL}${value.startsWith('/') ? '' : '/'}${value}`
const organizationSchema = () => ({
  '@context': 'https://schema.org',
  '@type': ['Organization', 'LocalBusiness'],
  '@id': `${SITE_URL}/#organization`,
  name: 'Pawrexio',
  url: SITE_URL,
  logo: `${SITE_URL}/assets/logo.png`,
  image: `${SITE_URL}/assets/real/companions.webp`,
  telephone: siteSettings.phone,
  email: siteSettings.email,
  address: siteSettings.address,
  sameAs: Object.values(siteSettings.socials).filter(Boolean)
})

const descriptionOverrides:Record<string,string>={
  '/services/dog-walking':'Professional dog walking with supervised 30- or 60-minute morning and evening exercise plans, Monday to Saturday.',
  '/services/professional-dog-walker':'Consistent, supervised dog walking for fresh air, exercise and calmer daily routines, with 30- or 60-minute options.'
}

export function publicRoutes() {
  return [...new Set([
    ...Object.keys(staticPages),
    ...services.map(item => `/services/${item.slug}`),
    ...programs.map(item => `/packages/${item.slug}`),
    ...locations.map(item => `/locations/${item.slug}`),
    ...posts.map(item => `/blog/${item.slug}`)
  ])].sort((a, b) => a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b))
}

export function resolvePageSeo(pathname: string): PageSeo {
  const adminTitle=adminTitleForPath(pathname)
  if(adminTitle){
    const path=normalizePublicPath(pathname)
    const description='Secure PAWREXIO administration console.'
    return {path,title:adminTitle,description,canonical:`${SITE_URL}${path}`,robots:'noindex,nofollow',image:`${SITE_URL}/assets/logo.png`,imageAlt:'PAWREXIO',ogType:'website',ogTitle:adminTitle,ogDescription:description,schemas:[],indexable:false}
  }
  const path = normalizePublicPath(pathname)
  const slug = path.split('/').pop() || ''
  let meta = staticPages[path]
  let image = '/assets/real/companions.webp'
  let imageAlt = 'Pawrexio positive pet training and care'
  let ogType: PageSeo['ogType'] = 'website'
  let pageSchema: Record<string, unknown> | undefined

  if (path.startsWith('/services/')) {
    const item = services.find(value => value.slug === slug)
    if (item) {
      meta = [`${item.title} | Pawrexio`, item.description]
      image = item.image
      imageAlt = item.imageAlt || item.title
      pageSchema = {'@context':'https://schema.org','@type':'Service',name:item.title,description:item.description,url:`${SITE_URL}${path}`,image:absolute(item.image),provider:{'@id':`${SITE_URL}/#organization`}}
    }
  } else if (path.startsWith('/packages/')) {
    const item = programs.find(value => value.slug === slug)
    if (item) {
      meta = [`${item.title} Package | Pawrexio`, item.summary]
      image = item.image
      imageAlt = item.imageAlt || item.title
      pageSchema = {'@context':'https://schema.org','@type':'Service',name:item.title,description:item.summary,url:`${SITE_URL}${path}`,image:absolute(item.image),provider:{'@id':`${SITE_URL}/#organization`}}
    }
  } else if (locationSlugFromPath(path)) {
    const item = locations.find(value => value.slug === locationSlugFromPath(path))
    if (item) {
      meta = [`Pet Training in ${item.city} | Pawrexio`, item.intro]
      image = item.image || image
      imageAlt = item.imageAlt || `Pawrexio pet training in ${item.city}`
      pageSchema = {'@context':'https://schema.org','@type':['LocalBusiness','ProfessionalService'],name:`Pawrexio Pet Training in ${item.city}`,description:item.intro,url:`${SITE_URL}/locations/${item.slug}`,image:absolute(image),telephone:siteSettings.phone,email:siteSettings.email,areaServed:item.city,parentOrganization:{'@id':`${SITE_URL}/#organization`}}
    }
  } else if (path.startsWith('/blog/')) {
    const item = posts.find(value => value.slug === slug)
    if (item) {
      meta = [`${item.title} | Pawrexio`, item.excerpt]
      image = item.image
      imageAlt = item.imageAlt || item.title
      ogType = 'article'
      pageSchema = {'@context':'https://schema.org','@type':'BlogPosting',headline:item.title,description:item.excerpt,url:`${SITE_URL}${path}`,image:absolute(item.image),datePublished:item.date,author:{'@id':`${SITE_URL}/#organization`},publisher:{'@id':`${SITE_URL}/#organization`}}
    }
  } else if (path === '/faq') {
    pageSchema = {'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqs.map(([question, answer]) => ({'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}}))}
  } else if (path === '/') {
    pageSchema = {'@context':'https://schema.org','@type':'WebSite','@id':`${SITE_URL}/#website`,name:'Pawrexio',url:SITE_URL,publisher:{'@id':`${SITE_URL}/#organization`},inLanguage:'en-IN'}
  }

  const exists = Boolean(meta)
  if (!meta) meta = ['Page Not Found | Pawrexio', 'The page you requested could not be found. Explore Pawrexio pet training and care services.']
  const custom = exists ? metadataForPath(path) : undefined
  const title = String(custom?.meta_title || meta[0]).trim()
  const description = String(custom?.meta_description || descriptionOverrides[path] || meta[1]).trim()
  const canonicalPath = locationSlugFromPath(path) ? `/locations/${locationSlugFromPath(path)}` : path
  const expectedCanonical = `${SITE_URL}${canonicalPath === '/' ? '/' : canonicalPath}`
  let canonical = expectedCanonical
  try{const configured=new URL(String(custom?.canonical_url||expectedCanonical),SITE_URL);if(['pawrexio.in','www.pawrexio.in'].includes(configured.hostname)&&normalizePublicPath(configured.pathname)===canonicalPath)canonical=expectedCanonical}catch{/* Invalid CMS canonicals safely fall back to the verified route. */}
  const indexable = exists && custom?.robots_index !== false
  const schemas: Record<string, unknown>[] = [organizationSchema()]
  if (pageSchema) schemas.push(pageSchema)
  if (path !== '/' && exists) schemas.push({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:`${SITE_URL}/`},{'@type':'ListItem',position:2,name:title.split('|')[0].trim(),item:canonical}]})

  return {
    path,
    title,
    description,
    canonical,
    robots: indexable ? 'index,follow,max-image-preview:large' : 'noindex,nofollow',
    image: absolute(String(custom?.og_image_url || image)),
    imageAlt,
    ogType,
    ogTitle:String(custom?.og_title||title).trim(),
    ogDescription:String(custom?.og_description||description).trim(),
    schemas,
    indexable
  }
}
