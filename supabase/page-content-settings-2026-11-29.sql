-- Add editable public-page copy without replacing any existing SEO or content.
alter table public.seo_metadata
  add column if not exists page_heading text,
  add column if not exists page_description text;

insert into public.seo_metadata
  (page_key, page_heading, page_description, meta_title, meta_description, canonical_url, robots_index)
values
  ('/blog', 'Our Blogs', 'Professional guidance for training, behaviour and everyday pet care.', 'Pet Training Blog & Guides | Pawrexio', 'Practical guidance for puppy training, dog behaviour, leash walking, grooming and cat care.', 'https://www.pawrexio.in/blog', true),
  ('/testimonials', 'Feedback', 'Share your experience with Pawrexio.', 'Pet Parent Feedback | Pawrexio', 'Read pet-parent feedback about Pawrexio training and care.', 'https://www.pawrexio.in/testimonials', true)
on conflict (page_key) do update set
  page_heading=coalesce(public.seo_metadata.page_heading, excluded.page_heading),
  page_description=coalesce(public.seo_metadata.page_description, excluded.page_description)
where public.seo_metadata.page_heading is null or public.seo_metadata.page_description is null;
