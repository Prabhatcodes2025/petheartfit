import { useEffect, useRef, useState } from 'react'
import { AlignCenter, AlignLeft, AlignRight, Bold, ImagePlus, Italic, Link as LinkIcon, List, ListOrdered, Quote, Redo2, Trash2, Underline, Undo2 } from 'lucide-react'
import { uploadMedia } from '../lib/cms'
import { isRichBlogHtml, plainTextToHtml, sanitizeBlogHtml } from '../lib/blog-content'

const blockTags=['p','h1','h2','h3','h4','h5','h6'] as const
type BlockTag=typeof blockTags[number]

export function RichTextEditor({value,onChange,required=false,label='Rich text content'}:{value:string;onChange:(value:string)=>void;required?:boolean;label?:string}){
 const box=useRef<HTMLDivElement>(null),file=useRef<HTMLInputElement>(null),range=useRef<Range|null>(null)
 const [selected,setSelected]=useState<HTMLImageElement|null>(null),[uploading,setUploading]=useState(false),[error,setError]=useState(''),[block,setBlock]=useState<BlockTag>('p')
 useEffect(()=>{if(!box.current)return;const html=sanitizeBlogHtml(isRichBlogHtml(value)?value:plainTextToHtml(value));if(box.current.innerHTML!==html)box.current.innerHTML=html},[])
 const sync=()=>onChange(sanitizeBlogHtml(box.current?.innerHTML||''))
 const selectionBlock=()=>{const selection=getSelection(),node=selection?.anchorNode;if(!node||!box.current?.contains(node))return;const element=(node instanceof Element?node:node.parentElement)?.closest(blockTags.join(','));const tag=element?.tagName.toLowerCase();if(blockTags.includes(tag as BlockTag))setBlock(tag as BlockTag)}
 const remember=()=>{const selection=getSelection();if(selection?.rangeCount&&box.current?.contains(selection.anchorNode)){range.current=selection.getRangeAt(0).cloneRange();selectionBlock()}}
 const restore=()=>{const selection=getSelection();if(range.current&&selection){selection.removeAllRanges();selection.addRange(range.current)}}
 const command=(name:string,arg?:string)=>{box.current?.focus();restore();document.execCommand(name,false,arg);remember();sync()}
 const formatBlock=(tag:BlockTag)=>{command('formatBlock',tag);setBlock(tag)}
 useEffect(()=>{const update=()=>selectionBlock();document.addEventListener('selectionchange',update);return()=>document.removeEventListener('selectionchange',update)},[])
 const insertImage=async(files:FileList|null)=>{
  const picked=files?.[0];if(!picked)return
  if(!['image/jpeg','image/png','image/webp'].includes(picked.type)||picked.size>10*1024*1024){setError('Use JPG, PNG or WebP up to 10 MB.');return}
  const altText=window.prompt('Image Alt Text\nDescribe this image for accessibility and SEO','')??'';setUploading(true);setError('')
  try{const url=await uploadMedia(picked,'blog-media');box.current?.focus();restore();const selection=getSelection();const figure=document.createElement('figure');figure.className='align-center size-large';const img=document.createElement('img');img.src=url;img.alt=altText;img.loading='lazy';const caption=document.createElement('figcaption');caption.textContent='';figure.append(img,caption);const current=selection?.rangeCount?selection.getRangeAt(0):null;if(current){current.deleteContents();current.insertNode(figure);current.setStartAfter(figure);current.collapse(true);selection!.removeAllRanges();selection!.addRange(current)}else box.current?.append(figure);setSelected(img);remember();sync()}
  catch(e){setError(e instanceof Error?e.message:'Image upload failed')}
  finally{setUploading(false);if(file.current)file.current.value=''}
 }
 const updateImage=(change:(img:HTMLImageElement,figure:HTMLElement)=>void)=>{if(!selected)return;const figure=selected.closest('figure');if(!figure)return;change(selected,figure);sync()}
 const toolbarButton=(name:string,icon:React.ReactNode,action:()=>void)=><button type="button" aria-label={name} onMouseDown={e=>{e.preventDefault();remember()}} onClick={action}>{icon}</button>
 return <div className="rich-editor">
  <div className="rich-toolbar" role="toolbar" aria-label="Content formatting">
   <select aria-label="Text style" value={block} onMouseDown={remember} onChange={e=>formatBlock(e.target.value as BlockTag)}>{blockTags.map(tag=><option value={tag} key={tag}>{tag==='p'?'Paragraph':tag.toUpperCase()}</option>)}</select>
   {toolbarButton('Bold',<Bold/>,()=>command('bold'))}{toolbarButton('Italic',<Italic/>,()=>command('italic'))}{toolbarButton('Underline',<Underline/>,()=>command('underline'))}
   {toolbarButton('Bullet list',<List/>,()=>command('insertUnorderedList'))}{toolbarButton('Numbered list',<ListOrdered/>,()=>command('insertOrderedList'))}
   {toolbarButton('Align left',<AlignLeft/>,()=>command('justifyLeft'))}{toolbarButton('Align center',<AlignCenter/>,()=>command('justifyCenter'))}{toolbarButton('Align right',<AlignRight/>,()=>command('justifyRight'))}
   {toolbarButton('Blockquote',<Quote/>,()=>command('formatBlock','blockquote'))}{toolbarButton('Insert link',<LinkIcon/>,()=>{const url=prompt('Enter an https link');if(url&&/^https?:\/\//i.test(url))command('createLink',url)})}
   <button type="button" aria-label="Insert image" disabled={uploading} onMouseDown={e=>{e.preventDefault();remember()}} onClick={()=>file.current?.click()}><ImagePlus/>{uploading?'Uploading…':'Image'}</button>
   {toolbarButton('Undo',<Undo2/>,()=>command('undo'))}{toolbarButton('Redo',<Redo2/>,()=>command('redo'))}
   <input ref={file} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>void insertImage(e.target.files)}/>
  </div>
  <div ref={box} className="rich-editor-body" contentEditable role="textbox" aria-label={label} aria-multiline="true" aria-required={required} onInput={()=>{remember();sync()}} onKeyUp={remember} onMouseUp={remember} onFocus={remember} onClick={e=>setSelected(e.target instanceof HTMLImageElement?e.target:null)} suppressContentEditableWarning/>
  {selected&&<div className="image-tools">
   <label>Image Alt Text<input placeholder="Describe this image for accessibility and SEO" value={selected.alt} onChange={e=>updateImage(img=>img.alt=e.target.value)}/><small>Describe what is visible in the image naturally. Avoid keyword stuffing.</small></label>
   <label>Caption<input value={selected.closest('figure')?.querySelector('figcaption')?.textContent||''} onChange={e=>updateImage((_img,figure)=>{let cap=figure.querySelector('figcaption');if(!cap){cap=document.createElement('figcaption');figure.append(cap)}cap.textContent=e.target.value})}/></label>
   <label>Align<select value={[...selected.closest('figure')!.classList].find(x=>x.startsWith('align-'))?.slice(6)||'center'} onChange={e=>updateImage((_img,figure)=>{figure.classList.remove('align-left','align-center','align-right');figure.classList.add(`align-${e.target.value}`)})}><option>left</option><option>center</option><option>right</option></select></label>
   <label>Size<select value={[...selected.closest('figure')!.classList].find(x=>x.startsWith('size-'))?.slice(5)||'large'} onChange={e=>updateImage((_img,figure)=>{figure.classList.remove('size-small','size-medium','size-large');figure.classList.add(`size-${e.target.value}`)})}><option>small</option><option>medium</option><option>large</option></select></label>
   <button type="button" onClick={()=>updateImage((_img,figure)=>{figure.remove();setSelected(null)})}><Trash2/>Remove</button>
  </div>}
  {error&&<small className="form-error" role="alert">{error}</small>}<small>Images are inserted at the current cursor. Select an image to edit its alt text, caption, alignment or size.</small>
 </div>
}
