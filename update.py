"""noteとブログの全記事を取り込み直して articles.js を作る。
使い方:  python HP/update.py   （新しい記事を出したら実行）
"""
import html, json, re, sys, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.stdout.reconfigure(encoding="utf-8")

# 上から順に調べて、最初に当てはまったテーマに分類する
THEMES = [
    ("健康の知識", r"薄毛|頭皮|コロナ|風邪|花粉|免疫|インフル|不妊|認知症"),
    ("脳振盪・熱中症", r"脳振盪|脳震盪|SRC|救急|EAP|熱中症|心停止|AED"),
    ("回復・睡眠", r"リカバリー|回復|睡眠|アイスバス|冷水|冷却|疲労|乳酸|サウナ|アイシング|入浴|交代浴|クールダウン|昼寝|筋肉痛|不眠|CMJ"),
    ("働き方・キャリア", r"キャリア|就職|副業|ブログ|資格|発信|給料|年収|仕事|勉強|セミナー|アウトプット|論文検索|コネの|仕事|学生|新卒|環境を変える|AI|現場に出|YESマン|ひとりトレーナー|トレーナーに(なる|必要|向)|なるには|健康本|配信サービス"),
    ("ケガの予防と評価", r"ケガ|怪我|傷害|障害|予防|捻挫|肉離れ|靭帯|ACL|ACWR|sRPE|ジャンプテスト|負荷|コンディション|鼠径部|ハムストリング|リハビリ|テーピング|痛み|膝|足関節|肩こり|肩関節|腰痛|ストレッチ|スコア"),
    ("栄養・からだづくり", r"筋トレ|トレーニング|ダイエット|栄養|プロテイン|食|ビタミン|カフェイン|脂肪|筋肉|糖|アーモンド|コーヒー|サプリ|体重"),
]

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r), r.headers

def pages(fetch, count):
    with ThreadPoolExecutor(4) as ex:
        return [x for part in ex.map(fetch, range(1, count + 1)) for x in part]

def theme(title, fallback):
    return next((n for n, p in THEMES if re.search(p, title)), fallback)

def notes():
    base = "https://note.com/api/v2/creators/kouta_trainer/contents?kind=note&page="
    first = get(base + "1")[0]["data"]
    size, total = len(first["contents"]), first["totalCount"]
    items = pages(lambda p: get(base + str(p))[0]["data"]["contents"], -(-total // size))
    out = [dict(s="note", d=c["publishAt"][:10], t=c["name"], u=c["noteUrl"],
                p=c.get("price") or 0, c=theme(c["name"], "現場の考え方")) for c in items]
    newest = sorted(items, key=lambda c: c["publishAt"], reverse=True)
    covers([c["eyecatch"] for c in newest if c.get("eyecatch")][:5])
    for i, c in enumerate([c for c in newest if c.get("eyecatch")][:5], 1):
        next(x for x in out if x["u"] == c["noteUrl"])["img"] = f"img/note{i}.jpg"
    return out, total

def covers(items):
    """最新5本のnoteの見出し画像を img/ に保存する。"""
    def save(job):
        i, src = job
        url = src.split("?")[0] + "?fit=bounds&format=jpeg&quality=85&width=1200"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=30) as r:
            (HERE / "img" / f"note{i}.jpg").write_bytes(r.read())
    with ThreadPoolExecutor(5) as ex:
        list(ex.map(save, enumerate(items, 1)))

def blog():
    base = "https://shi-yanblog.com/wp-json/wp/v2/posts?per_page=50&_fields=title,link,date&page="
    total = int(get(base + "1")[1]["X-WP-Total"])
    items = pages(lambda p: get(base + str(p))[0], -(-total // 50))
    out = []
    for c in items:
        t = html.unescape(re.sub(r"<[^>]+>", "", c["title"]["rendered"]))
        out.append(dict(s="ブログ", d=c["date"][:10], t=t, u=c["link"], p=0, c=theme(t, "健康の知識")))
    return out, total

def blog_or_saved():
    """ブログのサーバーに断られたとき（GitHubからは403になる）は、前回の一覧をそのまま使う。"""
    try:
        return blog()
    except urllib.error.HTTPError as e:
        if e.code != 403:
            raise
        text = (HERE / "articles.js").read_text(encoding="utf-8")
        saved = [x for x in json.loads(text[text.index("["):text.rindex("]") + 1]) if x["s"] == "ブログ"]
        print(f"ブログは取得を断られたため、前回の{len(saved)}本をそのまま使います。")
        return saved, len(saved)

def main():
    with ThreadPoolExecutor(2) as ex:
        a, b = ex.submit(notes), ex.submit(blog_or_saved)
        (n, nt), (w, wt) = a.result(), b.result()
    # 取りこぼしがあるときは古いファイルを残す
    if len({x["u"] for x in n}) != nt or len({x["u"] for x in w}) != wt:
        sys.exit(f"取得できた件数が合いません note {len(n)}/{nt} ブログ {len(w)}/{wt}。更新を中止しました。")
    items = sorted(n + w, key=lambda x: x["d"], reverse=True)
    rows = ",\n".join(json.dumps(x, ensure_ascii=False) for x in items)
    (HERE / "articles.js").write_text(f"const ARTICLES = [\n{rows}\n];\n", encoding="utf-8", newline="\n")
    print(f"更新しました: note {nt}本 / ブログ {wt}本")

if __name__ == "__main__":
    main()
