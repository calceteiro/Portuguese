# Промпты для Gemini

Как работать:

1. Открой **один** чат Gemini (модель с генерацией изображений). Первым сообщением вставь блок **STYLE** целиком. Gemini ответит, что понял, картинку не рисует.
2. Вторым сообщением отправь **CAST**. Получишь лист героев. Если нравится, сохрани как `cast.png`.
3. Каждый следующий промпт отправляй **в тот же чат и прикрепляй `cast.png`**. Для сцен в квартале прикрепляй и `bairro.png`. Без вложения лица «поплывут»: Gemini держит лица по картинке, а не по словам.
4. Если в картинке появились буквы, цифры или вывески, ответь в чате: `Remove all text, letters, numbers and signs. Keep everything else the same.`
5. Сохраняй под именем из заголовка (`rev12-jantar.png`…). Сжатие в webp сделает вёрстка.

Промпты на английском: так Gemini точнее. Пояснения для тебя на русском, вне блоков.

---

## STYLE: вставить первым

```
You will draw a series of illustrations for a language-learning app about everyday life in Lisbon. Every image in this chat must follow this style exactly. Do not draw anything now; reply "OK" and wait.

STYLE
- Warm flat illustration with subtle grain texture, soft shapes, clean outlines, gentle shading. Mid-century storybook feel, calm and friendly, not cartoonish and not photorealistic.
- Palette: warm cream background (#F6EFE4), terracotta, ochre yellow, azulejo blue (#2F5D8C), sage green, soft coral; dark charcoal for lines. No neon colours, no pure black backgrounds.
- Setting cues of Lisbon where they fit: blue-and-white azulejo tiles on façades, cream and pastel buildings with wrought-iron balconies, black-and-white wavy calçada pavement, terracotta roofs, a yellow tram, the river Tagus.
- People: adults with natural proportions, expressive but simple faces, diverse and realistic body types.
- Composition: one clear scene, the main characters in the middle third, readable at small phone size (about 340 px wide). Leave calm areas, no clutter.
- The image must contain NO text of any kind: no letters, no words, no numbers, no signs, no shop names, no price tags, no menus, no clock digits, no logos. Signs and boards may exist only as blank coloured shapes.
- Opaque background, never transparent.
- Default aspect ratio 4:3, landscape, unless a prompt says otherwise.
```

---

## CAST: лист героев (пилот 1/3)

Файл: `cast.png`. Пропорции 3:2.

```
Character reference sheet, aspect ratio 3:2, in the STYLE above. All characters stand in one row, full body, facing the viewer at three-quarter angle, on the plain cream background with a soft floor shadow. Even spacing, no overlap, no scenery, no text, no names, no labels. From left to right:

1. ANA — 25, Russian woman living in Lisbon, university student who works afternoons in a café. Slim, average height. Straight light-brown hair to the shoulders, usually in a low ponytail with a few loose strands. Grey-blue eyes, light skin, faint freckles, thin round tortoiseshell glasses. Wears a mustard-yellow knitted cardigan over a white T-shirt, dark-blue jeans, white sneakers, a canvas tote bag on her shoulder. Calm, slightly shy smile.

2. JOÃO — 22, Portuguese man from Lisbon, engineer. Tall and lanky. Short dark-brown curly hair, short stubble beard, warm brown eyes, olive skin. Navy-blue denim jacket over a light-grey T-shirt, black trousers, red sneakers. Holds a smartphone. Open, cheerful grin.

3. SENHORA MARIA — about 55, Portuguese doctor, Ana's neighbour, cheerful and hard-working. Medium height, a little plump. Dark hair with a streak of grey, pulled up in a bun. Brown eyes, olive skin, small gold earrings. Terracotta wrap dress with a sage-green cardigan, comfortable shoes. Big warm smile.

4. SENHOR PAULO — about 58, Maria's husband, calm and kind, broad-shouldered and strong. Grey hair, thick grey moustache, brown eyes, olive skin. Wears a dark-grey flat cap, an ochre checked shirt with rolled sleeves, brown trousers. Relaxed, quiet expression, hands in pockets.

5. THEIR TWO CHILDREN — a boy about 9 with a green hoodie and messy dark hair, and a girl about 7 with two dark braids and a coral dress. They stand in front of Maria and Paulo.

6. ANA'S CAT — a big, fat, old black cat with round green eyes and a slightly grumpy face, sitting at Ana's feet.

7. PAULO'S DOG — a medium-sized black dog with floppy ears and a red collar, sitting at Paulo's feet. It must look clearly different from the cat.

8. THE WAITER of the café on the square — about 50, bald with a short dark beard, white shirt, black waistcoat, a white cloth over his forearm, standing at the far right.

These are the recurring characters of the whole series. In every later image keep their faces, hair, glasses, clothes and colours exactly as on this sheet.
```

