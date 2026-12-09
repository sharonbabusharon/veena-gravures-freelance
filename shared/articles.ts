// Articles for the Insights section. Carried over from the earlier build as
// sample editorial content; the client must approve the wording before launch.

export type ArticleBlock = { kind: "paragraph" | "heading"; text: string }
// `published: false` keeps a draft out of the public site.
export type Article = { slug: string; title: string; excerpt: string; topic: string; body: ArticleBlock[]; published?: boolean }

export const articles: Article[] = [
  {
    "slug": "understanding-gravure-printing",
    "title": "Understanding gravure printing",
    "excerpt": "How an engraved cylinder puts ink on film, and why the process suits long, repeatable runs.",
    "topic": "Printing",
    "body": [
      {
        "kind": "paragraph",
        "text": "Gravure, also called rotogravure, is a printing process in which the image is engraved into the surface of a metal cylinder. The engraving is made up of very small cells. Each cell holds a measured amount of ink, and the size and depth of the cells decide how much ink reaches the film at that point."
      },
      {
        "kind": "heading",
        "text": "What happens at the press"
      },
      {
        "kind": "paragraph",
        "text": "The cylinder turns in a pan of ink so that the cells fill. A thin steel blade, known as the doctor blade, wipes the surface clean and leaves ink only inside the cells. The film then passes between the cylinder and a rubber-covered impression roller, and the ink transfers directly from the cells to the film."
      },
      {
        "kind": "paragraph",
        "text": "Each colour in a design has its own cylinder and its own printing station. The film is dried after each colour before it reaches the next one, and the stations are kept in register so the colours land precisely on top of one another."
      },
      {
        "kind": "heading",
        "text": "Why brands choose it"
      },
      {
        "kind": "paragraph",
        "text": "Because the image is cut into metal, a gravure cylinder gives the same result at the end of a run as at the start, and the same result again when the job is repeated. The process also handles fine detail, solid colour and smooth tonal changes well."
      },
      {
        "kind": "paragraph",
        "text": "Cylinders are made specifically for each design, so gravure is usually chosen for larger quantities and for packaging that will be ordered again."
      }
    ]
  },
  {
    "slug": "flexible-packaging-formats-explained",
    "title": "Flexible packaging formats explained",
    "excerpt": "A plain guide to the common pouch styles and how they differ.",
    "topic": "Formats",
    "body": [
      {
        "kind": "paragraph",
        "text": "Flexible packaging covers a family of packs made from printed film. The same printed material can be turned into quite different packs depending on how it is folded and sealed. These are the formats buyers ask about most often."
      },
      {
        "kind": "heading",
        "text": "Centre seal"
      },
      {
        "kind": "paragraph",
        "text": "One web of film is folded round and joined along the back, then sealed at the top and bottom. The result is a pillow-shaped pack with a clear front panel."
      },
      {
        "kind": "heading",
        "text": "Three-side seal"
      },
      {
        "kind": "paragraph",
        "text": "A flat pouch closed on three edges and filled through the fourth. It is simple and compact, and is common for small packs and single portions."
      },
      {
        "kind": "heading",
        "text": "Stand-up"
      },
      {
        "kind": "paragraph",
        "text": "A gusset in the base opens when the pouch is filled, so the pack stands upright and presents its front face on the shelf."
      },
      {
        "kind": "heading",
        "text": "Zipper"
      },
      {
        "kind": "paragraph",
        "text": "A press-to-close track is added below the top seal so the pack can be closed again after opening."
      },
      {
        "kind": "heading",
        "text": "Laminated structures"
      },
      {
        "kind": "paragraph",
        "text": "Many pouches are made from more than one layer of film bonded together. A three-layer laminate is one example. The layers are chosen according to what the product needs from its pack."
      }
    ]
  },
  {
    "slug": "choosing-packaging-for-commercial-products",
    "title": "Before you ask for a packaging quotation",
    "excerpt": "The questions worth settling before you ask a manufacturer for a quotation.",
    "topic": "Buying",
    "body": [
      {
        "kind": "paragraph",
        "text": "A packaging enquiry moves faster when the buyer has a few points settled in advance. None of them needs to be final, but each one helps the manufacturer understand what is being asked for."
      },
      {
        "kind": "heading",
        "text": "The product and the pack size"
      },
      {
        "kind": "paragraph",
        "text": "Start with what is being packed and how much of it goes into each pack. Fill weight or volume leads to the pouch dimensions, and the nature of the product guides the choice of material."
      },
      {
        "kind": "heading",
        "text": "How the pack will be filled and sold"
      },
      {
        "kind": "paragraph",
        "text": "Consider whether packs will be filled by machine or by hand, and how they will be displayed. A pack that hangs, lies flat or stands on a shelf each points to a different format."
      },
      {
        "kind": "heading",
        "text": "Artwork and print"
      },
      {
        "kind": "paragraph",
        "text": "Have the artwork or an existing pack available as a reference. The number of colours in the design affects how the job is printed."
      },
      {
        "kind": "heading",
        "text": "Quantity and repeat orders"
      },
      {
        "kind": "paragraph",
        "text": "Give an approximate quantity, and say whether the requirement is a single order or an ongoing supply. Both affect how a manufacturer plans the work."
      }
    ]
  },
  {
    "slug": "packaging-and-brand-presentation",
    "title": "The role of packaging in brand presentation",
    "excerpt": "Why consistent print matters once a brand is seen on many shelves at once.",
    "topic": "Brand",
    "body": [
      {
        "kind": "paragraph",
        "text": "For many products, the pack is the first thing a customer sees and the only part of the brand they handle before buying. Its print quality is read as a signal of the product inside."
      },
      {
        "kind": "heading",
        "text": "Consistency across every pack"
      },
      {
        "kind": "paragraph",
        "text": "A brand colour should look the same on every pack, in every store and on every reorder. Variation between batches is noticed quickly when packs sit side by side on a shelf."
      },
      {
        "kind": "heading",
        "text": "The pack as a display surface"
      },
      {
        "kind": "paragraph",
        "text": "Format changes how a design is seen. A stand-up pouch presents its front panel to the shopper, while a pillow pack is often seen stacked or hanging. Artwork is most effective when it is planned around the way the pack will be displayed."
      },
      {
        "kind": "heading",
        "text": "Beyond the shelf"
      },
      {
        "kind": "paragraph",
        "text": "A shopping bag continues to represent the brand after the purchase, as it is carried through the street and kept at home. For retail brands it deserves the same attention as any other printed item."
      }
    ]
  }
]
