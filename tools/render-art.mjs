// Run npm run art to reproduce the PNGs. Geometry is rasterized offline at 2x.
import { mkdir, copyFile } from "node:fs/promises";
import { createRequire } from "node:module";
import sharp from "sharp";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as lucide from "lucide-react";
import { glyphs } from "../components/glyphs.ts";

const directory = "public/art";
await mkdir(directory, { recursive: true });

function raster(width, height, drawing, scale = 2) {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}"
    viewBox="0 0 ${width} ${height}" fill="none" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
  return sharp(Buffer.from(markup)).png({ palette: true, colours: 256, dither: 0, effort: 8 });
}

const indigo = ["#4445de", "#adaeff", "#eceeff", "#2c2d97"];
const teal = ["#047a63", "#6ad5b6", "#d9faf0", "#133c3b"];
const blue = ["#245ea9", "#92bcf6", "#e7f2ff", "#163968"];
const copper = ["#bd4b1c", "#ffad72", "#ffebd6", "#873113"];
const white = "#ffffff";
const ink = "#161d31";
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const group = (transform, body) => `<g transform="${transform}">${body}</g>`;
const place = (x, y, body, scale = 1) => group(`translate(${x} ${y}) scale(${scale})`, body);
const fade = (opacity, body) => `<g opacity="${opacity}">${body}</g>`;
const path = (d, color, weight = 1, fill = "none", dash = "") =>
  `<path d="${d}" stroke="${color}" stroke-width="${weight}" fill="${fill}" stroke-dasharray="${dash || "none"}"/>`;
const dot = (x, y, radius, fill, stroke = fill) =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="${stroke}" />`;
const box = (x, y, w, h, r, fill, stroke = "none", weight = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`;
const iso = (body) => group("matrix(1 -.5 1 .5 0 0)", body);
const cross = (x, y, tone) => place(x, y, path("M-4 0H4M0-4V4", tone, 1.2));
const terminalSign = (tone) => path("M-20-13-6 0-20 13M2 12H20", tone, 5);

// A tile with two independently shaded sides and a planar drawing on top.
function plate(palette, r, depth, face, drawing = "") {
  const [tone, edge, soft, dark] = palette;
  return group("scale(" + r / 100 + ")", [
    path(`M-100 0v${depth}l100 50v-${depth}Z`, tone, 1.3, face === tone ? dark : soft),
    path(`M100 0v${depth}l-100 50v-${depth}Z`, tone, 1.3, face === tone ? tone : edge),
    path("M-100 0 0-50 100 0 0 50Z", tone, 1.4, face),
    iso(drawing),
  ].join(""));
}

function layers(palette = indigo) {
  const [tone, light, soft] = palette;
  return [
    place(0, 27, plate(palette, 90, 8, tone)),
    place(0, 4, plate(palette, 90, 7, soft)),
    path("M-90-18V26M90-18V26M0 26V72", tone, 1, "none", "2 4"),
    place(0, -22, plate(palette, 90, 7, white,
      box(-38, -38, 76, 76, 4, white, tone, 1.4) +
      box(-38, -38, 21, 76, 3, tone) +
      box(-10, -31, 40, 20, 2, soft, light) +
      path("M-8-3H29M-8 6H14M-8 15H24M-8 24H8", tone, 3) +
      path("M-32-29h9m-9 7h6", white, 2))),
  ].join("");
}

function terminal(palette = teal) {
  const [tone, light, soft] = palette;
  const panel = (x, y, face, detail) => place(x, y, group("skewY(10)",
    box(-83, -46, 162, 98, 8, light, tone, 1.4) +
    box(-79, -49, 162, 98, 7, face, tone, 1.4) +
    path("M-78-30H82", tone, 1.2) +
    range(3, (i) => dot(-68 + i * 8, -39, 2, face === ink ? light : tone)) + detail));
  return panel(26, -21, soft, "") + panel(5, -9, white, "") +
    panel(-18, 4, ink,
      place(-42, 7, terminalSign("#66f4c8"), .9) +
      range(5, (i) =>
        box(-6 + (i % 3 ? 9 : 0), -14 + i * 10, [60, 28, 40, 48, 21][i], 3, 1.5,
          ["#7aedd1", "#a3adfc", "#d4deed", "#7aedd1", "#e5edfc"][i])) +
      box(65, 36, 10, 3, 1, light));
}

