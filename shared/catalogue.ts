// Products and industries: the starting content for the database (see content.ts).

export type Product = {
  slug: string
  name: string
  short: string
  description: string[]
  uses: string[]
  standsUp: boolean
  reclosable: boolean
  variants?: string[]
}

export const products: Product[] = [
  {
    slug: 'centre-seal-pouches',
    name: 'Centre Seal Pouches',
    short: 'A pillow pouch formed from one printed web, with a single seam down the back.',
    description: [
      'A centre seal pouch is made from one continuous web of film. The film is folded and joined along the back in a single vertical seam, then sealed across the top and bottom.',
      'The front face is left uninterrupted, which gives your artwork a clean, full-width panel. It is one of the most widely used formats for products filled at volume on form-fill-seal lines.',
    ],
    uses: ['Snacks and namkeen', 'Biscuits and confectionery', 'Powders and granules'],
    standsUp: false,
    reclosable: false,
  },
  {
    slug: 'three-side-seal-pouches',
    name: 'Three-Side Seal Pouches',
    short: 'A flat pouch sealed on three edges and left open on the fourth for filling.',
    description: [
      'A three-side seal pouch is a flat pack closed along three edges, with the fourth left open so the product can be filled and the pouch then sealed.',
      'Both faces carry print, and the flat profile packs and stacks neatly. It is a familiar choice for sachets, single portions and smaller packs.',
    ],
    uses: ['Sachets and single serves', 'Spices and seasonings', 'Sample packs'],
    standsUp: false,
    reclosable: false,
  },
  {
    slug: 'stand-up-pouches',
    name: 'Stand-Up Pouches',
    short: 'A pouch with a gusseted base that opens out so the pack stands on the shelf.',
    description: [
      'A stand-up pouch has a gusset folded into its base. When the pouch is filled, the gusset opens and the pack stands on its own.',
      'The upright front panel faces the shopper directly, so the printed design works harder at the point of sale. Brands choose it when shelf presence matters.',
    ],
    uses: ['Dry fruits and nuts', 'Grocery staples', 'Shelf-display packs'],
    standsUp: true,
    reclosable: false,
  },
  {
    slug: 'zipper-pouches',
    name: 'Zipper Pouches',
    short: 'A stand-up pouch with a press-to-close zip, so the pack can be closed again.',
    description: [
      'A zipper pouch carries a press-to-close track below the top seal. Once the pack is opened, it can be closed again between uses.',
      'The zip is combined with a printed pouch body made to your size. It suits products used over several days or occasions.',
    ],
    uses: ['Premium food ranges', 'Products used over days', 'Pet food and treats'],
    standsUp: true,
    reclosable: true,
  },
  {
    slug: 'large-pouches',
    name: 'Large Pouches',
    short: 'High fill-weight pouches, including 5 kg packs, with an optional handle cut-out.',
    description: [
      'Large pouches carry higher fill weights than everyday packs. This category includes 5 kg packs.',
      'A larger pack also gives the brand a larger printed surface. Tell us the capacity and dimensions you work with and we will review the requirement.',
    ],
    uses: ['Rice, flour and pulses', 'Family and bulk packs', 'Animal feed'],
    standsUp: false,
    reclosable: false,
  },
  {
    slug: 'three-layer-laminated-pouches',
    name: 'Three-Layer Laminated Pouches',
    short: 'Three films bonded into one structure for strength, barrier and a reliable seal.',
    description: [
      'A three-layer laminate bonds three films into one material. Each layer has a job: one carries the print, one protects the contents, and one forms the seal.',
      'The right structure depends on what is being packed. Describe your product and current packaging in your enquiry and we will discuss the options.',
    ],
    uses: ['Products needing barrier', 'Heavier fills', 'FMCG ranges'],
    standsUp: false,
    reclosable: false,
  },
  {
    slug: 'shopping-bags',
    name: 'Shopping Bags',
    short: 'Printed bags, including non-woven, that carry a brand out of the store.',
    description: [
      'A shopping bag is the part of your packaging customers carry in public. We supply printed shopping bags to retail chains and brands, made to their own size and design.',
      'Bags are produced at chain scale for stores, showrooms and corporate requirements, not in shop-sized quantities.',
    ],
    uses: ['Retail chains', 'Textile and apparel stores', 'Corporate requirements'],
    standsUp: false,
    reclosable: false,
    // Sub-types to confirm with the client before launch.
    variants: ['Non-woven bags', 'BOPP-laminated non-woven bags', 'D-cut bags', 'Loop-handle bags', 'Box bags'],
  },
]

