// ── The Obvious Portal Knockoff — test chambers ───────────────────────
// Tile legend: '.' empty, '#' solid (not portal-able), 'P' solid and
// portal-able, 'D' a door (solid until its linked button is pressed).
// Buttons and the goal are separate marker lists, not tiles, since
// they're triggers rather than geometry.

import { COLS, ROWS } from './constants.js'

function blank(fill = '.') {
  const rows = []
  for (let r = 0; r < ROWS; r++) rows.push(new Array(COLS).fill(fill))
  for (let c = 0; c < COLS; c++) { rows[0][c] = '#'; rows[ROWS - 1][c] = '#' }
  for (let r = 0; r < ROWS; r++) { rows[r][0] = '#'; rows[r][COLS - 1] = '#' }
  return rows
}
function hline(rows, r, c0, c1, ch) { for (let c = c0; c <= c1; c++) rows[r][c] = ch }
function rect(rows, r0, r1, c0, c1, ch) { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) rows[r][c] = ch }
// Builds a door's "cells to clear when opened" list from the exact
// same bounds used to carve it with rect() — hand-transcribing a
// separate list invites a mismatch where part of the door never opens.
function doorCells(r0, r1, c0, c1) {
  const cells = []
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) cells.push([r, c])
  return cells
}

// ── Chamber 1 — First Steps ─────────────────────────────────────────
// A gap in the floor. Shoot a portal where you stand and one on the
// far floor (both floors are portal-able, and nothing blocks the view
// across the open gap), then walk into the near one.
function chamber1() {
  const rows = blank()
  hline(rows, 10, 1, 9, 'P')
  hline(rows, 10, 15, 22, 'P')
  return {
    id: 'first-steps', name: 'First Steps', rows, hint: "Put one portal under your feet and one on the far floor.",
    playerStart: { col: 3, row: 9 },
    goal: { col: 20, row: 9 },
    cubes: [], buttons: [], doors: [],
  }
}

// ── Chamber 2 — Up and Over ──────────────────────────────────────────
// The goal sits on a high ledge with nothing but open air beneath the
// ceiling above it. Shoot the ceiling (straight up) and the floor
// (straight down) from the start, then walk into the floor portal —
// you'll drop out of the ceiling portal and land right on the ledge.
function chamber2() {
  const rows = blank()
  hline(rows, 10, 1, 22, '#')
  rows[10][3] = 'P'
  rect(rows, 3, 3, 13, 18, '#') // the high ledge itself
  hline(rows, 0, 13, 18, 'P') // ceiling notch spans the full ledge width — generous aiming margin
  return {
    id: 'up-and-over', name: 'Up and Over', rows, hint: "Floor portal + ceiling portal = a free ride up.",
    playerStart: { col: 3, row: 9 },
    goal: { col: 15, row: 2 },
    cubes: [], buttons: [], doors: [],
  }
}

// ── Chamber 3 — Weighted Problem ─────────────────────────────────────
// A Weighted Something-or-Other sits on an isolated high shelf, out of
// reach. Shoot a portal into the shelf's underside to drop it to the
// main floor, then push it over onto the pressure plate to open the
// door blocking the goal. (Not a portal-drop-onto-the-plate puzzle —
// a floor-exit teleport carries no horizontal drift, so anything
// popping out of one just falls straight back into the same hole.
// Getting the cube down and then pushing it the rest of the way is
// both the more reliable mechanic and the more obvious one.)
function chamber3() {
  const rows = blank()
  hline(rows, 10, 1, 22, '#')
  rect(rows, 3, 3, 3, 6, '#')   // the cube's shelf
  rows[3][5] = 'P'              // portal spot under the cube
  rect(rows, 6, 9, 18, 19, 'D') // door blocking the goal — stops above the floor row so opening it
  return {
    id: 'weighted-problem', name: 'Weighted Problem', rows, hint: "One portal under the shelf drops the cube. Push it onto the plate.",
    playerStart: { col: 2, row: 9 },
    goal: { col: 21, row: 9 },
    cubes: [{ col: 5, row: 2 }],
    buttons: [{ col: 10, row: 10, doorId: 'd1' }],
    doors: [{ id: 'd1', cells: doorCells(6, 9, 18, 19) }],
  }
}

// ── Chamber 4 — Two Problems ──────────────────────────────────────────
// Combines both ideas: drop the cube from its shelf and push it onto
// the plate to open door 1, then use a floor/ceiling portal pair of
// your own to reach the high ledge the real goal sits on.
function chamber4() {
  const rows = blank()
  hline(rows, 10, 1, 22, '#')
  rect(rows, 3, 3, 2, 4, '#')    // cube shelf
  rows[3][3] = 'P'
  rect(rows, 6, 9, 10, 11, 'D') // door 1 — stops above the floor row
  hline(rows, 0, 15, 19, 'P')    // ceiling notch — spans the full ledge width for aiming margin
  rect(rows, 3, 3, 15, 19, '#')  // high ledge behind door 1
  rows[10][13] = 'P'             // floor portal to launch the player up to the ledge
  return {
    id: 'two-problems', name: 'Two Problems', rows, hint: "Cube on the plate first — then find your way up.",
    playerStart: { col: 2, row: 9 },
    goal: { col: 17, row: 2 },
    cubes: [{ col: 3, row: 2 }],
    buttons: [{ col: 6, row: 10, doorId: 'd1' }],
    doors: [{ id: 'd1', cells: doorCells(6, 9, 10, 11) }],
  }
}

