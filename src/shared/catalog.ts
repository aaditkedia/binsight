// BinSight item catalog. Each item is one zero-shot class for the on-device vision model.
// mass = typical mass in grams (used to turn counts into kg). mat = material used for EPA WARM factors.
export type Stream = 'recycle' | 'paper' | 'compost' | 'landfill' | 'dropoff';
export type Mat = 'aluminum' | 'steel' | 'glass' | 'pet' | 'hdpe' | 'pp' | 'film' | 'eps' | 'cardboard' | 'paper' | 'carton' | 'food' | 'soiled_paper' | 'mixed' | 'battery' | 'ewaste' | 'textile' | 'pla';
export type Tn = 'cardboard' | 'glass' | 'metal' | 'paper' | 'plastic' | 'trash';
export interface Item { key: string; name: string; prompts: string[]; mat: Mat; mass: number; tip: string; tn: Tn; }

export const ITEMS: Item[] = [
  { key: 'alu_can', name: 'Aluminum can', prompts: ['an aluminum soda can', 'a crushed aluminum beverage can', 'an empty soda can'], mat: 'aluminum', mass: 15, tip: 'Empty it. No need to crush.', tn: 'metal' },
  { key: 'steel_can', name: 'Steel food can', prompts: ['a tin food can', 'an empty steel soup can with a label', 'a metal food tin'], mat: 'steel', mass: 60, tip: 'Rinse out food. Lids can go inside the can.', tn: 'metal' },
  { key: 'aerosol', name: 'Empty aerosol can', prompts: ['an aerosol spray can', 'a can of spray deodorant'], mat: 'steel', mass: 80, tip: 'Only if fully empty. Never puncture it.', tn: 'metal' },
  { key: 'foil', name: 'Clean aluminum foil', prompts: ['a crumpled sheet of aluminum foil', 'an aluminum foil tray'], mat: 'aluminum', mass: 10, tip: 'Clean foil only, balled up to fist size.', tn: 'metal' },
  { key: 'glass_bottle', name: 'Glass bottle or jar', prompts: ['a glass bottle', 'a glass jar', 'an empty glass beer bottle'], mat: 'glass', mass: 200, tip: 'Empty and rinse. Caps off.', tn: 'glass' },
  { key: 'pet_bottle', name: 'Plastic water bottle (#1)', prompts: ['a plastic water bottle', 'a clear plastic soda bottle', 'a crushed plastic drink bottle'], mat: 'pet', mass: 14, tip: 'Empty it and put the cap back on.', tn: 'plastic' },
  { key: 'hdpe_jug', name: 'Plastic jug (#2)', prompts: ['a plastic milk jug', 'a plastic detergent bottle', 'a white plastic jug'], mat: 'hdpe', mass: 60, tip: 'Rinse and leave the cap on.', tn: 'plastic' },
  { key: 'pp_tub', name: 'Plastic tub (#5)', prompts: ['a plastic yogurt cup', 'a plastic food tub with a lid', 'a plastic takeout container'], mat: 'pp', mass: 20, tip: 'Scrape out food first.', tn: 'plastic' },
  { key: 'clamshell', name: 'Plastic clamshell', prompts: ['a clear plastic clamshell container', 'a plastic berry container'], mat: 'pet', mass: 25, tip: 'Rinse. Some places only take bottles, check your pack.', tn: 'plastic' },
  { key: 'cup_plastic', name: 'Plastic cold cup', prompts: ['a clear plastic iced coffee cup', 'a plastic cup with a lid and straw'], mat: 'pp', mass: 15, tip: 'Empty it. Straw goes in landfill.', tn: 'plastic' },
  { key: 'film', name: 'Plastic bag or film', prompts: ['a plastic shopping bag', 'a crumpled plastic bag', 'plastic wrap film'], mat: 'film', mass: 6, tip: 'Never in curbside recycling. It jams sorting machines. Return to store drop-off.', tn: 'plastic' },
  { key: 'chip_bag', name: 'Chip bag or wrapper', prompts: ['an empty bag of potato chips', 'a candy bar wrapper', 'a snack wrapper'], mat: 'mixed', mass: 5, tip: 'Multi-layer foil plastic. Not recyclable curbside.', tn: 'trash' },
  { key: 'utensil', name: 'Plastic utensil', prompts: ['a plastic fork', 'a plastic spoon', 'disposable plastic cutlery'], mat: 'mixed', mass: 3, tip: 'Too small to sort. Landfill.', tn: 'plastic' },
  { key: 'straw', name: 'Straw', prompts: ['a plastic drinking straw'], mat: 'mixed', mass: 1, tip: 'Too small to sort. Landfill.', tn: 'plastic' },
  { key: 'eps', name: 'Styrofoam', prompts: ['a styrofoam takeout box', 'a styrofoam cup', 'white polystyrene foam packaging'], mat: 'eps', mass: 10, tip: 'Foam breaks apart and contaminates paper. Landfill.', tn: 'trash' },
  { key: 'coffee_cup', name: 'Paper coffee cup', prompts: ['a paper coffee cup', 'a disposable hot coffee cup with a sleeve'], mat: 'soiled_paper', mass: 12, tip: 'Plastic-lined. Most programs cannot recycle it.', tn: 'trash' },
  { key: 'cardboard', name: 'Clean cardboard', prompts: ['a flattened cardboard box', 'a cardboard shipping box', 'brown corrugated cardboard'], mat: 'cardboard', mass: 300, tip: 'Flatten it. Keep it dry.', tn: 'cardboard' },
  { key: 'pizza_box', name: 'Greasy pizza box', prompts: ['a greasy pizza box', 'an open pizza box with grease stains'], mat: 'soiled_paper', mass: 250, tip: 'Grease ruins paper recycling. Tear off clean lid parts to recycle.', tn: 'cardboard' },
  { key: 'paperboard', name: 'Cereal or snack box', prompts: ['an empty cereal box', 'a paperboard snack box', 'a thin cardboard tissue box'], mat: 'paper', mass: 60, tip: 'Remove the plastic liner. Flatten.', tn: 'cardboard' },
  { key: 'paper', name: 'Office paper', prompts: ['a sheet of printer paper', 'a stack of office paper', 'a crumpled paper document'], mat: 'paper', mass: 5, tip: 'Clean and dry. Staples are fine.', tn: 'paper' },
  { key: 'newspaper', name: 'Newspaper or magazine', prompts: ['a newspaper', 'a glossy magazine', 'a paper flyer'], mat: 'paper', mass: 80, tip: 'Keep dry.', tn: 'paper' },
  { key: 'envelope', name: 'Envelope or mail', prompts: ['a paper envelope', 'junk mail letters'], mat: 'paper', mass: 8, tip: 'Window envelopes are fine.', tn: 'paper' },
  { key: 'receipt', name: 'Receipt', prompts: ['a thermal paper store receipt'], mat: 'mixed', mass: 2, tip: 'Thermal paper has BPA coatings. Landfill.', tn: 'paper' },
  { key: 'carton', name: 'Milk or juice carton', prompts: ['a milk carton', 'a juice carton', 'a gable top paper carton'], mat: 'carton', mass: 30, tip: 'Empty it. Cap on.', tn: 'paper' },
  { key: 'napkin', name: 'Used napkin or paper towel', prompts: ['a used paper napkin', 'a crumpled paper towel'], mat: 'soiled_paper', mass: 3, tip: 'Food-soiled paper is compostable, not recyclable.', tn: 'paper' },
  { key: 'paper_plate', name: 'Dirty paper plate', prompts: ['a dirty paper plate with food', 'a used paper plate'], mat: 'soiled_paper', mass: 12, tip: 'Compost if uncoated. Otherwise landfill.', tn: 'paper' },
  { key: 'food', name: 'Food scraps', prompts: ['leftover food scraps', 'a pile of uneaten food', 'leftover pasta and vegetables'], mat: 'food', mass: 150, tip: 'Food is 24% of what US landfills receive. Compost it.', tn: 'trash' },
  { key: 'peel', name: 'Fruit or vegetable peel', prompts: ['a banana peel', 'an apple core', 'orange peels'], mat: 'food', mass: 40, tip: 'Compost.', tn: 'trash' },
  { key: 'grounds', name: 'Coffee grounds or tea bag', prompts: ['used coffee grounds', 'a used tea bag'], mat: 'food', mass: 30, tip: 'Compost.', tn: 'trash' },
  { key: 'bones', name: 'Meat or bones', prompts: ['chicken bones', 'leftover meat scraps'], mat: 'food', mass: 80, tip: 'Commercial compost takes it. Backyard compost does not.', tn: 'trash' },
  { key: 'pla_cup', name: 'Compostable PLA cup', prompts: ['a compostable plastic cup labeled compostable', 'a cloudy plant-based plastic cup'], mat: 'pla', mass: 12, tip: 'Only industrial compost accepts PLA. It contaminates plastic recycling.', tn: 'plastic' },
  { key: 'glove', name: 'Disposable glove or mask', prompts: ['a disposable latex glove', 'a disposable face mask'], mat: 'mixed', mass: 4, tip: 'Landfill.', tn: 'trash' },
  { key: 'sauce_packet', name: 'Sauce packet', prompts: ['a ketchup packet', 'a small condiment sachet'], mat: 'mixed', mass: 2, tip: 'Landfill.', tn: 'trash' },
  { key: 'pouch', name: 'Juice pouch', prompts: ['a juice pouch', 'a squeezable food pouch'], mat: 'mixed', mass: 6, tip: 'Multi-layer. Landfill.', tn: 'trash' },
  { key: 'battery', name: 'Battery', prompts: ['AA batteries', 'a lithium-ion battery', 'a pile of used batteries'], mat: 'battery', mass: 25, tip: 'Lithium batteries start fires in garbage trucks and sorting plants. Take to a battery drop-off.', tn: 'trash' },
  { key: 'ewaste', name: 'Electronics or cable', prompts: ['an old cell phone', 'a tangled charging cable', 'old computer electronics'], mat: 'ewaste', mass: 150, tip: 'E-waste drop-off. Contains recoverable metals.', tn: 'trash' },
  { key: 'textile', name: 'Clothing or fabric', prompts: ['an old t-shirt', 'a pile of used clothes', 'a pair of old shoes'], mat: 'textile', mass: 250, tip: 'Donate if wearable, textile drop-off if not. Tangles machines.', tn: 'trash' },
];
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.key, i])) as Record<string, Item>;

