import { APP } from './api'

// Ready-made WhatsApp messages: short and friendly, with empty lines so they read well on a phone.
// *text* shows in bold on WhatsApp. Empty / false lines are left out.
const lines = (...l) => l.filter(x => x !== false && x != null).join('\n')

// WhatsApp chat link with a ready message. api.whatsapp.com keeps the emojis; the short wa.me link turns them into "?"
export const waUrl = (num, text) => `https://api.whatsapp.com/send?${num ? `phone=${num}&` : ''}text=${encodeURIComponent(text || '')}`

export const MSG = {
  // website visitor -> us (floating WhatsApp button)
  siteHello: () => lines(`Hi ${APP.siteName} 👋`, '', 'I want a *digital visiting card* for my business.', 'Please share the details.', '', 'Thank you!'),

  // owner who needs help on their owner-link page
  fillHelp: () => lines(`Hi ${APP.siteName} 👋`, '', 'I need a little help filling in my digital card details.', '', 'Thank you!'),

  // owner -> us, after sending "Create My Card"
  formSent: ({ name, business, phone }) => lines(`Hi ${APP.siteName} 👋`, '', 'I have sent my details for a *digital visiting card* ✅', '',
    `👤 ${name}`, business && `🏢 ${business}`, `📞 ${phone}`, '', 'Looking forward to my card!'),

  // admin -> a new customer: the "Create My Card" form
  formInvite: link => lines('Hello 👋', '', `Get your own *digital visiting card* from ${APP.siteName}.`, 'Share your number, location and services in one tap.', '',
    '📝 *Fill in your details* (2 minutes):', link, '', 'Any questions? Just reply here.'),

  // admin -> owner: private link to fill in their card
  ownerInvite: (name, link) => lines(`Hello${name ? ' ' + name : ''} 👋`, '', `Your *${APP.siteName} digital visiting card* is almost ready!`, '',
    '📝 *Please add your details here:*', link, '', 'Once you submit, we will check everything and make your card live ✅', '', `- Team ${APP.siteName}`),

  // customer -> card owner, main WhatsApp button on the card
  chat: brand => lines(`Hi ${brand} 👋`, '', 'I found you on your digital visiting card.', 'Could you please help me?'),

  // customer -> card owner, from a service / product page
  item: (brand, title, price, isProducts) => lines(`Hi ${brand} 👋`, '', isProducts ? `I would like to order *${title}*` : `I am interested in *${title}*`,
    price && `💰 ${price}`, '', 'Please share the details.', 'Thank you!'),

  // customer -> card owner, the whole cart
  order: (brand, summary) => lines(`Hi ${brand} 👋`, '', '🛒 *My order:*', summary, '', 'Please confirm availability and delivery.', 'Thank you!'),

  // anyone sharing a card from its Share button
  share: (name, title) => lines(`${name}${title ? ' - ' + title : ''}`, 'Save the digital visiting card in one tap 👇'),
}
