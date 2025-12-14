// --- [전역 변수 설정] ---
let particles = [];
let numParticles = 180; 
let baseRadius;

let strings = [];
let numStrings = 6;

// [동시 발음 설정]
let strumSynth; 
let numFrets = 12;

// 표준 튜닝 주파수 (E2 ~ E4)
let frequencies = [82.41, 110.00, 146.83, 196.00, 246.94, 329.63];
let stringBaseOctaves = [2, 2, 3, 3, 3, 4]; 
let stringBaseNotes = [4, 9, 2, 7, 11, 4];  
let noteNames = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// 시각 효과 관련
let currentChordVisuals = []; 
let lastActiveFret = [-1, -1, -1, -1, -1, -1]; 

// 오디오 & 재생 시스템
let chordSynth; 
// let progressionTimer = null; 
let progressionTimeout = null;  // 가변 시간 스케줄러
let isProgressionPlaying = false;
let progressionIndex = 0; 
let progressionLoopCount = 0; 
let stopButton; 

// ============================================================
// [이명동음 처리]
// ============================================================
function normalizeNote(note) {
  if (!note) return null;
  const map = {
    'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#',
    'DB': 'C#', 'EB': 'D#', 'GB': 'F#', 'AB': 'G#', 'BB': 'A#'
  };
  let pitchClass = note.replace(/[0-9-]/g, '');
  return map[pitchClass] || pitchClass;
}

