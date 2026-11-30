# Глоссарий RU → EN для перевода тем курса

Собран из уже переведённых тем (0.1–0.6, шпаргалка, Conjugador), интерфейса
(`applyLang()`, `TENSES`, главная) и `VOCAB_EN`. Если в уже переведённой теме
написано иначе, чем здесь, прав глоссарий (и надо поправить тему), но не
наоборот — кроме строк, помеченных «как в 0.5/0.6».

Вставляется в Gemini целиком вместе с `gemini-prompt.md` и json темы.

## Стиль

* **Британский или нейтральный английский:** colour, aeroplane, memorise,
  learn, maths, neighbourhood, “the Portuguese” (о людях). Кавычки — `‘…’`
  для слов и значений (‘to be’), `“…”` для реплик и цитат. Тире в тексте —
  `—` (с пробелами), диапазоны — `0.1–0.4`.
* **Обращение к ученику — на «you», повелительное наклонение:** «Нажми» →
  “Tap”, «Запомни» → “Remember”, «Проговори вслух» → “Say it aloud”. Не
  “the learner”, не “we” там, где в русском «ты». «Мы разберём» → “we’ll
  cover” (так в русском и сказано).
* **Тон:** разговорный, ровный, без восклицаний и без школьной сухости;
  длина фразы примерно как в русском. Короткие `<li>` остаются короткими.
* **Португальское не переводится и не меняется:** слова в `<span class="pt">`,
  `.se`, `.es`, `.m`, `.f`, слова вне тегов (`o lápis`), названия вроде
  “Palavras 13”, “Regra”, “Textos”, “Exercícios” — как есть. В заголовках
  вида `Palavras 13 · Profissões — профессии` оставь португальскую часть,
  замени русскую: `Palavras 13 · Profissões — professions`.
* **Имена героев:** Ana, João, Maria, Paulo (не «Ана», не «Жуан»). Имена
  в репликах: `<b>Ана:</b>` → `<b>Ana:</b>`. Безымянные: Продавец →
  Shopkeeper, Официант → Waiter, Продавщица → Shop assistant,
  Сотрудник/работник → Clerk / Assistant (по сцене), Прохожий → Passer-by.
  Русские имена *в учебных примерах* — как есть, латиницей.
* **Единицы и деньги:** «центов» → cents (как в 0.6), «евро» → euros;
  числа и «€» не трогать.
* **Русские реалии заменяй английскими эквивалентами**, а не объясняй
  по-русски (см. раздел «Адаптация» в промпте).

## Устройство курса

| RU | EN |
|---|---|
| Блок 0 · A1 · 16 тем | Block 0 · A1 · 16 topics |
| ОСНОВА / НАСТОЯЩЕЕ / ПРОШЕДШЕЕ / РАСШИРЕНИЕ | BASE · FOUNDATIONS / PRESENTE · PRESENT / PASSADO · PAST / EXPANSÃO · EXPANSION |
| тема 0.7 | topic 0.7 |
| глава / сводная глава (Revisão) | chapter / review chapter |
| правило · тексты · задания | rule · texts · exercises |
| Regra / Textos / Exercícios | Regra / Textos / Exercícios (не переводятся, подпись под ними — `rule`, `texts`, `exercises`) |
| Verificar · Проверить / Подсказка / Показать ответы | Verificar · Check / Hint / Show answers |
| Seguinte · дальше | Seguinte · next |
| ← Все темы | ← All topics |
| ✓ пройдено | ✓ done |
| Показать перевод / Скрыть перевод | Show translation / Hide translation |
| Нажми на любое португальское слово, чтобы увидеть перевод | Tap any Portuguese word to see its translation |
| Почему так: | Why it works this way: |
| Переделай фразу | Change the sentence |
| Не помню | I don’t remember |
| шпаргалка | cheat sheet |
| словарь / Dicionário | the dictionary / Dicionário |
| спрягатель / Conjugador | the conjugator / Conjugador |
| Повторение / Repetição | phrase review / Repetição |
| набор слов (Palavras N) | word set |
| текст для чтения (Texto) | text (Texto) |
| диалог (Diálogo) | dialogue (Diálogo) |
| ловушка (`.trap`) | trap (в начале: `<b>Trap.</b>` / `<b>Two traps.</b>`; так же Three traps, как в 0.6) |
| подсказка (`.tip`) | tip (`<b>How to drill it.</b>` — как в 0.6) |
| А в Бразилии | And in Brazil |
| как в Бразилии / бразильский вариант | the Brazilian way / Brazilian Portuguese |

## Времена и формы (как в `TENSES` и Conjugador)

