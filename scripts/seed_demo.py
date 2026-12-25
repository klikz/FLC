"""Lokal FLC backend uchun demo ma'lumot (faqat dev).

API orqali yaratadi, shuning uchun ledger, balans va kassa qoidalari backend'dagidek ishlaydi:
ma'lumotnomalar -> zayavkalar -> trackinglar (Xitoy -> tashqi) -> tashqi omborga kirim ->
ichki omborga transferlar -> kassa (mijoz kirimi, agent avansi/to'lovi, mijoz nomidan to'lov).

Ishlatish:  python -I scripts/seed_demo.py [--base http://localhost:8080] [--seed 42]
Login: FLC_USER / FLC_PASS muhit o'zgaruvchilari (default: seed migratsiyadagi admin).
"""
import argparse
import datetime as dt
import json
import os
import random
import sys
import urllib.error
import urllib.request

P = argparse.ArgumentParser()
P.add_argument("--base", default="http://localhost:8080")
P.add_argument("--seed", type=int, default=None)
P.add_argument("--client-debt-only", action="store_true", help="faqat mijoz qarzi bosqichini ishga tushiradi")
ARGS = P.parse_args()
RND = random.Random(ARGS.seed)
TOKEN = ""
TODAY = dt.date.today()
RUN = dt.datetime.now().strftime("%m%d%H%M")


def call(method, path, body=None, ok_fail=False):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(ARGS.base + "/api" + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if TOKEN:
        req.add_header("Authorization", "Bearer " + TOKEN)
    try:
        with urllib.request.urlopen(req) as resp:
            raw = resp.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors="replace")[:300]
        if ok_fail:
            print(f"  ! {method} {path}: {e.code} {msg}")
            return None
        sys.exit(f"{method} {path} -> {e.code}: {msg}\nbody={json.dumps(body)[:500]}")


def day(offset):
    return (TODAY + dt.timedelta(days=offset)).isoformat()


