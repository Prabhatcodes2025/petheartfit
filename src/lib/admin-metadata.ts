const adminSections:Record<string,string>={
 '/admin':'Dashboard',
 '/admin/enquiries':'Enquiries',
 '/admin/services':'Services',
 '/admin/programs':'Packages',
 '/admin/blog':'Blogs',
 '/admin/locations':'Locations',
 '/admin/gallery':'Gallery',
 '/admin/testimonials':'Testimonials',
 '/admin/seo':'SEO / Metadata',
 '/admin/settings':'Site Settings',
 '/admin/login':'Sign In'
}

export function adminSectionForPath(pathname:string){
 const path=pathname.split(/[?#]/,1)[0].replace(/\/+$/,'')||'/'
 return adminSections[path]
}

export function adminTitleForPath(pathname:string){
 const section=adminSectionForPath(pathname)
 return section?`${section} | PAWREXIO Admin`:undefined
}