// ============================================================
// [데이터셋] ARCHIVE 섹션 수정 (사용자 요청 반영)
// ============================================================
const chordDataSets = {
  // 1. BIO (기존 유지)
  bio: {
    progression: [
      ['B2', 'F#3', 'A#3', 'D#4'],
      ['D3', 'F#3', 'C4', 'E4'],
      ['G2', 'F#3', 'B3', 'D4'],
      ['Bb2', 'D3', 'Ab3', 'C4']
    ],
    visuals: [
      [{ s: 1, f: 2 }, { s: 2, f: 4 }, { s: 3, f: 3 }, { s: 4, f: 4 }],
      [{ s: 1, f: 5 }, { s: 2, f: 4 }, { s: 3, f: 5 }, { s: 4, f: 5 }],
      [{ s: 0, f: 3 }, { s: 2, f: 4 }, { s: 3, f: 4 }, { s: 4, f: 3 }],
      [{ s: 1, f: 1 }, { s: 2, f: 0 }, { s: 3, f: 1 }, { s: 4, f: 1 }]
    ],
    scales: [
      ["B", "C#", "D#", "E", "F#", "G#", "A#"], 
      ["D", "E", "F#", "G", "A", "B", "C"],     
      ["G", "A", "B", "C", "D", "E", "F#"],     
      ["A#", "C", "D", "D#", "F", "G", "G#"]     
    ],
    chromatics: [ [], [], [], [] ],
    chordNames: ["Bmaj7", "D7", "Gmaj7", "Bb7"],
    durations: [2400, 2400, 2400, 2400], 
    rhythmType: "standard" 
  },
  
  // 2. MUSIC (기존 유지)
  music: {
    progression: [
      ['C3', 'F3', 'A3', 'D4'],       
      ['G2', 'F3', 'B3', 'C#4'],      
      ['G2', 'D3', 'F3', 'Bb3', 'D4'],
      ['C3', 'E3', 'Bb3', 'D4', 'G4'],
      ['F2', 'C3', 'F3', 'A3', 'C4', 'E4'], 
      ['Gb2', 'E3', 'Bb3', 'C4', 'Gb4'] 
    ],
    visuals: [
      [{s:1, f:3}, {s:2, f:3}, {s:3, f:2}, {s:4, f:3}],
      [{s:0, f:3}, {s:2, f:3}, {s:3, f:4}, {s:4, f:2}],
      [{s:0, f:3}, {s:1, f:5}, {s:2, f:3}, {s:3, f:3}, {s:4, f:3}],
      [{s:1, f:3}, {s:2, f:2}, {s:3, f:3}, {s:4, f:3}, {s:5, f:3}],
      [{s:0, f:1}, {s:1, f:3}, {s:2, f:3}, {s:3, f:2}, {s:4, f:1}, {s:5, f:0}],
      [{s:0, f:2}, {s:2, f:2}, {s:3, f:3}, {s:4, f:1}, {s:5, f:2}]
    ],
    scales: [
      ["F", "G", "A", "Bb", "C", "D", "E"], 
      ["G", "A", "B", "C#", "D#", "F"],     
      ["G", "A", "Bb", "C", "D", "E", "F"], 
      ["C", "D", "E", "F", "G", "A", "Bb"],
      ["F", "G", "A", "Bb", "C", "D", "E"],
      ["Gb", "Ab", "Bb", "C", "Db", "Eb", "F"]
    ],
    chromatics: [ [], ["C#", "D#"], [], [], [], ["C", "D"] ],
    chordNames: ["F6/C", "G7(b5)", "Gm(add9)", "C9", "Fmaj7", "Gb7(b5)"],
    durations: [2400, 2400, 2400, 2400, 2400, 2400],
    rhythmType: "strum" 
  },

  // 3. ARCHIVE (수정됨)
  // 구조: 1마디(Cmaj9) + 2마디(F/G 2박 + G7b9,13 2박)
  archive: {
    progression: [
      ['C3', 'E3', 'B3', 'D4'],         // Cmaj9
      ['G2', 'F3', 'A3', 'C4', 'F4'],   // F/G
      ['G2', 'F3', 'B3', 'E4', 'G#4']   // G7(b9,13) - 수정된 보이싱
    ],
    visuals: [
      // Cmaj9: x-3-2-4-3-x (5번줄 루트)
      [{s:1, f:3}, {s:2, f:2}, {s:3, f:4}, {s:4, f:3}], 
      // F/G: 3-x-3-2-1-1 (6번줄 루트)
      [{s:0, f:3}, {s:2, f:3}, {s:3, f:2}, {s:4, f:1}, {s:5, f:1}],
      // G7(b9,13): 3-x-3-4-5-4 (6번줄 루트, G-F-B-E-Ab)
      [{s:0, f:3}, {s:2, f:3}, {s:3, f:4}, {s:4, f:5}, {s:5, f:4}]
    ],
    scales: [
      ["C", "D", "E", "F", "G", "A", "B"], // C Major
      ["G", "A", "Bb", "C", "D", "E", "F"], // G Mixolydian (F/G)
      ["G", "G#", "A#", "B", "C#", "D", "E", "F"] // G Half-Whole Diminished (G7b9,13)
    ],
    chromatics: [ 
        [], 
        [], 
        ["G#"] // G#(Ab) -> b9 (Purple)
    ],
    chordNames: ["Cmaj9", "F/G", "G7(b9,13)"],
    
    // [중요] 1마디(2400) + 반마디(1200) + 반마디(1200)
    durations: [2400, 1200, 1200],
    rhythmType: "block" // 묵직하게 동시 타건
  },

  // 4. CONTACT (기존 유지)
  contact: {
    progression: [
      ['F3', 'A3', 'E4', 'G4'],               
      ['E2', 'B2', 'E3', 'G#3', 'D4', 'E4'],  
      ['A2', 'G3', 'C4', 'E4', 'A4'],         
      ['G2', 'D3', 'F3', 'Bb3', 'D4', 'G4'],  
      ['C3', 'G3', 'Bb3', 'E4', 'G4']         
    ],
    visuals: [
      [{s:1, f:8}, {s:2, f:7}, {s:3, f:9}, {s:4, f:8}], 
      [{s:0, f:0}, {s:1, f:2}, {s:2, f:2}, {s:3, f:1}, {s:4, f:3}, {s:5, f:0}], 
      [{s:0, f:5}, {s:2, f:5}, {s:3, f:5}, {s:4, f:5}, {s:5, f:5}], 
      [{s:0, f:3}, {s:1, f:5}, {s:2, f:3}, {s:3, f:3}, {s:4, f:3}, {s:5, f:3}], 
      [{s:1, f:3}, {s:2, f:5}, {s:3, f:3}, {s:4, f:5}, {s:5, f:3}]
    ],
    scales: [
      ["F", "G", "A", "Bb", "C", "D", "E"], 
      ["E", "F#", "G#", "A", "B", "C#", "D"], 
      ["A", "B", "C", "D", "E", "F", "G"], 
      ["G", "A", "Bb", "C", "D", "E", "F"], 
      ["C", "D", "E", "F", "G", "A", "Bb"]
    ],
    chromatics: [ [], [], [], [], [] ],
    chordNames: ["Fmaj7(add9)", "E7", "Am7", "Gm7", "C7"],
    durations: [2400, 2400, 2400, 1200, 1200], 
    rhythmType: "contact_groove" 
  }
};