**Rita (позже).** Подруга Аны из тем 1.5, 2.1–2.4 (переименована из Maria 30.11). В пилот и на лист не входит. Когда понадобится, отдельным промптом с прикреплённым `cast.png`:

```
Add one new character in the same style as the attached sheet, standing alone on the cream background, full body, no text: RITA — 24, Portuguese, Ana's friend and fellow student. Short, energetic. Black wavy hair in a short bob, dark eyes, light-brown skin, small hoop earrings. Sage-green oversized shirt over a coral top, wide beige trousers, yellow sneakers, a crossbody bag. Lively, talkative expression. She must look clearly different from Ana and from Senhora Maria.
```

---

## BAIRRO: карта квартала Аны (пилот 2/3)

Файл: `bairro.png`. Пропорции 4:5, портрет. Расклад важен: поверх карты вёрстка поставит кнопки. Если какое-то место уехало из своей зоны, переспроси: `Move the [place] to the [zone]. Keep everything else.`

```
Illustrated map of a small Lisbon neighbourhood, aspect ratio 4:5 portrait, in the STYLE above. Bird's-eye view from a high angle (about 45 degrees), like a cosy picture map. Buildings are drawn as small 3D houses so each place is recognisable by its shape. No text, no labels, no numbers, no street names, no compass letters. Only a few tiny people, no recognisable characters.

Layout, divide the image mentally into a 3 x 3 grid:

TOP ROW
- Top-left: a hospital — a larger white building with a red-cross shape on the roof (no letters).
- Top-centre: THE SQUARE (praça) with black-and-white wavy calçada pavement. On its north side a small railway station with a clock without numbers and a train at the platform. A bus stands at the edge of the square. On the square: a café-pastelaria with an outdoor terrace, small round tables, an awning in azulejo blue and a TV visible through its window (this is the main café of the neighbourhood); a small shop with a striped awning; a small empty stage for a concert.
- Top-right: the university — a long classical building with columns and a courtyard; one wing with tall windows is the library.

MIDDLE ROW
- Middle-left: a green park with trees, a pond and benches.
- Centre: ANA'S STREET (rua do jardim), running from the square down towards the river, lined with trees. On it, side by side:
  - All houses on this street share one style on purpose: cream walls, white doors, blue window frames. They differ by shape and size, not by colour.
  - ANA'S BUILDING: an old four-storey apartment building with azulejo-blue tiles, white doors and blue window frames, a small balcony with a black cat on it;
  - MARIA'S HOUSE next door: a small old two-storey house, same white doors and blue window frames, with a large garden full of yellow flowers behind a low fence; a red-collared black dog in the garden; an old beige car in front.
  - An old red car parked in the street.
  - The street ends at the corner described below; draw each place only once.
- Middle-right: a cinema with a plain marquee (blank, no letters) and a small restaurant with a terrace.

THE CORNER where Ana's street meets the riverside road (lower centre): a small white church with a bell tower on the corner; next to it a small café with two tables outside; next to the café a pharmacy with a green cross shape; next to the pharmacy a bus stop with a shelter.

BOTTOM ROW, along the riverside road from left to right in this exact order: the small white church, then a museum (a building with columns and a dome), then a metro entrance (a staircase going down under a red-and-white awning, no letter), then the supermarket.
- Bottom-left: a red suspension bridge starts right next to the museum and crosses the wide river.
- The river Tagus fills the bottom edge of the image. Here it is very wide, an estuary just before it meets the ocean (like at Belém and Algés): a stone riverside promenade with lamps, small boats and a yellow ferry, the far bank low on the horizon, and only at the far right a hint of the open sea beyond the river mouth. It is a river, not an ocean coast: no big waves, no cliffs.
- Bottom-right: a small sandy beach at the water's edge of the river with a few umbrellas, and behind it a large white house with a terrace (João's house).
- These are the only two cafés on the map: the café-pastelaria on the square and the small café at the corner by the church. Do not add other cafés.
- Near the river on the left, a tiny old house with a vine on the wall (the grandparents' house).

Warm late-afternoon light. Calm, readable, uncluttered. Absolutely no text anywhere.
```

