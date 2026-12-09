// The eight production stages, plus the extra detail and glossary used on the
// Process page. Lamination, slitting and pouch making describe the industry
// process; confirm with the client which run in-house before the copy claims
// them as Veena facilities.

export type ProcessStep = { title: string; text: string; detail: string; forYou: string }

export const processSteps: ProcessStep[] = [
  {
    title: 'Artwork and approval',
    text: 'You supply print-ready artwork. It is prepared for gravure and a proof is sent to you for approval before anything is engraved.',
    detail:
      'Your design is checked for print: colours are separated, fine text and barcodes are checked for size, and the layout is fitted to the pouch dimensions and seal areas.',
    forYou: 'Send vector artwork (AI or PDF) with fonts outlined and your colour references. We do not create artwork.',
  },
  {
    title: 'Cylinder engraving',
    text: 'Each colour in the design is engraved into its own metal cylinder as a pattern of microscopic cells that will hold the ink.',
    detail:
      'The depth and size of each cell decides how much ink it carries, which is how gravure reproduces both dense solids and soft gradients from the same cylinder.',
    forYou: 'Cylinders are made for your design. That set-up is why gravure is chosen for bulk and repeat orders.',
  },
  {
    title: 'Gravure printing',
    text: 'The film runs through one station per colour. Each cylinder turns through ink, a steel blade wipes the surface, and the cells print onto the film in register.',
    detail:
      'The film is dried after every colour before it reaches the next station, and the stations are held in register so each colour lands exactly on the one before.',
    forYou: 'Colour is checked against your approved proof throughout the run.',
  },
  {
    title: 'Lamination',
    text: 'The printed film is bonded to further layers, giving the pack its strength, barrier and sealing surface.',
    detail:
      'The print usually sits on the inside of the outer film, so the laminate protects it from scuffing and keeps ink away from the product.',
    forYou: 'Tell us what you pack and how long it must keep; the structure is chosen from that.',
  },
  {
    title: 'Slitting',
    text: 'Wide printed reels are cut into narrower reels at the exact width of the finished pack.',
    detail: 'Rotary knives cut the web cleanly along its length, and the narrow reels are rewound ready for conversion.',
    forYou: 'If you fill on your own form-fill-seal machines, ask about reel supply.',
  },
  {
    title: 'Pouch and bag making',
    text: 'The reels are sealed, cut and formed into pouches or bags: centre seal, three-side seal, stand-up, zipper and more.',
    detail: 'Heated jaws seal the film, features such as zips, notches and gussets are added, and each pack is cut to size.',
    forYou: 'Format, size and features are fixed at the quotation stage.',
  },
  {
    title: 'Quality checks',
    text: 'Colour, register, seals and dimensions are checked against the approved proof before packing.',
    detail: 'Samples are taken through the run and compared with the approved standard.',
    forYou: 'Share any test or inspection requirements your own customers set.',
  },
  {
    title: 'Packing and dispatch',
    text: 'Finished packaging is cartoned, palletised and dispatched in bulk to your facility.',
    detail: 'Packs are counted, cartoned and labelled so they arrive ready for your filling line or store network.',
    forYou: 'Give the delivery location in your enquiry so freight can be included in planning.',
  },
]

export type GlossaryEntry = { term: string; text: string }

export const glossary: GlossaryEntry[] = [
  { term: 'Rotogravure', text: 'Printing from an engraved cylinder that rotates through ink. Also called gravure.' },
  { term: 'Cell', text: 'A microscopic recess engraved into the cylinder. Its size and depth set how much ink it prints.' },
  { term: 'Doctor blade', text: 'The thin steel blade that wipes ink off the cylinder surface, leaving it only in the cells.' },
  { term: 'Register', text: 'The exact alignment of each printed colour over the others.' },
  { term: 'Laminate', text: 'Two or more films bonded into one material, each layer doing a different job.' },
  { term: 'Slitting', text: 'Cutting a wide printed reel into narrower reels at the width of the finished pack.' },
  { term: 'Gusset', text: 'A fold in the base or side of a pack that opens out to give it depth.' },
  { term: 'Minimum order', text: 'The smallest quantity that makes a run worthwhile, because cylinders are made for each design.' },
]
