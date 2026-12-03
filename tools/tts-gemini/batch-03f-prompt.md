# Задание для Gemini: партия 3f — диалоги тем 0.1–0.4 и главы rev04 (34 реплики)

Скопируй в Gemini всё, что ниже черты. 34 реплики = 34 файла (= 34 запроса из 100 в день; вместе с партией 3d — 93, укладываются в один день). Это первые диалоги курса — их видят все новички, поэтому они важнее хвоста 3d, если день один и квоты не хватит: сначала 3f. Это часть В из `batch-03-prompt.md`; реплики сверены с `index.html` 3.12 — 34 из 34 слово в слово. Готовые файлы — в `audio/batch-03f/`.

---

Продолжаем озвучку учебного курса **европейского португальского (Португалия, Лиссабон, pt-PT)**. Бразильский вариант не подходит ни в одной реплике.

## Голоса — один голос на роль, пол обязателен

Роль в таблице = персонаж **с полом**. У двух собеседников в одном диалоге голоса **всегда разные**. Голоса те же, что в партиях 3a–3e; если ты озвучиваешь не через API, а в чате, возьми ближайший по полу и возрасту и **не меняй его между диалогами**.

| роль | кто | пол | возраст | голос Gemini | манера |
|---|---|---|---|---|---|
| `ana-f` | Ana, студентка | женский | ~24 | pt-pt-tutor-1 | тёплый, живой, молодой |
| `joao-m` | João, инженер | мужской | ~30–33 | pt-pt-advisor-6 | дружелюбный, обычный городской |
| `empregado-m` | официант | мужской | ~50 | pt-pt-advisor-5 | приветливый (тот же, что в `cafe`) |
| `homem-m` | незнакомый мужчина на улице | мужской | ~44 | pt-pt-tutor-7 | спокойный, вежливый |
| `maria-f` | Maria, соседка | женский | ~55 | pt-pt-concierge-2 | светлый, приветливый |
| `paulo-m` | Paulo, сосед, муж Марии | мужской | ~58 | **новый мужской голос pt-PT, не advisor-5, advisor-6 и не tutor-7**; если другого мужского pt-PT нет — pt-pt-tutor-7 | спокойный, басовитый, домашний. Напиши, какой голос взял |

## Произношение (проверь на первом файле)

- `-s` в конце слова и перед согласной — «ш»: `dois`, `cêntimos`, `estação` (≈ «шта-»); перед гласной — «з»: `dois euros`.
- Безударные гласные редуцированы: `telefone` ≈ «тлфо́н», `pequeno` ≈ «пкэ́ну»; `obrigado/obrigada` — безударные почти пропадают.
- `de`, `te` — «ды», не «джи»; `Faz favor` — одной фразой, как говорят официанты в Лиссабоне.
- Лиссабонская интонация.

## Темп и звук

- Темп примерно 80–85 % обычной речи, как в прошлых партиях (они одобрены): разборчиво для начинающих, без пауз между словами.
- Без музыки и эффектов. Не читай вслух `id`, имена говорящих и номера.
- 0,2 с тишины в начале, 0,3 с в конце.
- **mp3, моно, 44,1 кГц, 64 кбит/с**, имя файла — ровно `id` + `.mp3`.

Текст не меняй: ни слов, ни пунктуации. Если в слове сомневаешься в произношении, напиши отдельно.

## Реплики (34)

### alfabeto · тема 0.1 · диалог 1 (Ana — ana-f, Empregado — empregado-m)

| id | роль | текст |
|---|---|---|
| alfabeto-d1-01 | ana-f | Bom dia! |
| alfabeto-d1-02 | empregado-m | Bom dia! Faz favor? |
| alfabeto-d1-03 | ana-f | Um café, por favor. |
| alfabeto-d1-04 | empregado-m | Com açúcar? |
| alfabeto-d1-05 | ana-f | Não, obrigada. Quanto é? |
| alfabeto-d1-06 | empregado-m | São setenta cêntimos. |
| alfabeto-d1-07 | ana-f | Aqui está. Obrigada, adeus! |

### acento · тема 0.2 · диалог 1 (Ana — ana-f, João — joao-m)

| id | роль | текст |
|---|---|---|
| acento-d1-01 | ana-f | Olá, bom dia! |
| acento-d1-02 | joao-m | Bom dia! Tudo bem? |
| acento-d1-03 | ana-f | Tudo bem, obrigada. E tu? |
| acento-d1-04 | joao-m | Tudo bem. A aula é aqui? |
| acento-d1-05 | ana-f | Não, a aula é na sala dois. |
| acento-d1-06 | joao-m | Ah, obrigado! Até logo. |
| acento-d1-07 | ana-f | Até logo! |

### nasais · тема 0.3 · диалог 1 (Ana — ana-f, Homem — homem-m)

| id | роль | текст |
|---|---|---|
| nasais-d1-01 | ana-f | Desculpe! A estação é aqui? |
| nasais-d1-02 | homem-m | Bom dia. Não, a estação é na praça do mercado. |
| nasais-d1-03 | ana-f | Ah! E o autocarro? |
| nasais-d1-04 | homem-m | O autocarro é aqui, com o jardim. |
| nasais-d1-05 | ana-f | Muito obrigada! |
| nasais-d1-06 | homem-m | De nada. Até logo! |

### digrafos · тема 0.4 · диалог 1 (Maria — maria-f, Paulo — paulo-m; соседи Аны)

| id | роль | текст |
|---|---|---|
| digrafos-d1-01 | maria-f | Olá! A chave da casa? |
| digrafos-d1-02 | paulo-m | A chave está na cozinha, na mesa. |
| digrafos-d1-03 | maria-f | E a roupa da filha? |
| digrafos-d1-04 | paulo-m | Está na caixa, com a roupa do filho. |
| digrafos-d1-05 | maria-f | Ah, bem. E o almoço? |
| digrafos-d1-06 | paulo-m | O almoço é na praça, com a mãe. |
| digrafos-d1-07 | maria-f | Muito bem! Um chá, por favor. |

### rev04 · тема 0.1–0.4 (сводная) · диалог 1 (Empregado — empregado-m, Ana — ana-f)

| id | роль | текст |
|---|---|---|
| rev04-d1-01 | empregado-m | Boa tarde! Faz favor? |
| rev04-d1-02 | ana-f | Boa tarde. Sopa e peixe com arroz, por favor. |
| rev04-d1-03 | empregado-m | Com pão? |
| rev04-d1-04 | ana-f | Sim, com pão e manteiga. E água, por favor. |
| rev04-d1-05 | empregado-m | E um café? |
| rev04-d1-06 | ana-f | Não, obrigada. Um chá, por favor. |
| rev04-d1-07 | empregado-m | Um chá. Muito bem! |

Итог — 34 файла mp3.
