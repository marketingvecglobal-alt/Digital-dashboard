# Dựng dữ liệu đánh giá từng quảng cáo từ bản chép tab Raw của file DVQC.
# Dùng: python3 tools/build_ads.py data/dvqc-2026-12  -> in JSON (giá trị KV "ads:<kỳ>")
# Tỷ giá suy ra từ tab Báo cáo nghiệm thu: thành tiền VND / tổng chi USD của hạng mục; script dừng nếu các hạng mục lệch nhau.
import csv, json, sys, re
from collections import defaultdict
base = sys.argv[1]
meta = json.load(open(base + "-lines.json"))
L = meta["lines"]
fb = list(csv.DictReader(open(base + "-fb.tsv"), delimiter="\t"))
tt = list(csv.DictReader(open(base + "-tiktok.tsv"), delimiter="\t"))
usd = defaultdict(float); clk = defaultdict(int); lead = defaultdict(int); imp = defaultdict(int)
for r in fb:
    usd[r["camp"]] += float(r["usd"]); clk[r["camp"]] += int(r["clicks"]); lead[r["camp"]] += int(r["leads"]); imp[r["camp"]] += int(r["impr"])
fx = {k: L[k]["vnd"] / usd[k] for k in usd}
vals = sorted(fx.values())
if vals[-1] - vals[0] > 1: sys.exit("Tỷ giá lệch giữa các hạng mục: %r" % fx)
FX = round(vals[0])
# đối chiếu số lượng với báo cáo nghiệm thu
chk = {"C": clk["C"], "G": clk["G"], "V": clk["V"], "L": lead["L"], "M": round(imp["M"] / 1000), "F": round(imp["F"] / 1000)}
bad = {k: (v, L[k]["qty"]) for k, v in chk.items() if v != L[k]["qty"]}
if bad: sys.exit("Số lượng không khớp nghiệm thu: %r" % bad)
rows = {}
def key(c, a, d): return c + "|" + a + "|" + d
for r in fb:
    k = key(r["camp"], r["adset"], r["ad"])
    aud = "lal" if re.search(r"lookalike", r["adset"], re.I) else "core"
    row = rows.setdefault(k, {"camp": r["camp"], "adset": r["adset"], "ad": r["ad"], "aud": aud, "days": []})
    u = float(r["usd"])
    row["days"].append({"d": r["day"], "usd": u, "vnd": round(u * FX), "reach": int(r["reach"]), "impr": int(r["impr"]), "clk": int(r["clicks"]), "lead": int(r["leads"])})
for r in tt:
    k = key(r["camp"], r["adset"], r["ad"])
    rows[k] = {"camp": "T", "adset": r["adset"], "ad": r["ad"], "aud": "core", "days": [{"d": None, "usd": None, "vnd": int(r["vnd"]), "reach": int(r["reach"]), "impr": int(r["impr"]), "clk": None, "lead": 0}]}
for r in rows.values(): r["days"].sort(key=lambda x: x["d"] or "")
out = {"period": meta["period"], "updated": meta["updated"], "sheet": meta["sheet"], "sheetId": meta["sheetId"], "fx": FX, "lines": L, "rows": list(rows.values())}
print(json.dumps(out, ensure_ascii=False))