// ── Chamber 5 — Goo Pit ───────────────────────────────────────────────
// Green goo fills the middle — way too wide to jump. Drop through a
// floor portal by the start and fall out of the ceiling over the far side.
function chamber5() {
  const rows = blank()
  hline(rows, 10, 1, 5, '#'); rows[10][3] = 'P'
  hline(rows, 10, 6, 15, 'H')
  hline(rows, 10, 16, 22, '#')
  hline(rows, 0, 16, 21, 'P')
  return {
    id: 'goo-pit', name: 'Goo Pit', rows, hint: "Don't touch the goo! Go under it… by going over it.",
    playerStart: { col: 1, row: 9 },
    goal: { col: 21, row: 9 },
    cubes: [], buttons: [], doors: [],
  }
}

// ── Chamber 6 — Launch Pad ────────────────────────────────────────────
// Speedy thing goes in, speedy thing comes out. Fall a long way from the
// start ledge into one floor portal and you'll shoot up out of the other
// one high enough to steer onto the goal ledge.
function chamber6() {
  const rows = blank()
  hline(rows, 10, 1, 22, '#')
  for (const c of [8, 9, 10, 11, 14, 15]) rows[10][c] = 'P'
  rect(rows, 3, 3, 1, 5, '#')     // start ledge, way up high
  rect(rows, 5, 5, 17, 22, '#')   // goal ledge
  rect(rows, 6, 9, 17, 17, '#')   // wall under it, so it can't be jumped onto
  return {
    id: 'launch-pad', name: 'Launch Pad', rows, hint: "Run off the ledge into a floor portal — speed in, speed out!",
    playerStart: { col: 2, row: 2 },
    goal: { col: 21, row: 4 },
    cubes: [], buttons: [], doors: [],
  }
}

// ── Chamber 7 — Double Trouble ────────────────────────────────────────
// Two doors, two plates, two cubes stuck up on shelves.
function chamber7() {
  const rows = blank()
  hline(rows, 10, 1, 22, '#')
  rect(rows, 3, 3, 2, 4, '#'); rows[3][3] = 'P'
  rect(rows, 3, 3, 7, 9, '#'); rows[3][8] = 'P'
  rect(rows, 6, 9, 15, 15, 'D')
  rect(rows, 6, 9, 18, 18, 'D')
  rect(rows, 1, 5, 15, 15, '#'); rect(rows, 1, 5, 18, 18, '#') // walls above the doors
  return {
    id: 'double-trouble', name: 'Double Trouble', rows, hint: "Tip: one portal on its own is just a hole. Use the same color for both shelves!",
    playerStart: { col: 1, row: 9 },
    goal: { col: 21, row: 9 },
    cubes: [{ col: 3, row: 2 }, { col: 8, row: 2 }],
    buttons: [{ col: 5, row: 10, doorId: 'd1' }, { col: 11, row: 10, doorId: 'd2' }],
    doors: [{ id: 'd1', cells: doorCells(6, 9, 15, 15) }, { id: 'd2', cells: doorCells(6, 9, 18, 18) }],
  }
}

// ── Chamber 8 — The Final Test ─────────────────────────────────────────
// Everything at once: drop the cube, park it on the plate, then portal
// over the goo to the door it opened.
function chamber8() {
  const rows = blank()
  hline(rows, 10, 1, 9, '#'); rows[10][5] = 'P'
  hline(rows, 10, 10, 14, 'H')
  hline(rows, 10, 15, 22, '#')
  rect(rows, 3, 3, 6, 8, '#'); rows[3][7] = 'P'
  hline(rows, 0, 15, 18, 'P')
  rect(rows, 6, 9, 19, 19, 'D')
  rect(rows, 1, 5, 19, 19, '#')
  return {
    id: 'final-test', name: 'The Final Test', rows, hint: "Cube, plate, portals, goo. You've got this.",
    playerStart: { col: 4, row: 9 },
    goal: { col: 21, row: 9 },
    cubes: [{ col: 7, row: 2 }],
    buttons: [{ col: 2, row: 10, doorId: 'd1' }],
    doors: [{ id: 'd1', cells: doorCells(6, 9, 19, 19) }],
  }
}

export const CHAMBERS = [chamber1(), chamber2(), chamber3(), chamber4(), chamber5(), chamber6(), chamber7(), chamber8()]
export function chamberById(id) { return CHAMBERS.find(c => c.id === id) }
