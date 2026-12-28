// 악보. 모든 곡은 "하나, 둘, 셋" 하고 내려왔다가 울타리를 넘듯 뛰어오르는 같은 동기로 이어진다.
import type { Timbre } from './synth';

export type SongId = 'title' | 'meadow' | 'forest' | 'snow' | 'fox' | 'bear' | 'alpha' | 'win' | 'lose';
/** 배경에 깔리는 자연의 소리 */
export type Air = 'crickets' | 'drops' | 'wind' | 'none';
/** 반주 모양 */
export type Groove = 'lullaby' | 'jig' | 'creep' | 'sleigh' | 'sneak' | 'stomp' | 'hunt';
export interface Song {
  /** 8분음표가 1분에 몇 번 */
  speed: number;
  /** 한 마디의 8분음표 수 */
  grid: 6 | 8;
  /** 짝수 박을 늦추는 정도 */
  swing?: number;
  /** 저울 소리와 끝맺음 소리를 곡의 조에 맞출 때 쓰는 으뜸음(미디 번호)과 장단조 */
  key: number; minor: boolean;
  groove: Groove; air: Air;
  /** 가락 악기. 바퀴마다 번갈아 쓴다 */
  lead: readonly [Timbre, Timbre];
  /** 마디마다 "베이스 화음음 화음음 화음음" */
  a: readonly string[]; b: readonly string[];
  /** 마디마다 8분음표 칸. '-'는 앞 음을 늘이고 '.'은 쉼 */
  tuneA: readonly string[]; tuneB: readonly string[];
}

