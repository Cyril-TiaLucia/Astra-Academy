/* Music domain. MIDI pitches use sounding pitch, not guitar staff notation. */
const MusicCore = (() => {
  'use strict';
  const strings = [64,59,55,50,45,40]; // 1 through 6
  const sharp = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ');
  const flat = 'C D♭ D E♭ E F G♭ G A♭ A B♭ B'.split(' ');
  const degrees = '1 ♭2 2 ♭3 3 4 ♯4 5 ♭6 6 ♭7 7'.split(' ');
  const solfa = 'Do Ra Re Me Mi Fa Fi Sol Le La Te Ti'.split(' ');
  const intervals = '同度 小二度 大二度 小三度 大三度 纯四度 三全音 纯五度 小六度 大六度 小七度 大七度 八度'.split(' ');
  const patterns = {
    all:['全部音', [0,1,2,3,4,5,6,7,8,9,10,11]],
    major:['大调音阶',[0,2,4,5,7,9,11]], natural:['自然小调',[0,2,3,5,7,8,10]],
    harmonic:['和声小调',[0,2,3,5,7,8,11]], dorian:['多利亚',[0,2,3,5,7,9,10]],
    mix:['混合利底亚',[0,2,4,5,7,9,10]], pent:['小调五声音阶',[0,3,5,7,10]],
    maj:['大三和弦',[0,4,7]], min:['小三和弦',[0,3,7]], dim:['减三和弦',[0,3,6]],
    power:['五和弦',[0,7]], maj7:['大七和弦',[0,4,7,11]], min7:['小七和弦',[0,3,7,10]],
    dom7:['属七和弦',[0,4,7,10]], add9:['加九和弦',[0,2,4,7]]
  };
  const defaults = {root:0, shape:'major', capo:0, label:'音名', spell:'升号', low:57, high:76, shift:-4};
  function integer(n,a,b,fallback) {
    return Number.isInteger(n) && n>=a && n<=b ? n : fallback;
  }
  function settings(input) {
    const p = input || {};
    return {
      root:integer(p.root,0,11,0), capo:integer(p.capo,0,12,0),
      shape:typeof p.shape==='string' && Object.hasOwn(patterns,p.shape) ? p.shape : defaults.shape,
      label:['音名','唱名','音级'].includes(p.label) ? p.label : defaults.label,
      spell:p.spell==='降号' ? '降号' : defaults.spell,
      low:integer(p.low,36,96,defaults.low), high:integer(p.high,36,96,defaults.high),
      shift:integer(p.shift,-12,12,defaults.shift)
    };
  }
  function restore(raw,chapters) {
    const answers = {};
    for (const c of chapters) {
      const value = raw?.answers?.[c.id];
      if (Number.isInteger(value) && value>=0 && value<c.quiz.choices.length) answers[c.id]=value;
    }
    return {version:1, prefs:settings(raw?.prefs), answers, last:integer(raw?.last,1,chapters.length,0)};
  }
  function names(p){ return p.spell==='降号' ? flat : sharp; }
  function name(n,p){ return names(p)[n%12]+(Math.floor(n/12)-1); }
  function frequency(n){ return 440*2**((n-69)/12); }
  function position(p,string,fret) {
    if (integer(string,1,6,0)===0 || integer(fret,p.capo,24,-1)<0) return null;
    const midi=strings[string-1]+fret, offset=(midi-p.root)%12;
    const label=p.label==='唱名'?solfa[offset]:p.label==='音级'?degrees[offset]:names(p)[midi%12];
    return {midi, offset, label, hz:frequency(midi), relative:fret-p.capo,
            member:patterns[p.shape][1].includes(offset)};
  }
  function transpose(p) {
    if(p.low>p.high) return null;
    return [p.low+p.shift,p.high+p.shift];
  }
  return {strings,patterns,degrees,intervals,restore,settings,names,name,frequency,position,transpose};
})();
if (typeof module!=='undefined' && module.exports) module.exports=MusicCore;