export function productBySlug(slug: string | undefined): Product | undefined {
  return products.find((p) => p.slug === slug)
}

/** What a buyer can specify for any format; confirmed at the enquiry stage. */
export const productOptions = [
  { title: 'Size and capacity', text: 'Dimensions and fill weight to suit your product and filling line.' },
  { title: 'Material structure', text: 'Film type, thickness and number of layers, chosen for what you are packing.' },
  { title: 'Print', text: 'Your artwork printed by rotogravure, with colours matched to your references.' },
  { title: 'Features', text: 'Details such as tear notches, zips, handles and gussets, depending on the format.' },
]

export type Industry = { slug: string; name: string; examples: string; text: string; formats: string[] }

export const industries: Industry[] = [
  {
    slug: 'food',
    name: 'Food & beverages',
    examples: 'Snacks, staples, ready mixes, beverages',
    text: 'Packaged food is reordered constantly and judged on the shelf beside competing packs, so the print has to repeat exactly from one run to the next.',
    formats: ['centre-seal-pouches', 'stand-up-pouches', 'zipper-pouches', 'large-pouches'],
  },
  {
    slug: 'agriculture',
    name: 'Agriculture',
    examples: 'Seeds, fertilisers, animal feed',
    text: 'Farm inputs need tough, clearly printed packs that carry product information intact from the depot to the field.',
    formats: ['large-pouches', 'three-layer-laminated-pouches', 'three-side-seal-pouches'],
  },
  {
    slug: 'medical',
    name: 'Medical & healthcare',
    examples: 'Medical gloves, small devices and disposables',
    text: 'Gloves and small medical products are packed in very large numbers and need clean, accurate print. Tell us about any regulatory requirements when you enquire.',
    formats: ['three-side-seal-pouches', 'centre-seal-pouches', 'three-layer-laminated-pouches'],
  },
  {
    slug: 'pharma',
    name: 'Pharmaceuticals',
    examples: 'Sachets, strip overwraps, nutraceuticals',
    text: 'Pharmaceutical and nutraceutical packs depend on legible text and colour that stays consistent across every batch.',
    formats: ['three-side-seal-pouches', 'centre-seal-pouches', 'three-layer-laminated-pouches'],
  },
  {
    slug: 'spices',
    name: 'Spices, tea & coffee',
    examples: 'Whole and ground spices, tea, coffee',
    text: 'Aroma and freshness depend on the pack. Laminated structures protect the product, and gravure gives the rich colour these brands rely on.',
    formats: ['three-side-seal-pouches', 'stand-up-pouches', 'zipper-pouches', 'three-layer-laminated-pouches'],
  },
  {
    slug: 'fmcg',
    name: 'FMCG & household',
    examples: 'Detergents, cleaning products, household goods',
    text: 'Fast-moving goods are filled and replenished continuously, which puts the weight on repeat production against a fixed specification.',
    formats: ['stand-up-pouches', 'large-pouches', 'centre-seal-pouches'],
  },
  {
    slug: 'personal-care',
    name: 'Personal care',
    examples: 'Cosmetics, toiletries, refill packs',
    text: 'Refill pouches and sachets for personal care need premium print to sit alongside the brand’s bottles and jars.',
    formats: ['three-side-seal-pouches', 'stand-up-pouches', 'zipper-pouches'],
  },
  {
    slug: 'retail',
    name: 'Retail chains',
    examples: 'Branded shopping bags for stores and showrooms',
    text: 'Printed shopping bags, including non-woven bags, for retail chains, showrooms and brands, supplied at chain scale.',
    formats: ['shopping-bags'],
  },
  {
    slug: 'industrial',
    name: 'Industrial',
    examples: 'Chemicals, components, hardware',
    text: 'Components, hardware and chemical products packed in printed pouches and bags that identify the contents clearly.',
    formats: ['large-pouches', 'three-layer-laminated-pouches', 'three-side-seal-pouches'],
  },
]

/** Industries that list a given product among their typical formats. */
export function industriesForProduct(slug: string): Industry[] {
  return industries.filter((i) => i.formats.includes(slug))
}