// 현재 활성화된 데이터
let activeData = chordDataSets.bio;
let progression = activeData.progression;
let progressionVisuals = activeData.visuals;
let progressionScales = activeData.scales;
let progressionChromatics = activeData.chromatics;
let progressionChordNames = activeData.chordNames;
let progressionDurations = activeData.durations; 
let currentRhythmType = activeData.rhythmType;

// 보간 변수
let smoothedChaos = 0;
let smoothedExpansion = 1;
let smoothedRotX = 0;
let smoothedRotY = 0;

// 파티클 컬러
let particlePalette = ['#2B2D42', '#8D99AE', '#EF233C', '#D90429', '#003049'];

let bgTop, bgBottom, targetTop, targetBottom; 
let bgLerpSpeed = 0.005;    

// --- [SETUP] ---
function setup() {
  createCanvas(windowWidth, windowHeight);
  baseRadius = min(width, height) * 0.25;

  pickNewBgTargets();
  bgTop = targetTop;
  bgBottom = targetBottom;

  // 1. 파티클 초기화
  for (let i = 0; i < numParticles; i++) {
    particles.push(new Particle());
  }

  // 2. 기타 줄 초기화
  let regionHeight = height * 0.20; 
  let startY = height * 0.68; 
  let spacing = regionHeight / (numStrings - 1);

  for (let i = 0; i < numStrings; i++) {
    let y = startY + ((numStrings - 1 - i) * spacing);
    strings.push(new GuitarString(y, i)); 
  }

  // 3. 오디오 시스템 초기화
  initializeAudio();
  
  // 4. UI 및 이벤트
  setupMenuEvents();
  createStopButton();

  userStartAudio();
}

function initializeAudio() {
  try {
    strumSynth = new p5.PolySynth(p5.MonoSynth, 12); 
    if (strumSynth.audiovoices) {
        for(let i=0; i<strumSynth.audiovoices.length; i++) {
            let voice = strumSynth.audiovoices[i];
            if(voice.oscillator) {
                voice.oscillator.setType('sine');
            }
        }
    }
    strumSynth.setADSR(0.02, 0.2, 0.5, 1.5); 
    
    chordSynth = new p5.PolySynth(p5.MonoSynth, 16); 
    chordSynth.setADSR(0.05, 0.2, 0.3, 1.5); 
    
  } catch (e) {
    console.error("Audio Initialization Error:", e);
  }
}

function createStopButton() {
  stopButton = createButton('■ STOP'); 
  stopButton.style('font-size', '10px');
  stopButton.style('background-color', 'rgba(0, 0, 0, 0.1)'); 
  stopButton.style('color', '#555');
  stopButton.style('border', '1px solid #999');
  stopButton.style('border-radius', '4px');
  stopButton.style('padding', '2px 6px');
  stopButton.style('cursor', 'pointer');
  stopButton.style('font-family', 'Outfit, sans-serif');
  stopButton.mousePressed(stopProgression);
  stopButton.style('z-index', 1000); 
  stopButton.hide(); 
  updateStopButtonPosition();
}

function updateStopButtonPosition() {
  let isMobile = width < 600;
  let staffWidth = isMobile ? width * 0.9 : width * 0.64; 
  let startX = (width - staffWidth) / 2;
  let endX = startX + staffWidth;
  let staffCenterY = (height * 0.25) + 40; 
  
  stopButton.position(endX + 10, staffCenterY - 30);
  
  if (isMobile) {
      stopButton.position(endX - 50, staffCenterY - 40);
  }
}