| RU | EN |
|---|---|
| Presente · настоящее время | Presente · present |
| Pretérito perfeito · прошедшее (сделал) | Pretérito perfeito · past, finished (I did) |
| Imperfeito · прошедшее фоном (делал) | Imperfeito · past as background (I was doing, used to do) |
| Futuro · будущее (сделаю) | Futuro · future (I will do) |
| Condicional · «сделал бы» | Condicional · ‘I would do’ |
| Conjuntivo | the subjunctive (Conjuntivo) |
| Infinitivo pessoal | the personal infinitive |
| Imperativo | the imperative |
| Particípio | the participle |
| лицо (1-е, 2-е, 3-е) | person (first, second, third) |
| единственное / множественное число | singular / plural |
| «я», «ты», «он/она», «мы», «они» (формы) | I, you (tu), he / she / you (você), we, they |
| вежливое «вы» (você, o senhor) | polite ‘you’ (você, o senhor) |
| «ты» (tu) vs «вы» (você) | informal ‘you’ (tu) vs polite ‘you’ (você) |
| спряжение (1-е, 2-е, 3-е) | conjugation (first / -ar, second / -er, third / -ir) |
| окончание | ending |
| основа | stem |
| правильный / неправильный глагол | regular / irregular verb |
| связка («есть», «быть») | the verb ‘to be’, the copula (в тексте для ученика лучше просто “to be”) |
| ser — «быть насовсем» | ser — ‘to be’ for what doesn’t change |
| estar — «быть сейчас, где» | estar — ‘to be’ for state and location |
| ближайшее будущее | the near future |

## Грамматика

| RU | EN |
|---|---|
| род, мужской / женский | gender, masculine / feminine |
| артикль (определённый / неопределённый) | article (definite / indefinite) |
| множественное число | plural |
| согласование по роду и числу | agreement in gender and number |
| существительное / прилагательное / глагол / наречие | noun / adjective / verb / adverb |
| местоимение (личное, притяжательное, указательное) | pronoun (personal, possessive, demonstrative) |
| предлог / слияние предлога с артиклем | preposition / contraction (de + o = do) |
| отрицание / вопрос | negation / question |
| ударение / ударный / безударный слог | stress / stressed / unstressed syllable |
| знак ударения | accent mark |
| носовой звук | nasal sound |
| безударные гласные съедаются | unstressed vowels are swallowed (reduction) |
| буквосочетание (диграф) | letter combination (digraph) |
| падеж | case (в русской части: “Russian has cases; Portuguese has none”) |
| вид (совершенный/несовершенный) | aspect (perfective / imperfective) — для английского читателя чаще объяснять через пример, не термином |

## Транскрипция (`.tr`, `span.ru` в примерах, `.sound-say`)

Русская практическая транскрипция («у медику») **не переводится, а
переписывается английской**: ударный слог — ЗАГЛАВНЫМИ, слоги — через дефис.

| Русское | Английское |
|---|---|
| а / ы (безударное) | ah / uh (`proo-fuh-SOR`); как в 0.6 допустимо `eh` в `ah-leh-MOWNG` |
| у | oo |
| и | ee |
| о | oh (ударное: OH) / oo (безударное, как «у») |
| э, е | eh |
| ей, ай | ay (`PAYSH`, `LAYT`) |
| ой | oy (`NOYT`) |
| ау носовое (ão) | owng (`ah-vee-OWNG`, `shtah-SOWNG`) |
| ай носовое (ãe, em) | ayng (`OH-mayng`) |
| н носовое на конце слога | ng (`bong DEE-ah`) — «согласной там нет», как сказано в 0.3 |
| ш | sh |
| ж | zh (`LOH-zhah`; в пояснении: ‘the s of measure’) |
| нь | ny (`VEE-nyoo`) |
| ль | ly (`trah-BAH-lyoo`) |
| р (картавое rr) | rr (`rroo`) |
| з | z |

Сравнения с русским звуком в пояснениях («как “ль” в “лью”») адаптируй
к английскому: ‘like the lli in million’, ‘like the ni in onion’, ‘the s of
measure’, ‘close to English -ing, but with no g’. Если подходящего
английского аналога нет — скажи об этом прямо (‘no English equivalent;
the Spanish ñ is closest’). Пример должен реально работать для
англоговорящего; если не знаешь такого — поставь `"flag"`.

## Мелочи, где уже решили

* **«Хлеб»** в `dois pães` → loaves (‘two loaves’); просто «хлеб» —
  “bread”.
* **Преподаватель / учитель** (`professor/a`) → teacher (`A mãe é
  professora` — “Mum is a teacher”); **aluno** → pupil; **estudante** →
  student.
* **Мама / папа** → Mum / Dad (британский вариант, как в “Mum is…”).
* **Дом, комната (sala)** → house, living room; **кухня** → kitchen.
* **“Португалец / португальский”** (`português`) → Portuguese (man; the
  language); во мн. ч. — the Portuguese.
* **Москва / Лиссабон** → Moscow / Lisbon (`Moscovo` — PT-вариант, остаётся
  в `.pt`; `Moscou` — бразильское).
* **«Дорогой / недорогой»** → expensive / cheap; «вещи» → things.
* **Приветствия:** `Bom dia!` в русском переводе → “Good morning!”;
  `Boa tarde` → “Good afternoon”; `Olá` → “Hi!” / “Hello!”;
  `Obrigado/a` → “Thank you”.
* **Разговорное «Ну что ж», «Ага»** → “Well”, “Right”, “Yes” по смыслу.