---

## REV12-JANTAR: ужин у сеньоры Марии (пилот 3/3)

Файл: `rev12-jantar.png`. Прикрепи `cast.png`.

```
Use the characters exactly as on the attached character sheet. Scene in the STYLE above, aspect ratio 4:3.

Evening dinner in SENHORA MARIA's old, cosy house. Inside view of a kitchen opening into a dining room. A big wooden table with many chairs. On the table: a pot of soup, bowls, a loaf of bread, a piece of cheese, a jug of water and glasses.

- SENHORA MARIA stands by the stove, ladling soup, smiling.
- ANA (mustard cardigan, round glasses) and JOÃO (navy denim jacket) stand at the table with her, João holds a bowl.
- SENHOR PAULO, in his flat cap, is at the door on the right, putting on his jacket to go out.
- PAULO'S DOG (black, red collar) sleeps on a small dog bed by the window.
- Through the window: a dark blue evening street, cold outside (people in coats, breath steam), warm yellow light inside. The window frames are blue, the door is white.

Do not include the children, and do not include Ana's cat. No text, no letters, no numbers anywhere.
```

---

# Остальные картинки по приоритету

Рисовать после одобрения пилота. Везде прикрепляй `cast.png`. Где сказано «+ bairro», прикрепи и `bairro.png`.

## Приоритет 1: сводные главы

### REV16-CIDADE: день в городе (+ bairro)

```
Use the characters exactly as on the attached character sheet; the neighbourhood is the one on the attached map. Scene in the STYLE above, aspect ratio 4:3.

Inside a small, charming shop near the river. Through the shop window you can see the river and the red bridge. On a wooden table in the middle: several hats (one of them a black hat) and several backpacks in different colours (green, white, brown). ANA, in her mustard cardigan and round glasses, holds an open wallet and looks at the backpacks. A friendly middle-aged shop assistant stands behind the counter.

Do not show which item she buys. No price tags, no text, no letters, no numbers.
```

### REV08-VIAGEM: отель у моря

```
Use the characters exactly as on the attached character sheet. Scene in the STYLE above, aspect ratio 4:3.

A room in a small, old seaside hotel in a Portuguese town (not Lisbon). The room is surprisingly big, with two new beds with white sheets. An open window shows the beach and the sea very close. On a small table: two folded city maps (blank, no lines of text), two newspapers (blank grey blocks, no text) and JOÃO's smartphone. The bathroom door is closed.

ANA lies on one bed reading a book, a bit tired after the journey. JOÃO stands by the open window, cheerful, looking at the beach.

No text, no letters, no numbers anywhere.
```

### REV04-DIA: утро Аны

Решено 30.11 (`plan.md`, раздел 2): мать с Аной не живёт — семья живёт на той же улице, мама зашла утром на чай; машина на улице — мамина.

```
Use the characters exactly as on the attached character sheet; the neighbourhood is the one on the attached map. Scene in the STYLE above, aspect ratio 4:3.

Morning in ANA's small yellow kitchen. ANA'S MOTHER (about 50, Russian, a school teacher, short light hair, a grey cardigan, kind face), who has dropped in for morning tea, sits at the table with a cup of tea and bread with butter. ANA, with her tote bag on her shoulder, is about to leave. A house key lies on the table. Through the window: the square with a bus and the small railway station, and her mother's small car parked in the street.

No text, no letters, no numbers anywhere.
```

## Приоритет 2: сцены `Diálogos`

Во всех сценах «ты» — это зритель. Вид из-за плеча или только твои руки, без лица. Ана и Жуан здесь не участвуют, им лист не нужен (кроме `conhecer`, если гостиная Жуана).

### DLG-CAFE

```
Scene in the STYLE above, aspect ratio 4:3. First-person view: we stand at the counter of a Lisbon pastelaria in the morning; only the viewer's hands rest on the marble counter. Behind the counter a friendly barista with an apron looks at us, waiting for the order. A glass display with pastéis de nata and other pastries, an espresso machine, azulejo tiles on the back wall. No takeaway cups, no payment terminal, no price tags, no text, no letters, no numbers.
```

