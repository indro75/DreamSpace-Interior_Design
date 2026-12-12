export const DESIGN_TOKENS = {
  colors: [
    { name: 'Warm Ivory', hex: '#F7F5F0', role: 'Primary Background' },
    { name: 'Soft Beige', hex: '#EDEAE2', role: 'Secondary Background' },
    { name: 'Off-White', hex: '#FCFBF8', role: 'Card Surface' },
    { name: 'Charcoal', hex: '#30352F', role: 'Primary Text' },
    { name: 'Muted Gray', hex: '#85877E', role: 'Secondary Text' },
    { name: 'Muted Terracotta', hex: '#B78362', role: 'Primary Accent' },
    { name: 'Sage Green', hex: '#899582', role: 'Supporting Accent' },
    { name: 'Hairline Stone', hex: '#E2DDD4', role: 'Subtle Borders' },
  ],
};

export const ROOM_TYPES = [
  { id: 'bedroom', label: 'Bedroom', hint: 'Restful sanctuaries & sleeping quarters' },
  { id: 'living-room', label: 'Living Room', hint: 'Lounges, drawing rooms & family spaces' },
  { id: 'kitchen', label: 'Kitchen', hint: 'Culinary layouts, islands & cabinetry' },
  { id: 'dining-room', label: 'Dining Room', hint: 'Gathering tables & ambient pendants' },
  { id: 'bathroom', label: 'Bathroom', hint: 'Spa-like vanities & stone textures' },
  { id: 'home-office', label: 'Home Office', hint: 'Focused workspaces & natural daylight' },
  { id: 'other', label: 'Other', hint: 'Balconies, studios, foyers & custom rooms' },
];

export const INTERIOR_STYLES = [
  {
    id: 'modern',
    name: 'Modern',
    description: 'Clean architectural planes, crisp lines, and balanced neutral warmth.',
    materials: 'Walnut veneer, matte plaster, brushed bronze',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80',
    palette: ['#F7F5F0', '#DCD7CE', '#8C6A50', '#30352F'],
  },
  {
    id: 'scandinavian',
    name: 'Scandinavian',
    description: 'Airy daylight, pale timber textures, and functional Nordic comfort.',
    materials: 'Whitewashed ash, wool bouclé, unbleached linen',
    image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80',
    palette: ['#F9F8F4', '#E7E4DC', '#899582', '#444B42'],
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    description: 'Intentional negative space, sculptural forms, and quiet visual calm.',
    materials: 'Limewash walls, honed limestone, concealed storage',
    image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=900&q=80',
    palette: ['#F7F5F0', '#E5E1D8', '#B8B4AA', '#2E312D'],
  },
  {
    id: 'japandi',
    name: 'Japandi',
    description: 'Japanese wabi-sabi tranquility paired with Scandinavian craftsmanship.',
    materials: 'Warm oak, shoji-inspired timber, textured ceramic',
    image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=80',
    palette: ['#F5F1E9', '#DFD5C5', '#B78362', '#30352F'],
  },
  {
    id: 'industrial',
    name: 'Industrial',
    description: 'Raw structural honesty softened by saddle leather and warm lighting.',
    materials: 'Exposed brick, blackened steel, cognac leather',
    image: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=900&q=80',
    palette: ['#EFECE6', '#9D8C7E', '#7A4E37', '#262825'],
  },
  {
    id: 'luxury',
    name: 'Luxury',
    description: 'Tailored millwork, travertine stone, and timeless gallery proportions.',
    materials: 'Veined marble, fluted oak, aged brass accents',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80',
    palette: ['#F7F4EE', '#D8CFC2', '#B0895A', '#282B27'],
  },
  {
    id: 'bohemian',
    name: 'Bohemian',
    description: 'Woven rattan, layered earth-toned textiles, and lush indoor greenery.',
    materials: 'Cane webbing, jute rugs, terracotta pottery',
    image: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80',
    palette: ['#F7F3EA', '#E3D4C0', '#B78362', '#62735B'],
  },
  {
    id: 'contemporary',
    name: 'Contemporary',
    description: 'Fluid modern silhouettes, tactile fabrics, and curated contrast.',
    materials: 'Curved upholstery, smoked glass, natural stone',
    image: 'https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=900&q=80',
    palette: ['#F6F4EF', '#DFDCD5', '#899582', '#30352F'],
  },
];

