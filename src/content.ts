import {asset} from './runtime.ts'

/** Public copy, project order, colors and live links. Keep slugs in sync with public/work. */
export const profile = {
  name: 'Devraj Rana',
  role: 'Full-Stack Developer',
  email: 'contact@devrajrana.dev',
  site: 'https://devrajrana.dev',
  intro: 'I build QR ordering apps for cafés and Instagram analytics dashboards for creators.',
  headline: 'Devraj Rana is a full-stack developer in Greater Noida, India. He builds QR ordering apps for cafés and Instagram analytics dashboards for creators.',
  availability: 'Available for work',
  location: 'Greater Noida, India',
  bio: 'I’m Devraj Rana, a full-stack developer from Roorkee, now based in Greater Noida. I build web apps for the routines people share, from splitting a dinner bill to ordering lunch for a hostel.',
  socials: [
    ['GitHub','https://github.com/Devraj-rana'],
    ['LinkedIn','https://www.linkedin.com/in/devraj-rana/'],
    ['Instagram','https://www.instagram.com/devraj.rana.07'],
    ['X','https://x.com/devrajnara'],
    ['Telegram','https://telegram.me/Peakyblinder2005'],
  ],
  support: 'https://buymeacoffee.com/devrajrana',
  skills: ['TypeScript','React','Next.js','Three.js','Node.js','Express','MongoDB','Supabase','GLSL','WebGL'],
  education: {bachelors:'COER University',masters:'GL Bajaj Institute of Technology and Management'},
}

export type Project = {
  slug: string
  name: string
  url: string
  type: string
  domain: string
  format: 'desktop' | 'phone' | 'pair'
  sizes?: {desktop:[number,number],phone:[number,number]}
  tone: string
  ink: string
  description: string
  problem: string
  approach: string
  details: [string,string][]
}

