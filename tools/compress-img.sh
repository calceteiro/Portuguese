#!/bin/sh
# Сжатие иллюстраций: design/illustrations/pilot/<id>.jpg -> assets/img/<id>.webp и <id>-640.webp
# Запуск из корня репозитория: sh tools/compress-img.sh [id ...]   (без аргументов — все jpg в pilot/)
# Нужен ffmpeg. Ширина 960 (карта bairro — 1080, но не больше исходника), качество 70.
SRC=design/illustrations/pilot
OUT=assets/img
mkdir -p "$OUT"
ids="$@"
[ -z "$ids" ] && ids=$(ls $SRC/*.jpg | sed 's|.*/||; s|\.jpg$||')
for id in $ids; do
  w=960; [ "$id" = bairro ] && w=1080
  ffmpeg -v error -y -i "$SRC/$id.jpg" -vf "scale='min($w,iw)':-2:flags=lanczos" -c:v libwebp -quality 70 -compression_level 6 "$OUT/$id.webp"
  ffmpeg -v error -y -i "$SRC/$id.jpg" -vf "scale='min(640,iw)':-2:flags=lanczos" -c:v libwebp -quality 70 -compression_level 6 "$OUT/$id-640.webp"
done
ls -l $OUT | awk '{print $5, $9}'
for f in $OUT/*.webp; do printf "%s " "$f"; ffprobe -v error -show_entries stream=width,height -of csv=p=0 "$f"; done