function flow(palette = blue) {
  const [tone, , soft] = palette;
  const marks = [
    path("M-10-15 17 0-10 15Z", tone, 3, tone),
    path("M-18-12h36m-36 12h36m-36 12h22", tone, 6),
    path("m-8-16-16 16 16 16M8-16l16 16-16 16", tone, 6),
    path("m-17 1 11 11 24-25", white, 7),
  ];
  return path("M-106 0 0-53 106 0 0 53Z", tone, 2) +
    path("M-100 0H100M0-50V50", tone, 1, "none", "3 5") +
    range(4, i => place([-106, 0, 0, 106][i], [0, -53, 53, 0][i],
      plate(palette, 45, 17, [white, soft, white, tone][i], marks[i]))) +
    [-55, 55].map(x => dot(x, -25.5, 3, white, tone) + dot(x, 25.5, 3, tone)).join("");
}

async function banner(name, [tone], drawing) {
  const grid = range(14, (i) => {
    const x = -384 + i * 64;
    return path(`M${x} 0l360 180M${x} 180l360-180`, tone, .8);
  });
  const traces = path("M0 47h78l81 40M480 134h-62l-81-40M36 149l62-31h63M446 23l-62 31h-63", tone, 1.2) +
    path("M41 83h44l96 48M454 92h-45l-96-48", tone, 1, "none", "3 5") +
    dot(78, 47, 3, white, tone) + dot(418, 134, 3, tone) +
    cross(64, 107, tone) + cross(349, 151, tone) + cross(164, 24, tone) + cross(426, 65, tone);
  const subject = place(240, 88, drawing, .94);
  await raster(480, 180, fade(.2, grid) + fade(.7, traces) + subject)
    .toFile(directory + "/" + name + ".png");
  // At phone widths the fine grid competes with the subject. Keep just the signal paths.
  await sharp(await raster(480, 180, fade(.55, traces) + subject).toBuffer()).resize(320)
    .toFile(directory + "/" + name + "-compact.png");
}

await banner("templates", indigo, layers());
await banner("prompts", teal, terminal());
await banner("workflows", blue, flow());

// A pluggable module with a puzzle piece on the lid and two rows of pins.
function skillModule() {
  const [tone, edge, soft] = copper;
  const socket = plate(copper, 100, 12, soft, box(-42,-42,84,84,5,white,tone,1.5));
  const contacts = range(8, i => {
    const d = 18 + i * 9;
    return path(`M${d} ${51-d/2}v10l12 6m${-2*d-12} -16v10l-12 6`, tone, 3);
  });
  const puzzle = path("M-32-32h22c-8-25 28-25 20 0h22v22c25-8 25 28 0 20v22H10c8-25-28-25-20 0h-22V10c25 8 25-28 0-20Z", white, 2, white);
  return place(0, 14, socket + contacts) +
    path("M-79-26v40M79-26v40M0 14v40", tone, 1.5, "none", "3 4") +
    place(0, -17, plate(copper, 80, 15, edge)) +
    place(0, -30, plate(copper, 80, 12, tone, puzzle));
}
await banner("skills", copper,
  place(-125, -19, plate(copper, 35, 15, white, terminalSign(copper[0]))) +
  place(128, 19, plate(copper, 33, 16, copper[2], path("M-22 0H22M0-22V22", copper[0], 7))) +
  skillModule());
