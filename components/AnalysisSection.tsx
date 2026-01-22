
import React, { useState } from 'react';
import { SermonData } from '../types';
import { InteractiveBibleViewer } from './InteractiveBibleViewer';
import { fetchBibleVersions, fetchPassageVerses } from '../services/geminiService';
import { GoogleGenAI, Type } from "@google/genai";

interface Props {
  data: SermonData;
  onChange: (updates: Partial<SermonData>) => void;
}

export const AnalysisSection: React.FC<Props> = ({ data, onChange }) => {
  const [loading, setLoading] = useState(false);
  const [recommending, setRecommending] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);

  const handleAutoFill = async () => {
    if (!data.mainPassage) return alert("먼저 본문 말씀을 입력해주세요.");
    setLoading(true);
    try {
        const versions = await fetchBibleVersions(data.mainPassage);
        const verses = await fetchPassageVerses(data.mainPassage);
        if (versions) {
            onChange({ 
                textKorean: versions.korean, 
                textEnglish: versions.english, 
                textOriginal: versions.original, 
                verses: verses || data.verses 
            });
        }
    } finally {
        setLoading(false);
    }
  };

  const handleRecommendReferences = async () => {
      if (!data.mainPassage) return alert("메인 본문을 먼저 입력해주세요.");
      setRecommending(true);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      try {
          const response = await ai.models.generateContent({
              model: "gemini-3-flash-preview",
              contents: `메인 본문 "${data.mainPassage}"와 설교 주제 "${data.title || '주제 미정'}"에 신학적으로 깊이 연관된 참고 성경 구절 4개를 추천해주세요. 
              각 구절에 대해 '왜 이 구절이 관련이 있는지'에 대한 짧은 이유(reason)를 포함하세요.`,
              config: {
                  responseMimeType: "application/json",
                  responseSchema: {
                      type: Type.ARRAY,
                      items: {
                          type: Type.OBJECT,
                          properties: {
                              passage: { type: Type.STRING },
                              reason: { type: Type.STRING }
                          },
                          required: ["passage", "reason"]
                      }
                  }
              }
          });
          const results = JSON.parse(response.text || "[]");
          setRecommendations(results);
      } catch (e) {
          console.error(e);
          alert("추천 구절을 가져오는 중 오류가 발생했습니다.");
      } finally {
          setRecommending(false);
      }
  };

  const addReferenceFromPassage = async (passage: string) => {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      try {
          const versions = await fetchBibleVersions(passage);
          if (versions) {
              const newRef = {
                  id: crypto.randomUUID(),
                  title: passage,
                  content: `<p><b>[한글]</b> ${versions.korean}</p><p><b>[English]</b> ${versions.english}</p><p><b>[Original]</b> ${versions.original}</p>`
              };
              onChange({ additionalTextVersions: [...(data.additionalTextVersions || []), newRef] });
              setRecommendations(prev => prev.filter(r => r.passage !== passage));
          } else {
              alert("구절 데이터를 찾을 수 없습니다.");
          }
      } catch (e) {
          console.error(e);
      }
  };

  const isHebrew = (text: string) => {
    return /[\u0590-\u05FF]/.test(text);
  };

  return (
    <div id="section-text" className="space-y-8 mt-6 scroll-mt-32 relative group">
      {/* 메인 본문 비교 섹션 */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden relative">
          <div className="absolute left-1 top-2 text-gray-300 opacity-0 group-hover:opacity-100 cursor-move transition-opacity">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M11 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm-2-8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>
          </div>
          <div className="px-6 py-4 border-b border-gray-200 bg-white flex justify-between items-center pl-8">
            <h2 className="text-xl font-serif font-bold text-gray-800 border-b-2 border-primary-600 pb-1 inline-block">III. 본문 (Passage Comparison)</h2>
            <div className="flex gap-2">
                <span className="text-[10px] text-gray-400 font-bold self-center mr-2 italic">단어에 커서를 올리면 사전 정보가 표시됩니다.</span>
                <button onClick={handleAutoFill} disabled={loading} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-bold shadow-sm flex items-center gap-2">
                    {loading ? <span className="animate-spin">⌛</span> : '📖'} {loading ? "본문 분석 중..." : "본문 버전별 자동 로드"}
                </button>
            </div>
          </div>
          <div className="p-6 bg-gray-50 space-y-6">
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="flex flex-col bg-white rounded-xl border shadow-sm overflow-hidden h-fit">
                        <div className="bg-blue-600 px-4 py-2.5 text-white font-bold text-xs flex justify-between items-center">
                            <span>한글 개역개정 (NKRV)</span>
                            <span className="opacity-70 text-[10px]">KOREAN</span>
                        </div>
                        <div className="min-h-[250px] bg-[#fdfbf7]/30">
                            <InteractiveBibleViewer 
                                html={data.textKorean || "<p class='text-gray-300 italic p-4'>본문을 로드하거나 입력하세요...</p>"} 
                                language="english" 
                                title="한글"
                            />
                        </div>
                    </div>
                    <div className="flex flex-col bg-white rounded-xl border shadow-sm overflow-hidden h-fit">
                        <div className="bg-slate-700 px-4 py-2.5 text-white font-bold text-xs flex justify-between items-center">
                            <span>영어 성경 (ESV)</span>
                            <span className="opacity-70 text-[10px]">ENGLISH</span>
                        </div>
                        <div className="min-h-[250px] bg-[#fdfbf7]/30">
                            <InteractiveBibleViewer 
                                html={data.textEnglish || "<p class='text-gray-300 italic p-4'>English text will appear here...</p>"} 
                                language="english" 
                                title="English"
                            />
                        </div>
                    </div>
                    <div className="flex flex-col bg-white rounded-xl border shadow-sm overflow-hidden h-fit">
                        <div className="bg-amber-700 px-4 py-2.5 text-white font-bold text-xs flex justify-between items-center">
                            <span>성경 원어 (Original)</span>
                            <span className="opacity-70 text-[10px]">{isHebrew(data.textOriginal) ? 'HEBREW' : 'GREEK'}</span>
                        </div>
                        <div className="min-h-[250px] bg-[#fdfbf7]/30">
                            <InteractiveBibleViewer 
                                html={data.textOriginal || "<p class='text-gray-300 italic p-4'>Biblical Hebrew/Greek text...</p>"} 
                                language={isHebrew(data.textOriginal) ? "hebrew" : "greek"} 
                                title="Original"
                            />
                        </div>
                    </div>
                </div>
          </div>
      </div>

      {/* 참고 본문/구절 섹션 */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <div className="flex items-center gap-2">
                  <span className="bg-primary-600 text-white text-[10px] font-black px-2 py-0.5 rounded shadow-sm">III-2</span>
                  <h3 className="text-lg font-bold text-gray-800">참고 본문/구절 (Reference Passages)</h3>
              </div>
              <button 
                  onClick={handleRecommendReferences} 
                  disabled={recommending}
                  className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100 hover:bg-indigo-100 transition-all text-[11px] font-black shadow-sm"
              >
                  {recommending ? "⌛ 추천 중..." : "✨ AI 연관 구절 추천"}
              </button>
          </div>

          <div className="p-6 space-y-6">
              {/* AI 추천 구절 영역 */}
              {recommendations.length > 0 && (
                  <div className="bg-indigo-50/50 rounded-2xl p-5 border border-indigo-100 animate-in fade-in slide-in-from-top duration-500">
                      <div className="flex justify-between items-center mb-4">
                          <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Recommended by AI</span>
                          <button onClick={() => setRecommendations([])} className="text-indigo-300 hover:text-indigo-600">✕</button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {recommendations.map((rec, idx) => (
                              <div key={idx} className="bg-white p-4 rounded-xl border border-indigo-100 shadow-sm flex flex-col justify-between">
                                  <div>
                                      <div className="text-sm font-black text-indigo-700 mb-1">{rec.passage}</div>
                                      <div className="text-[11px] text-gray-500 leading-relaxed mb-3">{rec.reason}</div>
                                  </div>
                                  <button 
                                      onClick={() => addReferenceFromPassage(rec.passage)}
                                      className="w-full py-1.5 bg-indigo-600 text-white text-[10px] font-black rounded-lg hover:bg-indigo-700 transition-colors"
                                  >
                                      추가하기
                                  </button>
                              </div>
                          ))}
                      </div>
                  </div>
              )}

              {/* 추가된 참고 구절 목록 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {(data.additionalTextVersions || []).map((ref) => (
                      <div key={ref.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col transition-all hover:shadow-md animate-in zoom-in duration-300">
                          <div className="bg-gray-100 px-5 py-3 flex justify-between items-center border-b border-gray-200">
                              <input 
                                  className="bg-transparent border-none focus:ring-0 p-0 font-bold text-xs text-gray-700 w-full outline-none"
                                  value={ref.title}
                                  onChange={(e) => {
                                      const newList = data.additionalTextVersions.map(r => r.id === ref.id ? { ...r, title: e.target.value } : r);
                                      onChange({ additionalTextVersions: newList });
                                  }}
                              />
                              <button 
                                  onClick={() => {
                                      const newList = data.additionalTextVersions.filter(r => r.id !== ref.id);
                                      onChange({ additionalTextVersions: newList });
                                  }}
                                  className="text-gray-400 hover:text-red-500 ml-2"
                              >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                          </div>
                          <div className="p-5 bg-[#fdfbf7] flex-grow min-h-[160px]">
                              <InteractiveBibleViewer html={ref.content} language="english" title="Reference" />
                          </div>
                      </div>
                  ))}
                  
                  {/* 수동 추가 버튼 */}
                  <button 
                      onClick={async () => {
                          const passage = prompt("추가할 구절 주소를 입력하세요 (예: 창세기 1:1)");
                          if (passage) {
                              await addReferenceFromPassage(passage);
                          }
                      }}
                      className="col-span-full py-8 border-2 border-dashed border-gray-200 rounded-2xl text-gray-400 hover:bg-gray-50 hover:text-primary-600 hover:border-primary-200 transition-all text-xs font-bold flex flex-col items-center gap-2"
                  >
                      <span className="text-2xl text-gray-300">+</span>
                      참고 구절 검색하여 추가
                  </button>
              </div>
          </div>
      </div>
    </div>
  );
};
