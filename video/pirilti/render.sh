#!/usr/bin/env bash
# Pırıltı short: render frames, stems, mix and encode the 1080x1920 MP4.
# Narration (audio/narration.mp3) was generated with ElevenLabs eleven_v4 (voice "Mahidevran", Turkish, audio tags for
# tone: calm/curious, worried for the lost rabbit, warm storytelling for the ending).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p frames
node render.js video 1080x1920 frames 30 0 34 > frames/log_a.txt 2>&1 &
node render.js video 1080x1920 frames 30 34 67 > frames/log_b.txt 2>&1 &
wait
node render.js audio 540x960 audio 67
ffmpeg -y -i audio/narration.mp3 -i audio/music.wav -i audio/paper.wav -filter_complex "\
[0]aresample=48000,pan=stereo|c0=c0|c1=c0,loudnorm=I=-16:TP=-2:LRA=11,aresample=48000,apad=whole_dur=67,asplit=2[v1][v2];\
[2]volume=-6.7dB[p];[1][p]amix=inputs=2:normalize=0:duration=longest,volume=-6dB[bg];\
[bg][v1]sidechaincompress=threshold=0.04:ratio=3:attack=60:release=700[bgd];\
[bgd][v2]amix=inputs=2:normalize=0:duration=longest,atrim=0:67,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,\
afade=t=in:d=0.3,afade=t=out:st=65.2:d=1.8[out]" -map "[out]" -c:a pcm_s16le audio/mix.wav
ffmpeg -y -framerate 30 -i frames/f_%05d.jpg -i audio/mix.wav \
  -vf "fade=t=in:d=0.4,fade=t=out:st=65.6:d=1.4,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv" \
  -c:v libx264 -profile:v high -preset slow -crf 22 -maxrate 12M -bufsize 24M -g 30 -bf 2 -c:a aac -b:a 192k -ar 48000 -ac 2 -shortest -movflags +faststart pirilti_short.mp4
