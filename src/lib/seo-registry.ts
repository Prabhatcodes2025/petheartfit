export type SeoRouteDefinition={
 path:string
 name:string
 pageType:'Core page'|'Listing page'|'Conversion page'|'Legal page'
 title:string
 description:string
}

export const staticSeoRoutes:readonly SeoRouteDefinition[]=[
 {path:'/',name:'Homepage',pageType:'Core page',title:'Pawrexio | Professional Pet Training & Pet Care',description:'Positive dog training, puppy training, cat training, grooming and dog walking for happier pets and stronger family bonds.'},
 {path:'/about',name:'About',pageType:'Core page',title:'About Pawrexio | Positive Pet Training & Care',description:'Learn about Pawrexio’s personalised approach to pet training, behaviour guidance and everyday care.'},
 {path:'/services',name:'Services listing',pageType:'Listing page',title:'Pet Training & Care Services | Pawrexio',description:'Explore dog training, cat training, grooming, dog walking and behaviour support from Pawrexio.'},
 {path:'/packages',name:'Packages listing',pageType:'Listing page',title:'Pet Training Packages | Pawrexio',description:'Compare puppy, basic, intermediate, smart, advanced and master pet training packages.'},
 {path:'/locations',name:'Locations listing',pageType:'Listing page',title:'Pet Training Locations in India | Pawrexio',description:'Find active Pawrexio training, behaviour, grooming and dog-walking service areas.'},
 {path:'/gallery',name:'Gallery',pageType:'Listing page',title:'Pet Training Gallery | Pawrexio',description:'See Pawrexio pet training, puppy, cat and care sessions.'},
 {path:'/testimonials',name:'Testimonials',pageType:'Core page',title:'Pet Parent Feedback | Pawrexio',description:'Read pet-parent feedback about Pawrexio training and care.'},
 {path:'/blog',name:'Blog listing',pageType:'Listing page',title:'Pet Training Blog & Guides | Pawrexio',description:'Practical guidance for puppy training, dog behaviour, leash walking, grooming and cat care.'},
 {path:'/contact',name:'Contact',pageType:'Conversion page',title:'Contact Pawrexio | Pet Training Enquiry',description:'Tell Pawrexio about your pet, location and training or care needs.'},
 {path:'/book',name:'Book a consultation',pageType:'Conversion page',title:'Book a Free Pet Training Consultation | Pawrexio',description:'Request a free Pawrexio consultation for dog training, cat training, grooming or dog walking.'},
 {path:'/faq',name:'Frequently asked questions',pageType:'Core page',title:'Pet Training FAQs | Pawrexio',description:'Answers about puppy and dog training, cat training, grooming, dog walking, home visits and Pawrexio support.'},
 {path:'/privacy',name:'Privacy policy',pageType:'Legal page',title:'Privacy Policy | Pawrexio',description:'Learn how Pawrexio collects, uses and protects enquiry and service information.'},
 {path:'/terms',name:'Terms and conditions',pageType:'Legal page',title:'Terms & Conditions | Pawrexio',description:'Read the terms that apply to Pawrexio enquiries, appointments and pet training or care services.'}
]

const legacyNames:Record<string,string>={
 '/dog-training':'Dog Training','/cat-training':'Cat Training','/grooming':'Grooming','/walking':'Walking','/feedback':'Feedback (redirect)'
}

export function seoRouteInfo(path:string){
 const registered=staticSeoRoutes.find(route=>route.path===path)
 if(registered)return registered
 return {path,name:legacyNames[path]||path,pageType:'Legacy page' as const,title:'',description:''}
}

type SeoRow=Record<string,unknown>&{id:string}
export function reconcileAdminSeoRows(rows:SeoRow[]):SeoRow[]{
 const custom:SeoRow[]=rows.map(row=>({...row,category:seoRouteInfo(String(row.page_key||'')).pageType,status:'custom',_seo_source:'custom'}))
 const byPath=new Map(custom.map(row=>[String(row.page_key||''),row]))
 const fallbacks=staticSeoRoutes.filter(route=>!byPath.has(route.path)).map(route=>({
  id:`fallback:${route.path}`,
  page_key:route.path,
  meta_title:route.title,
  meta_description:route.description,
  canonical_url:`https://www.pawrexio.in${route.path}`,
  robots_index:true,
  category:route.pageType,
  status:'fallback',
  _seo_source:'fallback'
 }))
 return [...custom,...fallbacks]
}

export const isFallbackSeoRow=(row:Record<string,unknown>)=>row._seo_source==='fallback'
