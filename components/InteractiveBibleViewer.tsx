
import React, { useState, useRef, useEffect } from 'react';
import { lookupBiblicalWord, synthesizeSpeech } from '../services/geminiService';

interface WordInfo {
    word: string;
    lemma: string;
    pronunciation: string;
    grammar: string;
    definition: string;
    theologicalMeaning: string;
    strongsNumber?: string;
}

interface Props {
  html: string;
  language: 'hebrew' | 'greek' | 'english';
  title: string;
}

// Helper to decode Base64 for audio playback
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

export const InteractiveBibleViewer: React.FC<Props> = ({ html, language, title }) => {
  const [hoveredWord, setHoveredWord] = useState<string | null>(null);
  const [wordData, setWordData] = useState<Record<string, WordInfo>>({});
  const [loading, setLoading] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [popoverPos, setPopoverPos] = useState({ x: 0, y: 0 });
  
  const timerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const handleSpeak = async (text: string) => {
    if (isSpeaking) return;
    setIsSpeaking(true);
    
    try {
        const audioData = await synthesizeSpeech(text);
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
            source.onended = () => setIsSpeaking(false);
            source.start();
        } else {
            setIsSpeaking(false);
        }
    } catch (err) {
        console.error("TTS failed", err);
        setIsSpeaking(false);
    }
  };

  const renderInteractiveContent = () => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    
    const processNodes = (nodes: NodeList) => {
        return Array.from(nodes).map((node, idx) => {
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.textContent || '';
                const words = text.split(/(\s+|[,.;:!?()[\]{}])/);
                return words.map((word, wIdx) => {
                    if (word.trim() && word.match(/[\w\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF]/)) {
                        return (
                            <span 
                                key={`${idx}-${wIdx}`}
                                className="cursor-help hover:bg-yellow-200 hover:text-black rounded px-0.5 transition-colors border-b border-dotted border-gray-300"
                                onMouseEnter={(e) => handleMouseEnter(word, e)}
                                onMouseLeave={handleMouseLeave}
                            >
                                {word}
                            </span>
                        );
                    }
                    return word;
                });
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const el = node as HTMLElement;
                const children = processNodes(el.childNodes);
                return React.createElement(el.tagName.toLowerCase(), {
                    key: idx,
                    style: el.style.cssText ? { ...parseCSSToReact(el.style.cssText) } : undefined,
                    className: el.className
                }, children);
            }
            return null;
        });
    };

    return processNodes(tempDiv.childNodes);
  };

  const parseCSSToReact = (cssText: string) => {
    return cssText.split(';').reduce((acc, style) => {
        const [key, value] = style.split(':');
        if (key && value) {
            const camelKey = key.trim().replace(/-([a-z])/g, g => g[1].toUpperCase());
            acc[camelKey] = value.trim();
        }
        return acc;
    }, {} as any);
  };

  const handleMouseEnter = (word: string, e: React.MouseEvent) => {
    const cleanWord = word.replace(/[.,!?;:]/g, '').trim();
    if (!cleanWord) return;

    setPopoverPos({ x: e.clientX, y: e.clientY });

    if (timerRef.current) window.clearTimeout(timerRef.current);

    timerRef.current = window.setTimeout(async () => {
        setHoveredWord(cleanWord);
        if (!wordData[cleanWord]) {
            setLoading(cleanWord);
            const data = await lookupBiblicalWord(cleanWord, language, html.substring(0, 200));
            if (data) {
                setWordData(prev => ({ ...prev, [cleanWord]: data }));
            }
            setLoading(null);
        }
    }, 400);
  };

  const handleMouseLeave = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setHoveredWord(null);
  };

  return (
    <div className="relative h-full flex flex-col">
      <div 
        className={`p-5 overflow-y-auto flex-grow select-text leading-relaxed ${language === 'hebrew' ? 'rtl font-serif text-right text-xl' : 'font-serif text-lg'}`}
        style={{ direction: language === 'hebrew' ? 'rtl' : 'ltr' }}
      >
        {renderInteractiveContent()}
      </div>

      {hoveredWord && (
          <div 
            className="fixed z-[100] w-80 bg-white rounded-lg shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in zoom-in duration-200"
            style={{ 
                left: Math.min(window.innerWidth - 330, popoverPos.x + 10), 
                top: Math.min(window.innerHeight - 450, popoverPos.y + 10) 
            }}
          >
            <div className="bg-[#1e293b] text-white px-3 py-2 text-[10px] font-bold uppercase tracking-widest flex justify-between items-center">
                <span className="flex items-center gap-1.5">
                    <svg className="w-3 h-3 text-blue-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/></svg>
                    {title} Lexicon
                </span>
                {wordData[hoveredWord]?.strongsNumber && (
                    <span className="bg-[#0369a1] px-1.5 py-0.5 rounded text-[9px] font-black">STRONGS: {wordData[hoveredWord].strongsNumber}</span>
                )}
            </div>
            
            <div className="p-4">
                {loading === hoveredWord ? (
                    <div className="flex flex-col items-center py-6 gap-3">
                        <div className="animate-spin rounded-full h-6 w-6 border-2 border-[#0284c7] border-t-transparent"></div>
                        <span className="text-xs text-gray-400 font-medium">데이터 분석 중...</span>
                    </div>
                ) : wordData[hoveredWord] ? (
                    <div className="space-y-4">
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-2xl font-black text-gray-900 leading-tight">{wordData[hoveredWord].word}</span>
                                    <span className="text-sm text-gray-400 italic font-serif">[{wordData[hoveredWord].pronunciation}]</span>
                                </div>
                                <div className="text-xs font-bold text-[#0284c7] mt-1 flex items-center gap-1">
                                    원형: <span className="font-serif">{wordData[hoveredWord].lemma}</span>
                                </div>
                            </div>
                            <button 
                                onClick={() => handleSpeak(wordData[hoveredWord].word)}
                                disabled={isSpeaking}
                                className={`p-2 rounded-full transition-all ${isSpeaking ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                            >
                                <svg className={`w-5 h-5 ${isSpeaking ? 'animate-pulse' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15.586A2 2 0 0010 14V10a2 2 0 00-3.414-1.414l-2 2a2 2 0 00-.586 1.414v2a2 2 0 00.586 1.414z" /></svg>
                            </button>
                        </div>
                        
                        <div className="bg-[#f0f9ff] p-2.5 rounded-lg text-[11px] text-[#0369a1] border border-[#bae6fd] flex items-center gap-2">
                           <span className="font-black bg-[#0369a1] text-white px-1 rounded-[2px] text-[9px]">MORPH</span>
                           <span className="font-bold">형태론:</span> {wordData[hoveredWord].grammar}
                        </div>

                        <div>
                            <div className="text-[10px] font-black text-gray-400 uppercase mb-1.5 flex items-center gap-1">
                                <span className="w-3 h-[1px] bg-gray-200"></span> 뜻 (DEFINITION)
                            </div>
                            <div className="text-sm text-gray-800 font-bold leading-relaxed">{wordData[hoveredWord].definition}</div>
                        </div>

                        <div className="border-t border-gray-100 pt-3">
                            <div className="text-[10px] font-black text-[#d97706] uppercase mb-1.5 flex items-center gap-1">
                                <span className="w-3 h-[1px] bg-[#fef3c7]"></span> 성경 사전 (BIBLICAL MEANING)
                            </div>
                            <div className="text-xs text-gray-600 leading-relaxed italic">
                                {wordData[hoveredWord].theologicalMeaning}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-xs text-red-400 py-4 text-center">정보를 불러올 수 없습니다.</div>
                )}
            </div>
            <div className="bg-gray-50 px-3 py-2 border-t border-gray-100 text-[9px] text-gray-400 text-right font-medium italic">
                Powered by Kerygma AI Lexicon
            </div>
          </div>
      )}
    </div>
  );
};