await raster(160,160,place(80,78,skillModule(),.78)).toFile(directory+"/skill-mark.png");
await workbench("skill", copper, place(0,0,skillModule(),.73) +
  place(78,-22,plate(copper,30,20,white,path("M0-26V19M-18 2 0 20 18 2", copper[0], 8))));

// The centre of the board is clear for live search. Only the outer rails carry hardware.
function moduleStack(x, y, scale, symbol, palette = indigo) {
  const [tone, light, soft] = palette;
  return place(x, y,
    fade(.22, place(0, 27, plate(palette, 102, 3, light))) +
    plate(palette, 100, 19, soft) +
    range(11, i => path(`M${9 + 7 * i} ${51 - 3.5 * i}v11`, tone, 2)) +
    range(3, i => dot(-86 + i * 10, 17 + 5 * i, 2.2, i ? white : tone, tone)) +
    place(0, -26, plate(palette, 100, 12, white, box(-39, -39, 78, 78, 7, soft, light))) +
    place(0, -51, plate(palette, 76, 11, tone, symbol)), scale);
}

function board() {
  const [tone, light, soft] = indigo;
  const mesh = range(40, i => {
    const x = -1024 + i * 64;
    return path(`M${x} 0l1000 500M${x} 500l1000-500`, tone, .8);
  });
  const rail = [
    path("M-12 140 164 228 345 138 284 107M0 416l170-85 235 117 134-67", tone, 1.4),
    path("M-50 214 252 365 165 409 346 500M-40 347 390 132", tone, 1.4),
    path("M0 440 309 285M96 105l280 140-303 152m144-102 59-30", tone, 1.2, "none", "4 6"),
    path("M346 400l74 37 72-36M0 463l105-53 181 90M300 504l75-37", tone, 1.2),
    range(4, i => place(0, i * 9, path("M-15 306 88 357 256 273 362 326", tone, .8))),
    [[345,138],[165,409],[390,132],[105,410],[362,326],[492,401],[96,105]].map(
      ([x,y],i) => dot(x,y,3.8,i % 2 ? white : tone,tone)).join(""),
    cross(46,235,tone) + cross(300,192,tone) + cross(320,352,tone),
  ].join("");
  const mirror = (body) => group("translate(1440) scale(-1 1)", body);
  const chip = (x, y, r) => place(x, y, plate(indigo, r, 27, white,
    box(-25, -25, 50, 50, 4, soft, tone, 3)));
  return fade(.13, mesh) + fade(.7, rail + mirror(rail)) +
    fade(.7, range(3, i => place(0, i * 8, path("M335 440 450 497 601 422H858l150 75 110-55", tone)))) +
    chip(330, 421, 43) + chip(1106, 425, 31) + chip(1372, 118, 26) + chip(74,114,29) +
    place(20, 361, plate(indigo, 66, 22, soft)) + place(1416, 364, plate(indigo, 82, 16, soft)) +
    moduleStack(171, 264, 1.11, path("M-24-17-5 0-24 17M12-20V20", white, 8)) +
    moduleStack(1265, 273, 1.1, path("M-12-17-30 0-12 17M12-17 30 0 12 17M4-24-4 24", white, 5)) +
    place(310, 157, plate(indigo, 30, 18, soft)) + place(1135, 162, plate(indigo, 36, 21, white)) +
    place(731, 464, plate(indigo, 45, 17, white, box(-24,-24,48,48,3,tone)));
}

await raster(1440, 500, board()).toFile(directory + "/board.png");

// The small home illustrations have their own silhouettes and omit the routing grid.
const template = place(80, 83, plate(indigo, 69, 10, indigo[1]) +
  place(0,-18,plate(indigo,69,10,white,box(-35,-32,70,23,4,indigo[0]) +
    box(-35,-3,31,34,4,indigo[2],indigo[0],2) + box(3,-3,32,34,4,indigo[2],indigo[0],2))));
