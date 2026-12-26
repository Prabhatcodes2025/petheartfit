import { safeSocialUrl, supportedSocialPlatforms } from '../../shared/cms'
import { siteSettings } from '../data'
import { normalizeNavigation } from './navigation'

export type PublicSettingsRow=Record<string,unknown>

function value(row:PublicSettingsRow,key:string,fallback:string){
 return Object.prototype.hasOwnProperty.call(row,key)&&row[key]!==null&&row[key]!==undefined?String(row[key]):fallback
}

export function applySiteSettingsRow(row:PublicSettingsRow){
 const stored=row.social_links&&typeof row.social_links==='object'&&!Array.isArray(row.social_links)?row.social_links as Record<string,unknown>:{}
 const socials={...siteSettings.socials}
 for(const platform of supportedSocialPlatforms){
  if(Object.prototype.hasOwnProperty.call(stored,platform))socials[platform]=safeSocialUrl(stored[platform])
 }
 Object.assign(siteSettings,{
  title:value(row,'site_title',siteSettings.title),strapline:value(row,'tagline',siteSettings.strapline),phone:value(row,'phone',siteSettings.phone),alternatePhone:value(row,'alternate_phone',siteSettings.alternatePhone),email:value(row,'public_email',siteSettings.email),whatsapp:value(row,'whatsapp_number',siteSettings.whatsapp),address:value(row,'address',siteSettings.address),footer:value(row,'footer_text',siteSettings.footer),defaultMetaTitle:value(row,'default_meta_title',siteSettings.defaultMetaTitle),defaultMetaDescription:value(row,'default_meta_description',siteSettings.defaultMetaDescription),defaultOgImage:value(row,'default_og_image_url',siteSettings.defaultOgImage),navigation:Array.isArray(row.header_navigation)?normalizeNavigation(row.header_navigation):siteSettings.navigation,imageAlts:{...siteSettings.imageAlts,...(row.image_alt_texts&&typeof row.image_alt_texts==='object'?row.image_alt_texts:{})},socials
 })
}

export function visibleSocialLinks(){
 return supportedSocialPlatforms.flatMap(platform=>{const href=safeSocialUrl(siteSettings.socials[platform]);return href?[{platform,href}]:[]})
}
