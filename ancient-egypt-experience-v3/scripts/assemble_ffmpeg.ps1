# Phone-compatible ffmpeg assembly pipeline for KHEMET Ancient Egypt scroll website
# Requires ffmpeg and ffprobe installed in PATH.

$ErrorActionPreference = "Stop"
$RawDir = Join-Path $PSScriptRoot "..\assets\videos\raw"
$OutDir = Join-Path $PSScriptRoot "..\assets\videos"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$s1 = Join-Path $RawDir "shot-01.mp4"
$s2 = Join-Path $RawDir "shot-02.mp4"
$s3 = Join-Path $RawDir "shot-03.mp4"
$s4 = Join-Path $RawDir "shot-04.mp4"

foreach ($f in @($s1, $s2, $s3, $s4)) {
    if (-not (Test-Path $f)) {
        Write-Host "Waiting for raw clip: $f" -ForegroundColor Yellow
        Write-Host "Generate the 4 raw clips in Wan2GP (Profile 5, 832x480) and place them in $RawDir"
        exit 0
    }
}

$Master16x9 = Join-Path $OutDir "khemet-desktop-16x9.mp4"
$Master9x16 = Join-Path $OutDir "khemet-mobile-9x16.mp4"

Write-Host "Stitching 16:9 desktop scroll master (H.264 Main, yuv420p, -g 24, +faststart)..."
ffmpeg -y `
  -i $s1 -i $s2 -i $s3 -i $s4 `
  -filter_complex "[0:v][1:v]xfade=transition=fade:duration=0.6:offset=4.4[v01];[v01][2:v]xfade=transition=fade:duration=0.6:offset=8.8[v02];[v02][3:v]xfade=transition=fade:duration=0.6:offset=13.2,format=yuv420p[v]" `
  -map "[v]" -an `
  -c:v libx264 -profile:v main -level 3.1 -crf 22 -g 24 -keyint_min 24 -movflags +faststart `
  $Master16x9

Write-Host "Creating 9:16 mobile blur-fill fallback (720x1280, yuv420p, +faststart)..."
ffmpeg -y -i $Master16x9 `
  -filter_complex "[0:v]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,boxblur=20:5[bg];[0:v]scale=720:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuv420p[v]" `
  -map "[v]" -an `
  -c:v libx264 -profile:v main -level 3.1 -crf 23 -g 24 -keyint_min 24 -movflags +faststart `
  $Master9x16

Write-Host "Probing outputs..."
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,pix_fmt,width,height,duration -of default=noprint_wrappers=1 $Master16x9
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,pix_fmt,width,height,duration -of default=noprint_wrappers=1 $Master9x16
Write-Host "Done! Desktop & mobile scroll masters ready in $OutDir" -ForegroundColor Green
