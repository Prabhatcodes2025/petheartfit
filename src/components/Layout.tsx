import { useEffect,useState,useRef } from 'react'
import { Facebook,Instagram,Linkedin,Mail,Menu,MessageCircle,Phone,Play,X } from 'lucide-react'
import { Link,Outlet,useLocation } from 'react-router-dom'
import { programs,services,siteSettings } from '../data'
import { LeadButton } from './LeadPopup'
import { normalizeNavigation } from '../lib/navigation'
import { HeaderNavigation } from './HeaderNavigation'
import { navigationReady } from '../lib/public-content'
import { visibleSocialLinks } from '../lib/site-settings'

const socialIcons={facebook:Facebook,instagram:Instagram,youtube:Play,linkedin:Linkedin}
function SocialLinks(){return <>{visibleSocialLinks().map(({platform,href})=>{const Icon=socialIcons[platform];const label=platform==='youtube'?'YouTube':platform[0].toUpperCase()+platform.slice(1);return <a key={platform} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}><Icon/></a>})}</>}

export function whatsapp(context='pet training services'){const digits=(import.meta.env?.VITE_WHATSAPP_NUMBER||siteSettings.whatsapp||'').replace(/\D/g,'');const n=digits.length===10?'91'+digits:digits;const msg=encodeURIComponent(`Hi Pawrexio, I would like to know more about ${context}.`);return `https://wa.me/${n}?text=${msg}`}

