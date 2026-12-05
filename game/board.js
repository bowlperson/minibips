export const WIDTH = 390
export const HEIGHT = 450

export const LEFT = 22
export const RIGHT = 368
export const CEILING = 118
export const NET_Y = 402
export const PADDLE_Y = 378
export const PADDLE_H = 12
export const PADDLE_NORMAL = 76
export const PADDLE_WIDE = 116
export const BALL_RADIUS = 5
export const DROP_RADIUS = 9

export const BRICK_X = 33
export const BRICK_Y = 140
export const BRICK_W = 42
export const BRICK_H = 18
export const COL_STEP = 47
export const ROW_STEP = 25
export const COLS = 7
export const ROWS = 5

// 1 and 2 are hit points. W and S mark bricks that drop wide and shield.
export const STAGES = [
  { name: 'FIRST LIGHT', grid: [
    '1111111',
    '1111111',
    '11W1S11',
    '0111110',
    '0011100',
  ] },
  { name: 'SWITCHBACK', grid: [
    '2111112',
    '1110111',
    '0111110',
    '00W1S00',
    '0010100',
  ] },
  { name: 'CROSSWIRE', grid: [
    '2001002',
    '1101011',
    '01W1S10',
    '1101011',
    '2001002',
  ] },
  { name: 'NIGHT SHIFT', grid: [
    '2220222',
    '1110111',
    '1W101S1',
    '1101011',
    '0111110',
  ] },
  { name: 'AFTERIMAGE', grid: [
    '1122211',
    '2101012',
    '101W101',
    '0101010',
    '201S102',
  ] },
  { name: 'LAST SIGNAL', grid: [
    '2222222',
    '2121212',
    '01W1S10',
    '1110111',
    '0211120',
  ] },
]