const prompt = place(78,78,group("skewY(10)",
  box(-56,-48,118,92,9,teal[1],teal[0],2) + box(-61,-43,118,92,8,ink,teal[0],2) +
  path("M-60-23H56",teal[0],2) + range(3,i=>dot(-49+i*9,-33,2,teal[1])) +
  place(-5,12,terminalSign("#66f4c8"),1.3)));
const workflow = place(80,76,path("M-47 4 0-28 47 4 0 32Z",blue[0],3) +
  place(0,-33,plate(blue,31,20,blue[0])) + place(42,0,plate(blue,31,20,white)) +
  place(-42,0,plate(blue,31,20,blue[2])) + place(0,33,plate(blue,31,20,blue[0])));
await raster(480,160,template+place(160,0,prompt)+place(320,0,workflow)).toFile(directory+"/formats.png");

// Build cards show tools in use. Each scene fits a 320 × 132 work surface.
async function workbench(name, [tone], drawing) {
  const traces = path("M0 39h54l44 22M320 95h-47l-55-27M31 108l48-24h32M294 27l-44 22h-35",tone,1.15)
    + dot(54,39,2.4,white,tone) + dot(273,95,2.4,tone)
    + cross(76,19,tone) + cross(45,76,tone) + cross(243,113,tone) + cross(283,58,tone);
  const grid = range(16,i=>place(i*38-260,0,path("M0 0l264 132M0 132l264-132",tone,.7)));
  await raster(320,132,fade(.105,grid)+fade(.65,traces)+place(160,66,drawing))
    .toFile(directory+"/build-"+name+".png");
  await sharp(await raster(224,132,place(112,66,drawing)).toBuffer()).resize(224)
    .toFile(directory+"/build-"+name+"-compact.png");
}

// A form assembled from three independently mounted input rails.
await workbench("template", indigo, plate(indigo,90,9,indigo[2]) +
  iso(range(3,i=>place(-43,-40+i*29,
    box(0,0,86,22,3,indigo[1],indigo[0],1.2) +
    box(-4,-4,86,22,3,white,indigo[0],1.2) +
    box(2,2,11,10,2,indigo[0]) + box(19,5,28+i*8,4,2,indigo[1]) +
    path("M67 7h8M71 3v8",indigo[0],1.8)))) +
  place(45,-25,plate(indigo,26,14,indigo[0],path("M-24 0h48M0-24v48",white,8))));

// A live terminal sitting on a keyboard with an insertion caret.
await workbench("prompt", teal,
  group("skewY(9)", path("M-51 17h116L43 44H-73v-5Z",teal[0],1.5,teal[1]) +
    path("M-51 12h116L43 39H-73Z",teal[0],1.4,teal[2]) +
    group("skewX(-38)",range(2,i=>range(10,j=>box(-31+j*10,20+i*6,7,3,1,teal[0])))) +
    box(-53,-49,119,72,5,teal[1],teal[0],1.4) + box(-57,-46,119,72,5,ink,teal[0],1.5) +
    range(3,i=>dot(-48+i*7,-38,1.6,teal[1])) +
    path("M-56-31H61","#40586a",1) +
    path("M-42-17l6 5-6 5M-30-8h8","#66f4c8",2.5) +
    box(-14,-14,44,4,2,white) + box(35,-14,12,4,2,teal[1]) +
    box(-42,1,25,4,2,teal[1]) + box(-12,1,35,4,2,white) + box(28,-2,2,10,0,"#66f4c8")));

// A signal passes through a three-stage pipeline on different elevations.
const stage = (x,y,face,sign) => place(x,y,plate(blue,34,18,face,sign));
await workbench("workflow",blue,
  path("M-66 16l47 23 85-43M-66 10l47 23 85-43",blue[0],1.5) +
  path("M-66 10v-22l63-31 63 31v22",blue[0],1.2,"none","3 4") +
  dot(-3,-43,3.5,white,blue[0]) + dot(-19,36,4,blue[0]) +
  stage(-66,2,white,path("M-16-22l36 22-36 22Z",blue[0],4,blue[0])) +
  stage(0,17,blue[0],path("M-23-21H23M-23 0H23M-23 21H8",white,8)) +
  stage(66,-15,white,path("M-25 0l17 17 33-37",blue[0],9)));