export const WALL_FINISHES = [
  { id: 'warm-ivory', label: 'Warm Ivory Plaster', hex: '#F7F5F0' },
  { id: 'soft-beige', label: 'Soft Linen Beige', hex: '#EDEAE2' },
  { id: 'sage-mist', label: 'Muted Sage Mist', hex: '#CFD6CA' },
  { id: 'terracotta-clay', label: 'Warm Clay Tint', hex: '#D8B9A3' },
  { id: 'alabaster', label: 'Crisp Alabaster', hex: '#FCFBF8' },
  { id: 'charcoal-accent', label: 'Deep Charcoal Feature', hex: '#3B403A' },
];

export const FLOOR_PREFERENCES = [
  'Natural Oak Plank',
  'Warm Walnut Herringbone',
  'Honed Travertine Tile',
  'Matte Microcement',
  'Classic Terrazzo',
  'Keep Existing Flooring',
];

export const FURNITURE_PREFERENCES = [
  'Low-Profile Solid Timber',
  'Curved Bouclé & Linen',
  'Architectural Minimalist',
  'Rattan & Handcrafted Teak',
  'Stone & Brushed Brass',
];

export const LIGHTING_ATMOSPHERES = [
  'Warm Layered Ambient (2700K)',
  'Airy Filtered Daylight',
  'Architectural Cove & Recessed',
  'Sculptural Pendants & Sconces',
];

export const DECOR_PREFERENCES = [
  'Minimalist Ceramics & Vessels',
  'Indoor Botanicals & Planters',
  'Framed Editorial Prints',
  'Woven Rugs & Textured Throws',
  'Restrained / Uncluttered',
];

export const COLOR_PALETTES = [
  { id: 'ivory-clay', name: 'Warm Ivory & Clay', swatches: ['#F7F5F0', '#E5DDD0', '#B78362', '#30352F'] },
  { id: 'sage-linen', name: 'Sage & Linen', swatches: ['#F4F3EE', '#D8DDD2', '#899582', '#424B41'] },
  { id: 'sand-walnut', name: 'Sand & Walnut', swatches: ['#EFE9E0', '#CBBBA6', '#8C6A50', '#3A2E25'] },
  { id: 'stone-charcoal', name: 'Limestone & Charcoal', swatches: ['#F7F5F0', '#D9D6CE', '#85877E', '#252924'] },
];

export const BUDGET_RANGES_BDT = [
  { id: 'under-75k', label: 'Under ৳75,000', description: 'Refreshes, textiles, paint & lighting' },
  { id: '75k-200k', label: '৳75,000 – ৳2,00,000', description: 'Core furniture pieces & cohesive decor' },
  { id: '200k-500k', label: '৳2,00,000 – ৳5,00,000', description: 'Full room furnishing & custom joinery' },
  { id: '500k-plus', label: '৳5,00,000+', description: 'Bespoke architectural finishes & stone' },
];

export const SAMPLE_ROOMS = [
  {
    id: 'sample-room-1',
    label: 'Unstyled Urban Bedroom',
    roomType: 'Bedroom',
    dimensions: '12 ft × 14 ft',
    url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1100&q=80',
    isSample: true,
  },
  {
    id: 'sample-room-2',
    label: 'Simple Daylight Living Room',
    roomType: 'Living Room',
    dimensions: '15 ft × 18 ft',
    url: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1100&q=80',
    isSample: true,
  },
  {
    id: 'sample-room-3',
    label: 'Compact Study & Home Office',
    roomType: 'Home Office',
    dimensions: '10 ft × 11 ft',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1100&q=80',
    isSample: true,
  },
  {
    id: 'sample-room-4',
    label: 'Standard Apartment Kitchen',
    roomType: 'Kitchen',
    dimensions: '11 ft × 12 ft',
    url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1100&q=80',
    isSample: true,
  },
];