function setupMenuEvents() {
  let bioEl = select('#menu-bio');
  if (bioEl) bioEl.mouseOver(() => switchAndPlay('bio'));

  let musicEl = select('#menu-music');
  if (musicEl) musicEl.mouseOver(() => switchAndPlay('music'));

  let archiveEl = select('#menu-archive');
  if (archiveEl) archiveEl.mouseOver(() => switchAndPlay('archive'));

  let contactEl = select('#menu-contact');
  if (contactEl) contactEl.mouseOver(() => switchAndPlay('contact'));
}

function switchAndPlay(mode) {
  if (chordDataSets[mode]) {
    activeData = chordDataSets[mode];
    progression = activeData.progression;
    progressionVisuals = activeData.visuals;
    progressionScales = activeData.scales;
    progressionChromatics = activeData.chromatics;
    progressionChordNames = activeData.chordNames;
    progressionDurations = activeData.durations;
    currentRhythmType = activeData.rhythmType;
    
    stopProgression();
    startProgression();
  }
}

function startProgression() {
  if (isProgressionPlaying) return; 
  if (getAudioContext().state !== 'running') userStartAudio();

  isProgressionPlaying = true;
  stopButton.show();
  progressionIndex = 0; 
  progressionLoopCount = 0; 
  
  scheduleNextChord();
}

function scheduleNextChord() {
  if (!isProgressionPlaying) return;

  playRhythm();

  let currentDuration = progressionDurations[progressionIndex] || 2400;

  progressionTimeout = setTimeout(() => {
    progressionIndex++;
    
    if (progressionIndex >= progression.length) {
      progressionIndex = 0;
      progressionLoopCount++;
      if (progressionLoopCount >= 4) {
        stopProgression();
        return;
      }
    }
    
    scheduleNextChord();
  }, currentDuration);
}


function stopProgression() {
  isProgressionPlaying = false;
  stopButton.hide();
  if (progressionTimeout) {
    clearTimeout(progressionTimeout);
    progressionTimeout = null;
  }
  currentChordVisuals = []; 
}

// [리듬 엔진] 스타일별 연주 로직
function playRhythm() {
  if (!chordSynth) return;
  
  let rawNotes = progression[progressionIndex];
  let rawVisuals = progressionVisuals[progressionIndex];
  let currentDuration = progressionDurations[progressionIndex] || 2400;

  let noteObjects = rawNotes.map((noteStr, i) => {
    return {
      note: noteStr,
      visual: rawVisuals[i] 
    };
  });

  // 줄 번호 순서대로 정렬 (6번줄 -> 1번줄)
  noteObjects.sort((a, b) => a.visual.s - b.visual.s);
  currentChordVisuals = noteObjects.map(obj => ({ stringIndex: obj.visual.s, fret: obj.visual.f }));

  // 스타일별 타이밍 오프셋 계산
  for (let i = 0; i < noteObjects.length; i++) {
    let note = noteObjects[i].note;
    let startTime = 0;
    let vel = 0.1;
    let playDuration = 2.0;

    if (currentRhythmType === 'block') {
      // 1. Block: 동시 타건 (Archive)
      startTime = random(0, 0.05); 
      vel = 0.2;

    } else if (currentRhythmType === 'strum') {
      // 2. Strum: 부드러운 아르페지오 (Music)
      startTime = i * 0.06; 
      vel = 0.15;

    } else if (currentRhythmType === 'contact_groove') {
      // 3. Contact Groove: 악보의 쿵-짝 느낌 구현
      if (i === 0) { 
        startTime = 0; 
        vel = 0.35; 
        playDuration = 0.5; 
      } else {
        if (currentDuration > 2000) {
            startTime = 0.4 + (i * 0.02); 
        } else {
            startTime = 0.05 + (i * 0.02);
        }
        vel = 0.12;
      }

    } else {
      // 4. Standard (Bio)
      startTime = i * 0.1;
      vel = 0.15;
    }
    
    if(note) {
        chordSynth.play(note, vel, startTime, playDuration);
    }
  }
}

function mousePressed() {
  userStartAudio();
}

// --- [DRAW LOOP] ---
function draw() {
  updateBackground();
  blendMode(BLEND); 
  
  drawParticles();
  drawFretboard(); 
  
  if (isProgressionPlaying) {
    drawScaleIndicators();
  }
  
  drawStaffNotation(); 
  drawStrings();   
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  baseRadius = min(width, height) * 0.25;
  
  let regionHeight = height * 0.20; 
  let startY = height * 0.68; 
  let spacing = regionHeight / (numStrings - 1);
  for (let i = 0; i < strings.length; i++) {
    let newY = startY + ((numStrings - 1 - i) * spacing);
    strings[i].baseY = newY;
    strings[i].currentY = newY; 
  }
  updateStopButtonPosition();
}

