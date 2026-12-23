// 洪水に対応している避難場所だけを取り出して、都県ごとの小さいファイルを作ります。
// 使い方: node scripts/make-shelters.mjs
// 元データ(data/*.csv)は読むだけで、変更しません。
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const PREFECTURES = {
  "08": "茨城",
  "09": "栃木",
  10: "群馬",
  11: "埼玉",
  12: "千葉",
  13: "東京",
  14: "神奈川",
};
const CODES = ["08", "09", "10", "11", "12", "13", "14"];
const dataDir = new URL("../data/", import.meta.url);
const outDir = new URL("shelters/", dataDir);

// CSVを行と列に分けます(" " で囲まれたカンマや改行にも対応)。
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

// 現在地がどの都県かを調べるための目印。約5kmのマス目ごとに1つ作ります。
const FULL_NAMES = {
  "08": "茨城県",
  "09": "栃木県",
  10: "群馬県",
  11: "埼玉県",
  12: "千葉県",
  13: "東京都",
  14: "神奈川県",
};
const cells = new Map();

mkdirSync(outDir, { recursive: true });

for (const code of CODES) {
  const file = `${code}000_2.csv`;
  const text = readFileSync(new URL(file, dataDir), "utf8").replace(/^\uFEFF/, "");
  const [header, ...rows] = parseCsv(text);

  // 項目名から列の番号を探します。見つからないときは止まります。
  const column = (name) => {
    const index = header.indexOf(name);
    if (index === -1) throw new Error(`${file} に「${name}」という項目がありません`);
    return index;
  };
  const id = column("共通ID");
  const name = column("施設・場所名");
  const address = column("住所");
  const flood = column("洪水");
  const lat = column("緯度");
  const lng = column("経度");
  const note = column("備考");

  for (const r of rows) {
    // 県外の施設(例: 埼玉のデータにある群馬県の学校)は目印に使いません。
    if (!r[address].startsWith(FULL_NAMES[code])) continue;
    const key = `${code}/${Math.floor(r[lat] / 0.05)}/${Math.floor(r[lng] / 0.05)}`;
    const cell = cells.get(key) ?? { code, lat: 0, lng: 0, count: 0 };
    cell.lat += Number(r[lat]);
    cell.lng += Number(r[lng]);
    cell.count++;
    cells.set(key, cell);
  }

  const shelters = rows
    .filter((r) => r[flood] === "1")
    .map((r) => {
      const shelter = {
        id: r[id], // 避難所を区別するための番号
        name: r[name],
        address: r[address],
        lat: Number(Number(r[lat]).toFixed(6)),
        lng: Number(Number(r[lng]).toFixed(6)),
      };
      if (!shelter.lat || !shelter.lng) throw new Error(`${file}: ${r[name]} の緯度経度が読めません`);
      const noteText = r[note]?.trim();
      if (noteText) shelter.note = noteText; // 備考があるものだけ
      return shelter;
    });

  const json = JSON.stringify(shelters);
  writeFileSync(new URL(`${code}.json`, outDir), json);
  const kb = Math.round(Buffer.byteLength(json) / 1000);
  console.log(`${PREFECTURES[code]}: data/shelters/${code}.json ${shelters.length}件 ${kb} KB`);
}

const areas = [...cells.values()].map((c) => [
  Number((c.lat / c.count).toFixed(3)),
  Number((c.lng / c.count).toFixed(3)),
  c.code,
]);
const areasJson = JSON.stringify(areas);
writeFileSync(new URL("areas.json", outDir), areasJson);
console.log(`都県の目印: data/shelters/areas.json ${areas.length}個 ${Math.round(areasJson.length / 1000)} KB`);