export interface Pack { id: string; name: string; source: string; bins: { id: Stream; name: string; color: string }[]; rules: Record<string, Stream>; notes?: Record<string, string>; }

const base: Record<string, Stream> = {
  alu_can: 'recycle', steel_can: 'recycle', aerosol: 'recycle', foil: 'recycle', glass_bottle: 'recycle', pet_bottle: 'recycle', hdpe_jug: 'recycle', pp_tub: 'recycle', clamshell: 'recycle', cup_plastic: 'recycle',
  film: 'dropoff', chip_bag: 'landfill', utensil: 'landfill', straw: 'landfill', eps: 'landfill', coffee_cup: 'landfill', cardboard: 'recycle', pizza_box: 'compost', paperboard: 'recycle', paper: 'recycle', newspaper: 'recycle', envelope: 'recycle', receipt: 'landfill', carton: 'recycle',
  napkin: 'compost', paper_plate: 'compost', food: 'compost', peel: 'compost', grounds: 'compost', bones: 'compost', pla_cup: 'compost', glove: 'landfill', sauce_packet: 'landfill', pouch: 'landfill', battery: 'dropoff', ewaste: 'dropoff', textile: 'dropoff',
};
export const PACKS: Pack[] = [
  { id: 'us', name: 'US single-stream + commercial compost', source: 'EPA "How do I recycle common recyclables" and The Recycling Partnership guidance',
    bins: [{ id: 'recycle', name: 'Recycling', color: '#2f6fb3' }, { id: 'compost', name: 'Compost', color: '#3f7d3a' }, { id: 'landfill', name: 'Landfill', color: '#3a3532' }, { id: 'dropoff', name: 'Special drop-off', color: '#b5762a' }],
    rules: { ...base } },
  { id: 'us-nocompost', name: 'US single-stream, no compost', source: 'EPA single-stream guidance',
    bins: [{ id: 'recycle', name: 'Recycling', color: '#2f6fb3' }, { id: 'landfill', name: 'Landfill', color: '#3a3532' }, { id: 'dropoff', name: 'Special drop-off', color: '#b5762a' }],
    rules: { ...base, pizza_box: 'landfill', napkin: 'landfill', paper_plate: 'landfill', food: 'landfill', peel: 'landfill', grounds: 'landfill', bones: 'landfill', pla_cup: 'landfill' } },
  { id: 'nyc', name: 'New York City (DSNY)', source: 'NYC DSNY recycling and curbside composting rules',
    bins: [{ id: 'recycle', name: 'Metal, glass, plastic & cartons', color: '#2f6fb3' }, { id: 'paper', name: 'Paper & cardboard', color: '#3f8f5a' }, { id: 'compost', name: 'Compost (brown bin)', color: '#7a5230' }, { id: 'landfill', name: 'Trash', color: '#3a3532' }, { id: 'dropoff', name: 'Special drop-off', color: '#b5762a' }],
    rules: { ...base, cardboard: 'paper', paperboard: 'paper', paper: 'paper', newspaper: 'paper', envelope: 'paper', carton: 'recycle', pizza_box: 'compost', pla_cup: 'landfill' },
    notes: { carton: 'In NYC, cartons go with metal, glass and plastic.', pla_cup: 'DSNY does not accept compostable plastics in the brown bin.' } },
  { id: 'sf', name: 'San Francisco (Recology)', source: 'Recology San Francisco "What goes where"',
    bins: [{ id: 'recycle', name: 'Blue: recycling', color: '#2f6fb3' }, { id: 'compost', name: 'Green: compost', color: '#3f7d3a' }, { id: 'landfill', name: 'Black: landfill', color: '#2a2725' }, { id: 'dropoff', name: 'Special drop-off', color: '#b5762a' }],
    rules: { ...base, coffee_cup: 'compost', film: 'landfill', eps: 'landfill' },
    notes: { coffee_cup: 'Recology accepts paper coffee cups in the green compost bin.' } },
];
export const PACK = Object.fromEntries(PACKS.map(p => [p.id, p])) as Record<string, Pack>;

