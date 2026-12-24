import assert from 'node:assert/strict'
import { isFallbackSeoRow, reconcileAdminSeoRows, seoRouteInfo, staticSeoRoutes } from '../src/lib/seo-registry'

const existing=[{id:'client-location',page_key:'/locations',meta_title:'Client-approved locations title',meta_description:'Client-approved description'}]
const once=reconcileAdminSeoRows(existing)
const twice=reconcileAdminSeoRows(once)
const locations=once.filter(row=>row.page_key==='/locations')

assert.equal(locations.length,1,'Locations must not be duplicated')
assert.equal(locations[0].meta_title,'Client-approved locations title','Reconciliation must preserve existing metadata')
assert.equal(isFallbackSeoRow(locations[0]),false,'Existing Locations metadata must remain custom')
assert.ok(once.some(row=>row.page_key==='/gallery'&&isFallbackSeoRow(row)),'Missing static routes must receive an editable fallback control')
assert.equal(new Set(twice.map(row=>row.page_key)).size,twice.length,'Repeated reconciliation must be idempotent')
assert.equal(staticSeoRoutes.some(route=>route.path.startsWith('/admin')),false,'Admin routes must never enter the public SEO registry')
assert.equal(seoRouteInfo('/locations').name,'Locations listing')

console.log(`SEO registry regressions passed for ${staticSeoRoutes.length} canonical static routes.`)
