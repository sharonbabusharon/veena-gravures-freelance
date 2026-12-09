// The quotation enquiry: fields, choices and validation rules, shared by the
// website form (client) and the API (server) so both apply the same checks.
// Keep this file self-contained: no imports, so Node can load it directly.

export const businessTypes = [
  'Manufacturer or processor',
  'Brand owner or private label',
  'Retail chain',
  'Distributor or trader',
  'Exporter',
  'Contract packer',
  'Other business',
]

export type QuantityBand = { label: string; belowMinimum?: boolean }

// Placeholder bands until the client confirms the minimum order. A band marked
// belowMinimum stops the form and is refused by the server.
export const quantityBands: QuantityBand[] = [
  { label: 'Below 10,000 pieces', belowMinimum: true },
  { label: '10,000 to 50,000 pieces' },
  { label: '50,000 to 1 lakh pieces' },
  { label: '1 lakh to 5 lakh pieces' },
  { label: 'Above 5 lakh pieces' },
  { label: 'By weight (give the kg in your message)' },
]

export const orderFrequencies = ['One-time order', 'Monthly', 'Quarterly', 'Seasonal', 'Not known yet']

export const colourOptions = ['1 to 2 colours', '3 to 4 colours', '5 to 6 colours', '7 to 8 colours', 'More than 8', 'Not sure yet']

export const CUSTOM_FORMAT = 'Custom format or not sure'

export const ARTWORK_MAX_MB = 10
export const ARTWORK_EXTENSIONS = ['pdf', 'ai', 'eps', 'jpg', 'jpeg', 'png']

export type EnquiryFields = {
  company: string
  contact: string
  email: string
  phone: string
  businessType: string
  gst: string
  location: string
  product: string
  quantity: string
  frequency: string
  size: string
  material: string
  colours: string
  message: string
  confirm: boolean
}

export const emptyEnquiry: EnquiryFields = {
  company: '',
  contact: '',
  email: '',
  phone: '',
  businessType: '',
  gst: '',
  location: '',
  product: '',
  quantity: '',
  frequency: '',
  size: '',
  material: '',
  colours: '',
  message: '',
  confirm: false,
}

/** Longest value accepted for each text field. */
export const MAX_LENGTH: Record<Exclude<keyof EnquiryFields, 'confirm'>, number> = {
  company: 160,
  contact: 120,
  email: 160,
  phone: 40,
  businessType: 80,
  gst: 15,
  location: 160,
  product: 120,
  quantity: 80,
  frequency: 40,
  size: 160,
  material: 160,
  colours: 40,
  message: 4000,
}

/** Human labels, used in the sales email and the admin panel. */
export const FIELD_LABELS: Record<keyof EnquiryFields, string> = {
  company: 'Company',
  contact: 'Contact person',
  email: 'Business email',
  phone: 'Phone',
  businessType: 'Type of business',
  gst: 'GST number',
  location: 'Delivery location',
  product: 'Packaging format',
  quantity: 'Quantity per order',
  frequency: 'Order frequency',
  size: 'Size or capacity',
  material: 'Material',
  colours: 'Print colours',
  message: 'Message',
  confirm: 'Bulk business requirement confirmed',
}

export type EnquiryErrors = Partial<Record<keyof EnquiryFields | 'artwork', string>>

/** Where an enquiry stands with the sales team, in pipeline order. */
export const ENQUIRY_STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
  { value: 'spam', label: 'Spam' },
] as const

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number]['value']

export function isEnquiryStatus(value: unknown): value is EnquiryStatus {
  return ENQUIRY_STATUSES.some((s) => s.value === value)
}

const GST_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i
// Deliberately plain: no commas, brackets or quotes, so an address can never
// expand into extra recipients when it is used to send the acknowledgement.
const EMAIL_PATTERN = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/

export function isBelowMinimum(quantity: string): boolean {
  return quantityBands.find((b) => b.label === quantity)?.belowMinimum === true
}

export function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot < 0 ? '' : name.slice(dot + 1).toLowerCase()
}

/**
 * Checks an enquiry. `productNames` is the list of formats on offer; the
 * custom option is always allowed. Returns an empty object when valid.
 */
export function validateEnquiry(
  v: EnquiryFields,
  productNames: string[],
  artwork: { name: string; size: number } | null,
): EnquiryErrors {
  const e: EnquiryErrors = {}

  for (const key of Object.keys(MAX_LENGTH) as (keyof typeof MAX_LENGTH)[]) {
    if (v[key].length > MAX_LENGTH[key]) e[key] = `Shorten this to ${MAX_LENGTH[key]} characters or fewer.`
  }

  if (!v.company.trim()) e.company = 'Enter your company name.'
  if (!v.contact.trim()) e.contact = 'Enter the name of the person we should reply to.'
  if (!v.email.trim()) e.email = 'Enter a business email address.'
  else if (!EMAIL_PATTERN.test(v.email.trim())) e.email = 'Enter an email address in the format name@company.com.'
  if (v.phone.replace(/\D/g, '').length < 7) e.phone = 'Enter a phone number with the country or area code.'
  if (!businessTypes.includes(v.businessType)) e.businessType = 'Choose the type of business you are enquiring for.'
  if (v.gst.trim() && !GST_PATTERN.test(v.gst.trim())) e.gst = 'A GST number has 15 characters, for example 32ABCDE1234F1Z5.'
  if (!productNames.includes(v.product) && v.product !== CUSTOM_FORMAT) e.product = 'Choose the packaging format you need.'
  if (!quantityBands.some((b) => b.label === v.quantity)) e.quantity = 'Choose the quantity you expect to order.'
  else if (isBelowMinimum(v.quantity)) e.quantity = 'This quantity is below our minimum order.'
  if (v.frequency && !orderFrequencies.includes(v.frequency)) e.frequency = 'Choose how often you will order.'
  if (v.colours && !colourOptions.includes(v.colours)) e.colours = 'Choose the number of print colours.'
  if (!v.confirm) e.confirm = 'Confirm that this is a business requirement for bulk production.'

  if (artwork) {
    if (!ARTWORK_EXTENSIONS.includes(fileExtension(artwork.name))) e.artwork = 'Attach a PDF, AI, EPS, JPG or PNG file.'
    else if (artwork.size > ARTWORK_MAX_MB * 1024 * 1024) e.artwork = `Attach a file smaller than ${ARTWORK_MAX_MB} MB.`
  }
  return e
}

export function hasErrors(e: EnquiryErrors): boolean {
  return Object.values(e).some(Boolean)
}
