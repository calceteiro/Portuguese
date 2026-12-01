# Задание для Gemini: проба «один запрос — целый текст главы» (2 запроса)

Скопируй в Gemini всё, что ниже черты. 2 запроса = 2 файла: текст сводной главы 0.9–0.12 и текст главы 0.13–0.16, по 4 абзаца каждый. Потом скрипт режет каждый файл на 4 части (`rev12-t-01..04`, `rev16-t-01..04`) по трём самым длинным паузам — поэтому пауза между абзацами должна быть заметно длиннее, чем между фразами. Готовые файлы — в `audio/batch-split-test/`.

---

Продолжаем озвучку учебного курса **европейского португальского (Португалия, Лиссабон, pt-PT)**. Бразильский вариант не подходит ни в одной фразе.

## Голос

Один голос на оба файла: **`narrador`, тот же, что в партии текстов тем** (рассказчица учебного текста). Женский, 35–45 лет, тёплый, спокойный, отчётливый, как диктор аудиокниги. Если тот же голос недоступен, возьми ближайший европейский женский и напиши мне, какой взял.

## Произношение (проверь на первом файле)

- `-s` в конце слова и перед согласной — «ш»: `estão`, `livros`, `mesas`.
- Безударные гласные редуцированы: `telefone` ≈ «тлфо́н», `pequeno` ≈ «пкэ́ну».
- `de`, `te` — «ды», не «джи»; `-te` в конце почти без гласной.
- Лиссабонская интонация.

## Темп и паузы — главное в этой пробе

- Тот же темп, что в партии текстов тем (его уже одобрили): разборчиво для начинающих, без пауз между словами.
- После точки внутри абзаца — обычная пауза рассказчика, около 0,5 с.
- **Между абзацами — длинная пауза, 2 секунды тишины.** Абзацы ниже разделены строкой `[PAUSA 2 s]`: её не читать вслух, на её месте — тишина.
- Без музыки и эффектов. Не читай вслух `id`, номера и пометки в квадратных скобках.
- 0,2 с тишины в начале, 0,3 с в конце.
- **mp3, моно, 44,1 кГц, 64 кбит/с**, имя файла — ровно `id` + `.mp3`.

Текст не меняй: ни слов, ни пунктуации.

## Запрос 1 — `rev12-t-all`

Hoje o jantar é em casa da senhora Maria. A casa é perto da praia. É velha, mas é muito bonita: as portas são brancas e as janelas são azuis. Na sala há uma mesa grande e muitas cadeiras.

[PAUSA 2 s]

A senhora Maria é portuguesa, de Lisboa. É médica e é uma mulher alegre e trabalhadora. Hoje está cansada: tem muito trabalho no hospital. O marido, o senhor Paulo, é calmo e simpático. Tem um carro velho e um cão preto. Os miúdos não estão em casa: estão em casa do primo.

[PAUSA 2 s]

A Ana e o João estão na cozinha com a senhora Maria. A Ana tem muita fome, e o João tem sede. A sopa está pronta, mas o pão ainda não está. O senhor Paulo tem pressa: o jogo é hoje, no café da praça.

[PAUSA 2 s]

Na rua está frio, mas em casa não. O cão está na cama, perto da janela. A sopa é muito boa, e o jantar é alegre. A gente está bem aqui. A Ana tem razão: a casa não é grande, mas a família é. Boa noite!

## Запрос 2 — `rev16-t-all`

São dez horas da manhã. A Ana está na paragem do autocarro, ao lado da farmácia. O autocarro é às dez e um quarto, mas não está ninguém na paragem. Se calhar não há autocarro hoje? Há, sim: é sempre às dez e um quarto.

[PAUSA 2 s]

Na cidade, a Ana está numa loja perto do rio. Esta loja é pequena, mas é muito boa. Em cima da mesa há chapéus e mochilas. Aquele chapéu ali, o preto, é bonito, mas o preço não é bom: são trinta euros. Esta mochila verde é de vinte e cinco euros. A Ana tem trinta euros na carteira: a mochila é da Ana, e o troco é cinco euros.

[PAUSA 2 s]

Ao meio-dia, a Ana está no café da praça com o João. O café e um pão são dois euros e cinquenta. O João nunca tem dinheiro, mas hoje tem. O almoço é com ele!

[PAUSA 2 s]

À tarde não há aula. A Ana e o João estão pela cidade. O museu é ao lado da ponte, entre a igreja e a estação do metro. Dentro do museu está calor, mas lá fora está frio. Às seis da tarde, a Ana está em casa. O gato está na cama. A Ana não tem pressa, e o gato também não.