export function Layout(){
 const primary=services.filter(s=>['dog-training','cat-training','grooming','dog-walking'].includes(s.slug))
 const fallbackNavigation=normalizeNavigation([{id:'home',label:'Home',url:'/',order:10,visible:true},{id:'about',label:'About Us',url:'/about',order:20,visible:true},{id:'services',label:'Our Services',url:'#',order:30,visible:true},...primary.map((s,index)=>({id:`service-${s.slug}`,label:s.slug==='grooming'?'Grooming':s.slug==='dog-walking'?'Walking':s.title,url:`/services/${s.slug}`,order:index,visible:true,parentId:'services'})),{id:'blogs',label:'Blogs',url:'/blog',order:40,visible:true},{id:'gallery',label:'Gallery',url:'/gallery',order:50,visible:true},{id:'locations',label:'Locations',url:'/locations',order:60,visible:true},{id:'feedback',label:'Feedback',url:'/testimonials',order:70,visible:true},{id:'contact',label:'Contact Us',url:'/contact',order:80,visible:true}])
const [navReady, setNavReady] = useState(navigationReady)

useEffect(() => {
  const handleReady = () => {
    setNavReady(true)
  }

  window.addEventListener('pawrexio:navigation-ready', handleReady)

  if (navigationReady) {
    setNavReady(true)
  }

  return () => {
    window.removeEventListener('pawrexio:navigation-ready', handleReady)
  }
}, [])

const navigation = navReady
  ? (siteSettings.navigation ?? fallbackNavigation)
  : []
const footerOrder=['proffesional-dog-walker','bath--brush','tick-treatment-with-bath-brush','haircut-styling','bath-haircut-styling','massage-bath-full-haircut-styling','basic-training-for-dog','smart-training-for-dog','advanced-training-for-dog','master-training-for-dog','kitten-training','basic-cat-training','smart-cat-training','advance-cat-training','canine-behaviour-training','premium-dog-walking-package','standard-dog-walking-package','canine-behavior-therapy-cbt','puppy-training','intermediate-dog-training','litter-training-for-cat','basic-training-for-cat','advance-training-for-cat','leash-training-for-dogs']
 const footerServices=footerOrder.map(slug=>programs.find(program=>program.slug===slug)).filter((program):program is NonNullable<typeof program>=>Boolean(program))
 const [open,setOpen]=useState(false),[navClosing,setNavClosing]=useState(false),[openDropdown,setOpenDropdown]=useState<string|null>(null),[scrolled,setScrolled]=useState(false),[footerVisible,setFooterVisible]=useState(false);const loc=useLocation();const drawer=useRef<HTMLDivElement>(null);const toggle=useRef<HTMLButtonElement>(null);const navTimer=useRef<ReturnType<typeof setTimeout>>()
 const closeNav=()=>{if(navClosing)return;setNavClosing(true);navTimer.current=setTimeout(()=>{setOpen(false);setNavClosing(false)},240)}
 useEffect(()=>{const fn=()=>setScrolled(scrollY>18);addEventListener('scroll',fn);return()=>removeEventListener('scroll',fn)},[])
 useEffect(()=>{clearTimeout(navTimer.current);setOpen(false);setNavClosing(false);setOpenDropdown(null);scrollTo({top:0,behavior:'smooth'})},[loc.pathname])
 useEffect(()=>()=>clearTimeout(navTimer.current),[])
 useEffect(()=>{const apply=()=>{const selectors=['.legacy-hero-bg','.site-header img','.footer-brand img','.worldwide-media img','.story-real-media img','.reference-about-copy img','.home-enquiry-visual img'];document.querySelectorAll<HTMLImageElement>(selectors.join(',')).forEach(img=>{const path=new URL(img.src,location.origin).pathname;const saved=siteSettings.imageAlts[path];if(saved!==undefined)img.alt=saved})};const frame=requestAnimationFrame(apply);return()=>cancelAnimationFrame(frame)},[loc.pathname])
 useEffect(()=>{const footer=document.querySelector('.footer');if(!footer)return;const observer=new IntersectionObserver(([entry])=>setFooterVisible(entry.isIntersecting),{threshold:.05});observer.observe(footer);return()=>observer.disconnect()},[])
 useEffect(()=>{if(!open)return;const previous=document.body.style.overflow;document.body.style.overflow='hidden';drawer.current?.querySelector<HTMLElement>('button')?.focus();const key=(e:KeyboardEvent)=>{if(e.key==='Escape')closeNav();if(e.key==='Tab'){const els=[...drawer.current!.querySelectorAll<HTMLElement>('a,button')].filter(el=>el.getClientRects().length);const first=els[0],last=els[els.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}};document.addEventListener('keydown',key);return()=>{document.body.style.overflow=previous;document.removeEventListener('keydown',key);toggle.current?.focus()}},[open])
 return <><a className="skip" href="#main">Skip to content</a><div className="topbar"><div className="container"><div className="topbar-contact"><a href={`tel:${siteSettings.phone}`}><Phone/>{siteSettings.phone}</a><a href={`mailto:${siteSettings.email}`}><Mail/>{siteSettings.email}</a></div><div className="topbar-socials"><SocialLinks/></div></div></div>
 <header className={`site-header ${scrolled?'scrolled':''}`}><Link to="/" className="brand" aria-label="Pawrexio home"><img src="/assets/logo.png" alt="Pawrexio — Love, Care, Companionship"/></Link><HeaderNavigation items={navigation} openDropdown={openDropdown} onToggle={setOpenDropdown} pathname={loc.pathname}/><LeadButton className="button button-small header-cta">Free Quote</LeadButton><a className="mobile-call" href={`tel:${siteSettings.phone}`} aria-label="Call Pawrexio"><Phone/></a><button ref={toggle} className="menu-button" onClick={()=>{setNavClosing(false);setOpen(true)}} aria-expanded={open} aria-controls="mobile-navigation" aria-label="Open menu"><Menu/></button></header>
 {open&&<div className={`nav-backdrop ${navClosing?'closing':''}`} onMouseDown={e=>{if(e.target===e.currentTarget)closeNav()}}><div ref={drawer} id="mobile-navigation" className="mobile-drawer" role="dialog" aria-modal="true" aria-label="Mobile navigation"><div className="drawer-head"><b>Pawrexio</b><button onClick={closeNav} aria-label="Close menu"><X/></button></div><HeaderNavigation mobile items={navigation} openDropdown={openDropdown} onToggle={setOpenDropdown} pathname={loc.pathname}/><div className="drawer-actions"><div onClick={closeNav}><LeadButton>Free Quote</LeadButton></div><a href={`tel:${siteSettings.phone}`}><Phone/>Call now</a><a href={whatsapp()} target="_blank" rel="noreferrer"><MessageCircle/>WhatsApp</a></div></div></div>}
 <main id="main"><Outlet/></main><aside className={`desktop-contact-float ${footerVisible?'hidden':''}`} aria-label="Quick contact"><a className="desktop-float-call" href={`tel:${siteSettings.phone}`} aria-label={`Call Pawrexio at ${siteSettings.phone}`}><Phone/><span>Call</span></a><a className="desktop-float-whatsapp" href={whatsapp()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp Pawrexio"><MessageCircle/><span>WhatsApp</span></a></aside><a className="contact-rail" href={`tel:${siteSettings.phone}`} aria-label={`Call Pawrexio at ${siteSettings.phone}`}><Phone/><span>{siteSettings.phone}</span></a><div className="mobile-conversion" aria-label="Quick contact"><a href={`tel:${siteSettings.phone}`}><Phone/><span>Call</span></a><a href={whatsapp()} target="_blank" rel="noreferrer"><MessageCircle/><span>WhatsApp</span></a><LeadButton className="mobile-enquire"><Mail/><span>Enquire</span></LeadButton></div>
 <footer className="footer"><div className="footer-top"><div className="footer-brand"><img src="/assets/logo.png" alt={siteSettings.title}/><p>{siteSettings.footer}</p><div className="socials"><SocialLinks/></div></div><div><h4>Quick links</h4><Link to="/">Home</Link><Link to="/about">About Us</Link><Link to="/blog">Our Blogs</Link><Link to="/gallery">Our Gallery</Link><Link to="/locations">Our Locations</Link><Link to="/contact">Contact Us</Link><Link to="/privacy">Privacy Policy</Link></div><div className="footer-services"><h4>Our services</h4>{footerServices.map(p=><Link to={`/packages/${p.slug}`} key={p.id}>{p.title}</Link>)}</div><div><h4>Contact Details</h4><a href={`mailto:${siteSettings.email}`}><Mail/>{siteSettings.email}</a><a href={`tel:${siteSettings.phone}`}><Phone/>{siteSettings.phone}</a>{siteSettings.alternatePhone&&<a href={`tel:${siteSettings.alternatePhone}`}><Phone/>{siteSettings.alternatePhone}</a>}<a href={whatsapp()} target="_blank" rel="noopener noreferrer"><MessageCircle/>WhatsApp</a><p>{siteSettings.address}</p></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} {siteSettings.title}. All Rights Reserved.</span><div><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms & Conditions</Link></div></div></footer></>
}
export function PageHero({eyebrow,title,text,image='/assets/real/companions.webp'}:{eyebrow:string;title:string;text:string;image?:string}){const {pathname}=useLocation();const labels:Record<string,string>={about:'About Us',services:'Our Services',locations:'Our Locations',gallery:'Our Gallery',testimonials:'Feedback',feedback:'Feedback',blog:'Our Blogs',contact:'Contact Us',book:'Book Your Service',faq:'FAQs',privacy:'Privacy Policy',terms:'Terms & Conditions'};const key=pathname.slice(1);const label=labels[key];const titleClass=title.length>52?'long-title':title.length>32?'medium-title':'';const locationClass=/^\/(locations|location)\/.+/.test(pathname)?'location-detail-hero':'';return <><section className={`page-hero legacy-page-hero ${titleClass} ${locationClass}`} style={{backgroundImage:`linear-gradient(90deg,rgba(9,43,37,.94),rgba(9,43,37,.68),rgba(9,43,37,.18)),url(${image})`}}><div className="container page-hero-grid"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="lead">{text}</p></div></div></section>{label&&<nav className="breadcrumb container" aria-label="Breadcrumb"><Link to="/">Home</Link><span> / <span aria-current="page">{label}</span></span></nav>}</>}
export function SectionTitle({eyebrow,title,text,center=false}:{eyebrow:string;title:string;text?:string;center?:boolean}){return <div className={`section-title ${center?'center':''}`}><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{text&&<p>{text}</p>}</div>}