### DLG-CAIXA

```
Scene in the STYLE above, aspect ratio 4:3. Over-the-shoulder view of a shop till in a small Lisbon clothes shop. A young cashier looks up from the till with a polite smile. On the counter the viewer's hands put down one folded sweater. Paper bags hang on a hook. The till screen is a blank glowing rectangle. No card, no cash, no text, no letters, no numbers.
```

### DLG-RUA

```
Scene in the STYLE above, aspect ratio 4:3. Rossio square in Lisbon on a sunny afternoon: black-and-white wavy calçada pavement, a fountain, a tall column, pastel buildings. A friendly passer-by (man, about 40, with a shopping bag) has just turned around towards the viewer, listening. Far in the background, a street corner with traffic lights. No arrows, no metro sign, no text, no letters, no numbers.
```

### DLG-TRANSPORTE

```
Scene in the STYLE above, aspect ratio 4:3. Inside a Lisbon metro station: a ticket window with a clerk behind the glass, the viewer's hand holding a blank green travel card. Through the exit at the back, a yellow city bus waits in the sunny street. No text on the bus, no destination boards, no signs, no letters, no numbers.
```

### DLG-CONHECER

Можно прикрепить `cast.png` и поставить сцену в гостиной Жуана: тогда это его день рождения из темы 1.4.

```
Scene in the STYLE above, aspect ratio 4:3. A birthday party in a bright Lisbon living room, guests talking with glasses in their hands, a cake on a table in the background. In front, a young man (MIGUEL, about 25, short black hair, green shirt, friendly smile) holds out his hand towards the viewer to say hello; only the viewer's hand is visible, about to shake his. No banners, no "happy birthday" letters, no text, no numbers.
```

### DLG-FARMACIA

```
Scene in the STYLE above, aspect ratio 4:3. Inside a small Lisbon pharmacy: wooden shelves with plain coloured boxes (no labels), a green cross shape glowing on the wall. Behind the counter a pharmacist in a white coat, about 45, glasses on a chain, looks at the viewer with attention. The counter is empty. No prescriptions, no text, no letters, no numbers.
```

### DLG-RESTAURANTE

```
Scene in the STYLE above, aspect ratio 4:3. A Portuguese restaurant at lunchtime. A waiter in a white shirt gestures towards a free table for two by the window. On the neighbouring table: a small plate of bread, olives and cheese. A clay water jug on the free table. No menus with writing, no food on the viewer's plate, no text, no letters, no numbers.
```

### DLG-TALHO

```
Scene in the STYLE above, aspect ratio 4:3. Saturday morning at the butcher's counter inside a Portuguese supermarket. A butcher in a white coat and cap stands behind a glass display of meat and whole chickens, looking up as if calling the next customer. A small queue of people holds little paper tickets. The ticket display above is a blank red rectangle. No numbers anywhere, no text, no letters.
```

### DLG-TASCA

```
Scene in the STYLE above, aspect ratio 4:3. A simple, cheerful Lisbon tasca at lunchtime: azulejo tiles on the walls, paper tablecloths, a fan, a TV in the corner showing a blank green football pitch. The owner, about 60, with an apron and a notepad, comes to a table where two friends sit (we see only the viewer's hands on the paper tablecloth and the friend opposite). No chalkboard, no menu, no food on the table yet, no text, no letters, no numbers.
```

## Приоритет 3: `Leituras`

### L1-CASA

```
Use the characters exactly as on the attached character sheet. Scene in the STYLE above, aspect ratio 4:3.

ANA's small bedroom in the afternoon. The window is open; ANA'S big fat black cat sits on the window sill, very content. ANA sits on the bed, tired, talking on her phone. Down in the street, seen through the window, the neighbour's black dog with a red collar. No text, no letters, no numbers.
```

### L2-VIZINHA

Кота в кадре нет: он и есть загадка эпизода.

```
Use the characters exactly as on the attached character sheet. Scene in the STYLE above, aspect ratio 4:3.

SENHORA MARIA's big, beautiful garden full of yellow flowers, behind her old house with white doors and blue windows. SENHORA MARIA stands among the flowers with her hands on her hips, half-smiling, half-annoyed, looking towards the fence. ANA leans over the low fence with an apologetic face. Do NOT draw any cat. No text, no letters, no numbers.
```