def money(lo, hi, step=10):
    return float(RND.randrange(lo // step, hi // step + 1) * step)


def split_amount(total, parts):
    """total ni parts ta musbat bo'lakka bo'ladi (yig'indisi aniq total)."""
    if parts == 1:
        return [round(total, 2)]
    weights = [RND.uniform(1, 3) for _ in range(parts)]
    s = sum(weights)
    out = [round(total * w / s, 2) for w in weights[:-1]]
    out.append(round(total - sum(out), 2))
    return out


def ensure_named(list_path, key, create_path, names, extra=None, match=None):
    existing = call("GET", list_path).get(key) or []
    have = {x["name"]: x for x in existing if match is None or match(x)}
    out = []
    for name in names:
        if name in have:
            out.append(have[name])
            continue
        body = {"name": name, **(extra or {})}
        res = call("POST", create_path, body)
        item = next((v for v in res.values() if isinstance(v, dict) and "id" in v), res)
        out.append(item)
    return out


def main():
    # ---------- Ma'lumotnomalar ----------
    regions = ensure_named("/regions", "regions", "/regions", ["Guangzhou", "Yiwu", "Urumqi", "Shanghai"])
    units = call("GET", "/measurement-units").get("units") or []
    if not units:
        units = ensure_named("/measurement-units", "units", "/measurement-units", ["dona"], {"short_name": "dona"})
    yur_types = call("GET", "/yur-types").get("yur_types") or []
    if not yur_types:
        yur_types = ensure_named("/yur-types", "yur_types", "/yur-types", ["Umumiy yuk"])
    suppliers = ["Shenzhen Tech Co", "Yiwu Trade Ltd", "Guangzhou Motors", "Ningbo Steel"]
    receivers = ensure_named("/receivers", "receivers", "/receivers",
                             ["Mijoz Aziz", "Mijoz Bekzod", "Mijoz Dilnoza", "Mijoz Farrux", "Mijoz Gulnora", "Mijoz Jasur"])
    for s in suppliers:
        call("POST", "/suppliers", {"name": s}, ok_fail=True)
    tr_agents = ensure_named("/agents", "agents", "/agents", ["Agent Ali", "Agent Wang", "Agent Li", "Agent Karim"],
                             {"agent_type": "tracking"})
    tf_agents = ensure_named("/agents", "agents", "/agents", ["Deklarant Sardor", "Deklarant Olim"],
                             {"agent_type": "transfer"})
    tashqi = ensure_named("/warehouses?type=tashqi", "warehouses", "/warehouses",
                          ["Ombor Bir", "Qashqar ombori", "Xorgos ombori"], {"warehouse_type": "tashqi"})
    ichki = ensure_named("/warehouses?type=ichki", "warehouses", "/warehouses",
                         ["Toshkent ombori", "Chirchiq ombori"], {"warehouse_type": "ichki"})
    trucks_existing = call("GET", "/trucks").get("trucks") or []
    trucks = list(trucks_existing)
    drivers = ["Rustam", "Anvar", "Bobur", "Shavkat", "Dilshod", "Akmal", "Sherzod", "Otabek", "Ulug'bek", "Javohir"]
    for i in range(max(0, 10 - len(trucks))):
        plate = f"{RND.choice(['01','10','30','40','50','70'])}{RND.choice('ABCDEFHKLMNOPSTXYZ')}{RND.randint(100,999)}{RND.choice(['AA','BA','CA','KA'])}"
        res = call("POST", "/trucks", {"plate_number": plate, "driver_name": drivers[i % len(drivers)],
                                       "truck_model": RND.choice(["Howo", "Shacman", "MAN", "Volvo"])}, ok_fail=True)
        if res:
            trucks.append(res.get("truck", res))
    print(f"Ma'lumotnomalar: {len(receivers)} mijoz, {len(tr_agents)+len(tf_agents)} agent, "
          f"{len(tashqi)} tashqi + {len(ichki)} ichki ombor, {len(trucks)} fura")

    # ---------- Zayavkalar ----------
    products = [("Konditsioner", "AC-12"), ("Kir yuvish mashinasi", "WM-7"), ("Televizor", "TV-55"),
                ("Muzlatgich", "RF-300"), ("Avto ehtiyot qism", "AP-1"), ("Plitka", "CR-60"),
                ("Quyosh paneli", "SP-450"), ("Kabel", "CB-16"), ("Nasos", "PM-3"), ("Generator", "GN-10"),
                ("Mebel to'plami", "FR-5"), ("Shina", "TR-17")]
    zayavkas = []
    for i in range(14):
        recv = RND.choice(receivers)
        items = []
        for name, model in RND.sample(products, RND.randint(2, 4)):
            qty = RND.randint(5, 60)
            items.append({"name": name, "model": model, "quantity": qty,
                          "weight": round(qty * RND.uniform(15, 80), 1),
                          "volume_m3": round(qty * RND.uniform(0.05, 0.4), 2),
                          "measurement_unit_id": units[0]["id"], "batch": f"B{RND.randint(100,999)}"})
        body = {
            "general_name": f"TND-{RUN}-{i+1:02d}", "type": yur_types[0]["name"],
            "supplier_name": RND.choice(suppliers), "receiver_name": recv["name"],
            "region_id": RND.choice(regions)["id"], "quantity": sum(int(x["quantity"]) for x in items),
            "weight": round(sum(x["weight"] for x in items), 1),
            "volume_m3": round(sum(x["volume_m3"] for x in items), 2),
            "tender_amount_usd": money(3000, 25000, 100), "cargo_ready_at": day(-RND.randint(5, 40)),
            "vehicle_documents": [], "cargo_items": items,
        }
        z = call("POST", "/zayavkas", body)
        z = z.get("zayavka", z)
        detail = call("GET", f"/zayavkas/{z['id']}")
        zayavkas.append({"id": z["id"], "receiver": recv, "items": detail.get("cargo_items") or []})
    print(f"Zayavkalar: {len(zayavkas)}")

    # ---------- Trackinglar (Xitoy -> tashqi) ----------
    # Holatlar: yo'lda (ba'zisi kechikkan), yetib kelgan va qabul qilingan.
    trackings = []
    for idx, z in enumerate(zayavkas[:12]):
        if not z["items"]:
            continue
        mode = "accepted" if idx < 7 else "transit"
        loading = -RND.randint(12, 30) if mode == "accepted" else -RND.randint(3, 20)
        if mode == "transit":
            arrival = loading + RND.randint(6, 25)  # bir qismi o'tib ketgan -> kechikkan
        else:
            arrival = loading + RND.randint(5, 10)
        agent = RND.choice(tr_agents)
        agent_usd = money(900, 4500, 50)
        extra_usd = money(0, 400, 50) if RND.random() < 0.5 else 0.0
        amounts = split_amount(agent_usd + extra_usd, len(z["items"]))
        lines = [{"cargo_item_id": it["id"], "shipped_quantity": float(it["quantity"]),
                  "amount_usd": amounts[k], "amount_cny": 0} for k, it in enumerate(z["items"])]
        truck = trucks[idx % len(trucks)]
        body = {"zayavka_id": z["id"], "warehouse_id": RND.choice(tashqi)["id"], "agent_id": agent["id"],
                "loading_date": day(loading), "expected_arrival_date": day(arrival), "truck_id": truck["id"],
                "gps_device": "", "amount_usd": 0, "amount_cny": 0, "extra_costs_usd": extra_usd,
                "extra_costs_cny": 0, "agent_amount_usd": agent_usd, "agent_amount_cny": 0, "cargo_items": lines}
        t = call("POST", "/trackings", body, ok_fail=True)
        if not t:
            continue
        t = t.get("tracking", t)
        trackings.append({"id": t["id"], "mode": mode, "agent": agent, "agent_usd": agent_usd,
                          "warehouse_id": body["warehouse_id"], "zayavka": z, "lines": lines})
    print(f"Trackinglar: {len(trackings)}")

    # ---------- Tashqi omborga kirim ----------
    # Yetib kelgan furalar (ortilganiga 12+ kun, kutilgan sana o'tgan) qabul qilinadi;
    # yaqinda ortilgan va kechikkanlari yo'lda qoladi (alert sifatida).
    accepted = 0
    for t in call("GET", "/trackings").get("trackings") or []:
        loading, arrival = t.get("loading_date", "")[:10], t.get("expected_arrival_date", "")[:10]
        if not (loading and arrival and loading <= day(-12) and arrival <= day(-2)):
            continue
        detail = call("GET", f"/trackings/{t['id']}")
        items = detail.get("cargo_items") or (detail.get("tracking") or {}).get("cargo_items") or []
        for k, it in enumerate(items):
            qty = float(it.get("shipped_quantity") or 0) - float(it.get("accepted_quantity") or 0)                 - float(it.get("rejected_quantity") or 0)
            if qty <= 0:
                continue
            reject = 1.0 if (k == 0 and accepted % 4 == 0 and qty > 2) else 0.0
            body = {"cargo_item_id": it.get("cargo_item_id") or it["id"], "received_quantity": qty,
                    "accepted_quantity": qty - reject, "rejected_quantity": reject,
                    "amount_usd": money(20, 120, 10) if reject else 0, "usd_cny_rate": 0,
                    "exception_code": "damaged" if reject else "", "comment": "Demo kirim"}
            if call("POST", f"/warehouses/{t['warehouse_id']}/kirim", body, ok_fail=True) is not None:
                accepted += 1
    print(f"Kirim qatorlari: {accepted}")

    # ---------- Ichki omborga transferlar ----------
    transfers = []
    for w in tashqi:
        bal = call("GET", f"/warehouses/{w['id']}/balance").get("balance") or []
        bal = [b for b in bal if b.get("available_quantity", 0) >= 2]
        RND.shuffle(bal)
        for chunk in (bal[:3], bal[3:5]):
            if not chunk:
                continue
            declarant_usd = money(150, 600, 10)
            parts = split_amount(declarant_usd, len(chunk))
            lines = []
            for b, part in zip(chunk, parts):
                ship = float(max(1, int(b["available_quantity"] * RND.uniform(0.4, 1.0))))
                lines.append({"balance_item_id": b["id"], "shipped_quantity": ship,
                              "amount_usd": part, "amount_cny": 0})
            loading = -RND.randint(1, 8)
            body = {"from_warehouse_id": w["id"], "to_warehouse_id": RND.choice(ichki)["id"],
                    "truck_id": RND.choice(trucks)["id"], "loading_date": day(loading),
                    "expected_arrival_date": day(loading + RND.randint(3, 9)), "driver_name": "",
                    "truck_profile": "", "max_weight_kg": 22000, "max_volume_m3": 90,
                    "amount_usd": 0, "amount_cny": 0, "extra_costs_usd": 0, "extra_costs_cny": 0,
                    "agent_amount_usd": 0, "agent_amount_cny": 0,
                    "declarant_agent_id": RND.choice(tf_agents)["id"],
                    "declarant_amount_usd": declarant_usd, "declarant_amount_cny": 0,
                    "usd_cny_rate": 0, "lines": lines}
            res = call("POST", "/warehouse-transfers", body, ok_fail=True)
            if res:
                tr = res.get("transfer", res)
                transfers.append({"id": tr["id"], "to": body["to_warehouse_id"],
                                  "declarant": body["declarant_agent_id"]})
    print(f"Transferlar: {len(transfers)}")

    # Birinchi transferni ichki omborda to'liq qabul qilamiz.
    for tr in transfers[:1]:
        detail = call("GET", f"/warehouse-transfers/{tr['id']}")
        detail = detail.get("transfer", detail)
        for ln in detail.get("lines") or []:
            q = float(ln.get("shipped_quantity") or 0)
            if q <= 0:
                continue
            call("POST", f"/warehouses/{tr['to']}/transfers/{tr['id']}/kirim",
                 {"transfer_line_id": ln["id"], "received_quantity": q, "accepted_quantity": q,
                  "rejected_quantity": 0, "amount_usd": 0, "amount_cny": 0, "usd_cny_rate": 0,
                  "exception_code": "", "comment": "Demo ichki kirim"}, ok_fail=True)

    # ---------- Kassa ----------
    n = 0
    for r in receivers:
        for _ in range(RND.randint(1, 3)):
            usd = money(1000, 9000, 100)
            cny = money(0, 20000, 500) if RND.random() < 0.4 else 0.0
            if call("POST", "/cash-movements", {"kind": "receiver_advance_in", "receiver_id": r["id"],
                                                "amount_usd": usd, "amount_cny": cny,
                                                "comment": "Demo mijoz kirimi", "idempotency_key": f"seed-{RUN}-{n}"},
                    ok_fail=True):
                n += 1
    for a in tr_agents[:3]:
        if call("POST", "/cash-movements", {"kind": "agent_advance_grant", "agent_id": a["id"],
                                            "amount_usd": money(500, 3000, 100), "amount_cny": 0,
                                            "comment": "Demo agent avansi", "idempotency_key": f"seed-{RUN}-{n}"},
                ok_fail=True):
            n += 1
    for t in trackings:
        roll = RND.random()
        if roll < 0.3:
            pay = t["agent_usd"]  # to'liq to'langan
        elif roll < 0.65:
            pay = round(t["agent_usd"] * RND.uniform(0.2, 0.7), 2)  # qisman
        else:
            continue  # qarz qoladi
        if RND.random() < 0.5:
            body = {"receiver_id": t["zayavka"]["receiver"]["id"], "tracking_id": t["id"],
                    "agent_usd": pay, "agent_cny": 0, "warehouse_usd": 0, "warehouse_cny": 0,
                    "comment": "Demo: mijoz nomidan agentga", "idempotency_key": f"seed-{RUN}-{n}"}
            ok = call("POST", "/cash-movements/receiver-pay", body, ok_fail=True)
        else:
            body = {"kind": "agent_payment_out", "agent_id": t["agent"]["id"], "tracking_id": t["id"],
                    "amount_usd": pay, "amount_cny": 0, "comment": "Demo agent to'lovi",
                    "idempotency_key": f"seed-{RUN}-{n}"}
            ok = call("POST", "/cash-movements", body, ok_fail=True)
        if ok:
            n += 1
    print(f"Kassa harakatlari: {n}")
    client_debt_phase()


def client_debt_phase(count=3):
    """Avansi eng kam mijozlar nomidan ochiq agent ulushlarini to'laydi: avans yetmasa qarz yoziladi."""
    parties = call("GET", "/cash-movements/receiver-unpaid").get("parties") or []
    # Avvalo to'lanmagani avansidan katta bo'lganlar (to'lov albatta qarzga o'tadi).
    parties = [p for p in parties if (p.get("unpaid_usd") or 0) > 0.004]
    parties.sort(key=lambda p: (p.get("advance_usd") or 0) - (p.get("unpaid_usd") or 0))
    n = 0
    for p in parties[:count]:
        items = call("GET", f"/cash-movements/receiver-unpaid?receiver_id={p['id']}").get("items") or []
        for it in items:
            usd = round(float(it.get("receiver_agent_owed_usd") or 0), 2)
            if usd <= 0:
                continue
            body = {"receiver_id": p["id"], "agent_usd": usd, "agent_cny": 0, "warehouse_usd": 0, "warehouse_cny": 0,
                    "comment": "Demo: mijoz nomidan to'lov (qarzga)",
                    "idempotency_key": f"seed-{RUN}-debt-{p['id']}-{it['kind']}-{it['id']}"}
            body["tracking_id" if it["kind"] == "tracking" else "warehouse_transfer_id"] = it["id"]
            if call("POST", "/cash-movements/receiver-pay", body, ok_fail=True):
                n += 1
    print(f"Mijoz nomidan to'lovlar (qarz): {n}")


def login():
    global TOKEN
    user = os.environ.get("FLC_USER", "admin")
    pw = os.environ.get("FLC_PASS", "admin123")
    TOKEN = call("POST", "/auth/login", {"username": user, "password": pw})["token"]
    print("Login OK")


def print_dashboard():
    d = call("GET", "/dashboard")
    print("\nDashboard:")
    print(json.dumps({k: {kk: vv for kk, vv in v.items() if not isinstance(vv, list)} for k, v in d.items()},
                     ensure_ascii=False, indent=2))


if __name__ == "__main__":
    login()
    if ARGS.client_debt_only:
        client_debt_phase()
    else:
        main()
    print_dashboard()
