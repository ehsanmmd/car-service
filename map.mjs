import { writeFileSync } from "node:fs";
let seed = 4,
  rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let s =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 1000" preserveAspectRatio="none"><rect width="100%" height="100%" fill="#edf0f3"/>';
for (let y = -100; y < 1100; y += 160)
  for (let x = -120; x < 1150; x += 180) {
    s +=
      '<g transform="translate(' +
      x +
      " " +
      y +
      ") rotate(" +
      (rand() * 26 - 16) +
      ' 90 80)">';
    for (let i = 0; i < 180; i += 30)
      for (let j = 0; j < 160; j += 16) {
        s +=
          '<rect x="' +
          i +
          '" y="' +
          j +
          '" width="28" height="14" rx="2" fill="' +
          (rand() < 0.021 ? "#cfe8cf" : rand() < 0.2 ? "#e8ebef" : "#e4e8ec") +
          '" stroke="white" stroke-width="1.6"/>';
      }
    s += "</g>";
  }
for (let d of [
  "M110 50L380 33 327 137 228 129 202 206 152 171Z",
  "M621 285l62 -60 46 73 -22 65 -70 -14Z",
  "M0 602l226 -46 38 148 -149 36L0 729Z",
  "M491 520l70 -4 8 58 -56 16Z",
  "M797 690l92 -42 61 50 -95 70Z",
  "M789 0L960 145 1110 88V0",
  "M322 831l115 -30 75 108 -89 42Z",
])
  s += '<path fill="#b7dfbe" d="' + d + '"/>';
function road(d, color, w) {
  s +=
    '<path fill="none" stroke="' +
    color +
    '" stroke-width="' +
    w +
    '" d="' +
    d +
    '"/>';
}
road("M408 -30Q288 128 360 228T341 417T294 614T304 840L227 1020", "#92d2ee", 6);
let streets = [
  "M0 375L440 300 681 378 1130 342",
  "M-10 760L730 686 1130 711",
  "M175 0L252 410 253 810 297 1020",
  "M826 0L789 338 831 610 780 1010",
  "M0 502L475 448 1120 426",
  "M0 860L641 812 1120 850",
  "M433 0L460 432 486 694 490 1010",
  "M0 252L434 166 1099 216",
  "M702 0L749 564 706 1000",
  "M0 660L443 645 1119 566",
  "M1120 106L620 136 252 213",
  "M565 0L583 253 604 545 571 871 581 1010",
];
for (let d of streets) {
  road(d, "#d7dce2", 8);
  road(d, "white", 6);
}
let highways = [
  "M-10 320Q177 368 290 277T532 269C707 438 830 145 1140 270",
  "M314 -20C264 104 492 215 397 364S425 666 381 745L369 1030",
  "M-20 540C270 536 228 466 425 501S657 456 740 508 931 519 1140 448",
  "M-5 784Q238 837 401 747T761 744 1130 778",
  "M670 -10C592 201 591 218 662 383S575 661 653 1020",
  "M918 -10Q974 243 889 433T991 1010",
];
for (let d of highways) {
  road(d, "white", 13);
  road(d, "#f3cc86", 8);
  road(d, "#fff3ce", 2);
}
writeFileSync("public/city.svg", s + "</svg>");
