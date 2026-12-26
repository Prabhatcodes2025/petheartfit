import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { mergedSocialLinks, safeSocialUrl, schemaFor } from '../shared/cms'
import { Layout } from '../src/components/Layout'
import { LeadPopupProvider } from '../src/components/LeadPopup'
import { siteSettings } from '../src/data'
import { applySiteSettingsRow } from '../src/lib/site-settings'

const original=structuredClone(siteSettings)
const updatedFacebook='https://www.facebook.com/pawrexio-cms-test'
const updatedLinkedIn='https://www.linkedin.com/company/pawrexio-cms-test'

assert.equal(safeSocialUrl('javascript:alert(1)'),'')
assert.equal(safeSocialUrl('http://example.com'),'')
assert.equal(safeSocialUrl(updatedFacebook),updatedFacebook)
assert.equal(schemaFor('settings').safeParse({facebook:'http://example.com'}).success,false)
assert.equal(schemaFor('settings').safeParse({facebook:updatedFacebook}).success,true)

assert.deepEqual(mergedSocialLinks({twitter:'https://x.com/pawrexio',facebook:'https://facebook.com/old'},{facebook:updatedFacebook}),{twitter:'https://x.com/pawrexio',facebook:updatedFacebook})

applySiteSettingsRow({
 site_title:'Pawrexio Runtime',tagline:'Runtime tagline',public_email:'runtime@example.com',phone:'1111111111',alternate_phone:'2222222222',whatsapp_number:'3333333333',address:'Runtime address',footer_text:'Runtime footer',default_meta_title:'Runtime title',default_meta_description:'Runtime description',default_og_image_url:'https://example.com/social.jpg',social_links:{facebook:updatedFacebook,instagram:'',youtube:'javascript:alert(1)',linkedin:updatedLinkedIn}
})
assert.equal(siteSettings.socials.facebook,updatedFacebook)
assert.equal(siteSettings.socials.instagram,'')
assert.equal(siteSettings.socials.youtube,'')
assert.equal(siteSettings.socials.linkedin,updatedLinkedIn)
assert.equal(siteSettings.alternatePhone,'2222222222')
assert.equal(siteSettings.defaultMetaTitle,'Runtime title')

const html=renderToStaticMarkup(<MemoryRouter><LeadPopupProvider><Routes><Route element={<Layout/>}><Route index element={<div>Settings test</div>}/></Route></Routes></LeadPopupProvider></MemoryRouter>)
assert.equal((html.match(new RegExp(updatedFacebook.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'))||[]).length,2,'Facebook should render from one settings source in header and footer')
assert.equal((html.match(new RegExp(updatedLinkedIn.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'))||[]).length,2,'LinkedIn should render in header and footer')
assert.doesNotMatch(html,/aria-label="Instagram"/,'Empty social links must be omitted')
assert.doesNotMatch(html,/javascript:alert/,'Unsafe URLs must never render')
assert.match(html,/rel="noopener noreferrer"/)

const loaderSource=await readFile(new URL('../src/lib/public-content.ts',import.meta.url),'utf8')
assert.doesNotMatch(loaderSource,/socials:\{\.\.\.\(r\.social_links[^\n]+\.\.\.socialLinks/,'Database social links must not be overwritten by bundled defaults')
const serverSource=await readFile(new URL('../server/app.ts',import.meta.url),'utf8')
assert.match(serverSource,/\/api\/public\/settings/)
assert.match(serverSource,/private, no-store/)

Object.assign(siteSettings,original)
console.log('Settings synchronization regression tests passed.')
