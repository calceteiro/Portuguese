# Иллюстрации: как сжать и подключить

Исходники (jpg из Gemini) лежат в `design/illustrations/out/` (актуальные версии; `pilot/` — первые версии пилота, не трогать); в `assets/` они не попадают. В приложение идут только `assets/img/<id>.webp` (до 960 px по ширине, карта — до 1080, но не шире исходника) и `<id>-640.webp` для `srcset`.

## Сжатие одной командой

Из корня репозитория, нужен `ffmpeg`:

```powershell
sh tools/compress-img.sh rev12-jantar
```

Без аргументов сжимает все jpg из `design/illustrations/out/`. Если ученик перегенерировал картинку под тем же id, положи новый jpg поверх старого в `out/` и запусти команду с этим id; потом бампни `IMG_CACHE` в `sw.js` (`portuguese-img-v1` → `v2`), иначе у тех, кто уже открывал страницу, останется старый файл из кэша.

## Подключение новой картинки

1. `<figure class="scene-img"><img src srcset sizes loading="lazy" decoding="async" width height alt data-en-alt><figcaption data-en="…">…</figcaption></figure>` — образец в `screen-rev12` перед `.mini-text`.
2. `node tools/check.js`: проверка 16 следит, что файлы есть, каждый используется, у `img` есть `alt`, `data-en-alt`, `width`, `height`.
3. Карту квартала (`screen-bairro`) и список мест правит массив `PLACES` в `index.html` (координаты в %).