// Account screens share a docking plate with a distinct tool mounted on each one.
function indexFiles() {
  const leaf = (x,y,color) => place(x,y,group("skewY(17)",
    box(-68,-55,136,90,7,white,color,2) + box(-55,-43,26,6,2,color) +
    range(3,i=>box(-55,-24+i*12,86-i*10,4,2,indigo[1]))));
  return plate(indigo,125,11,indigo[2]) +
    leaf(23,-42,teal[0]) + leaf(2,-28,blue[0]) + leaf(-19,-14,indigo[0]) +
    group("skewY(17)",path("M-91 19V-30h55l13 11h81v55H-91Z",indigo[0],2,indigo[0]) +
      path("M58-19l22-20v53L58 36Z",indigo[0],2,indigo[3]) +
      box(-77,-8,32,8,2,white) + range(4,i=>box(19+i*7,16,3,11,1,indigo[1])));
}
const keyFace = dot(-18,-18,20,"none",white) +
  path("M-4-4L32 32M14 14l10-10M25 25l9-9",white,6) +
  dot(-18,-18,16,indigo[0],white) + dot(-18,-18,12,white) + dot(-18,-18,7,indigo[0]);
const accountFace = dot(0,-15,14,white) + path("M-29 26q0-24 29-24t29 24Z",white,2,white);
const mailFace = box(-35,-24,70,48,3,white) + path("M-35-23L0 4 35-23",indigo[0],4);
const resetFace = path("M-25-6v-8a25 25 0 0 1 50 0v8",white,6) +
  box(-34,-8,68,43,5,white) + dot(0,9,6,indigo[0]) + box(-3,9,6,14,1,indigo[0]);
function dock(sign,accent) {
  return plate(indigo,126,12,indigo[1]) +
    place(0,-15,plate(indigo,126,13,white,range(4,i=>place(-40+i*26,36,box(0,0,14,4,1,indigo[1]))))) +
    range(3,i=>place(57-i*13,22+i*6.5,dot(0,0,2.4,i?indigo[0]:teal[0]))) +
    place(0,-40,plate(indigo,99,15,indigo[2])) +
    place(0,-67,plate(indigo,99,14,indigo[0],sign)) +
    place(87,-17,plate(teal,39,22,teal[0],accent));
}
const checkMark = path("M-24-2l16 16 32-32",white,8);
const plusMark = path("M-24 0H24M0-24V24",white,8);
const arrowMark = path("M-26 0H24M4-21L25 0 4 21",white,8);
for (const [name,subject] of [
  ["login",dock(keyFace,arrowMark)],["signup",dock(accountFace,plusMark)],
  ["forgot",dock(mailFace,arrowMark)],["reset",dock(resetFace,checkMark)],
  ["library",indexFiles()],
]) {
  const grid = range(18,i=>place(-380+i*48,0,path("M0 0l720 360M0 360l720-360",indigo[0],.85)));
  const routes = path("M0 89h60l87 44M440 232h-65l-74-37M0 275h78l75-38M440 91h-67l-63 32",indigo[0],1.6) +
    path("M0 182l79 39 61-30M440 150l-60 30-73-36M60 10l95 48v30M352 350l-70-35v-49",indigo[0],1.2,"none","4 5") +
    cross(121,282,indigo[0]) + cross(334,56,indigo[0]) + cross(58,160,indigo[0]) +
    [[60,89],[375,232],[78,275],[373,91],[79,221],[380,180],[155,58],[282,315]].map(([x,y],i) =>
      dot(x,y,4.2,i%2?white:indigo[0],indigo[0])).join("");
  await raster(440,360,fade(.105,grid)+fade(.65,routes)+place(220,204,subject,1.14))
    .toFile(directory+"/"+name+".png");
}

