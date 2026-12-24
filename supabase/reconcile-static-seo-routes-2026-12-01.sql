-- Make every canonical static public route editable without replacing any
-- administrator-approved metadata. Safe to run repeatedly.
insert into public.seo_metadata
  (page_key, meta_title, meta_description, canonical_url, robots_index)
values
  ('/', 'Pawrexio | Professional Pet Training & Pet Care', 'Positive dog training, puppy training, cat training, grooming and dog walking for happier pets and stronger family bonds.', 'https://www.pawrexio.in/', true),
  ('/about', 'About Pawrexio | Positive Pet Training & Care', 'Learn about Pawrexio’s personalised approach to pet training, behaviour guidance and everyday care.', 'https://www.pawrexio.in/about', true),
  ('/services', 'Pet Training & Care Services | Pawrexio', 'Explore dog training, cat training, grooming, dog walking and behaviour support from Pawrexio.', 'https://www.pawrexio.in/services', true),
  ('/packages', 'Pet Training Packages | Pawrexio', 'Compare puppy, basic, intermediate, smart, advanced and master pet training packages.', 'https://www.pawrexio.in/packages', true),
  ('/locations', 'Pet Training Locations in India | Pawrexio', 'Find active Pawrexio training, behaviour, grooming and dog-walking service areas.', 'https://www.pawrexio.in/locations', true),
  ('/gallery', 'Pet Training Gallery | Pawrexio', 'See Pawrexio pet training, puppy, cat and care sessions.', 'https://www.pawrexio.in/gallery', true),
  ('/testimonials', 'Pet Parent Feedback | Pawrexio', 'Read pet-parent feedback about Pawrexio training and care.', 'https://www.pawrexio.in/testimonials', true),
  ('/blog', 'Pet Training Blog & Guides | Pawrexio', 'Practical guidance for puppy training, dog behaviour, leash walking, grooming and cat care.', 'https://www.pawrexio.in/blog', true),
  ('/contact', 'Contact Pawrexio | Pet Training Enquiry', 'Tell Pawrexio about your pet, location and training or care needs.', 'https://www.pawrexio.in/contact', true),
  ('/book', 'Book a Free Pet Training Consultation | Pawrexio', 'Request a free Pawrexio consultation for dog training, cat training, grooming or dog walking.', 'https://www.pawrexio.in/book', true),
  ('/faq', 'Pet Training FAQs | Pawrexio', 'Answers about puppy and dog training, cat training, grooming, dog walking, home visits and Pawrexio support.', 'https://www.pawrexio.in/faq', true),
  ('/privacy', 'Privacy Policy | Pawrexio', 'Learn how Pawrexio collects, uses and protects enquiry and service information.', 'https://www.pawrexio.in/privacy', true),
  ('/terms', 'Terms & Conditions | Pawrexio', 'Read the terms that apply to Pawrexio enquiries, appointments and pet training or care services.', 'https://www.pawrexio.in/terms', true)
on conflict (page_key) do nothing;
