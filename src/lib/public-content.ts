import { supabase } from './supabase'
import { services, programs, locations, posts, testimonials, siteSettings, sortProgramsInPlace } from '../data'
import photos from '../media.json'
import videos from '../videos.json'
import { contentBlocks, mapProgramRow, mapServiceRow } from './public-cms-mapping'
import { applySiteSettingsRow } from './site-settings'
export let navigationReady = false
type DbRow=Record<string,any>
export const pageMetadata:Record<string,DbRow>={}
const collectionMetadata:Record<string,DbRow>={}
const locationMetadata:Record<string,DbRow>={}
export function normalizePublicPath(pathname:string){const clean=pathname.split(/[?#]/,1)[0].replace(/\/+$/,'');return clean||'/'}
export function locationSlugFromPath(pathname:string){return normalizePublicPath(pathname).match(/^\/(?:locations|location)\/(?:pet-training-in-)?([^/]+)$/)?.[1]}
export function metadataForPath(pathname:string){
  const path=normalizePublicPath(pathname)
  const slug=locationSlugFromPath(path)
  if(!slug)return pageMetadata[path]||collectionMetadata[path]
  const aliases=[path,`/location/pet-training-in-${slug}`,`/locations/${slug}`,`/location/${slug}`]
  const [exact,...other]=[...new Set(aliases)].map(alias=>pageMetadata[alias])
  const record=locationMetadata[slug]
  const rows=[record,exact,...other].filter(Boolean)
  // Both admin surfaces can edit a city's SEO. Use the most recently saved title and description.
  const editedAt=(row:DbRow)=>Date.parse(row.updated_at)||0
  const byEdit=rows.slice().sort((a,b)=>editedAt(b)-editedAt(a))
  const firstValue=(sources:DbRow[],key:string)=>sources.map(row=>row[key]).find(value=>typeof value==='string'&&value.trim())
  const result={...record,...other.find(Boolean),...exact}
  return {
    ...result,
    meta_title:firstValue(byEdit,'meta_title'),
    meta_description:firstValue(byEdit,'meta_description'),
    canonical_url:firstValue([exact,record,...other].filter(Boolean),'canonical_url')
  }
}
export function setLocationMetadata(slug:string,metadata:DbRow){
  locationMetadata[slug]=metadata
}
export const galleryMedia:DbRow[]=[...photos.map((p,i)=>({id:'photo-'+i,title:p.title,url:p.file,poster:p.file,type:'image',category:'Training',alt:p.title,width:p.width,height:p.height})),...videos]
export type PublicContentSnapshot={services:typeof services;programs:typeof programs;locations:typeof locations;posts:typeof posts;testimonials:typeof testimonials;galleryMedia:typeof galleryMedia;siteSettings:typeof siteSettings;pageMetadata:typeof pageMetadata;collectionMetadata:typeof collectionMetadata;locationMetadata:typeof locationMetadata}
export function publicContentSnapshot():PublicContentSnapshot{return {services,programs,locations,posts,testimonials,galleryMedia,siteSettings,pageMetadata,collectionMetadata,locationMetadata}}
export function applyPublicContentSnapshot(snapshot:PublicContentSnapshot){
  services.splice(0,services.length,...snapshot.services);programs.splice(0,programs.length,...snapshot.programs);locations.splice(0,locations.length,...snapshot.locations);posts.splice(0,posts.length,...snapshot.posts);testimonials.splice(0,testimonials.length,...snapshot.testimonials);galleryMedia.splice(0,galleryMedia.length,...snapshot.galleryMedia)
  Object.assign(siteSettings,snapshot.siteSettings);Object.assign(pageMetadata,snapshot.pageMetadata);Object.assign(collectionMetadata,snapshot.collectionMetadata);Object.assign(locationMetadata,snapshot.locationMetadata);navigationReady=true
}
const blocks=contentBlocks
const paragraphs=(value:unknown)=>blocks(value).map(b=>b.text)
const richContent=(value:unknown)=>typeof value==='string'?value:undefined
let pendingLoad:Promise<void>|undefined
export function loadPublicContent(){
  return pendingLoad??=fetchPublicContent().finally(()=>{pendingLoad=undefined})
}
async function fetchPublicContent(){
  const browser=typeof window!=='undefined'
  const runtimeSettings=browser?fetch('/api/public/settings',{cache:'no-store',headers:{Accept:'application/json'}}).then(async response=>{if(!response.ok)throw new Error('Settings unavailable');applySiteSettingsRow(await response.json() as DbRow)}).catch(()=>{/* Keep the prerendered settings snapshot when the runtime endpoint is unavailable. */}):Promise.resolve()
  if (!supabase) {
    await runtimeSettings
    navigationReady = true
    if(browser)window.dispatchEvent(new Event('pawrexio:navigation-ready'))
    return
  }const keys=['services','training_programs','locations','blog_posts','gallery','testimonials',...(browser?[]:['site_settings']),'seo_metadata'];let exactSeoRows:DbRow[]=[];await Promise.all([runtimeSettings,...keys.map(async key=>{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),5000);try{let query=supabase!.from(key).select('*');if(['services','training_programs','blog_posts'].includes(key))query=query.eq('status','published');if(['locations','gallery','testimonials'].includes(key))query=query.eq('active',true);if(key==='testimonials')query=query.eq('verified',true);if(key==='blog_posts')query=query.lte('published_at',new Date().toISOString());const {data,error}=await query.abortSignal(controller.signal);if(error||!data)return;const rows=(data as DbRow[]).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));
 if(key==='services')services.splice(0,services.length,...rows.map(mapServiceRow));
 if(key==='training_programs')programs.splice(0,programs.length,...sortProgramsInPlace(rows.map(mapProgramRow)));
 if(key==='locations')locations.splice(0,locations.length,...rows.map(r=>({id:r.id,slug:r.slug,city:r.city,state:r.state,heading:r.heading,intro:r.intro,content:paragraphs(r.content),blocks:blocks(r.content),richContent:richContent(r.content),image:r.image_url||'/assets/real/companions.webp',imageAlt:r.alt_text||''})));
 if(key==='blog_posts')posts.splice(0,posts.length,...rows.map(r=>({id:r.id,slug:r.slug,title:r.title,excerpt:r.excerpt,category:r.category||'Pet Care',date:r.published_at?.slice(0,10)||'',readTime:Math.max(1,Math.ceil(String(r.content||'').replace(/<[^>]+>/g,' ').split(/\s+/).length/200))+' min read',image:r.featured_image_url||'/assets/real/companions.webp',imageAlt:r.alt_text||'',content:String(r.content||'')})));
 if(key==='testimonials')testimonials.splice(0,testimonials.length,...rows.map(r=>({id:r.id,name:r.customer_name,pet:r.pet_name,location:r.location||'',quote:r.content,image:r.image_url||'',imageAlt:r.alt_text||''})));
 if(key==='gallery')galleryMedia.splice(0,galleryMedia.length,...rows.map(r=>({id:r.id,title:r.title,url:r.image_url,poster:r.poster_url||r.image_url,type:r.media_type||'image',category:r.category||'Training',alt:r.alt_text||'',width:600,height:800})));
 if(key==='site_settings'&&rows[0])applySiteSettingsRow(rows[0])
 if(key==='seo_metadata'){for(const [path,row] of Object.entries(pageMetadata))if(row.page_key)delete pageMetadata[path];exactSeoRows=rows}
 if(['services','training_programs','locations','blog_posts'].includes(key)){if(key==='locations')for(const slug of Object.keys(locationMetadata))delete locationMetadata[slug];const prefix={services:'/services/',training_programs:'/packages/',locations:'/locations/',blog_posts:'/blog/'}[key]!;for(const r of rows){const metadata={meta_title:r.seo_title,meta_description:r.seo_description,canonical_url:r.canonical_url,og_image_url:r.og_image_url,robots_index:r.robots_index};if(key==='locations')setLocationMetadata(r.slug,{...metadata,updated_at:r.updated_at,og_title:r.og_title,og_description:r.og_description});else collectionMetadata[prefix+r.slug]=metadata}}
 }catch{ /* Keep approved bundled content if the connection is unavailable. */ }finally{clearTimeout(timer)}  })]);

  for (const r of exactSeoRows) {
    pageMetadata[normalizePublicPath(r.page_key)] = r
  }

  navigationReady = true
  if(typeof window!=='undefined')window.dispatchEvent(new Event('pawrexio:navigation-ready'))
}