### L3-GATO

Кота в кадре нет, фото в телефоне не видно.

```
Use the characters exactly as on the attached character sheet. Scene in the STYLE above, aspect ratio 4:3.

Evening in ANA's small yellow kitchen. On the table: fish, bread and a bottle of wine. On the floor, a cat's bowl with milk, untouched. The kitchen window is wide open to the dark street. ANA stands looking worried, holding her phone with the screen facing her (we cannot see the screen). JOÃO stands in the open front door. Do NOT draw any cat anywhere. No text, no letters, no numbers.
```

## Приоритет 4: тексты тем

### T-ANIVERSARIO: день рождения Жуана (1.4)

```
Use the characters exactly as on the attached character sheet. Scene in the STYLE above, aspect ratio 4:3.

A surprise birthday party in a kitchen-living room. Friends hide and wait with presents in their hands; ANA puts a cake with lit candles on the kitchen table. At the door, JOÃO has just come in and is completely surprised, mouth open. SENHORA MARIA and SENHOR PAULO are among the guests. Balloons in plain colours. No letters on the cake, no banners, no text, no numbers.
```

### T-FESTA: праздник у Жуана (0.9) (+ bairro)

```
Use the characters exactly as on the attached character sheet; the neighbourhood is the one on the attached map. Scene in the STYLE above, aspect ratio 4:3.

Saturday afternoon in JOÃO's big white house by the river beach. In the kitchen, ANA cuts vegetables, a little stressed but smiling. JOÃO, very busy, carries plates to an unfinished table. Through a large window: the beach, and far away the square of the neighbourhood with a small stage where musicians are setting up. Festive, happy mood. No text, no letters, no numbers.
```

### T-PRESENTE: подарок через мост (1.10) (+ bairro)

```
Use the characters exactly as on the attached character sheet; the neighbourhood is the one on the attached map. Scene in the STYLE above, aspect ratio 4:3.

Light rain. JOÃO walks across the red bridge over the river, holding an umbrella in one hand and a small gift bag in the other, smiling to himself. In the distance ahead of him, the square of the neighbourhood with its shops. Reflections on the wet pavement. No price tags, no text, no letters, no numbers.
```

### T-CHUVA: дождь (1.7)

```
Use the characters exactly as on the attached character sheet. Scene in the STYLE above, aspect ratio 4:3.

Rain and wind. Main scene: JOÃO sits in a crowded, noisy café inside the railway station, a phone pressed to his ear, covering the other ear with his hand; people talk loudly around him; rain streams down the big window. In a round inset in the upper corner: ANA at home in her yellow kitchen, phone between ear and shoulder, cooking at the stove. No departure boards, no text, no letters, no numbers.
```

### T-PORTO: поездка в Порту (2.2)

```
Use the characters exactly as on the attached character sheet. Scene in the STYLE above, aspect ratio 4:3.

Porto, a sunny day: the Douro river, colourful tall houses on the riverbank, the big iron arch bridge. ANA and JOÃO sit at a little outdoor table of a pastelaria by the river; on the table a plate with three pastries and two coffees; a backpack with bread and cheese sticking out next to João. Happy, slightly tired. No text, no letters, no numbers.
```

### T-ESTACAO: встреча на станции (2.4)

Решено 30.11: познакомились раньше, в университете; на станции у них начинается роман. Станция провинциальная, не в квартале и не в Лиссабоне; утро.

```
Use the characters exactly as on the attached character sheet. Scene in the STYLE above, aspect ratio 4:3.

A cold Friday morning at a small provincial railway station. Empty tracks, no train. Many people wait on the platform in coats and scarves, looking at their phones and the empty tracks. ANA, with a travel bag, stands alone, tired after a long wait. Next to her, JOÃO (they know each other a little from the university, not a couple yet) is holding up his car keys with a friendly, helpful smile. The station clock has no numbers. No departure boards, no text, no letters, no numbers.
```

---

## Если что-то не так

- **Лицо не похоже на лист:** `Make [ANA] look exactly like on the attached character sheet: same face, hair, glasses and clothes.`
- **Появился текст:** `Remove all text, letters, numbers and signs. Keep everything else the same.`
- **Слишком мелко для телефона:** `Zoom in: make the main characters bigger, fewer background details.`
- **Не тот стиль:** вставь блок STYLE ещё раз и попроси перерисовать.