export const INITIAL_SAMPLE_PROJECTS = [
  {
    id: 'sample-proj-1',
    title: 'Dhanmondi Japandi Bedroom',
    roomType: 'Bedroom',
    selectedStyle: 'Japandi',
    colorPalette: 'Warm Ivory & Clay',
    wallFinish: 'Warm Ivory Plaster',
    floorPreference: 'Natural Oak Plank',
    furniturePreference: 'Low-Profile Solid Timber',
    lightingAtmosphere: 'Warm Layered Ambient (2700K)',
    decorationPreference: 'Minimalist Ceramics & Vessels',
    budget: '৳75,000 – ৳2,00,000',
    originalImageUrl: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
    generatedImageUrl: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80',
    prompt: 'Preserve original bedroom window and ceiling lines. Transform into a calm Japandi suite with warm oak platform bed, ivory plaster walls, linen drapes, and 2700K warm ambient lighting.',
    generationStatus: 'completed',
    createdAt: '2026-12-09T10:30:00Z',
    favorite: true,
    isSample: true,
    sourceLabel: 'Sample Showcase',
  },
  {
    id: 'sample-proj-2',
    title: 'Gulshan Modern Living Lounge',
    roomType: 'Living Room',
    selectedStyle: 'Modern',
    colorPalette: 'Sand & Walnut',
    wallFinish: 'Soft Linen Beige',
    floorPreference: 'Warm Walnut Herringbone',
    furniturePreference: 'Curved Bouclé & Linen',
    lightingAtmosphere: 'Architectural Cove & Recessed',
    decorationPreference: 'Framed Editorial Prints',
    budget: '৳2,00,000 – ৳5,00,000',
    originalImageUrl: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80',
    generatedImageUrl: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
    prompt: 'Keep the large balcony glazing and structural beam geometry. Introduce a low modular sofa in warm oatmeal bouclé, walnut console, and soft cove lighting.',
    generationStatus: 'completed',
    createdAt: '2026-12-06T15:15:00Z',
    favorite: false,
    isSample: true,
    sourceLabel: 'Sample Showcase',
  },
  {
    id: 'sample-proj-3',
    title: 'Nordic Daylight Home Office',
    roomType: 'Home Office',
    selectedStyle: 'Scandinavian',
    colorPalette: 'Sage & Linen',
    wallFinish: 'Muted Sage Mist',
    floorPreference: 'Natural Oak Plank',
    furniturePreference: 'Low-Profile Solid Timber',
    lightingAtmosphere: 'Airy Filtered Daylight',
    decorationPreference: 'Indoor Botanicals & Planters',
    budget: 'Under ৳75,000',
    originalImageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
    generatedImageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80',
    prompt: 'Maintain corner window framing and camera height. Style with pale ash writing desk, ergonomic linen seating, muted sage wall, and potted ficus.',
    generationStatus: 'completed',
    createdAt: '2026-12-03T09:00:00Z',
    favorite: true,
    isSample: true,
    sourceLabel: 'Sample Showcase',
  },
  {
    id: 'sample-proj-4',
    title: 'Banani Minimalist Culinary Suite',
    roomType: 'Kitchen',
    selectedStyle: 'Minimalist',
    colorPalette: 'Limestone & Charcoal',
    wallFinish: 'Crisp Alabaster',
    floorPreference: 'Matte Microcement',
    furniturePreference: 'Architectural Minimalist',
    lightingAtmosphere: 'Sculptural Pendants & Sconces',
    decorationPreference: 'Restrained / Uncluttered',
    budget: '৳2,00,000 – ৳5,00,000',
    originalImageUrl: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1200&q=80',
    generatedImageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80',
    prompt: 'Retain plumbing wall and window proportions. Replace upper clutter with flat matte ivory cabinetry, honed limestone backsplash, and warm linear pendant.',
    generationStatus: 'completed',
    createdAt: '2026-11-28T14:40:00Z',
    favorite: false,
    isSample: true,
    sourceLabel: 'Sample Showcase',
  },
  {
    id: 'sample-proj-5',
    title: 'Uttara Botanical Bohemian Retreat',
    roomType: 'Dining Room',
    selectedStyle: 'Bohemian',
    colorPalette: 'Warm Ivory & Clay',
    wallFinish: 'Warm Clay Tint',
    floorPreference: 'Honed Travertine Tile',
    furniturePreference: 'Rattan & Handcrafted Teak',
    lightingAtmosphere: 'Warm Layered Ambient (2700K)',
    decorationPreference: 'Woven Rugs & Textured Throws',
    budget: '৳75,000 – ৳2,00,000',
    originalImageUrl: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80',
    generatedImageUrl: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80',
    prompt: 'Preserve dining alcove walls and doorway. Add handcrafted teak dining table, cane-back chairs, woven bamboo pendant, and warm terracotta ceramics.',
    generationStatus: 'completed',
    createdAt: '2026-11-24T17:20:00Z',
    favorite: false,
    isSample: true,
    sourceLabel: 'Sample Showcase',
  },
  {
    id: 'sample-proj-6',
    title: 'Baridhara Travertine Luxury Salon',
    roomType: 'Living Room',
    selectedStyle: 'Luxury',
    colorPalette: 'Sand & Walnut',
    wallFinish: 'Warm Ivory Plaster',
    floorPreference: 'Honed Travertine Tile',
    furniturePreference: 'Stone & Brushed Brass',
    lightingAtmosphere: 'Architectural Cove & Recessed',
    decorationPreference: 'Minimalist Ceramics & Vessels',
    budget: '৳5,00,000+',
    originalImageUrl: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80',
    generatedImageUrl: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
    prompt: 'Preserve double-height window ratio and floor boundaries. Introduce honed travertine coffee plinth, bespoke fluted oak panelling, and brushed brass floor lamps.',
    generationStatus: 'completed',
    createdAt: '2026-11-18T12:10:00Z',
    favorite: true,
    isSample: true,
    sourceLabel: 'Sample Showcase',
  },
];