export const projects: Project[] = [
  {
    slug: 'bhookha', name: 'Bhookha', url: 'https://delicios-pdosi.vercel.app/',
    type: 'Marketplace', domain: 'Food delivery', format: 'desktop',
    tone: '#e46d32', ink:'#41170c',
    description: 'Local food delivery in Roorkee, with menus from Delicious Padosi and other neighbourhood restaurants.',
    problem: 'Choosing dinner involves more than picking a dish. Opening hours, delivery estimates and minimum orders can change the decision.',
    approach: 'A restaurant directory puts those details on the cards. A separate account area keeps delivery addresses and order history together.',
    details: [
      ['Compare kitchens', 'Restaurant cards show cuisines, opening status and order minimums before a visitor opens a menu.'],
      ['Build an order', 'The cart total stays visible while the customer browses available dishes.'],
      ['Return to an order', 'The dashboard brings saved addresses, active orders and past meals into one place.'],
    ],
  },
  {
    slug: 'pakhi-nest', name: 'Pakhi Nest Lunch', url: 'https://pakhinest.me/',
    type: 'Web app', domain: 'Hostel operations', format: 'desktop',
    tone: '#6e9b80', ink:'#07251b',
    description: 'A daily lunch list for a hostel kitchen, with one tap for residents and a headcount for the cook.',
    problem: 'Residents used to write their details in a paper register every morning. The kitchen still had to count every entry before deciding how much to cook.',
    approach: 'The app remembers each resident. A single confirmation adds them to the day’s list, and a countdown shows how long the kitchen is taking responses.',
    details: [
      ['Count me in', 'A prominent daily action confirms lunch using the resident’s saved details.'],
      ['Plan the week', 'Regular lunch days can repeat automatically. Residents can skip individual days when plans change.'],
      ['Close the list', 'At the cutoff, the kitchen has a headcount and a checklist for tracking returned lunch boxes.'],
    ],
  },
  {
    slug: 'vinay-vishal', name: 'Vinay Vishal Hospital', url: 'https://vinay-vishal-hospital-devraj.vercel.app/',
    type: 'Website', domain: 'Healthcare', format: 'pair',
    tone: '#8badde', ink:'#112e52',
    description: 'A hospital website that helps people find a specialist, request an appointment or reach the hospital in Roorkee.',
    problem: 'A visitor trying to make a routine appointment needs time to compare specialties. A visitor looking for a phone number may have seconds.',
    approach: 'A dedicated call action stays separate from the main navigation. Specialties, doctors, appointments and contact details have their own paths.',
    details: [
      ['Direct contact', 'A prominent phone link sits above the main navigation and remains easy to find on mobile.'],
      ['Find a specialist', 'Dedicated sections organise the hospital’s departments and doctor profiles.'],
      ['Plan a visit', 'Visitors can reach appointment and location information from the home page.'],
    ],
  },
  {
    slug: 'chill-yard', name: 'Chill Yard', url: 'https://chillyard.vercel.app/',
    type: 'Web app', domain: 'Café ordering', format: 'pair',
    tone: '#a67754', ink:'#321506',
    description: 'A table-side café menu and ordering experience for Chill Yard in Greater Noida.',
    problem: 'A long printed menu is awkward to share across a busy table. The café also needs to know which table an order belongs to.',
    approach: 'The public page introduces the café and its signature dishes. Scanning the code at a table opens its own ordering session.',
    details: [
      ['Find a favourite', 'A short list of signature dishes introduces the range before guests open the full menu.'],
      ['Order at the table', 'A QR code carries the table context into the menu so guests can choose sizes and place an order.'],
      ['Stay in the loop', 'The same page lets the table follow the order as the kitchen prepares it.'],
    ],
  },
  {
    slug: 'hisaab', name: 'Hisaab', url: 'https://hisaabb.lovable.app/',
    type: 'Web app', domain: 'Shared expenses', format: 'phone',
    tone: '#777deb', ink:'#121039',
    description: 'A shared ledger for friends who split rent, road trips and late dinners.',
    problem: 'Everyone remembers a different part of a trip. One person paid for the hotel, two covered dinner, and the receipts are scattered through a group chat.',
    approach: 'Each group has one khata, or ledger. Expenses update balances as they come in, and a settlement view shows who needs to pay whom.',
    details: [
      ['One group, one ledger', 'Friends can keep a running account for a flat, a dinner or a trip, with notes alongside expenses.'],
      ['Flexible splits', 'Record who paid and how the group wants to divide a cost. Each person’s share feeds the live balance.'],
      ['Settle up', 'The summary simplifies the payments between members so the group can close the account.'],
    ],
  },
  {
    slug: 'bachat-bites', name: 'Bachat Bites', url: 'https://bachat-bites.vercel.app/',
    type: 'Marketplace', domain: 'Food rescue', format: 'desktop',
    tone: '#dfab56', ink: '#3d230d',
    description: 'A marketplace for picking up surplus food from cafés and bakeries around Greater Noida.',
    problem: 'A bakery rarely knows which pastries will be left at closing. A student still needs to know what a bag is worth before walking across campus.',
    approach: 'The mystery bag keeps the exact contents open. The shop sets a category, minimum value and pickup window so the buyer can make a decision.',
    details: [
      ['Browse nearby', 'Category photos let a visitor go straight to bakery, café, snack, dessert or meal listings.'],
      ['Reserve a bag', 'The order flow puts quantity, pickup time and price in view before checkout.'],
      ['Collect in person', 'A booking code connects the reservation on a phone to the handoff at the counter.'],
    ],
  },
  {
    slug: 'social-insight', name: 'Social Insight', url: 'https://www.socialinsight.tech/',
    type: 'Web app', domain: 'Instagram analytics', format: 'pair',
    sizes: {desktop:[1498,678],phone:[379,852]},
    tone: '#73d5f4', ink: '#39276b',
    description: 'An Instagram analytics app for creators and brands. Enter a username to explore audience metrics and account growth.',
    problem: 'How do you give creators a starting point for Instagram analytics when they only have a username?',
    approach: 'I made the Instagram handle the first decision on the page. Floating 3D forms frame the search, while the navigation keeps deeper analysis, services and support within reach.',
    details: [
      ['Start with a handle', 'An Instagram icon and a short prompt show visitors what to enter before they select Get Started.'],
      ['Explore the audience', 'The app pairs audience metrics with AI-assisted analysis to help creators understand how an account is growing.'],
      ['Keep the input in focus', 'A dark background separates the form from the moving shapes. On phones, the navigation folds into a menu above the search.'],
    ],
  },
]

export const experiments = [
  {slug:'glass-shatter', name:'Glass shatter', image:'still', hint:'Click or tap to break the surface. Tap again to rebuild it.'},
  {slug:'silk-page', name:'Silk page', image:'', hint:'Move across the fabric or drag to pull a fold.'},
  {slug:'flashlight-mode', name:'Flashlight mode', image:'signal', hint:'Move your light across the image. Tap to pin it.'},
  {slug:'pour-scroll', name:'Pour scroll', image:'', hint:'Scroll, drag vertically or use the slider to pour.'},
  {slug:'pond-ripple', name:'Pond ripple', image:'passage', hint:'Tap the water or draw a trail of waves.'},
  {slug:'photo-trail', name:'Photo trail', image:'relay', hint:'Sweep across the frame to scatter photographs.'},
  {slug:'sunset-scroll', name:'Sunset scroll', image:'', hint:'Scroll, drag vertically or use the slider to set the sun.'},
  {slug:'follow-text', name:'Follow text', image:'', hint:'Move to lead the letters. Edit the phrase below.'},
  {slug:'book-flip', name:'Book flip', image:'still', hint:'Tap a page, drag a corner or use the arrows to turn.'},
  {slug:'liquid-glass', name:'Liquid glass', image:'relay', hint:'Move the lens. Tap to change the photograph.'},
] as const

export const art = ['passage','relay','signal','still'] as const
export const forms = ['Liquid Alloy','Solar Bloom','Phase Shift','Hyperfold']
export const pad = (n: number) => String(n).padStart(2, '0')
export const shot = (p: Project, phone=false) => asset('/work/'+p.slug+(phone?'-phone':'')+'.webp')
