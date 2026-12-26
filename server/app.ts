import { definitions, mergedSocialLinks, schemaFor, supportedSocialPlatforms } from '../shared/cms.js'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { z } from 'zod'
import { createClient } from '@supabase/supabase-js'

const app=express()
app.set('trust proxy',1)
app.use(helmet({contentSecurityPolicy:false,crossOriginResourcePolicy:{policy:'cross-origin'}}))
app.use(cors({origin:(process.env.CORS_ORIGINS||'http://localhost:5173').split(','),credentials:true}))
app.use(express.json({limit:'250kb'}))
const limiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false,message:{message:'Too many requests. Please wait and try again.'}})

const enquirySchema=z.object({
 fullName:z.string().trim().min(2).max(100),phone:z.string().trim().min(7).max(25),email:z.string().email().max(160).or(z.literal('')),
 city:z.string().trim().min(2).max(100),petType:z.enum(['Dog','Cat','Other']),petName:z.string().trim().max(80),breed:z.string().trim().max(100),
 petAge:z.string().trim().max(50),service:z.string().trim().min(1).max(100),concern:z.string().trim().min(5).max(2000),
 preferredDate:z.string().max(20),preferredTime:z.string().max(30),message:z.string().trim().max(3000),website:z.string().max(0),
 source:z.enum(['website','popup']).optional().default('website'),originatingPage:z.string().trim().max(500).optional().default(''),packageSlug:z.string().trim().max(150).optional().default('')
})
const feedbackSchema=z.object({name:z.string().trim().min(2).max(100),rating:z.coerce.number().int().min(1).max(5),feedback:z.string().trim().min(10).max(3000),website:z.string().max(0)})

// Vercel commonly has the already-working browser variables but not a duplicate
// unprefixed URL. Reuse that URL server-side while keeping the service-role key
// server-only (there is deliberately no VITE_ fallback for the privileged key).
function supabaseUrl(){return process.env.SUPABASE_URL||process.env.VITE_SUPABASE_URL}
function adminClient(){const url=supabaseUrl();const key=process.env.SUPABASE_SERVICE_ROLE_KEY;return url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null}
function publicClient(){const url=supabaseUrl();const key=process.env.SUPABASE_ANON_KEY||process.env.VITE_SUPABASE_ANON_KEY;return url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null}

app.get('/api/health',(_req,res)=>res.json({ok:true,database:Boolean(adminClient()),time:new Date().toISOString()}))
const publicSettingsColumns='site_title,tagline,public_email,phone,alternate_phone,whatsapp_number,address,footer_text,header_navigation,image_alt_texts,default_meta_title,default_meta_description,default_og_image_url,social_links,updated_at'
app.get('/api/public/settings',async(_req,res)=>{
 const client=publicClient()
 if(!client)return res.status(503).json({message:'Public settings are temporarily unavailable.'})
 const {data,error}=await client.from('site_settings').select(publicSettingsColumns).eq('id','default').maybeSingle()
 if(error){console.error('[public:settings]',error.code);return res.status(503).json({message:'Public settings are temporarily unavailable.'})}
 if(!data)return res.status(404).json({message:'Public settings were not found.'})
 res.set('Cache-Control','private, no-store, max-age=0').json(data)
})
app.post('/api/enquiries',limiter,async(req,res)=>{
 const parsed=enquirySchema.safeParse(req.body)
 if(!parsed.success)return res.status(400).json({message:'Please review the highlighted information.',issues:parsed.error.flatten().fieldErrors})
 const client=adminClient()
 if(!client)return res.status(503).json({message:'We could not connect to enquiry storage. Your details have not been saved. Please call or WhatsApp us.'})
 const d=parsed.data
 const {error}=await client.from('enquiries').insert({full_name:d.fullName,phone:d.phone,email:d.email||null,city:d.city,pet_type:d.petType.toLowerCase(),pet_name:d.petName||null,breed:d.breed||null,pet_age:d.petAge||null,service_slug:d.service,behaviour_concern:d.concern,preferred_date:d.preferredDate||null,preferred_time:d.preferredTime||null,message:d.message||null,source:d.source,originating_page:d.originatingPage||null,package_slug:d.packageSlug||null,status:'new'})
 if(error){console.error('[enquiry:create]',error.code);return res.status(500).json({message:'We could not save your enquiry. Please try again shortly.'})}
 res.status(201).json({ok:true})
})
app.post('/api/feedback',limiter,async(req,res)=>{
 const parsed=feedbackSchema.safeParse(req.body)
 if(!parsed.success)return res.status(400).json({message:'Please complete your name, rating and feedback.'})
 const client=adminClient()
 if(!client)return res.status(503).json({message:'We could not connect to feedback storage. Please try again later.'})
 const d=parsed.data
 const {error}=await client.from('testimonials').insert({customer_name:d.name,rating:d.rating,content:d.feedback,verified:false,active:false,sort_order:0})
 if(error){console.error('[feedback:create]',error.code);return res.status(500).json({message:'We could not save your feedback. Please try again shortly.'})}
 res.status(201).json({ok:true})
})

