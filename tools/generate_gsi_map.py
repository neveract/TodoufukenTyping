"""国土地理院「地球地図日本 第2.1版 行政界」からゲーム用SVGを生成する。"""
import math
import pathlib
import struct
import sys


def read_dbf(path):
    data = pathlib.Path(path).read_bytes()
    count = struct.unpack("<I", data[4:8])[0]
    header_len, record_len = struct.unpack("<HH", data[8:12])
    fields, cursor, offset = [], 32, 1
    while data[cursor] != 13:
        name = data[cursor:cursor + 11].split(b"\0")[0].decode("ascii")
        length = data[cursor + 16]
        fields.append((name, offset, length))
        offset += length
        cursor += 32
    rows = []
    for index in range(count):
        record = data[header_len + index * record_len:header_len + (index + 1) * record_len]
        rows.append({name: record[start:start + length].decode("latin1").strip()
                     for name, start, length in fields})
    return rows


def read_shapes(path):
    data = pathlib.Path(path).read_bytes()
    cursor = 100
    while cursor < len(data):
        _, words = struct.unpack(">2i", data[cursor:cursor + 8])
        body = data[cursor + 8:cursor + 8 + words * 2]
        cursor += 8 + words * 2
        shape_type = struct.unpack("<i", body[:4])[0]
        if shape_type not in (5, 15, 25):
            yield []
            continue
        part_count, point_count = struct.unpack("<2i", body[36:44])
        starts = list(struct.unpack(f"<{part_count}i", body[44:44 + part_count * 4])) + [point_count]
        point_start = 44 + part_count * 4
        points = [struct.unpack("<2d", body[point_start + i * 16:point_start + (i + 1) * 16])
                  for i in range(point_count)]
        yield [points[starts[i]:starts[i + 1]] for i in range(part_count)]


def perpendicular(point, start, end):
    dx, dy = end[0] - start[0], end[1] - start[1]
    if dx == dy == 0:
        return math.dist(point, start)
    return abs(dy * point[0] - dx * point[1] + end[0] * start[1] - end[1] * start[0]) / math.hypot(dx, dy)


def simplify(points, tolerance=0.012):
    if len(points) < 5:
        return points
    closed = points[0] == points[-1]
    work = points[:-1] if closed else points
    if len(work) < 4:
        return points
    # 閉じた輪郭を安定して簡略化するため、最遠の2点で一度分割する。
    anchor = min(range(len(work)), key=lambda i: work[i][0])
    far = max(range(len(work)), key=lambda i: math.dist(work[anchor], work[i]))
    ordered = work[anchor:] + work[:anchor + 1]
    split = (far - anchor) % len(work)
    if split == 0:
        split = len(ordered) // 2

    def rdp(line):
        if len(line) <= 2:
            return line
        distances = [perpendicular(p, line[0], line[-1]) for p in line[1:-1]]
        maximum = max(distances, default=0)
        if maximum <= tolerance:
            return [line[0], line[-1]]
        at = distances.index(maximum) + 1
        return rdp(line[:at + 1])[:-1] + rdp(line[at:])

    result = rdp(ordered[:split + 1])[:-1] + rdp(ordered[split:])
    return result + [result[0]]


def project(lon, lat):
    # 南西諸島と小笠原諸島は、全国図で判別できる大きさにするためインセット配置。
    if lat < 30 and lon < 132:
        return 50 + (lon - 122) * 19, 325 - (lat - 24) * 17
    if lat < 30 and lon >= 132:
        return 235 + (lon - 136) * 11, 385 - (lat - 24) * 13
    return 260 + (lon - 129) * 31, 400 - (lat - 30) * 24


def main(shp, dbf, output):
    rows = read_dbf(dbf)
    prefectures = {f"{i:02d}": [] for i in range(1, 48)}
    for row, parts in zip(rows, read_shapes(shp)):
        code = row.get("adm_code", "")[:2]
        if code not in prefectures:
            continue
        commands = []
        for ring in parts:
            ring = simplify(ring)
            if len(ring) < 4:
                continue
            xy = [project(*point) for point in ring]
            commands.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in xy) + "Z")
        if commands:
            prefectures[code].append("".join(commands))

    names = ["北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県", "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県", "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県", "三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県", "鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県", "福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"]
    groups = []
    for index, name in enumerate(names, 1):
        code = f"{index:02d}"
        paths = "".join(f'<path d="{path}"/>' for path in prefectures[code])
        groups.append(f'<g class="prefecture" data-pref="{code}" aria-label="{name}"><title>{name}</title>{paths}</g>')
    svg = f'''<svg class="gsi-map" viewBox="0 0 720 420" role="img" aria-label="都道府県境のある日本地図" xmlns="http://www.w3.org/2000/svg">
  <rect width="720" height="420" rx="18" class="sea"/>
  <g class="prefecture-layer">{"".join(groups)}</g>
  <g class="inset-labels"><text x="38" y="405">南西諸島</text><path d="M35 310v75h170"/><text x="230" y="405">小笠原諸島</text></g>
</svg>'''
    pathlib.Path(output).write_text(svg, encoding="utf-8")
    print(f"generated: {output} ({len(svg):,} bytes)")


if __name__ == "__main__":
    main(*sys.argv[1:4])
