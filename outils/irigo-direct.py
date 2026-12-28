"""Construit le complément d'identifiants GTFS Irigo, ODbL 1.0, depuis le ZIP d'origine."""
import csv
import gzip
import hashlib
import io
from pathlib import Path
import struct
import sys
import zipfile

src = Path(sys.argv[1])
print("GTFS SHA-256", hashlib.sha256(src.read_bytes()).hexdigest())
f = zipfile.ZipFile(src)
dst = Path(__file__).resolve().parents[1] / "app/src/main/assets/irigo-direct.bin"


def table(name):
    with f.open(name + ".txt") as buf:
        yield from csv.DictReader(io.TextIOWrapper(buf, encoding="utf-8-sig"))


def seconds(t):
    h, m, s = map(int, t.split(":"))
    return (h*60+m)*60+s


stops = {r["stop_id"]: r for r in table("stops")}
ids = {k: i for i, k in enumerate(stops)}
trips = {r["trip_id"]: (r, []) for r in table("trips")}
for r in table("stop_times"):
    if r["arrival_time"]:
        trips[r["trip_id"]][1].append((int(r["stop_sequence"]), ids[r["stop_id"]], seconds(r["arrival_time"])))
info = next(table("feed_info"))
with dst.open("wb") as file, gzip.GzipFile(filename="", fileobj=file, mode="wb", mtime=0) as out:
    def emit(fmt, *args):
        out.write(struct.pack(">" + fmt, *args))

    def text(t):
        b = t.encode()
        emit("H", len(b))
        out.write(b)

    text(info["feed_start_date"])
    text(info["feed_end_date"])
    emit("H", len(stops))
    for k, s in stops.items():
        text(k)
        text(s["stop_name"])
        emit("ii", *(round(float(s[key])*1e6) for key in ["stop_lat", "stop_lon"]))
    emit("H", len(trips))
    for k, (t, times) in trips.items():
        text(k)
        text(t["route_id"])
        text(t["trip_headsign"])
        emit("H", len(times))
        for row in sorted(times):
            emit("HHi", *row)
print(dst.name, len(stops), "arrêts,", len(trips), "courses,", dst.stat().st_size, "octets")
