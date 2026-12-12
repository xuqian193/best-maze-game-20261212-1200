// BFS pathfinding over the maze grid, honouring closed vine gates.
export function bfsDistances(grid, cols, rows, from, passable) {
  const dist = new Int32Array(cols * rows).fill(-1);
  const queue = [from.y * cols + from.x];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head], cx = cur % cols, cy = (cur / cols) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = ny * cols + nx;
      if (dist[ni] !== -1 || grid[ni] !== 0 || !passable(nx, ny)) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

export function findPath(grid, cols, rows, from, to, passable) {
  if (from.x === to.x && from.y === to.y) return [{ ...from }];
  const prev = new Int32Array(cols * rows).fill(-2);
  const queue = [from.y * cols + from.x];
  prev[queue[0]] = -1;
  const target = to.y * cols + to.x;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur === target) break;
    const cx = cur % cols, cy = (cur / cols) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = ny * cols + nx;
      if (prev[ni] !== -2 || grid[ni] !== 0 || !passable(nx, ny)) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  if (prev[target] === -2) return null;
  const path = [];
  for (let cur = target; cur !== -1; cur = prev[cur]) path.push({ x: cur % cols, y: (cur / cols) | 0 });
  return path.reverse();
}
