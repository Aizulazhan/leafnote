<script setup>
// Repeatable, hand-placed silhouettes keep the scene stable between renders.
const woods = [
  [630,150,0.48],[646,148,0.62],[663,148,0.36],[866,115,0.46],[891,116,0.7],
  [907,121,0.46],[1013,126,0.66],[1028,126,0.98],[1047,130,0.64],
  [1111,111,0.72],[1127,110,1.18],[1148,117,0.88],[1165,107,1.46],[1194,106,1.03]
]
const flowers = Array.from({ length: 85 }, (_, i) => ({
  x: 985 + ((i * 97) % 221), y: 184 - ((i * 41) % (14 + i * 97 % 221 * 0.29)),
  size: .28 + (i * 11 % 19) / 24
}))
</script>

<template>
  <svg class="meadow" aria-hidden="true" viewBox="0 0 1200 184" preserveAspectRatio="none">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stop-color="#c5e1da"/><stop offset=".62" stop-color="#f9f5d9"/>
      </linearGradient>
      <linearGradient id="mist">
        <stop stop-color="#e5f0df"/><stop offset=".22" stop-color="#e5f0df" stop-opacity=".95"/>
        <stop offset=".56" stop-color="#eef2d9" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="grass" x2=".25" y2="1">
        <stop stop-color="#bdd680"/><stop offset="1" stop-color="#6eae78"/>
      </linearGradient>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/>
      </filter>
      <g id="tree">
        <path fill="#285f4f" d="M-2 0L-1-38H2L2 0Z"/>
        <path fill="currentColor" d="M0-69Q-4-60-9-48L-6-49L-14-33L-9-35L-18-16Q-14-16-11-18L-19-7Q-2-3 18-8L11-21L16-20L9-37L12-36L6-51L8-50Z"/>
        <path opacity=".14" fill="#f8ffad" d="M0-69L-9-48L-6-49L-14-33L-9-35L-18-16L-11-18L-19-7L-3-12L-7-14L1-25L-5-24L0-39L-4-37Z"/>
      </g>
      <g id="bloom"><path stroke="#acd37f" d="M0 0L2 11"/><path fill="#fffce5" d="M0-1Q2-5 3-2Q5-1 2 1Q3 4 0 3Q-2 5-2 1Q-6-1-3-2Q-3-5 0-1"/><circle fill="#ffbe46" r="1.45"/></g>
      <path id="bird" d="M0 0Q5 0 9 5Q10 0 16-2" fill="none" stroke="#355e4f" stroke-linecap="round" stroke-width="2"/>
    </defs>
    <path fill="url(#sky)" d="M0 0H1200V184H0Z"/>
    <circle class="sun" cx="804" cy="70" r="45" fill="#ffda81"/>
    <g fill="#fffef1" opacity=".84">
      <path d="M410 60Q422 52 449 53Q449 48 462 45C465 29 495 25 506 42Q521 38 530 51Q549 50 562 59Z"/>
      <path d="M987 36Q995 30 1010 30Q1020 18 1030 23Q1049 4 1068 26Q1086 26 1098 35Z"/>
      <path d="M692 54Q706 47 716 50Q731 38 744 51L795 54Z"/>
    </g>
    <path fill="#aecfc1" d="M0 155L356 103Q408 90 449 99C515 110 562 65 610 70S684 108 725 96Q791 69 836 84C898 82 941 38 996 56S1083 96 1200 30V184H0Z"/>
    <path fill="#87b5a3" d="M307 140Q418 80 535 114C620 135 679 76 731 84S812 122 881 99S941 65 1013 83S1125 45 1200 58V184H307Z"/>
    <path fill="#639989" d="M764 133Q839 90 867 89Q946 108 1000 84T1108 72Q1152 72 1200 40V184H764Z"/>
    <path fill="#77ab89" d="M0 162C160 134 252 153 369 120S560 73 740 129L912 184H0Z"/>
    <path fill="#d6df98" d="M234 181Q362 118 513 128C647 147 701 90 841 119L1067 184H234Z"/>
    <path fill="#93be73" d="M505 184Q680 108 788 130L1030 184Z"/>
    <path fill="url(#grass)" d="M662 184C810 141 810 97 987 112Q1123 115 1200 90V184Z"/>
    <g v-for="([x,y,s], i) in woods" :key="x" :transform="`translate(${x} ${y}) scale(${s})`">
      <use href="#tree" :color="['#377865','#275f53','#4b8769'][i % 3]"/>
    </g>
    <g transform="translate(918 70)">
      <path fill="#c27143" d="M44-3H53V22H44Z"/><path fill="#8d4931" d="M43-5H54V-1H43Z"/>
      <path fill="#fff7d9" d="M0 18L15 0H57V44H0Z"/>
      <path fill="#edc883" d="M30 19H70V44H30Z"/>
      <path fill="#a74e2f" d="M-6 23L14-2H56L76 23H29L14 5L-1 23Z"/>
      <path fill="#e57c4e" d="M15-2H56L74 20H32Z"/>
      <path fill="#594f40" d="M10 44V29Q14 24 19 29V44ZM39 28H47V36H39ZM55 28H63V36H55ZM12 15H17V21H12Z"/>
      <path fill="none" stroke="#e9dcc3" d="M43 28V36M59 28V36M39 32H47M55 32H63"/>
      <path fill="#5b9250" d="M-16 46Q-15 34-6 38Q2 29 8 45ZM52 45Q55 37 63 40Q72 26 80 39Q94 37 96 46Z"/>
    </g>
    <path fill="#f8e6ae" d="M927 114Q853 125 916 134C998 147 862 157 854 184H754C826 149 976 146 896 135Q831 123 935 114Z"/>
    <path fill="#5d9d67" d="M0 169C208 142 246 184 394 148S648 135 779 184H0Z"/>
    <path fill="#438560" d="M246 184Q351 135 449 155T674 184Z"/>
    <path fill="#45845d" d="M871 184Q981 135 1054 135Q1120 123 1200 81V184Z"/>
    <path fill="#266348" d="M986 184Q1095 154 1134 132Q1164 109 1200 112V184Z"/>
    <g v-for="({x,y,size},i) in flowers" :key="i" :transform="`translate(${x} ${y}) scale(${size})`">
      <use v-if="i%3" href="#bloom"/><circle v-else r="2.5" fill="#ffdb70"/>
    </g>
    <g fill="#fff7bd">
      <circle v-for="n in 52" :key="n" :cx="435+n*113%272" :cy="158+n*37%30" :r=".5+n%4*.47"/>
    </g>
    <use href="#bird" transform="translate(636 35) rotate(-10)"/>
    <use href="#bird" transform="translate(666 50) scale(.7)"/>
    <use href="#bird" transform="translate(683 23) scale(.83) rotate(-8)"/>
    <path fill="url(#mist)" d="M0 0H1200V184H0Z"/>
    <path filter="url(#grain)" opacity=".13" d="M0 0H1200V184H0Z"/>
  </svg>
</template>
