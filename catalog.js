// 教具清單。新增教具：檔案放 tools/，縮圖放 thumbs/<id>.png，在這裡加一行，再改 version.js。
// swap：同一份教具檔開成不同題目時要換掉的文字（找不到會直接報錯，不會默默開錯題）
// hide：教具自己的畫筆、截圖等按鈕，教具箱已有共用的，所以藏起來
// clear：教具裡「全部清空」的按鈕，按下時教具箱的筆跡也一起清掉
const CUBE = "const KIND='cube', OUT=6;", WAVE = "const MODE='travel';", WAVE_HIDE = '#pen,#cp';
self.CATALOG = [
  { id: 'multimeter', name: '三用電表', file: 'multimeter.html', hide: '#mOp,#mMk,#bClr,#bShot,#bFull', clear: '#bEmpty',
    swap: [['const TOP=window===top?8:66;', 'const TOP=8;']] },
  { id: 'tetra-ab', name: '正四面體電阻', file: 'resistor.html', swap: [[CUBE, "const KIND='tetra', OUT=1;"]] },
  { id: 'cube-ag', name: '正立方體電阻 AG', file: 'resistor.html' },
  { id: 'cube-ac', name: '正立方體電阻 AC', file: 'resistor.html', swap: [[CUBE, "const KIND='cube', OUT=2;"]] },
  { id: 'cube-ab', name: '正立方體電阻 AB', file: 'resistor.html', swap: [[CUBE, "const KIND='cube', OUT=1;"]] },
  { id: 'wave-travel', name: '兩列波疊加', file: 'wave.html', hide: WAVE_HIDE },
  { id: 'wave-fixed', name: '固定端反射', file: 'wave.html', hide: WAVE_HIDE, swap: [[WAVE, "const MODE='fixed';"]] },
  { id: 'ripple', name: '水波干涉', file: 'ripple.html', hide: WAVE_HIDE },
  { id: 'em-wire', name: '磁場：立體轉平面', file: 'em-wire.html' },
  { id: 'em-two', name: '磁場：兩導線合成', file: 'em-two.html' },
];