// --- [시각화 함수들] ---
function drawScaleIndicators() {
  let activeScale = progressionScales[progressionIndex].map(n => normalizeNote(n));
  let activeChromatics = (progressionChromatics[progressionIndex] || []).map(n => normalizeNote(n));
  
  let currentNotesRaw = progression[progressionIndex];
  let chordPitchClasses = currentNotesRaw.map(n => normalizeNote(n));

  let heldPositions = currentChordVisuals; 

  let fretWidth = width / (numFrets + 1);
  
  push();
  noStroke();

  for (let s = 0; s < numStrings; s++) {
    let sY = strings[s].baseY;
    
    for (let f = 0; f <= numFrets; f++) {
      let currentNoteIndex = stringBaseNotes[s] + f; 
      let noteName = noteNames[currentNoteIndex % 12];
      
      let x;
      if (f === 0) x = 0.5 * fretWidth;
      else x = (f + 0.5) * fretWidth;

      let isHeld = heldPositions.some(v => v.stringIndex === s && v.fret === f);
      let isChordTone = chordPitchClasses.includes(noteName);
      let isChromatic = activeChromatics.includes(noteName);
      let isScale = activeScale.includes(noteName);

      if (isHeld) {
        fill(50, 50, 60); 
        circle(x, sY, 14); 
      }
      else if (isChordTone) {
        fill(0, 255, 100, 200); 
        circle(x, sY, 12);
      }
      else if (isChromatic) {
        fill(180, 80, 220, 180); 
        circle(x, sY, 12);
      }
      else if (isScale) {
        fill(255, 165, 0, 150); 
        circle(x, sY, 12);
      }
    }
  }
  pop();
}

function drawStaffNotation() {
  if (!isProgressionPlaying) {
    updateStopButtonPosition();
    return;
  }

  let isMobile = width < 600;
  let staffWidth = isMobile ? width * 0.9 : width * 0.64;
  let lineGap = isMobile ? 10 : 12; 

  let staffCenterY = (height * 0.25) + 40; 
  let startX = (width - staffWidth) / 2;
  let endX = startX + staffWidth;
  let midX = (startX + endX) / 2; 
  
  push();
  // 코드 이름 표시
  let currentChordName = progressionChordNames[progressionIndex];
  if (currentChordName) {
      fill(40, 40, 60);
      noStroke();
      textSize(isMobile ? 16 : 20);
      textAlign(LEFT, BOTTOM);
      textStyle(BOLD);
      text(currentChordName, startX, staffCenterY - lineGap * 3);
  }

  stroke(40, 40, 50, 150); 
  strokeWeight(1); 

  for (let i = -2; i <= 2; i++) {
    let y = staffCenterY + (i * lineGap);
    line(startX, y, endX, y);
  }
  
  let topY = staffCenterY - 2 * lineGap;
  let bottomY = staffCenterY + 2 * lineGap;
  line(startX, topY, startX, bottomY); 
  line(endX, topY, endX, bottomY);       
  
  stroke(40, 40, 50, 80);
  line(midX, topY, midX, bottomY); 

  drawPreciseTrebleClef(startX + 30, staffCenterY + lineGap, lineGap);

  let currentNotes = [...progression[progressionIndex]];
  let currentVisuals = [...progressionVisuals[progressionIndex]];
  
  let combined = currentNotes.map((n, i) => ({ n, v: currentVisuals[i] }));
  combined.sort((a, b) => a.v.s - b.v.s);

  let leftCenterX = (startX + midX) / 2; 
  
  for (let i=0; i<combined.length; i++) {
    let noteStr = combined[i].n;
    let offsetX = (i - 1.5) * (isMobile ? 12 : 15); 
    drawNoteOnStaff(noteStr, leftCenterX + offsetX, staffCenterY, lineGap, 'chord');
  }

  let activeStringCount = 0;
  let rightCenterX = (midX + endX) / 2;
  for (let s of strings) {
    if (s.trail.length > 0) {
      let latestTrail = s.trail[s.trail.length - 1];
      if (latestTrail.alpha > 100) { 
        let visualX = rightCenterX + (activeStringCount * 20) - 30; 
        drawNoteOnStaff(latestTrail.note, visualX, staffCenterY, lineGap, 'strum');
        activeStringCount++;
      }
    }
  }
  pop();
}