// A circuit fragment for the compact settings preview. Keep its left edge clear for the label.
const mesh = range(16,i=>place(-320+i*43,0,path("M0 0l570 285M0 285l570-285",indigo[0],.85)));
const pins = range(4,i=>place(i*11,i*5.5,dot(0,0,2.1,i===3?teal[0]:indigo[0])));
await raster(350,112,fade(.105,mesh) + fade(.65,
  path("M350 30h-68l-76 38h-58M323 112l-61-31h-60l-60 30M182 0l54 27h114",indigo[0],1.3) +
  path("M350 65h-51l-71 36h-87L0 30M294 0l-51 25h-51L142 0",indigo[0],1,"none","3 4") +
  dot(148,68,4,white,indigo[0]) + dot(236,27,3,indigo[0]) + dot(299,65,3,teal[0])) +
  place(264,63,plate(indigo,49,12,white) + place(0,-11,plate(indigo,49,14,indigo[0],terminalSign(white))) +
    place(34,0,plate(teal,17,19,teal[0])) + place(-42,10,pins,.75)))
  .toFile(directory+"/preview.png");

const bolt = path("M5-37L-30 6h24l-5 30L29-9H4Z",white,3,white);
await raster(172,128,fade(.10,mesh) + place(86,67,
  plate(indigo,73,11,indigo[2]) + place(-52,33,pins) +
  place(0,-12,plate(indigo,73,10,white)) +
  place(0,-29,plate(teal,60,23,teal[0],bolt))))
  .toFile(directory+"/plan.png");

// Public profile. The three format modules route into a single upright identity card.
const identity = group("skewY(17)",
  box(-74,-57,136,90,7,indigo[3],indigo[0],2) +
  box(-79,-52,136,90,7,white,indigo[0],2) +
  box(-68,-39,45,46,5,indigo[0]) + place(-45,-15,accountFace,.55) +
  range(3,i=>box(-12,-34+i*13,57-i*10,5,2,i?indigo[1]:indigo[0])) +
  range(12,i=>box(-68+i*4,17,i%3===0?2:1,10,0,indigo[0])) +
  box(11,17,33,8,2,teal[0]));
const modulePin = (x,y,color,sign)=>place(x,y,plate(color,35,22,color[0],sign));
await raster(450,208,fade(.085,mesh) + fade(.6,
  path("M0 84h63l91 46M90 208l107-54M272 119l85-43h93M450 186h-64l-75-38M157 0l46 23v48",indigo[0],1.5) +
  path("M0 130h50l103-52M114 0l46 23M263 201l70-35h117M450 28h-87l-65 33",indigo[0],1.2,"none","3 5") +
  dot(63,84,4,indigo[0]) + dot(357,76,4,white,indigo[0]) + dot(386,186,4,teal[0]) +
  cross(118,34,indigo[0]) + cross(398,108,teal[0])) +
  place(29,25,place(226,127,plate(indigo,104,10,indigo[1]) + place(0,-12,plate(indigo,104,10,white)) +
    place(-70,27,pins) + place(0,-22,plate(indigo,79,14,indigo[2])) + place(6,-54,identity,.91)) +
  modulePin(104,115,indigo,path("M-24-20H25M-24 0H25M-24 20H15",white,8)) +
  modulePin(324,150,teal,terminalSign(white)) +
  modulePin(347,65,blue,path("M-26-18H0v36h26M0 0h26",white,6)),.87))
  .toFile(directory+"/creator.png");

// Free tooling and voluntary support each have their own circuit module.
const heartPixels = ["01100110","11111111","11111111","11111111","01111110","00111100","00011000"]
  .map((row,y)=>range(8,x=>row[x]==="1"?box(x*9-36,y*9-32,8.5,8.5,1,white):"")).join("");
