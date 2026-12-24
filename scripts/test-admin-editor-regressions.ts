import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { adminSectionForPath, adminTitleForPath } from '../src/lib/admin-metadata'
import { resolvePageSeo } from '../src/seo'

const routes:Record<string,string>={
 '/admin':'Dashboard','/admin/enquiries':'Enquiries','/admin/services':'Services','/admin/programs':'Packages','/admin/blog':'Blogs','/admin/locations':'Locations','/admin/gallery':'Gallery','/admin/testimonials':'Testimonials','/admin/seo':'SEO / Metadata','/admin/settings':'Site Settings'
}
for(const [path,label] of Object.entries(routes)){
 assert.equal(adminSectionForPath(path),label)
 assert.equal(adminTitleForPath(`${path}/`),`${label} | PAWREXIO Admin`)
 const seo=resolvePageSeo(path)
 assert.equal(seo.title,`${label} | PAWREXIO Admin`)
 assert.equal(seo.robots,'noindex,nofollow')
 assert.equal(seo.indexable,false)
}
assert.equal(adminTitleForPath('/admin/not-real'),undefined)
assert.equal(resolvePageSeo('/not-real').title,'Page Not Found | Pawrexio')

const cms=await readFile(new URL('../src/pages/Cms.tsx',import.meta.url),'utf8')
const editor=await readFile(new URL('../src/components/RichTextEditor.tsx',import.meta.url),'utf8')
const sanitizer=await readFile(new URL('../src/lib/blog-content.ts',import.meta.url),'utf8')
assert.match(cms,/if\s*\(rich\)[\s\S]*?return\s*<div[^>]+className=\{`cms-field/,'Rich editor must not be nested in a label')
assert.doesNotMatch(cms,/<label[^>]*>[^\n]*<RichTextEditor/,'A wrapping label would forward editor clicks to the format select')
for(const tag of ['h1','h2','h3','h4','h5','h6'])assert.match(editor,new RegExp(`['\"]${tag}['\"]`))
assert.match(editor,/restore\(\);document\.execCommand/,'Toolbar commands must restore the editor selection')
assert.match(sanitizer,/H1.*H2.*H3.*H4.*H5.*H6/,'Sanitization must preserve supported semantic headings')
console.log('Admin metadata and shared rich-editor regressions passed.')