async function requireAdmin(req:express.Request,res:express.Response,next:express.NextFunction){const token=req.headers.authorization?.replace(/^Bearer\s+/,'');const client=publicClient();if(!token||!client)return res.status(401).json({message:'Your admin session has expired. Please log in again.',code:'SESSION_EXPIRED'});const {data,error}=await client.auth.getUser(token);if(error||!data.user)return res.status(401).json({message:'Your admin session has expired. Please log in again.',code:'SESSION_EXPIRED'});const admin=adminClient();if(!admin)return res.status(503).json({message:'Database connection is unavailable. Please retry shortly.',code:'DATABASE_UNAVAILABLE'});const {data:profile}=await admin.from('profiles').select('role').eq('id',data.user.id).single();if(!profile||!['admin','editor'].includes(profile.role))return res.status(403).json({message:'Your account is not authorised to save this content.',code:'NOT_AUTHORISED'});res.locals.user=data.user;res.locals.role=profile.role;next()}

const validateContent=(req:express.Request,res:express.Response,next:express.NextFunction)=>{const table=req.path.split('/')[3];const key=Object.keys(definitions).find(k=>definitions[k].table===table);if(!key)return next();const parsed=schemaFor(key).safeParse(req.body);if(!parsed.success){const issue=parsed.error.issues[0],field=typeof issue.path[0]==='string'?issue.path[0]:undefined,label=definitions[key].fields.find(item=>item.key===field)?.label;return res.status(400).json({message:`${label||'A field'} is invalid: ${issue.message}`,field,code:'VALIDATION_ERROR',issues:parsed.error.flatten().fieldErrors})}req.body=parsed.data;next()}
function normalizedContent(resource:string,body:Record<string,unknown>,existingSocialLinks?:unknown){const payload={...body};if(resource==='site_settings'){payload.social_links=mergedSocialLinks(existingSocialLinks,payload);for(const key of supportedSocialPlatforms)delete payload[key]}return payload}
const prerenderedResources=new Set(['services','training_programs','locations','gallery','testimonials','blog_posts','seo_metadata','site_settings'])
async function publishingState(resource:string){
 if(!prerenderedResources.has(resource))return 'not-needed' as const
 const hook=process.env.VERCEL_DEPLOY_HOOK_URL
 if(!hook)return resource==='site_settings'?'live' as const:'required' as const
 try{const response=await fetch(hook,{method:'POST'});if(!response.ok)throw new Error(`Deploy hook returned ${response.status}`);return 'started' as const}
 catch(error){console.error('[admin:publish]',error instanceof Error?error.message:'Deploy hook failed');return 'required' as const}
}
export function databaseFailure(resource:string,operation:string,error:{code?:string;message?:string;details?:string;hint?:string},request:express.Request){
 const technical={resource,operation,recordId:request.params.id,userId:request.res?.locals.user?.id,fields:Object.keys(request.body||{}),code:error.code,message:error.message,details:error.details,hint:error.hint}
 console.error('[admin:save]',technical)
 const detail=[error.message,error.details,error.hint].filter(Boolean).join(' ')
 const field=definitions[Object.keys(definitions).find(key=>definitions[key].table===resource)||'']?.fields.find(item=>new RegExp(`\\b${item.key}\\b`,'i').test(detail))?.key
 if(error.code==='PGRST204'||error.code==='42703')return {message:'The database schema is missing a field required by this form. Please contact the administrator.',field,code:'SCHEMA_MISMATCH'}
 if(error.code==='23502')return {message:`${field?definitions[Object.keys(definitions).find(key=>definitions[key].table===resource)!].fields.find(item=>item.key===field)?.label+' is required.':'A required field is missing.'}`,field,code:'REQUIRED_FIELD'}
 if(error.code==='23505')return {message:`${field?definitions[Object.keys(definitions).find(key=>definitions[key].table===resource)!].fields.find(item=>item.key===field)?.label:'This value'} is already in use.`,field,code:'DUPLICATE_VALUE'}
 if(error.code==='42501'||/row.level security|permission denied/i.test(detail))return {message:'Database update was rejected. Please contact the administrator.',field,code:'DATABASE_REJECTED'}
 return {message:'Database update was rejected. Please contact the administrator.',field,code:'DATABASE_REJECTED'}
}
for(const resource of ['services','training_programs','locations','gallery','testimonials','blog_posts','faqs','seo_metadata','site_settings','enquiries']){
 app.get(`/api/admin/${resource}`,requireAdmin,async(_req,res)=>{const c=adminClient()!;const {data,error}=await c.from(resource).select('*').order(resource==='site_settings'?'updated_at':'created_at',{ascending:false});if(error)return res.status(500).json({message:'Unable to load records'});res.json(data)})
 app.post(`/api/admin/${resource}`,requireAdmin,validateContent,async(req,res)=>{const c=adminClient()!;const payload=normalizedContent(resource,req.body);const {data,error}=await c.from(resource).insert(resource==='site_settings'?{...payload,id:'default'}:payload).select().single();if(error)return res.status(400).json(databaseFailure(resource,'create',error,req));res.status(201).json({...data,publishing:await publishingState(resource)})})
 app.patch(`/api/admin/${resource}/:id`,requireAdmin,validateContent,async(req,res)=>{const c=adminClient()!;let existingSocialLinks:unknown;if(resource==='site_settings'){const {data:existing,error:readError}=await c.from(resource).select('social_links').eq('id',req.params.id).single();if(readError)return res.status(400).json(databaseFailure(resource,'read before update',readError,req));existingSocialLinks=existing.social_links}const payload=normalizedContent(resource,req.body,existingSocialLinks);const {data,error}=await c.from(resource).update({...payload,updated_at:new Date().toISOString()}).eq('id',req.params.id).select().single();if(error)return res.status(400).json(databaseFailure(resource,'update',error,req));res.json({...data,publishing:await publishingState(resource)})})
 app.delete(`/api/admin/${resource}/:id`,requireAdmin,async(req,res)=>{if(res.locals.role!=='admin')return res.status(403).json({message:'Administrator access required'});const c=adminClient()!;const {error}=await c.from(resource).delete().eq('id',req.params.id);if(error)return res.status(400).json({message:'Unable to delete record'});res.status(204).end()})
}

app.use('/api',(_req,res)=>res.status(404).json({message:'Endpoint not found'}))
app.use((err:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{console.error('[server]',err instanceof Error?err.message:'Unknown error');res.status(500).json({message:'An unexpected error occurred'})})
export default app