export const FURNITURE_RECOMMENDATIONS_BY_STYLE = {
  Japandi: [
    {
      item: 'Low-Profile Solid Teak Platform Bed',
      category: 'Furniture',
      estimatedRangeBdt: '৳48,000 – ৳65,000',
      alternative: 'Veneered Engineered Timber Frame (৳26,000)',
      priceStatus: 'estimated',
    },
    {
      item: 'Floating Oak Nightstands (Pair)',
      category: 'Furniture',
      estimatedRangeBdt: '৳14,000 – ৳18,500',
      alternative: 'Handwoven Rattan Side Stools (৳7,500)',
      priceStatus: 'estimated',
    },
    {
      item: 'Unbleached Cotton & Linen Sheer Drapes',
      category: 'Decoration',
      estimatedRangeBdt: '৳6,500 – ৳9,800',
      alternative: 'Pre-stitched Cotton Voile Panels (৳3,800)',
      priceStatus: 'estimated',
    },
    {
      item: 'Handwoven Jute & Cotton Area Rug (6×9 ft)',
      category: 'Decoration',
      estimatedRangeBdt: '৳12,000 – ৳16,500',
      alternative: 'Flatweave Cotton Dhurrie (৳5,500)',
      priceStatus: 'estimated',
    },
    {
      item: 'Pleated Linen Wall Sconces (2700K Warm)',
      category: 'Lighting',
      estimatedRangeBdt: '৳9,500 – ৳13,000',
      alternative: 'Warm Ceramic Bedside Lamps (৳4,800)',
      priceStatus: 'estimated',
    },
  ],
  Modern: [
    {
      item: 'Modular Linen Three-Seater Lounge Sofa',
      category: 'Furniture',
      estimatedRangeBdt: '৳68,000 – ৳95,000',
      alternative: 'Clean-Line Fabric Sofa in Oatmeal (৳42,000)',
      priceStatus: 'estimated',
    },
    {
      item: 'Smoked Walnut & Glass Coffee Table',
      category: 'Furniture',
      estimatedRangeBdt: '৳22,000 – ৳32,000',
      alternative: 'Matte Ash Nesting Tables (৳12,500)',
      priceStatus: 'estimated',
    },
    {
      item: 'Textured Wool Loop Accent Rug',
      category: 'Decoration',
      estimatedRangeBdt: '৳16,000 – ৳24,000',
      alternative: 'Tufted Cotton Geometric Rug (৳8,000)',
      priceStatus: 'estimated',
    },
    {
      item: 'Matte Black Arch Floor Lamp',
      category: 'Lighting',
      estimatedRangeBdt: '৳11,500 – ৳16,000',
      alternative: 'Minimalist Tripod Floor Lamp (৳6,200)',
      priceStatus: 'estimated',
    },
  ],
  Scandinavian: [
    {
      item: 'Pale Ash Writing Desk / Console',
      category: 'Furniture',
      estimatedRangeBdt: '৳24,000 – ৳34,000',
      alternative: 'Birch Ply Trestle Table (৳14,000)',
      priceStatus: 'estimated',
    },
    {
      item: 'Wishbone-Inspired Oak Dining / Desk Chair',
      category: 'Furniture',
      estimatedRangeBdt: '৳12,000 – ৳16,500',
      alternative: 'Molded Beech & Linen Chair (৳6,800)',
      priceStatus: 'estimated',
    },
    {
      item: 'Terracotta & Matte Stone Indoor Planters',
      category: 'Decoration',
      estimatedRangeBdt: '৳3,500 – ৳5,500',
      alternative: 'Woven Seagrass Basket Planters (৳1,800)',
      priceStatus: 'estimated',
    },
  ],
  Default: [
    {
      item: 'Signature Solid Timber Anchor Piece',
      category: 'Furniture',
      estimatedRangeBdt: '৳42,000 – ৳68,000',
      alternative: 'Kiln-Dried Mango Wood Option (৳24,000)',
      priceStatus: 'estimated',
    },
    {
      item: 'Natural Fiber Woven Area Rug',
      category: 'Decoration',
      estimatedRangeBdt: '৳10,500 – ৳16,000',
      alternative: 'Handloom Cotton Dhurrie (৳5,200)',
      priceStatus: 'estimated',
    },
    {
      item: '2700K Warm Layered Accent Lighting',
      category: 'Lighting',
      estimatedRangeBdt: '৳8,500 – ৳14,000',
      alternative: 'Warm LED Ceramic Table Lamp (৳4,200)',
      priceStatus: 'estimated',
    },
    {
      item: 'Sculptural Matte Ceramic Vase Trio',
      category: 'Decoration',
      estimatedRangeBdt: '৳3,200 – ৳4,800',
      alternative: 'Local Terracotta Artisan Vessels (৳1,500)',
      priceStatus: 'estimated',
    },
  ],
};

