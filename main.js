{
  const $ = id => document.getElementById(id);
  const el = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; };
  const from = a => a.s + (a.p ? `（有料 ${a.p}円）` : "");

  // 投稿済みのリール。増やすときは img/ に表紙を置いて、ここに1行足す（新しいものが上。最後はInstagramのURLの英数字）
  const REELS = [
    ["reel06.jpg", "「ケガしたら、まず冷やす」は本当に正しい？", "DhSbQygoriw"],
    ["reel04.jpg", "骨折に痛み止めはNGなのか？", "DhNU13moEcc"],
    ["reel01.jpg", "試合後のお酒、回復をどこまでじゃまする？", "DhC6ec8IGAd"],
  ];

  // フィード投稿。増やすときは img/ig_<英数字>.jpg を置いて、ここに1行足す（新しいものが上）
  const POSTS = [
    ["DhPytFglUI3", "アイスバスは何℃・何分が最適？"],
    ["DhG9J99ttAu", "内転筋を鍛えれば鼠径部痛は防げる？"],
    ["Dg9w4GBhkQY", "膝が内に入る人は、ACLを切るのか？"],
    ["DgzdtGwpbhl", "ストレッチで、筋肉は伸びるのか？"],
    ["DgrwAHpBi3d", "ケガした側は、反対側で守れる？"],
    ["DghcJIhtS7w", "マッサージは回復を早める？"],
    ["DgZtx9sHoPw", "痛みが出たら運動は中止すべき？"],
    ["DgPakfRFDzB", "睡眠不足は本当にケガを増やすのか？"],
    ["DgHsMfHKLJ3", "「ケガしたら、まず冷やす」は本当に正しい？"],
    ["Df9ZBB8tSZP", "ハムストリングス肉離れは「体が硬い」から？"],
  ];

  // note、リール、フィード投稿を混ぜて、大きさの違う写真のように並べる。
  // 置き場所は n=note5枚、r=リール3枚、p=フィード10枚。新しいものから順に入り、あふれた古いものは出ない。
  const works = {
    n: ARTICLES.filter(a => a.img).map(a => [a.t, a.u, a.img, 1200, 630]), // 画像は update.py が保存する
    r: REELS.map(([file, title, id]) => [title, `https://www.instagram.com/reel/${id}/`, "img/" + file, 540, 730]),
    p: POSTS.map(([id, title]) => [title, `https://www.instagram.com/p/${id}/`, `img/ig_${id}.jpg`, 640, 800]),
  };
  for (const slot of "n1 r1 p1 p2 p3 n2 r2 p4 n3 r3 p5 p6 p7 n4 p8 p9 n5 p10".split(" ")) {
    const work = works[slot[0]][slot.slice(1) - 1];
    if (!work) continue;
    const [title, url, src, w, h] = work, li = el("li"), link = el("a"), img = new Image(w, h);
    img.loading = "lazy"; img.alt = title; img.src = src; link.href = url; li.className = slot;
    link.append(img); li.append(link); $("wall").append(li);
  }

  // 記事一覧
  const PAGE = 10;
  let shown = PAGE;
  const norm = t => t.normalize("NFKC").toLowerCase().replace(/怪我/g, "ケガ").replace(/靱/g, "靭").replace(/脳震盪/g, "脳振盪");
  const data = ARTICLES.map(a => ({ ...a, key: norm(a.t + " " + a.c) }));
  const tally = k => Object.entries(Object.groupBy ? Object.groupBy(data, a => a[k]) : data.reduce((o, a) => ((o[a[k]] ??= []).push(a), o), {}))
    .map(([name, list]) => [name, list.length]).sort((a, b) => b[1] - a[1]);
  $("total").textContent = data.length + "本";
  for (const [id, key] of [["source", "s"], ["theme", "c"]]) {
    $(id).append(new Option("すべて", ""));
    for (const [name, n] of tally(key)) $(id).append(new Option(`${name}（${n}）`, name));
  }
  const row = a => {
    const li = el("li"), link = el("a"), time = el("time", a.d.replaceAll("-", "."));
    link.href = a.u; time.dateTime = a.d;
    link.append(time, el("b", a.t), el("small", from(a))); li.append(link);
    return li;
  };
  function draw() {
    const words = norm($("q").value).split(/\s+/).filter(Boolean), s = $("source").value, c = $("theme").value;
    const hit = data.filter(a => (!s || a.s === s) && (!c || a.c === c) && words.every(w => a.key.includes(w)));
    $("list").replaceChildren(...hit.slice(0, shown).map(row));
    $("count").textContent = `${hit.length}本の記事`;
    $("empty").hidden = hit.length > 0;
    $("more").hidden = hit.length <= shown;
  }
  const again = () => { shown = PAGE; draw(); };
  $("q").addEventListener("input", again);
  $("source").addEventListener("change", again);
  $("theme").addEventListener("change", again);
  $("filters").addEventListener("submit", e => e.preventDefault());
  $("more").onclick = () => {
    const at = shown; shown += 30; draw();
    $("list").children[at]?.firstChild.focus({ preventScroll: true });
  };
  $("reset").onclick = () => { $("q").value = $("source").value = $("theme").value = ""; again(); $("q").focus(); };
  draw();
}