const openLock = path("M-22-6v-8a22 22 0 0 1 43-6",white,7) +
  box(-31,-7,62,41,5,white) + dot(0,8,6,indigo[0]) + box(-3,10,6,12,1,indigo[0]);
for(const [name,palette,symbol] of [["free",indigo,openLock],["support",teal,heartPixels]]) {
  const [tone,,soft] = palette;
  const wires = path("M35 0l44 22v18l39 20M216 48h-25l-45 22M216 106h-27l-44-22M0 94h48l39-20",tone,1.3) +
    dot(79,22,3,tone) + dot(191,48,3,white,tone) + dot(48,94,3,tone) + cross(49,54,tone) +
    path("M216 25h-29l-45 22M216 125h-40l-27-14H88l-50 25",tone,1.2,"none","3 5");
  await raster(216,140,fade(.10,mesh)+fade(.65,wires)+place(124,82,
    plate(palette,74,9,soft)+place(0,-10,plate(palette,74,11,white))+
    place(0,-23,plate(palette,60,11,soft))+place(0,-34,plate(palette,60,16,tone,symbol))+
    place(-60,14,pins,.75))).toFile(directory+"/"+name+".png");
}

const inputFace = range(3,i=>box(-31,-29+i*22,62-i*6,11,2,white));
const resultFace = group("skewY(14)",box(-42,-40,80,61,5,ink,blue[3],2) +
  dot(-34,-33,2,teal[1])+dot(-27,-33,2,white)+path("M-40-26H36",blue[1],1)+
  place(-3,-2,terminalSign(teal[1]),.69));
await banner("guide",indigo,
  path("M-142 15l75 38 114-57 71 36M-142 21l75 38 114-57 71 36",indigo[0],1.6)+
  path("M-94 27l85-43 45 23 80-40",teal[0],2.2)+
  dot(-67,53,4,white,indigo[0])+dot(47,-4,4,teal[0])+
  place(-108,4,plate(indigo,58,14,white)+place(0,-16,plate(indigo,58,13,indigo[0],inputFace)))+
  place(0,12,plate(teal,43,20,teal[0],arrowMark))+
  place(110,8,plate(blue,69,11,blue[2])+place(0,-9,plate(blue,69,10,white))+
    place(0,-28,resultFace)+place(-48,18,pins,.65)));

const mark = box(1,1,62,62,13,white,"#dfe0ef",2) +
  path("M14 17 31 32 14 47",indigo[0],9) + path("M46 15V49",teal[0],9);
await raster(64,64,mark).toFile("app/icon.png");
await copyFile("app/icon.png",directory+"/brand.png");

// Alpha masks retain the surrounding text colour in both light and dark controls.
const names = Object.keys(glyphs);
const columns = 8;
const rows = Math.ceil(names.length / columns);
const cell = 96;
const cells = names.map((name, i) => {
  const filled = ["star", "bookmarkActive", "more"].includes(name);
  const shape = renderToStaticMarkup(createElement(lucide[glyphs[name]], {
    size: cell, strokeWidth: filled ? 1.5 : 2.2, color: "black", fill: filled ? "black" : "none",
  }));
  return place((i % columns) * cell, Math.floor(i / columns) * cell, shape);
});
// Filter alpha offline so small strokes survive fractional display scaling.
const atlas = await raster(columns * cell, rows * cell, cells.join(""), 1).toBuffer();
for (const [file, size] of [["icons", 32], ["icons-2x", 48], ["icons-3x", 64]]) {
  await sharp(atlas).resize(columns * size, rows * size).png({ palette: true, dither: 0 })
    .toFile(directory + "/" + file + ".png");
}
await raster(16, 16, path("M4 6l4 4 4-4", "#626476", 1.6)).toFile(directory + "/select.png");
const require = createRequire(import.meta.url);
await copyFile(require.resolve("lucide-react/package.json").replace(/package\.json$/, "LICENSE"), directory + "/lucide-license.txt");
