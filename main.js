{
  const $ = id => document.getElementById(id);

  // 先頭の写真を過ぎたら、上のメニューを白地にする
  const bar = document.querySelector(".top"), hero = document.querySelector(".hero");
  const onScroll = () => bar.classList.toggle("solid", scrollY > hero.offsetHeight - 64);
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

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
  const card = (list, href, src, title, w, h) => {
    const li = document.createElement("li"), a = document.createElement("a"), img = new Image(w, h);
    img.loading = "lazy"; img.alt = title; img.src = src; a.href = href;
    a.append(img); li.append(a); $(list).append(li);
  };
  for (const [file, title, id] of REELS) card("reel-list", `https://www.instagram.com/reel/${id}/`, "img/" + file, title, 540, 730);
  for (const [id, title] of POSTS) card("post-list", `https://www.instagram.com/p/${id}/`, `img/ig_${id}.jpg`, title, 640, 800);

  const el = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; };
  const from = a => a.s + (a.p ? `（有料 ${a.p}円）` : "");

  // 最新のnote（画像は update.py が保存する）
  for (const a of ARTICLES.filter(a => a.img)) {
    const link = el("a"), fig = el("figure"), img = new Image(1200, 630), text = el("div");
    // 「題名 ―副題―」の形なら、題名と副題に分ける
    const m = a.t.match(/^(.+?[？?])\s*[―\-－](.+?)[―\-－]?$/);
    link.href = a.u; img.src = a.img; img.alt = ""; img.loading = "lazy";
    fig.append(img); text.append(el("b", m ? m[1] : a.t));
    if (m && !$("latest").children.length) text.append(el("em", m[2]));
    text.append(el("small", a.d.replaceAll("-", ".") + (a.p ? `　有料 ${a.p}円` : "")));
    link.append(fig, text); $("latest").append(link);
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
