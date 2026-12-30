export interface Point {
  x: number;
  y: number;
}

export interface Edges {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** How far behind the start the triangle begins, so a hand that shakes is still inside it. */
const slack = 2;

/**
 * Whether a pointer that left `from` and is now at `to` may be on its way to
 * `panel`: it is inside the triangle between the start and the panel's near
 * side. On such a path to a submenu the pointer crosses other items, which
 * must not take the submenu away.
 */
export function isHeadingFor(panel: Edges, from: Point, to: Point): boolean {
  const toRight = (panel.left + panel.right) / 2 > from.x;
  const start = from.x + (toRight ? -slack : slack);
  const side = toRight ? panel.left : panel.right;
  const distance = side - start;
  // The start is already level with the panel: there is no way to go.
  if (toRight ? distance <= slack : distance >= -slack) {
    return false;
  }
  const part = (to.x - start) / distance;
  if (part < 0 || part > 1) {
    return false;
  }
  return (
    to.y >= from.y + (panel.top - from.y) * part && to.y <= from.y + (panel.bottom - from.y) * part
  );
}
