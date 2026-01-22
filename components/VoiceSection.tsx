
import React, { useState, useRef } from 'react';
import { SermonData } from '../types';
import { synthesizeSpeech } from '../services/geminiService';

interface Props {
  data: SermonData;
  onChange: (updates: Partial<SermonData>) => void;
}

// Audio Helpers
function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const VoiceSection: React.FC<Props> = ({ data }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const handlePlay = async (textType: 'korean' | 'english' | 'original' | 'summary') => {
    if (isPlaying) {
      sourceRef.current?.stop();
      setIsPlaying(false);
      return;
    }

    let textToSpeak = "";
    if (textType === 'korean') textToSpeak = data.textKorean;
    else if (textType === 'english') textToSpeak = data.textEnglish;
    else if (textType === 'original') textToSpeak = data.textOriginal;
    else {
        // Create a summary for meditation
        textToSpeak = `오늘의 설교 주제는 ${data.title || '미정'}입니다. 본문은 ${data.mainPassage}입니다. `;
        if (data.outline.intro) textToSpeak += "서론에서는 다음과 같이 시작합니다. " + data.outline.intro;
    }

    // Strip HTML
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = textToSpeak;
    const cleanText = tempDiv.innerText || tempDiv.textContent || "";

    if (!cleanText.trim()) return alert("낭독할 내용이 없습니다.");

    setLoading(true);
    try {
      const audioData = await synthesizeSpeech(cleanText); // Note: synthesizeSpeech uses selectedVoice internally if we were to pass it
      if (audioData) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const ctx = audioContextRef.current;
        const decoded = decodeBase64(audioData);
        const buffer = await decodeAudioData(decoded, ctx, 24000, 1);
        
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.onended = () => setIsPlaying(false);
        
        sourceRef.current = source;
        source.start();
        setIsPlaying(true);
      }
    } catch (err) {
      console.error(err);
      alert("음성 생성 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="section-voice" className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden mt-6 scroll-mt-32">
      <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/30">
        <div className="flex items-center gap-2">
            <span className="text-primary-600 font-black text-lg">V.</span>
            <h2 className="text-base font-bold text-gray-800 tracking-tight">VOICE & MEDITATION</h2>
        </div>
        <div className="flex items-center gap-4">
            <select 
                value={selectedVoice} 
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="text-[10px] font-bold border border-gray-200 rounded-lg px-2 py-1 bg-white outline-none focus:ring-1 focus:ring-primary-500"
            >
                <option value="Kore">Kore (부드러운 남성)</option>
                <option value="Puck">Puck (밝은 여성)</option>
                <option value="Fenrir">Fenrir (깊은 울림)</option>
                <option value="Zephyr">Zephyr (차분한 나레이션)</option>
            </select>
            {isPlaying && (
                <div className="flex items-end gap-0.5 h-3">
                    {[1,2,3,4,5].map(i => (
                        <div key={i} className="w-0.5 bg-primary-500 animate-pulse" style={{ height: `${Math.random() * 100}%`, animationDelay: `${i * 0.1}s` }}></div>
                    ))}
                </div>
            )}
        </div>
      </div>

      <div className="p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <button 
                onClick={() => handlePlay('korean')}
                disabled={loading}
                className="flex flex-col items-center gap-4 p-6 rounded-2xl border-2 border-dashed border-gray-100 hover:border-primary-200 hover:bg-primary-50/30 transition-all group"
            >
                <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                    {loading ? "⌛" : isPlaying ? "⏹️" : "🇰🇷"}
                </div>
                <div className="text-center">
                    <div className="text-xs font-black text-gray-800">본문 낭독 (한글)</div>
                    <div className="text-[10px] text-gray-400 mt-1">개역개정 본문 듣기</div>
                </div>
            </button>

            <button 
                onClick={() => handlePlay('english')}
                disabled={loading}
                className="flex flex-col items-center gap-4 p-6 rounded-2xl border-2 border-dashed border-gray-100 hover:border-primary-200 hover:bg-primary-50/30 transition-all group"
            >
                <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-600 group-hover:scale-110 transition-transform">
                    {loading ? "⌛" : isPlaying ? "⏹️" : "🇺🇸"}
                </div>
                <div className="text-center">
                    <div className="text-xs font-black text-gray-800">Scripture (ESV)</div>
                    <div className="text-[10px] text-gray-400 mt-1">영어 성경 낭독</div>
                </div>
            </button>

            <button 
                onClick={() => handlePlay('original')}
                disabled={loading}
                className="flex flex-col items-center gap-4 p-6 rounded-2xl border-2 border-dashed border-gray-100 hover:border-primary-200 hover:bg-primary-50/30 transition-all group"
            >
                <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center text-amber-600 group-hover:scale-110 transition-transform">
                    {loading ? "⌛" : isPlaying ? "⏹️" : "📜"}
                </div>
                <div className="text-center">
                    <div className="text-xs font-black text-gray-800">Original Text</div>
                    <div className="text-[10px] text-gray-400 mt-1">히브리어/헬라어 낭독</div>
                </div>
            </button>

            <button 
                onClick={() => handlePlay('summary')}
                disabled={loading}
                className="flex flex-col items-center gap-4 p-6 rounded-2xl border-2 border-solid border-primary-100 bg-primary-50/50 hover:bg-primary-100/50 transition-all group shadow-sm"
            >
                <div className="w-12 h-12 rounded-full bg-primary-600 flex items-center justify-center text-white group-hover:scale-110 transition-transform shadow-md">
                    {loading ? "⌛" : isPlaying ? "⏹️" : "✨"}
                </div>
                <div className="text-center">
                    <div className="text-xs font-black text-primary-700">Meditation Guide</div>
                    <div className="text-[10px] text-primary-600/70 mt-1 font-bold">설교 핵심 요약 묵상</div>
                </div>
            </button>
        </div>

        <div className="mt-8 p-6 bg-gray-50 rounded-2xl border border-gray-100 flex flex-col items-center gap-4">
            <div className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Playback Monitor</div>
            <div className="w-full max-w-md h-1.5 bg-gray-200 rounded-full overflow-hidden relative">
                <div className={`h-full bg-primary-500 transition-all duration-300 ${isPlaying ? 'w-full opacity-100' : 'w-0 opacity-0'}`}></div>
            </div>
            <p className="text-[11px] text-gray-400 italic text-center leading-relaxed">
                작성하신 본문과 설교 개요를 AI 음성으로 들으며 문맥을 다듬어보세요.<br/>
                청중이 들었을 때의 호흡과 강조점을 미리 점검할 수 있습니다.
            </p>
        </div>
      </div>
    </div>
  );
};