export const ASSISTANT_STARTER_PROMPTS = [
  'Which wall color would work with wooden furniture?',
  'How can I make my small bedroom look bigger?',
  'What lighting works best for a minimalist room?',
  'Suggest affordable furniture for my room.',
  'How can I improve natural lighting?',
];

export function generateContextualAssistantReply(question, studioContext = {}) {
  const q = question.toLowerCase();
  const room = studioContext.roomType || 'room';
  const style = studioContext.selectedStyle || 'Japandi';
  const budget = studioContext.noBudgetLimit
    ? 'flexible budget'
    : studioContext.budget || '৳75,000 – ৳2,00,000';

  if (q.includes('wall color') || q.includes('wooden furniture')) {
    return (
      `For wooden furniture in your ${room.toLowerCase()}, warm undertone neutrals create the most natural harmony:\n\n` +
      `• Warm Ivory Plaster (#F7F5F0): Brightens natural oak and teak without making timber look overly orange.\n` +
      `• Soft Linen Beige (#EDEAE2): Ideal for medium walnut tones and cozy evening light.\n` +
      `• Muted Sage Mist (#CFD6CA): Adds organic contrast against warm honey wood.\n\n` +
      `Tip: Avoid stark cool blue-whites—they create harsh contrast against natural grain.`
    );
  }

  if (q.includes('small bedroom') || q.includes('look bigger') || q.includes('spacious')) {
    return (
      `To visually expand a compact ${room.toLowerCase()} while keeping a ${style} feel:\n\n` +
      `1. Low-Profile Furniture: Choose a low platform bed (12–14" frame height) to open vertical wall space.\n` +
      `2. High Curtain Placement: Mount sheer linen curtains 6–8 inches above the window frame and let them kiss the floor.\n` +
      `3. Wall-Mounted Lighting: Replace bulky bedside table lamps with slim wall sconces to free nightstand surfaces.\n` +
      `4. Monochromatic Palette: Keep walls, drapes, and bedding within 2–3 close warm-ivory tones.`
    );
  }

  if (q.includes('lighting') && (q.includes('minimalist') || q.includes('best'))) {
    return (
      `Minimalist rooms rely on lighting temperature and shadow softness rather than ornate fixtures:\n\n` +
      `• Color Temperature: Stick to 2700K–3000K warm LEDs for living/sleeping spaces.\n` +
      `• Three-Layer Rule: Combine concealed ceiling cove lighting (ambient), a sculptural pendant or sconce (focal), and a warm reading lamp (task).\n` +
      `• Diffusers: Use frosted glass, rice paper, or pleated linen shades to eliminate harsh glare.`
    );
  }

  if (q.includes('affordable') || q.includes('budget') || q.includes('furniture')) {
    return (
      `Estimated BDT (৳) high-impact upgrades tailored around a ${budget} plan:\n\n` +
      `• Unbleached Cotton Sheer Curtains: ~৳4,200 – ৳6,500 (estimated)\n` +
      `• Handwoven Jute or Cotton Dhurrie Rug: ~৳5,500 – ৳9,500 (estimated)\n` +
      `• Warm 2700K Linen Floor or Table Lamp: ~৳3,800 – ৳6,200 (estimated)\n` +
      `• Solid Mango/Engineered Timber Side Table: ~৳7,500 – ৳12,000 (estimated)\n\n` +
      `Note: These are estimated local market ranges, not verified vendor quotes.`
    );
  }

  if (q.includes('natural lighting') || q.includes('daylight')) {
    return (
      `To maximize natural daylight without remodeling windows:\n\n` +
      `• Switch heavy blackout drapes to dual-track sheer linen + blackout lining that stacks completely clear of the glass.\n` +
      `• Place a large frameless or thin oak-framed mirror perpendicular to your main window to bounce daylight deeper into the room.\n` +
      `• Choose matte eggshell wall paint (#F7F5F0) so light diffuses evenly without glossy glare.`
    );
  }

  return (
    `For your ${style} ${room.toLowerCase()} (budget context: ${budget}):\n\n` +
    `• Start by keeping structural focal lines clear around windows and doors.\n` +
    `• Anchor the floor with a natural-fiber rug (jute or flatweave cotton) to warm up tile or concrete.\n` +
    `• Pair Warm Ivory walls (#F7F5F0) with one muted terracotta accent (#B78362) or sage textile (#899582) for editorial balance.\n\n` +
    `Would you like specific furniture pairings or a color breakdown for this setup?`
  );
}