function drawNoteOnStaff(noteStr, x, centerY, gap, type) {
  let noteRegex = /^([A-G])([#b]?)(-?\d+)$/;
  let match = noteStr.match(noteRegex);
  if (!match) return;

  let name = match[1];
  let accidental = match[2];
  let octave = parseInt(match[3]);

  octave += 1; 

  let stepsFromC = "CDEFGAB".indexOf(name);
  let absStep = (octave * 7) + stepsFromC;
  let centerRef = 34; 
  let stepDiff = absStep - centerRef;
  let noteY = centerY - (stepDiff * (gap / 2));

  if (accidental) {
    push();
    noStroke();
    fill(40, 40, 60);
    textSize(gap * 1.5);
    textAlign(RIGHT, CENTER);
    let symbol = accidental === '#' ? "♯" : "♭";
    text(symbol, x - gap * 0.8, noteY); 
    pop();
  }

  push();
  translate(x, noteY);
  rotate(-0.1); 
  stroke(40, 40, 60);
  strokeWeight(1.2); 

  if (type === 'chord') {
    fill(255, 250, 245); 
    ellipse(0, 0, gap * 1.3, gap); 
  } else {
    fill(40, 40, 60); 
    ellipse(0, 0, gap * 1.2, gap * 0.9);
    if (stepDiff >= 0) line(-gap*0.5, 0, -gap*0.5, gap * 3.5); 
    else line(gap*0.5, 0, gap*0.5, -gap * 3.5); 
  }
  pop();

  strokeWeight(1);
  if (stepDiff > 4) {
    for (let s = 6; s <= stepDiff; s += 2) {
      let ly = centerY - (s * (gap / 2));
      line(x - gap, ly, x + gap, ly);
    }
  }
  if (stepDiff < -4) {
    for (let s = -6; s >= stepDiff; s -= 2) {
      let ly = centerY - (s * (gap / 2));
      line(x - gap, ly, x + gap, ly);
    }
  }
}

function drawPreciseTrebleClef(x, y, scale) {
  push();
  noFill();
  stroke(40, 40, 60, 180);
  strokeWeight(1.2); 
  beginShape();
  vertex(x - scale*0.5, y + scale); 
  bezierVertex(x + scale*0.8, y + scale*1.5, x + scale*1.2, y - scale, x, y - scale*2); 
  bezierVertex(x - scale*0.8, y - scale*3, x + scale*0.2, y - scale*4.5, x + scale*0.2, y - scale*3.5); 
  bezierVertex(x + scale*0.2, y - scale*2, x, y + scale*2, x, y + scale*3.5); 
  bezierVertex(x, y + scale*4.2, x - scale*0.5, y + scale*4.2, x - scale*0.5, y + scale*3.8); 
  endShape();
  fill(40, 40, 60);
  noStroke();
  circle(x - scale*0.5, y + scale*3.8, scale*0.6);
  pop();
}

function drawParticles() {
  let cx = width / 2;
  let cy = height / 2; 
  let distFromCenter = dist(mouseX, mouseY, cx, cy);
  let targetChaos = map(distFromCenter, 0, width/2, 0, 0.3);
  let mouseSpeed = dist(mouseX, mouseY, pmouseX, pmouseY);
  let targetExpansion = map(mouseSpeed, 0, 50, 1, 1.2, true);

  smoothedExpansion = lerp(smoothedExpansion, targetExpansion, 0.02);
  smoothedChaos = lerp(smoothedChaos, targetChaos, 0.02);
  smoothedRotX += 0.001;
  smoothedRotY += 0.002;

  let renderList = [];
  for (let p of particles) {
    let transformed = p.calculatePosition(smoothedRotX, smoothedRotY, smoothedChaos, smoothedExpansion);
    renderList.push(transformed);
  }
  renderList.sort((a, b) => a.z - b.z);

  for (let item of renderList) {
    let scale = 300 / (300 + item.z);
    let x2d = cx + item.x * scale;
    let y2d = cy + item.y * scale;
    let size2d = item.size * scale;

    if (x2d > -50 && x2d < width + 50 && y2d > -50 && y2d < height + 50) {
      noStroke();
      let c = color(item.color);
      let alphaVal = map(item.z, -baseRadius, baseRadius, 200, 80); 
      c.setAlpha(alphaVal);
      fill(c);
      circle(x2d, y2d, size2d);
    }
  }
}

function drawFretboard() {
  stroke(0, 10); 
  strokeWeight(1);
  let fretWidth = width / (numFrets + 1);
  for(let i = 2; i <= numFrets; i++) {
    let x = i * fretWidth;
    line(x, height * 0.60, x, height * 0.95); 
  }
  stroke(0, 40);
  strokeWeight(4);
  let nutX = 1 * fretWidth;
  line(nutX, height * 0.60, nutX, height * 0.95);

  noStroke();
  fill(0, 15);
  let marks = [3, 5, 7, 9, 12];
  let stringAreaCenter = (strings[0].baseY + strings[5].baseY) / 2;
  for (let m of marks) {
    let x = (m * fretWidth) + (fretWidth / 2); 
    if (m === 12) {
      circle(x, stringAreaCenter - 15, 8);
      circle(x, stringAreaCenter + 15, 8);
    } else {
      circle(x, stringAreaCenter, 8);
    }
  }
}

function drawStrings() {
  let closestIndex = -1;
  let minDiff = Infinity;
  
  if (mouseIsPressed && mouseY > 0 && mouseY < height) {
    for (let i = 0; i < strings.length; i++) {
       let diff = abs(mouseY - strings[i].baseY);
       if (diff < minDiff) {
         minDiff = diff;
         closestIndex = i;
       }
    }
  }

  for (let s of strings) {
    let isTarget = (mouseIsPressed) && (s.index === closestIndex) && (minDiff < 120);
    s.update(isTarget);
    s.display();
  }
}

function updateBackground() {
  bgTop = lerpColor(bgTop, targetTop, bgLerpSpeed);
  bgBottom = lerpColor(bgBottom, targetBottom, bgLerpSpeed);
  if (frameCount % 300 === 0) pickNewBgTargets();

  let gradient = drawingContext.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, bgTop.toString());
  gradient.addColorStop(1, bgBottom.toString());
  drawingContext.fillStyle = gradient;
  drawingContext.fillRect(0, 0, width, height);
}

function pickNewBgTargets() {
  let r1 = random(245, 255); let g1 = random(245, 255); let b1 = random(250, 255); 
  let r2 = random(240, 250); let g2 = random(240, 250); let b2 = random(245, 255);
  targetTop = color(r1, g1, b1);
  targetBottom = color(r2, g2, b2);
}

class Particle {
  constructor() {
    this.lat = random(-HALF_PI, HALF_PI);
    this.lon = random(TWO_PI);
    this.r = baseRadius;
    this.x = this.r * cos(this.lat) * cos(this.lon);
    this.y = this.r * cos(this.lat) * sin(this.lon);
    this.z = this.r * sin(this.lat);
    this.nx = random(1000); this.ny = random(1000); this.nz = random(1000);
    this.baseSize = random(2, 4); 
    this.color = random(particlePalette);
  }
  calculatePosition(rotX, rotY, chaos, expansion) {
    let x1 = this.x * cos(rotY) - this.z * sin(rotY);
    let z1 = this.x * sin(rotY) + this.z * cos(rotY);
    let y1 = this.y;
    let y2 = y1 * cos(rotX) - z1 * sin(rotX);
    let z2 = y1 * sin(rotX) + z1 * cos(rotX);
    let nValX = (noise(this.nx + frameCount*0.003) - 0.5) * baseRadius * chaos;
    let nValY = (noise(this.ny + frameCount*0.003) - 0.5) * baseRadius * chaos;
    let nValZ = (noise(this.nz + frameCount*0.003) - 0.5) * baseRadius * chaos;
    return { x: (x1 + nValX) * expansion, y: (y2 + nValY) * expansion, z: (z2 + nValZ) * expansion, size: this.baseSize * expansion, color: this.color };
  }
}

class GuitarString {
  constructor(y, index) {
    this.baseY = y;
    this.currentY = y;
    this.vel = 0;
    this.index = index; 
    this.spring = 0.08;  
    this.damping = 0.94; 
    this.cooldown = 0;
    this.trail = []; 
  }

  update(isTarget) {
    if (this.cooldown > 0) this.cooldown--;
    
    if (isTarget) {
      let fretWidth = width / (numFrets + 1);
      let currentFret = floor(mouseX / fretWidth);
      
      if (currentFret >= 0 && currentFret <= numFrets) {
        let force = (mouseY - pmouseY) + (mouseX - pmouseX) * 0.1;
        let impulse = abs(force);

        let isNewTouch = (lastActiveFret[this.index] === -1);
        let isFretChanged = (currentFret !== lastActiveFret[this.index]);
        
        if (isNewTouch || isFretChanged || (impulse > 2.0 && this.cooldown === 0)) {
            
            let visualImpulse = impulse < 5 ? 5 : impulse;
            this.vel += visualImpulse * 0.1; 
            
            this.playNote(currentFret);
            
            lastActiveFret[this.index] = currentFret; 
            this.cooldown = 5; 
        } else {
            lastActiveFret[this.index] = currentFret;
        }
      }
    } else {
      lastActiveFret[this.index] = -1;
    }

    let displacement = this.currentY - this.baseY;
    let acceleration = -this.spring * displacement;
    this.vel += acceleration;
    this.vel *= this.damping;
    this.currentY += this.vel;
  }

  playNote(fret) {
    let openFreq = frequencies[this.index];
    let targetFreq = openFreq * pow(2, fret / 12.0);
    
    strumSynth.play(targetFreq, 0.3, 0, 2.0); 

    let currentNoteIndex = stringBaseNotes[this.index] + fret; 
    let octaveIncrement = floor(currentNoteIndex / 12);
    let currentOctave = stringBaseOctaves[this.index] + octaveIncrement;
    let displayNote = noteNames[currentNoteIndex % 12] + currentOctave;
    
    let fretWidth = width / (numFrets + 1);
    let noteX = (fret * fretWidth) + (fretWidth / 2);
    
    this.trail.push({
      note: displayNote,
      x: noteX,
      y: this.currentY - 20,
      alpha: 255,      
      life: 1.0        
    });
  }

  display() {
    stroke(60, 60, 70, 200); 
    strokeWeight(1.5);
    noFill();
    beginShape();
    vertex(0, this.baseY); 
    let vibrationX = width / 2; 
    bezierVertex(vibrationX - 100, this.currentY, vibrationX + 100, this.currentY, width, this.baseY);
    endShape();
    
    // GuitarString 내에서도 현재 운지를 회색으로 표시
    let visualData = currentChordVisuals.find(v => v.stringIndex === this.index);
    if (visualData) {
      let fretWidth = width / (numFrets + 1);
      let vx;
      if (visualData.fret === 0) vx = (0.5 * fretWidth); 
      else vx = (visualData.fret + 0.5) * fretWidth; 
      
      push();
      noStroke();
      if (visualData.fret === 0) {
        noFill();
        stroke(50, 50, 60); 
        strokeWeight(2);
        circle(vx, this.currentY, 12);
      } else {
        fill(50, 50, 60); 
        drawingContext.shadowBlur = 15;
        drawingContext.shadowColor = color(100, 100, 100);
        circle(vx, this.currentY, 14); 
      }
      drawingContext.shadowBlur = 0;
      pop();
    }

    for (let i = this.trail.length - 1; i >= 0; i--) {
      let t = this.trail[i];
      push();
      noStroke();
      fill(60, 60, 80, t.alpha);
      textSize(12);
      textAlign(CENTER, CENTER);
      drawingContext.shadowBlur = 10; 
      drawingContext.shadowColor = color(200, 180, 180, t.alpha); 
      text(t.note, t.x, t.y);
      drawingContext.shadowBlur = 0;
      pop();
      t.alpha -= 1.5; 
      t.y -= 0.5;        
      if (t.alpha <= 0) this.trail.splice(i, 1);
    }
  }
}