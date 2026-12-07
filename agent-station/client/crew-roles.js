// Costume pieces are rectangles on the astronaut's 32-pixel frame, shared by canvas and portraits.
const ink = '#1d1f3a', gold = '#ffd76a';
export const CREW_ROLES = [
  { name: '파일럿', pieces: [
    [12,18,3,1,gold], [18,18,3,1,gold], [15,17,3,2,gold],
    [9,6,2,4,ink], [9,7,1,2,'#5ee6ff'],
  ] },
  { name: '엔지니어', pieces: [
    [9,23,15,2,'#ffb44f'], [11,23,2,2,ink], [20,23,2,2,ink],
    [14,1,5,2,ink], [15,1,3,1,'#fff4c7'],
  ] },
  { name: '과학자', pieces: [
    [10,3,13,2,ink], [11,3,4,2,'#a98bff'], [18,3,4,2,'#a98bff'],
    [20,20,3,3,'#ffffff'], [21,21,1,1,'#7ef0c2'],
  ] },
  { name: '의무관', pieces: [
    [10,19,3,3,'#ffffff'], [11,19,1,3,'#ff5d7a'], [10,20,3,1,'#ff5d7a'],
    [15,1,3,2,'#ff5d7a'],
  ] },
  { name: '통신관', pieces: [
    [7,7,2,6,ink], [24,7,2,6,ink], [24,12,3,1,ink], [26,12,1,2,'#5ee6ff'],
    [12,24,9,1,'#5ee6ff'],
  ] },
  { name: '항법사', pieces: [
    [9,19,4,3,'#2b3a6b'], [10,20,2,1,'#ffd76a'],
    [12,2,9,1,'#7ef0c2'],
  ] },
];
