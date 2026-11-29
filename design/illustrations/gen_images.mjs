import fs from 'node:fs';
import path from 'node:path';

// Load .env from script directory or cwd
for (const candidate of [path.resolve('design/illustrations/.env'), path.resolve('.env')]) {
  if (fs.existsSync(candidate)) {
    for (const line of fs.readFileSync(candidate, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([^#=]+)=(.*)$/);
      if (m && !process.env[m[1].trim()]) {
        process.env[m[1].trim()] = m[2].trim();
      }
    }
  }
}

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('GEMINI_API_KEY not found in .env');
  process.exit(1);
}

const OUT_DIR = path.resolve('design/illustrations/out');
const PILOT_DIR = path.resolve('design/illustrations/pilot');
fs.mkdirSync(OUT_DIR, { recursive: true });

const STYLE = `STYLE
- Warm flat illustration with subtle grain texture, soft shapes, clean outlines, gentle shading. Mid-century storybook feel, calm and friendly, not cartoonish and not photorealistic.
- Palette: warm cream background (#F6EFE4), terracotta, ochre yellow, azulejo blue (#2F5D8C), sage green, soft coral; dark charcoal for lines. No neon colours, no pure black backgrounds.
- Setting cues of Lisbon where they fit: blue-and-white azulejo tiles on façades, cream and pastel buildings with wrought-iron balconies, black-and-white wavy calçada pavement, terracotta roofs, a yellow tram, the river Tagus.
- People: adults with natural proportions, expressive but simple faces, diverse and realistic body types.
- Composition: one clear scene, the main characters in the middle third, readable at small phone size (about 340 px wide). Leave calm areas, no clutter.
- The image must contain NO text of any kind: no letters, no words, no numbers, no signs, no shop names, no price tags, no menus, no clock digits, no logos. Signs and boards may exist only as blank coloured shapes.
- Opaque background, never transparent.
- Aspect ratio 4:3, landscape.`;

// Для сцен Diálogos: лист героев — только образец стиля, лица с него не брать.
const NEW_PEOPLE = `IMPORTANT: the attached character sheet is ONLY a style reference. Do NOT draw any person from it (not Ana, João, Maria, Paulo, the children or the waiter) and do not copy their hair, glasses, caps, moustaches or clothes. Every person in this scene is a new, unrelated stranger who looks clearly different from everyone on the sheet.`;


const SCENES = [
  {
    id: 'dlg-cafe',
    refs: ['cast.jpg'],
    prompt: `Match the exact visual style of the attached character sheet. ${STYLE}

SCENE (DLG-CAFE):
First-person / over-the-shoulder view (the learner "you" is seen from behind the shoulder, without a face, hands resting on the marble counter): we stand at the counter of a Lisbon pastelaria in the morning. Behind the counter a friendly barista with an apron looks at us, waiting for the order. A glass display with pastéis de nata and other pastries, an espresso machine, blue-and-white azulejo tiles on the back wall. No takeaway cups, no payment terminal, no price tags, no text, no letters, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 'dlg-caixa',
    refs: ['cast.jpg'],
    prompt: `Match the exact visual style of the attached character sheet. ${STYLE}

SCENE (DLG-CAIXA):
Over-the-shoulder view (the learner "you" is seen from behind the shoulder, without a face) of a shop till in a small Lisbon clothes shop. A young WOMAN cashier (about 28, short auburn hair in a clip, a plain coral blouse) looks up from the till with a polite smile. The viewer ("you") is seen only as a plain grey-sweater shoulder and two hands putting down one folded sweater on the counter. Paper bags hang on a hook. The till screen is a blank glowing rectangle. No card, no cash, no text, no letters, no numbers, no signs, no logos anywhere.
${NEW_PEOPLE}`
  },
  {
    id: 'dlg-rua',
    refs: ['cast.jpg'],
    prompt: `Match the exact visual style of the attached character sheet. ${STYLE}

SCENE (DLG-RUA):
Over-the-shoulder view (the learner "you" is seen from behind the shoulder, without a face) on Rossio square in Lisbon on a sunny afternoon: black-and-white wavy calçada pavement, a fountain, a tall column, pastel buildings. A friendly passer-by (man, about 40, with a shopping bag) has just turned around towards the viewer, listening. Far in the background, a street corner with traffic lights. No arrows, no metro sign, no text, no letters, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 'dlg-transporte',
    refs: ['cast.jpg'],
    prompt: `Match the exact visual style of the attached character sheet. ${STYLE}

SCENE (DLG-TRANSPORTE):
Over-the-shoulder view (the learner "you" is seen from behind the shoulder, without a face) inside a Lisbon metro station: a ticket window with a clerk behind the glass (a man about 35, short black hair, navy uniform shirt), the viewer's hand holding a blank green travel card. The viewer ("you") is seen only as a plain grey-sweater shoulder and straight short hair from behind — NOT curly hair, NOT a denim jacket. Through the exit at the back, a yellow city bus waits in the sunny street. No text on the bus, no destination boards, no signs, no letters, no numbers, no logos anywhere.
${NEW_PEOPLE}`
  },
  {
    id: 'dlg-conhecer',
    refs: ['cast.jpg'],
    prompt: `Match the exact visual style of the attached character sheet. ${STYLE}

SCENE (DLG-CONHECER):
Over-the-shoulder view (the learner "you" is seen from behind the shoulder, without a face; only the viewer's shoulder/back of head and extended hand are visible). A birthday party in a bright Lisbon living room (João's home), guests talking with glasses in their hands, a cake on a table in the background. In front, a young Portuguese man (MIGUEL, about 25, short black hair, green shirt, friendly smile) holds out his hand towards the viewer to shake hands and say hello. No banners, no "happy birthday" letters, no text, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 'dlg-farmacia',
    refs: ['cast.jpg'],
    prompt: `Match the exact visual style of the attached character sheet. ${STYLE}

SCENE (DLG-FARMACIA):
Over-the-shoulder view (the learner "you" is seen from behind the shoulder, without a face) inside a small Lisbon pharmacy: wooden shelves with plain coloured boxes (completely blank, no labels), a green cross shape glowing on the wall (no letters). Behind the counter a pharmacist in a white coat, about 45, glasses on a chain, looks at the viewer with attention. The counter is empty. No prescriptions, no text, no letters, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 'dlg-restaurante',
    refs: ['cast.jpg'],
    prompt: `Match the exact visual style of the attached character sheet. ${STYLE}

SCENE (DLG-RESTAURANTE):
Over-the-shoulder view (the learner "you" is seen from behind the shoulder, without a face) in a Portuguese restaurant at lunchtime. A waiter in a white shirt gestures towards a free table for two by the window. On the neighbouring table: a small plate of bread, olives and cheese. A clay water jug on the free table. No menus with writing, no food on the viewer's plate, no text, no letters, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 'dlg-talho',
    refs: ['cast.jpg'],
    prompt: `Match the exact visual style of the attached character sheet. ${STYLE}

SCENE (DLG-TALHO):
Over-the-shoulder view (the learner "you" is seen from behind the shoulder, without a face) on Saturday morning at the butcher's counter inside a Portuguese supermarket. A butcher in a white coat and cap stands behind a glass display of meat and whole chickens, looking up as if calling the next customer. A small queue of people holds blank little paper tickets. The ticket display above is a solid blank red rectangle. No numbers anywhere, no text, no letters, no signs, no logos anywhere.`
  },
  {
    id: 'dlg-tasca',
    refs: ['cast.jpg'],
    prompt: `Match the exact visual style of the attached character sheet. ${STYLE}

SCENE (DLG-TASCA):
Over-the-shoulder view (the learner "you" is seen from behind the shoulder, without a face; we see the viewer's back/shoulder and hands on the paper tablecloth, and the friend sitting opposite). A simple, cheerful Lisbon tasca at lunchtime: blue-and-white azulejo tiles on the walls, paper tablecloths, a fan, a TV in the corner showing a blank green football pitch. The owner — a bald, round-faced man about 60 with no moustache, white shirt and a long white apron, no cap — comes to the table with a blank notepad. Opposite the viewer sits a friend: a woman about 30 with long black hair in a braid, a striped sweater. The viewer ("you") is seen only as a plain grey-sweater shoulder and hands on the tablecloth. No chalkboard, no menu, no food on the table yet, no text, no letters, no numbers, no signs, no logos anywhere.
${NEW_PEOPLE}`
  },
  {
    id: 'l1-casa',
    refs: ['cast.jpg'],
    prompt: `Use the characters (ANA and ANA'S CAT) and Paulo's dog exactly as on the attached character sheet: same faces, hair, glasses, clothes and colours. ${STYLE}

SCENE (L1-CASA):
ANA's small bedroom in the afternoon, viewed from slightly above so that through the large open window we see both the street façade across and the street pavement below. ANA'S big fat black cat sits on the window sill, looking out, very content. ANA (mustard cardigan, white T-shirt, blue jeans, round tortoiseshell glasses, ponytail) sits on the bed, tired, talking on her phone. Outside, down on the street sidewalk below (seen through the open window, far below), stands the neighbour's black dog with a red collar. There is NO dog inside the bedroom. No text, no letters, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 'l2-vizinha',
    refs: ['cast.jpg'],
    prompt: `Use the characters (ANA and SENHORA MARIA) exactly as on the attached character sheet: same faces, hair, glasses, clothes and colours. ${STYLE}

SCENE (L2-VIZINHA):
SENHORA MARIA's big, beautiful garden full of yellow flowers, behind her old house with white doors and blue windows. SENHORA MARIA (terracotta wrap dress, sage-green cardigan, bun with grey streak) stands among the flowers with her hands on her hips, half-smiling, half-annoyed, looking towards the fence. ANA (mustard cardigan, round tortoiseshell glasses, ponytail) leans over the low fence with an apologetic face. Do NOT draw any cat anywhere. No text, no letters, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 'l3-gato',
    refs: ['cast.jpg'],
    prompt: `Use the characters (ANA and JOÃO) exactly as on the attached character sheet: same faces, hair, glasses, clothes and colours. ${STYLE}

SCENE (L3-GATO):
Evening in ANA's small yellow kitchen. On the table: fish, bread and a bottle of wine (blank label, no text). On the floor, a cat's bowl with milk, untouched. The kitchen window is wide open to the dark street. ANA stands looking worried, holding her phone with the screen facing her (we cannot see the screen). JOÃO (navy denim jacket, light-grey T-shirt, curly dark hair, stubble) stands in the open front door. Do NOT draw any cat anywhere. No text, no letters, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 't-aniversario',
    refs: ['cast.jpg'],
    prompt: `Use the characters (ANA, JOÃO, SENHORA MARIA, SENHOR PAULO) exactly as on the attached character sheet: same faces, hair, glasses, clothes and colours. ${STYLE}

SCENE (T-ANIVERSARIO):
A surprise birthday party in a kitchen-living room. Friends hide and wait with presents in their hands; ANA puts a cake with lit candles on the kitchen table. At the door, JOÃO has just come in and is completely surprised, mouth open. SENHORA MARIA and SENHOR PAULO (in his flat cap and ochre checked shirt) are among the guests. Balloons in plain colours. No letters on the cake, no banners, no text, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 't-festa',
    refs: ['cast.jpg', 'bairro.jpg'],
    prompt: `Use the characters (ANA and JOÃO) exactly as on the first attached character sheet; the neighbourhood outside is the one on the second attached map. ${STYLE}

SCENE (T-FESTA):
Saturday afternoon in JOÃO's big white house by the river beach. In the kitchen, ANA cuts vegetables, a little stressed but smiling. JOÃO, very busy, carries plates to an unfinished table. Through a large window: the sandy river beach, and far away the square of the neighbourhood with a small stage where musicians are setting up. Festive, happy mood. No text, no letters, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 't-presente',
    refs: ['cast.jpg', 'bairro.jpg'],
    prompt: `Use JOÃO exactly as on the first attached character sheet; the neighbourhood and red bridge are the ones on the second attached map. ${STYLE}

SCENE (T-PRESENTE):
Light rain. JOÃO (navy denim jacket, light-grey T-shirt, black trousers, red sneakers, curly dark hair, stubble) walks across the red suspension bridge over the wide river, holding an umbrella in one hand and a small plain gift bag in the other, smiling to himself. In the distance ahead of him, the square of the neighbourhood with its shops. Reflections on the wet pavement. No price tags, no text, no letters, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 't-chuva',
    refs: ['cast.jpg'],
    prompt: `Use the characters (ANA and JOÃO) exactly as on the attached character sheet: same faces, hair, glasses, clothes and colours. ${STYLE}

SCENE (T-CHUVA):
Rain and wind. Main scene: JOÃO sits in a crowded, noisy café inside the railway station, a phone pressed to his ear, covering the other ear with his hand; people talk loudly around him; rain streams down the big window. In a round inset in the upper corner: ANA at home in her yellow kitchen, phone between ear and shoulder, cooking at the stove. No departure boards, no text, no letters, no numbers, no signs, no logos anywhere.`
  },
  {
    id: 't-porto',
    refs: ['cast.jpg'],
    prompt: `Use the characters (ANA and JOÃO) exactly as on the attached character sheet: same faces, hair, glasses, clothes and colours. ${STYLE}

SCENE (T-PORTO):
Porto, a sunny day: the Douro river, colourful tall houses on the riverbank, the big iron arch bridge (Dom Luís I style). ANA and JOÃO sit at a little outdoor table of a pastelaria by the river; on the table a plate with three pastries and two coffees; a backpack with bread and cheese sticking out next to João. Happy, slightly tired. No text, no letters, no numbers, no signs, no logos anywhere.`
  }
];

// CLI args: --limit=N, --force, or explicit scene IDs
const args = process.argv.slice(2);
const force = args.includes('--force');
const limitArg = args.find(a => a.startsWith('--limit='));
const limit = limitArg ? Number(limitArg.split('=')[1]) : Infinity;
const explicitIds = args.filter(a => !a.startsWith('--'));

let targets = explicitIds.length > 0
  ? SCENES.filter(s => explicitIds.includes(s.id))
  : SCENES.filter(s => force || !fs.existsSync(path.join(OUT_DIR, `${s.id}.jpg`)));

if (Number.isFinite(limit)) targets = targets.slice(0, limit);

console.log(`Queued ${targets.length} scene(s): ${targets.map(t => t.id).join(', ')}`);

const refCache = new Map();
function loadRefBase64(filename) {
  if (!refCache.has(filename)) {
    const filePath = path.join(PILOT_DIR, filename);
    refCache.set(filename, fs.readFileSync(filePath).toString('base64'));
  }
  return refCache.get(filename);
}

let totalInTokens = 0;
let totalOutTokens = 0;
let totalThoughtTokens = 0;
let completed = 0;

async function generateOne(scene) {
  const input = [{ type: 'text', text: scene.prompt }];
  for (const ref of scene.refs) {
    input.push({
      type: 'image',
      data: loadRefBase64(ref),
      mime_type: 'image/jpeg'
    });
  }

  const body = {
    model: 'gemini-nano-banana-2.1',
    input,
    response_format: {
      type: 'image',
      mime_type: 'image/jpeg',
      aspect_ratio: '4:3',
      image_size: '1K'
    }
  };

  let res;
  for (let attempt = 1; attempt <= 3; attempt++) {
    res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'Content-Type': 'application/json',
        'Api-Revision': '2026-05-20'
      },
      body: JSON.stringify(body)
    });
    if (res.ok) break;
    const errText = await res.text();
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Auth error (${res.status}) for ${scene.id}: ${errText}`);
    }
    if (attempt === 3) {
      throw new Error(`API error (${res.status}) for ${scene.id}: ${errText}`);
    }
    await new Promise(r => setTimeout(r, 2000 * attempt));
  }

  const data = await res.json();
  let imgB64 = data.output_image?.data
    || data.outputs?.find(o => o.type === 'image')?.data;

  if (!imgB64 && Array.isArray(data.steps)) {
    for (const step of data.steps) {
      if (step.type === 'model_output' && Array.isArray(step.content)) {
        const imgBlock = step.content.find(c => c.type === 'image' && c.data);
        if (imgBlock) imgB64 = imgBlock.data;
      }
    }
  }

  if (!imgB64) {
    throw new Error(`No image returned for ${scene.id}: ${JSON.stringify(data).slice(0, 400)}`);
  }

  const outPath = path.join(OUT_DIR, `${scene.id}.jpg`);
  fs.writeFileSync(outPath, Buffer.from(imgB64, 'base64'));

  const u = data.usage || {};
  const inTok = u.total_input_tokens ?? u.input_tokens ?? 0;
  const outTok = u.total_output_tokens ?? u.output_tokens ?? 0;
  const thoughtTok = u.total_thought_tokens ?? u.thought_tokens ?? 0;
  totalInTokens += inTok;
  totalOutTokens += outTok;
  totalThoughtTokens += thoughtTok;
  completed++;

  console.log(`[${completed}/${targets.length}] ${scene.id}.jpg saved (usage: in=${inTok}, out=${outTok}, thought=${thoughtTok})`);
}

// Run with concurrency 2 to stay gentle on IPM/RPM
const queue = [...targets];
async function worker() {
  while (queue.length > 0) {
    const scene = queue.shift();
    await generateOne(scene);
  }
}

await Promise.all([worker(), worker()]);

const estInputCost = (totalInTokens / 1e6) * 1.50;
// Note: totalOutTokens in Interactions API may include image output (1120 tokens @ $30/1M) + thought/text tokens ($7.50/1M)
const estImgTokens = completed * 1120;
const estCostStandard = estInputCost + (estImgTokens / 1e6) * 30.00 + (totalThoughtTokens / 1e6) * 7.50;
console.log(`\nDone! Generated ${completed} images.`);
console.log(`Usage totals -> input: ${totalInTokens}, output: ${totalOutTokens}, thought: ${totalThoughtTokens}`);
console.log(`Estimated Standard API cost (at $1.50/1M in, $30/1M 1K-image out, $7.50/1M thought): ~$${estCostStandard.toFixed(4)}`);
