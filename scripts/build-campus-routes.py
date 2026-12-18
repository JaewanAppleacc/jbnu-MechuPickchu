"""Build venue walking routes from OpenStreetMap API map XML extracts."""
import heapq
import json
import math
import subprocess
import sys
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

ENTRANCE = '12861985832'
WALKABLE = {
    'footway', 'pedestrian', 'path', 'steps', 'living_street', 'residential',
    'service', 'unclassified', 'tertiary', 'secondary', 'primary', 'cycleway',
    'track',
}
RESTRICTED = {'no', 'private', 'customers'}


def map_data(paths):
    nodes, ways = {}, {}
    for path in paths:
        root = ET.parse(path).getroot()
        for node in root.findall('node'):
            nodes[node.get('id')] = (float(node.get('lon')), float(node.get('lat')))
        for way in root.findall('way'):
            tags = {tag.get('k'): tag.get('v') for tag in way.findall('tag')}
            highway = tags.get('highway')
            if highway not in WALKABLE or tags.get('foot') in RESTRICTED:
                continue
            if tags.get('access') in RESTRICTED and tags.get('foot') not in {'yes', 'designated', 'permissive'}:
                continue
            if highway == 'cycleway' and tags.get('foot') not in {'yes', 'designated', 'permissive'}:
                continue
            if tags.get('area') == 'yes':
                continue
            ways[way.get('id')] = (highway, [nd.get('ref') for nd in way.findall('nd')])
    return nodes, ways


def meters(a, b):
    return math.hypot((a[0] - b[0]) * 90170, (a[1] - b[1]) * 111195)


def project(p, a, b):
    dx = (b[0] - a[0]) * 90170
    dy = (b[1] - a[1]) * 111195
    length_squared = dx * dx + dy * dy
    t = max(0, min(1, ((p[0] - a[0]) * 90170 * dx + (p[1] - a[1]) * 111195 * dy) / length_squared))
    return a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])


def nearest_edge(point, edges, nodes):
    best = min(edges, key=lambda edge: meters(point, project(point, nodes[edge[0]], nodes[edge[1]])))
    return best, project(point, nodes[best[0]], nodes[best[1]])


def shortest_paths(origin, edges, nodes):
    graph = defaultdict(list)
    for a, b, factor in edges:
        cost = meters(nodes[a], nodes[b]) * factor
        graph[a].append((b, cost))
        graph[b].append((a, cost))

    (a, b, factor), anchor = nearest_edge(origin, edges, nodes)
    if meters(origin, anchor) > 35:
        raise ValueError('The entrance is too far from the mapped pedestrian network')
    distances = {node: meters(anchor, nodes[node]) * factor for node in (a, b)}
    previous = {a: None, b: None}
    queue = [(cost, node) for node, cost in distances.items()]
    heapq.heapify(queue)
    while queue:
        cost, node = heapq.heappop(queue)
        if cost != distances[node]:
            continue
        for neighbor, weight in graph[node]:
            candidate = cost + weight
            if candidate < distances.get(neighbor, math.inf):
                previous[neighbor] = node
                distances[neighbor] = candidate
                heapq.heappush(queue, (candidate, neighbor))
    return anchor, distances, previous


def build(paths):
    nodes, ways = map_data(paths)
    origin = nodes[ENTRANCE]
    edges = []
    for highway, refs in ways.values():
        factor = 1.45 if highway in {'primary', 'secondary'} else 1.12 if highway in {'tertiary', 'service'} else 1
        edges.extend((a, b, factor) for a, b in zip(refs, refs[1:])
                     if a in nodes and b in nodes and nodes[a] != nodes[b])

    anchor, distances, previous = shortest_paths(origin, edges, nodes)
    connected = [edge for edge in edges if edge[0] in distances and edge[1] in distances]
    venues = json.loads(subprocess.check_output([
        'node', '--input-type=module', '-e',
        "import { restaurantData } from './src/restaurantData.js';"
        "console.log(JSON.stringify(restaurantData.map(([id,,,,point]) => [id,point])));",
    ], cwd=Path(__file__).resolve().parents[1]))
    routes = {}
    for venue, destination in venues:
        (a, b, factor), endpoint = nearest_edge(destination, connected, nodes)
        if meters(destination, endpoint) > 80:
            raise ValueError(f'{venue} is too far from the mapped pedestrian network')
        tail = min((a, b), key=lambda node: distances[node] + meters(nodes[node], endpoint) * factor)
        middle = []
        while tail is not None:
            middle.append(nodes[tail])
            tail = previous[tail]
        points = [origin, anchor, *reversed(middle), endpoint, tuple(destination)]
        coordinates = []
        for point in points:
            rounded = [round(value, 6) for value in point]
            if not coordinates or coordinates[-1] != rounded:
                coordinates.append(rounded)
        routes[venue] = coordinates
    return {'origin': origin, 'routes': routes}


if __name__ == '__main__':
    data = build(sys.argv[1:])
    output = Path(__file__).resolve().parents[1] / 'src' / 'campusWalkingRoutes.json'
    origin = json.dumps(data['origin'], separators=(',', ':'))
    routes = ',\n'.join(
        f'    {json.dumps(venue)}: {json.dumps(points, separators=(",", ":"))}'
        for venue, points in data['routes'].items()
    )
    output.write_text(f'{{\n  "origin": {origin},\n  "routes": {{\n{routes}\n  }}\n}}\n', encoding='utf-8')
    print(f'{len(data["routes"])} walking routes')
