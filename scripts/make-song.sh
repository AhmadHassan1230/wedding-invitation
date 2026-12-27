#!/bin/bash
# The invitation's music: the chorus (0:45–1:33) three times, joined where bar matches bar.
#   bash scripts/make-song.sh "path/to/Rangi Sari Chunariya.mp3"
set -e
S="$1"; A=44.97; L=47.93; P=47.63; J="acrossfade=d=0.3:c1=qsin:c2=qsin"
ffmpeg -loglevel error -y -ss $A -t $L -i "$S" -ss $A -t $L -i "$S" -ss $A -t $P -i "$S" \
  -filter_complex "[0][1]${J}[a];[a][2]${J},volume=-2.9dB,afade=t=in:d=0.12,afade=t=out:st=142.83:d=0.06[o]" \
  -map "[o]" -map_metadata -1 -ar 44100 -c:a aac -b:a 112k -movflags +faststart "$(dirname "$0")/../public/audio/song.m4a"