export const SONGS: Record<SongId, Song> = {
  // 오르골 자장가
  title: {
    speed: 172, grid: 6, key: 62, minor: false, groove: 'lullaby', air: 'crickets', lead: ['box', 'flute'],
    a: ['D2 F#3 A3 D4', 'C#2 E3 A3 C#4', 'B1 F#3 B3 D4', 'F#2 F#3 A3 C#4', 'G2 G3 B3 D4', 'F#2 F#3 A3 D4', 'G2 G3 Bb3 D4', 'A2 G3 C#4 E4'],
    tuneA: ['F#5 - E5 - D5 -', 'A5 - - - - -', 'D5 - C#5 - B4 -', 'F#5 - - - - -', 'B4 - A4 - G4 -', 'D5 - - - E5 -', 'Bb4 - D5 - E5 -', 'C#5 - - - - .'],
    b: ['G2 G3 B3 D4', 'A2 G3 C#4 E4', 'F#2 F#3 A3 C#4', 'B1 F#3 B3 D4', 'E2 G3 B3 E4', 'A2 G3 C#4 E4', 'D2 F#3 A3 D4', 'D2 F#3 A3 D4'],
    tuneB: ['B5 - A5 - G5 -', 'E5 - - - A5 -', 'A5 - G5 - F#5 -', 'D5 - - - - -', 'G5 - F#5 - E5 -', 'C#5 - - - E5 -', 'D5 - - - - -', '- - . . . .'],
  },
  // 달맞이 초원: 풀피리와 하프, 달빛 아래 느린 지그
  meadow: {
    speed: 208, grid: 6, key: 57, minor: true, groove: 'jig', air: 'crickets', lead: ['flute', 'mallet'],
    a: ['A2 E3 A3 C4', 'F#2 F#3 A3 D4', 'A2 E3 A3 C4', 'G2 G3 B3 D4', 'C2 G3 C4 E4', 'B1 G3 B3 D4', 'D2 F#3 A3 D4', 'E2 G3 B3 E4'],
    tuneA: ['C5 B4 A4 E5 - -', 'F#5 - E5 D5 - A4', 'C5 B4 A4 E5 - G5', 'D5 - - B4 - .', 'E5 D5 C5 G5 - -', 'G5 - F#5 D5 - B4', 'A4 - D5 F#5 - E5', 'E5 - - - . .'],
    b: ['E2 G3 B3 E4', 'G2 G3 B3 D4', 'D2 F#3 A3 D4', 'A2 E3 A3 C4', 'C2 G3 C4 E4', 'G2 G3 B3 D4', 'E2 G3 B3 E4', 'A2 E3 A3 C4'],
    tuneB: ['G5 - E5 B4 - E5', 'D5 - B4 G4 - B4', 'A4 - D5 F#5 - A5', 'E5 - - C5 - -', 'G5 F#5 E5 C5 - E5', 'D5 - G5 B5 - A5', 'G5 - F#5 E5 - B4', 'A4 - - - . .'],
  },
  // 안개 숲: 발을 헛디딜 듯한 반음, 낮은 피리, 물방울
  forest: {
    speed: 178, grid: 8, swing: 0.12, key: 52, minor: true, groove: 'creep', air: 'drops', lead: ['horn', 'glass'],
    a: ['E2 E3 G3 B3', 'F2 F3 A3 C4', 'E2 E3 G3 B3', 'B1 D#3 A3 B3', 'A1 E3 A3 C4', 'E2 E3 G3 B3', 'F2 F3 A3 C4', 'B1 D#3 A3 B3'],
    tuneA: ['G4 F#4 E4 - B4 - - -', 'C5 - A4 - F4 - - -', 'G4 F#4 E4 - C5 - B4 -', 'D#5 - - - B4 - - .', 'E5 - C5 - A4 - - -', 'B4 - G4 - E4 - - -', 'F4 - A4 - C5 - A4 -', 'B4 - - - - - . .'],
    b: ['A1 E3 A3 C4', 'E2 E3 G3 B3', 'F2 F3 A3 C4', 'C2 G3 C4 E4', 'A1 E3 A3 C4', 'E2 E3 G3 B3', 'F2 F3 A3 C4', 'B1 D#3 A3 B3'],
    tuneB: ['C5 - - B4 A4 - - -', 'G4 - - F#4 E4 - - -', 'A4 - C5 - F5 - E5 -', 'E5 - - - G4 - - .', 'C5 B4 A4 - E5 - - -', 'B4 A4 G4 - E5 - - -', 'F5 - E5 - C5 - A4 -', 'F#4 - A4 - B4 - D#5 -'],
  },
  // 눈 덮인 고개: 유리종과 바람, 썰매 방울
  snow: {
    speed: 204, grid: 6, key: 59, minor: true, groove: 'sleigh', air: 'wind', lead: ['glass', 'flute'],
    a: ['B1 F#3 B3 D4', 'G2 G3 B3 D4', 'D2 F#3 A3 D4', 'A2 E3 A3 C#4', 'E2 G3 B3 E4', 'B1 F#3 B3 D4', 'G2 G3 B3 D4', 'F#2 E3 A#3 C#4'],
    tuneA: ['D5 - C#5 - B4 -', 'G5 - - - - -', 'F#5 - E5 - D5 -', 'A5 - - - E5 -', 'G5 - F#5 - E5 -', 'D5 - - - B4 -', 'B4 - D5 - G5 -', 'F#5 - - - A#4 -'],
    b: ['G2 G3 B3 D4', 'A2 E3 A3 C#4', 'B1 F#3 B3 D4', 'F#2 F#3 A3 C#4', 'G2 G3 B3 D4', 'D2 F#3 A3 D4', 'E2 G3 B3 E4', 'F#2 E3 A#3 C#4'],
    tuneB: ['B5 - - - A5 G5', 'A5 - - - E5 -', 'F#5 - - - D5 -', 'C#5 - - - - .', 'D5 - E5 F#5 G5 -', 'A5 - F#5 - D5 -', 'G5 - E5 - B4 -', 'C#5 - A#4 - F#4 -'],
  },
  // 여우 대도: 뒤꿈치를 든 스윙
  fox: {
    speed: 268, grid: 8, swing: 0.3, key: 50, minor: true, groove: 'sneak', air: 'none', lead: ['pizz', 'reed'],
    a: ['D2 F3 A3 D4', 'D2 F3 A3 D4', 'G2 G3 Bb3 D4', 'A2 G3 C#4 E4', 'D2 F3 A3 D4', 'Bb1 F3 Ab3 D4', 'A1 G3 C#4 E4', 'D2 F3 A3 D4'],
    tuneA: ['F5 E5 D5 . A5 . G#5 A5', '. F5 . D5 . . A4 .', 'G4 . Bb4 D5 F5 . E5 D5', 'C#5 . E5 . G5 - . .', 'F5 E5 D5 . A5 . A5 Bb5', 'Ab5 . F5 . D5 . Bb4 .', 'A4 . C#5 E5 G5 . F5 E5', 'D5 . . A4 D4 - . .'],
    b: ['G2 G3 Bb3 D4', 'D2 F3 A3 D4', 'A2 G3 C#4 E4', 'D2 F3 A3 D4', 'G2 G3 Bb3 D4', 'D2 F3 A3 D4', 'E2 G#3 B3 D4', 'A2 G3 C#4 E4'],
    tuneB: ['D5 . . Bb4 . . G4 .', '. A4 D5 . F5 - . .', 'E5 . . C#5 . . A4 .', '. A4 D5 . A5 - . .', 'Bb5 . A5 G5 F5 . D5 .', 'F5 . E5 D5 A4 - . .', 'G#4 . B4 D5 E5 . G#5 .', 'A5 - - . A4 - . .'],
  },
  // 잠 못 드는 곰: 쿵쿵거리는 자장가
  bear: {
    speed: 212, grid: 6, key: 48, minor: true, groove: 'stomp', air: 'none', lead: ['horn', 'reed'],
    a: ['C2 G3 C4 Eb4', 'C2 G3 C4 Eb4', 'Ab1 Ab3 C4 Eb4', 'G1 F3 B3 D4', 'F2 F3 Ab3 C4', 'C2 G3 C4 Eb4', 'Db2 F3 Ab3 Db4', 'G1 F3 B3 D4'],
    tuneA: ['Eb4 - D4 - C4 -', 'G4 - - - - -', 'Eb4 - D4 - C4 -', 'B3 - D4 - F4 -', 'Ab4 - G4 - F4 -', 'Eb4 - - - C4 -', 'F4 - Ab4 - Db5 -', 'B4 - - - G4 -'],
    b: ['F2 F3 Ab3 C4', 'C2 G3 C4 Eb4', 'G1 F3 B3 D4', 'C2 G3 C4 Eb4', 'Ab1 Ab3 C4 Eb4', 'Eb2 G3 Bb3 Eb4', 'Db2 F3 Ab3 Db4', 'G1 F3 B3 D4'],
    tuneB: ['C5 - Ab4 - F4 -', 'G4 - Eb4 - C4 -', 'D4 - F4 - B4 -', 'C5 - - - G4 -', 'C5 - Bb4 - Ab4 -', 'Bb4 - G4 - Eb4 -', 'Ab4 - F4 - Db4 -', 'D4 - G4 - B4 -'],
  },
  // 늑대왕: 시작 화면의 자장가가 사냥 노래로 돌아온다
  alpha: {
    speed: 290, grid: 8, key: 52, minor: true, groove: 'hunt', air: 'none', lead: ['reed', 'horn'],
    a: ['E2 E3 G3 B3', 'C2 G3 C4 E4', 'A1 E3 A3 C4', 'B1 D#3 A3 B3', 'E2 E3 G3 B3', 'G2 G3 B3 D4', 'F2 F3 A3 C4', 'B1 D#3 A3 B3'],
    tuneA: ['G5 F#5 E5 - B5 - - -', 'G5 F#5 E5 - C6 - B5 -', 'A5 - E5 - C5 - E5 -', 'D#5 - F#5 - A5 - - -', 'G5 F#5 E5 - B5 - - -', 'D6 - B5 - G5 - D5 -', 'F5 - A5 - C6 - A5 -', 'B5 - - - D#5 - F#5 -'],
    b: ['C2 G3 C4 E4', 'D2 F#3 A3 D4', 'E2 E3 G3 B3', 'E2 E3 G3 B3', 'C2 G3 C4 E4', 'D2 F#3 A3 D4', 'F2 F3 A3 C4', 'B1 D#3 A3 B3'],
    tuneB: ['E5 - - - G5 - C6 -', 'A5 - - - F#5 - D5 -', 'G5 - F#5 - E5 - B4 -', 'E5 - - - - - . .', 'G5 - - - C6 - E6 -', 'D6 - - - A5 - F#5 -', 'F5 - A5 - C6 - F5 -', 'D#5 - F#5 - B5 - - -'],
  },
  // 아침: 같은 자장가를 밝게
  win: {
    speed: 216, grid: 6, key: 62, minor: false, groove: 'lullaby', air: 'none', lead: ['flute', 'box'],
    a: ['D2 F#3 A3 D4', 'C#2 E3 A3 C#4', 'B1 F#3 B3 D4', 'F#2 F#3 A3 C#4', 'G2 G3 B3 D4', 'F#2 F#3 A3 D4', 'E2 G3 B3 E4', 'A2 G3 C#4 E4'],
    tuneA: ['F#5 - E5 - D5 -', 'A5 - - - - -', 'D5 - C#5 - B4 -', 'F#5 - - - - -', 'B4 - A4 - G4 -', 'D5 - - - E5 -', 'B4 - D5 - G5 -', 'E5 - - - - .'],
    b: ['G2 G3 B3 D4', 'A2 G3 C#4 E4', 'F#2 F#3 A3 C#4', 'B1 F#3 B3 D4', 'E2 G3 B3 E4', 'A2 G3 C#4 E4', 'D2 F#3 A3 D4', 'D2 F#3 A3 D4'],
    tuneB: ['B5 - A5 - G5 -', 'E5 - - - A5 -', 'A5 - G5 - F#5 -', 'D5 - - - - -', 'G5 - F#5 - E5 -', 'C#5 - - - E5 -', 'D5 - - - - -', '- - . . . .'],
  },
  // 등불이 꺼짐: 태엽이 풀려 가는 오르골
  lose: {
    speed: 124, grid: 6, key: 62, minor: true, groove: 'lullaby', air: 'wind', lead: ['box', 'box'],
    a: ['D2 F3 A3 D4', 'C#2 E3 A3 C#4', 'Bb1 F3 Bb3 D4', 'F2 F3 A3 C4', 'G2 G3 Bb3 D4', 'D2 F3 A3 D4', 'E2 G3 Bb3 D4', 'A2 G3 C#4 E4'],
    tuneA: ['F5 - E5 - D5 -', 'A5 - - - - -', 'D5 - C5 - Bb4 -', 'F5 - - - - -', 'Bb4 - A4 - G4 -', 'D5 - - - E5 -', 'Bb4 - D5 - E5 -', 'C#5 - - - - .'],
    b: ['Bb1 F3 Bb3 D4', 'F2 F3 A3 C4', 'G2 G3 Bb3 D4', 'D2 F3 A3 D4', 'Bb1 F3 Bb3 D4', 'A1 G3 C#4 E4', 'D2 F3 A3 D4', 'D2 F3 A3 D4'],
    tuneB: ['D5 - C5 - Bb4 -', 'A4 - - - C5 -', 'Bb4 - A4 - G4 -', 'F4 - - - A4 -', 'D5 - - - F5 -', 'E5 - - - C#5 -', 'D5 - - - - -', '- - . . . .'],
  },
};