// EPA WARM (v16) net emissions difference, metric tons CO2e per short ton: landfill minus best alternative (recycle or compost).
// Rounded; used only for estimates and labeled as such in the UI.
export const WARM: Partial<Record<Mat, number>> = { aluminum: 9.1, steel: 1.8, glass: 0.3, pet: 1.1, hdpe: 0.8, pp: 0.8, cardboard: 3.3, paper: 3.6, carton: 1.5, food: 0.7, soiled_paper: 0.6, textile: 2.4, ewaste: 1.0, battery: 0.5 };
export const SHORT_TON_KG = 907.185;

/** Where an item should go under a pack, and whether dropping it in `bin` contaminates that bin. */
export function route(packId: string, itemKey: string) { const p = PACK[packId] || PACKS[0]; const s = p.rules[itemKey] || 'landfill'; return { stream: s, bin: p.bins.find(b => b.id === s) || p.bins[0], note: p.notes?.[itemKey] }; }
export const isContaminant = (packId: string, itemKey: string, binStream: Stream) => route(packId, itemKey).stream !== binStream;
/** kg CO2e avoided when `grams` of an item reach its correct stream instead of landfill. */
export const co2eKg = (itemKey: string, grams: number) => { const it = ITEM[itemKey]; const f = it ? WARM[it.mat] || 0 : 0; return (grams / 1000 / SHORT_TON_KG) * f * 1000; };
