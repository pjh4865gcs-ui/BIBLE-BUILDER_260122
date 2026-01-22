
import React, { useState, useMemo } from 'react';
import { SermonData, BackgroundImage, TimelineEvent } from '../types';
import { analyzeBackground, generateLocationImages } from '../services/geminiService';

interface Props {
  data: SermonData;
  onChange: (updates: Partial<SermonData>) => void;
}

const BIBLE_CATEGORIES = {
  OT: [
    { label: '율법서', count: '5권', color: 'bg-emerald-600', books: ['창세기', '출애굽기', '레위기', '민수기', '신명기'] },
    { label: '역사서', count: '12권', color: 'bg-teal-600', books: ['여호수아', '사사기', '룻기', '사무엘상', '사무엘하', '열왕기상', '열왕기하', '역대상', '역대하', '에스라', '느헤미야', '에스더'] },
    { label: '시가서', count: '5권', color: 'bg-lime-500', books: ['욥기', '시편', '잠언', '전도서', '아가'] },
    { label: '대선지서', count: '5권', color: 'bg-red-600', books: ['이사야', '예레미야', '예레미야애가', '에스겔', '다니엘'] },
    { label: '소선지서', count: '12권', color: 'bg-orange-500', books: ['호세아', '요엘', '아모', '오바댜', '요나', '미가', '나훔', '하박국', '스바냐', '학개', '스가랴', '말라기'] },
  ],
  NT: [
    { label: '4복음서', count: '4권', color: 'bg-purple-500', books: ['마태복음', '마가복음', '누가복음', '요한복음'] },
    { label: '역사서', count: '1권', color: 'bg-white text-gray-800 border-gray-200', books: ['사도행전'] },
    { label: '바울서신', count: '13권', color: 'bg-lime-400 text-gray-900', books: ['로마서', '고린도전서', '고린도후서', '갈라디아서', '에베소서', '빌립보서', '골로새서', '데살로니가전서', '데살로니가후서', '디모데전서', '디모데후서', '디도서', '빌레몬서'] },
    { label: '일반서신', count: '8권', color: 'bg-orange-300 text-gray-900', books: ['히브리서', '야고보서', '베드로전서', '베드로후서', '요한1서', '요한2서', '요한3서', '유다서'] },
    { label: '예언서', count: '1권', color: 'bg-blue-600', books: ['요한계시록'] },
  ]
};

const BibleCategoryView = ({ mainPassage }: { mainPassage: string }) => {
  const currentBook = useMemo(() => {
    if (!mainPassage) return "";
    const match = mainPassage.match(/^([1-3]?[가-힣]+)/);
    return match ? match[1].trim() : "";
  }, [mainPassage]);

  const isHighlighted = (books: string[]) => {
    if (!currentBook) return false;
    return books.some(b => b === currentBook || b.includes(currentBook) || currentBook.includes(b));
  };

  return (
    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
      <div className="flex flex-col xl:flex-row gap-6">
        <div className="flex-1">
          <div className="text-[10px] font-black text-gray-400 mb-3 uppercase tracking-widest flex justify-between items-center">
             <span>OLD TESTAMENT (구약 39권)</span>
             {currentBook && BIBLE_CATEGORIES.OT.some(c => isHighlighted(c.books)) && <span className="text-emerald-600 font-bold flex items-center gap-1"><span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span> 구약 위치</span>}
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {BIBLE_CATEGORIES.OT.map((cat) => (
              <div key={cat.label} className={`flex flex-col items-center justify-center py-3 rounded-lg border transition-all duration-300 ${isHighlighted(cat.books) ? `${cat.color} text-white border-yellow-400 shadow-[0_0_15px_rgba(251,191,36,0.4)] scale-105 z-10` : 'bg-gray-50 text-gray-300 border-gray-100 opacity-40'}`}>
                <div className="text-[9px] font-bold">{cat.label}</div>
                <div className="text-[11px] font-black">{cat.count}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex-1">
          <div className="text-[10px] font-black text-gray-400 mb-3 uppercase tracking-widest flex justify-between items-center">
            <span>NEW TESTAMENT (신약 27권)</span>
            {currentBook && BIBLE_CATEGORIES.NT.some(c => isHighlighted(c.books)) && <span className="text-purple-600 font-bold flex items-center gap-1"><span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span> 신약 위치</span>}
          </div>
          <div className="relative h-24 flex flex-col items-center">
            <div className={`w-full h-1/3 transition-all duration-300 flex items-center justify-center text-[9px] font-bold rounded-t-lg ${isHighlighted(BIBLE_CATEGORIES.NT[4].books) ? 'bg-blue-600 text-white shadow-lg z-10 scale-105' : 'bg-gray-100 text-gray-300'}`} style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }}>
               <span className="mt-2">{BIBLE_CATEGORIES.NT[4].label}</span>
            </div>
            <div className="w-full h-1/3 flex gap-1 mt-1">
                <div className={`flex-1 flex items-center justify-center text-[8px] font-bold transition-all duration-300 rounded ${isHighlighted(BIBLE_CATEGORIES.NT[2].books) ? 'bg-lime-400 text-gray-900 shadow-md z-10 scale-105' : 'bg-gray-100 text-gray-300'}`}>{BIBLE_CATEGORIES.NT[2].label}</div>
                <div className={`flex-1 flex items-center justify-center text-[8px] font-bold transition-all duration-300 border rounded ${isHighlighted(BIBLE_CATEGORIES.NT[1].books) ? 'bg-white text-gray-900 border-gray-300 shadow-md z-10 scale-105' : 'bg-gray-50 text-gray-300 border-gray-100'}`}>{BIBLE_CATEGORIES.NT[1].label}</div>
                <div className={`flex-1 flex items-center justify-center text-[8px] font-bold transition-all duration-300 rounded ${isHighlighted(BIBLE_CATEGORIES.NT[3].books) ? 'bg-orange-300 text-gray-900 shadow-md z-10 scale-105' : 'bg-gray-100 text-gray-300'}`}>{BIBLE_CATEGORIES.NT[3].label}</div>
            </div>
            <div className={`w-full h-1/3 mt-1 rounded-lg flex items-center justify-center text-[9px] font-black transition-all duration-300 ${isHighlighted(BIBLE_CATEGORIES.NT[0].books) ? 'bg-purple-500 text-white shadow-lg z-10 scale-105' : 'bg-gray-100 text-gray-300'}`}>
              {BIBLE_CATEGORIES.NT[0].label}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BackgroundSection: React.FC<Props> = ({ data, onChange }) => {
  const [loading, setLoading] = useState(false);
  const [selectedMap, setSelectedMap] = useState<BackgroundImage | null>(null);

  const handleAutoFill = async () => {
    if (!data.mainPassage) return alert("본문 말씀을 입력해주세요.");
    setLoading(true);
    const result = await analyzeBackground(data.mainPassage);
    if (result) {
      onChange(result);
      if (result.placeContext) {
        const images = await generateLocationImages(result.placeContext);
        onChange({ backgroundImages: images });
      }
    }
    setLoading(false);
  };

  const openSearch = (type: 'openbible' | 'biblemap' | 'bsk' | 'gmap' | 'history') => {
    const query = (type === 'history') ? data.historicalEvent : data.placeContext;
    if (!query) return alert("내용을 먼저 입력하거나 생성해주세요.");
    
    let url = "";
    switch(type) {
      case 'openbible': url = `https://www.google.com/search?q=site:openbible.info/geo+${encodeURIComponent(query)}`; break;
      case 'biblemap': url = `https://www.google.com/search?q=site:biblemap.or.kr+${encodeURIComponent(query)}`; break;
      case 'bsk': url = `https://www.google.com/search?q=site:bskorea.or.kr+성경지도+${encodeURIComponent(query)}`; break;
      case 'gmap': url = `https://www.google.com/maps/search/${encodeURIComponent(query)}`; break;
      case 'history': url = `https://www.google.com/search?q=${encodeURIComponent(query + ' biblical history context')}`; break;
    }
    window.open(url, '_blank');
  };

  const defaultTimeline: TimelineEvent[] = [
    { year: '서기 26-27년', event: '공생애 시작' },
    { year: '서기 28년경', event: '사역 중기' },
    { year: '서기 30년경', event: '십자가와 부활' },
    { year: '서기 85-95년경', event: '서신서 기록' }
  ];

  const currentTimeline = data.timelineEvents && data.timelineEvents.length > 0 ? data.timelineEvents : defaultTimeline;

  return (
    <div id="section-background" className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 scroll-mt-32 relative group">
      <div className="absolute left-1 top-2 text-gray-300 opacity-0 group-hover:opacity-100 cursor-move transition-opacity">
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M11 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm-2-8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>
      </div>

      <div className="flex justify-between items-center mb-6 pl-4">
        <h2 className="text-xl font-serif font-bold text-gray-800 border-b-2 border-primary-600 pb-1">II. 배경 (Context)</h2>
        <button onClick={handleAutoFill} disabled={loading} className="px-4 py-1.5 bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 transition-all text-xs font-bold shadow-sm border border-primary-100 flex items-center gap-2">
          {loading ? <span className="animate-spin">⌛</span> : '✨'} {loading ? "배경 분석 중..." : "AI 배경/지도 분석"}
        </button>
      </div>

      <div className="space-y-12">
        <div className="space-y-4">
            <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                <span className="w-1 h-4 bg-primary-600 rounded-full"></span>
                1) 성경 분류 시각화
            </h3>
            <BibleCategoryView mainPassage={data.mainPassage} />
        </div>

        {/* II. 배경 - 시간/타임라인 섹션 */}
        <div id="bg-time" className="space-y-4 scroll-mt-40">
            <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                <span className="w-1 h-4 bg-primary-600 rounded-full"></span>
                2) 시간/타임라인 (Time / Timeline)
            </h3>
            <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
                <div className="flex justify-between items-center relative py-6 mb-8 max-w-4xl mx-auto">
                    <div className="absolute top-1/2 left-4 right-4 h-[2px] bg-gray-100 -translate-y-1/2"></div>
                    {currentTimeline.map((ev, i) => {
                        const isActive = i === 2 || (currentTimeline.length > 2 && i === Math.floor(currentTimeline.length / 2));
                        return (
                            <div key={i} className="relative z-10 flex flex-col items-center flex-1">
                                <div className={`px-4 py-1.5 rounded-full text-[11px] font-black mb-4 transition-all duration-500 shadow-sm border ${isActive ? 'bg-primary-600 text-white border-primary-500 scale-110 shadow-primary-200' : 'bg-white border-gray-100 text-gray-500'}`}>
                                    {ev.year}
                                </div>
                                <div className={`w-4 h-4 rounded-full border-2 transition-all duration-500 ${isActive ? 'bg-white border-primary-400 ring-4 ring-primary-50 scale-125' : 'bg-gray-200 border-white'}`}></div>
                                <div className={`absolute top-20 w-32 text-center text-[10px] font-bold leading-relaxed transition-opacity duration-500 ${isActive ? 'text-gray-800' : 'text-gray-400'}`}>
                                    {ev.event}
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div className="mt-20 bg-gray-50/50 border border-gray-100 rounded-xl p-4 flex items-center gap-4 transition-all hover:bg-white hover:shadow-md">
                    <div className="bg-white p-2 rounded-lg shadow-sm"><span className="text-gray-400 text-lg">🕒</span></div>
                    <div className="flex-grow">
                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">상세 시대적 배경</label>
                        <input type="text" value={data.timeContext} onChange={(e) => onChange({ timeContext: e.target.value })} className="w-full text-sm font-bold text-gray-700 bg-transparent border-none focus:ring-0 p-0 placeholder-gray-300" placeholder="서기 1세기 초반, 예수 그리스도의 공생애 초기..." />
                    </div>
                </div>
            </div>
        </div>

        {/* II. 배경 - 장소/지도 섹션 */}
        <div id="bg-place" className="grid grid-cols-1 md:grid-cols-2 gap-10 scroll-mt-40">
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                        <span className="w-1 h-4 bg-primary-600 rounded-full"></span>
                        3) 장소/지도 (Place / Geography)
                    </h3>
                    <div className="flex gap-1">
                         <button onClick={() => openSearch('openbible')} className="px-2 py-1 bg-white text-gray-500 rounded border hover:bg-blue-50 hover:text-blue-600 transition-all text-[9px] font-bold" title="OpenBible Geo 검색">OpenBible</button>
                         <button onClick={() => openSearch('biblemap')} className="px-2 py-1 bg-white text-gray-500 rounded border hover:bg-amber-50 hover:text-amber-600 transition-all text-[9px] font-bold" title="BibleMap.or.kr 검색">BibleMap</button>
                         <button onClick={() => openSearch('bsk')} className="px-2 py-1 bg-white text-gray-500 rounded border hover:bg-emerald-50 hover:text-emerald-600 transition-all text-[9px] font-bold" title="대한성서공회 지도 검색">BSK</button>
                    </div>
                </div>
                <div className="flex gap-1.5">
                    <div className="relative flex-grow">
                        <span className="absolute left-3 top-2.5 text-xs">🗺️</span>
                        <input type="text" value={data.placeContext} onChange={(e) => onChange({ placeContext: e.target.value })} className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-bold shadow-sm focus:ring-2 focus:ring-primary-500 transition-all" placeholder="팔레스타인 유대 지역의 예루살렘" />
                    </div>
                    <button onClick={() => openSearch('gmap')} className="px-3 py-2 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100 hover:bg-emerald-100 transition-all text-[10px] font-black">📍 G-Map</button>
                </div>

                <div className="bg-gray-50/50 border border-gray-100 rounded-xl p-4 space-y-4">
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">COMPARATIVE MAPS (과거/성경/현재)</span>
                        <span className="text-[9px] text-gray-400 italic">클릭하면 크게 보기</span>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2">
                        {/* 고대/과거 지도 */}
                        <div 
                          onClick={() => {
                            const img = data.backgroundImages.find(i => i.type === 'ANCIENT_MAP');
                            if (img) setSelectedMap(img);
                          }}
                          className={`relative group rounded-lg overflow-hidden border border-gray-200 shadow-sm bg-white aspect-[4/5] ${data.backgroundImages.some(i => i.type === 'ANCIENT_MAP') ? 'cursor-zoom-in' : ''}`}
                        >
                            {data.backgroundImages.find(img => img.type === 'ANCIENT_MAP') ? (
                                <>
                                  <img src={data.backgroundImages.find(img => img.type === 'ANCIENT_MAP')?.url} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />
                                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <span className="text-white text-lg">🔍</span>
                                  </div>
                                </>
                            ) : <div className="w-full h-full flex items-center justify-center text-[8px] text-gray-300 italic text-center p-2">과거 지형</div>}
                            <div className="absolute top-1 left-1 px-1 py-0.5 bg-black/60 text-white text-[7px] font-bold rounded">과거</div>
                        </div>
                        
                        {/* 성경적 지도 */}
                        <div 
                          onClick={() => {
                            const img = data.backgroundImages.find(i => (i as any).type === 'BIBLICAL_MAP');
                            if (img) setSelectedMap(img);
                          }}
                          className={`relative group rounded-lg overflow-hidden border border-gray-200 shadow-sm bg-white aspect-[4/5] ${data.backgroundImages.some(i => (i as any).type === 'BIBLICAL_MAP') ? 'cursor-zoom-in' : ''}`}
                        >
                             {data.backgroundImages.find(img => (img as any).type === 'BIBLICAL_MAP') ? (
                                <>
                                  <img src={data.backgroundImages.find(img => (img as any).type === 'BIBLICAL_MAP')?.url} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />
                                  <div className="absolute inset-0 bg-primary-600/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <span className="text-white text-lg">🔍</span>
                                  </div>
                                </>
                            ) : <div className="w-full h-full flex items-center justify-center text-[8px] text-gray-300 italic text-center p-2">성경 지도</div>}
                            <div className="absolute top-1 left-1 px-1 py-0.5 bg-primary-600/80 text-white text-[7px] font-bold rounded">성경</div>
                        </div>

                        {/* 현재/현대 지도 */}
                        <div 
                          onClick={() => {
                            const img = data.backgroundImages.find(i => i.type === 'MODERN_MAP');
                            if (img) setSelectedMap(img);
                          }}
                          className={`relative group rounded-lg overflow-hidden border border-gray-200 shadow-sm bg-white aspect-[4/5] ${data.backgroundImages.some(i => i.type === 'MODERN_MAP') ? 'cursor-zoom-in' : ''}`}
                        >
                            {data.backgroundImages.find(img => img.type === 'MODERN_MAP') ? (
                                <>
                                  <img src={data.backgroundImages.find(img => img.type === 'MODERN_MAP')?.url} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />
                                  <div className="absolute inset-0 bg-emerald-600/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <span className="text-white text-lg">🔍</span>
                                  </div>
                                </>
                            ) : <div className="w-full h-full flex items-center justify-center text-[8px] text-gray-300 italic text-center p-2">현재 지형</div>}
                            <div className="absolute top-1 left-1 px-1 py-0.5 bg-emerald-600/80 text-white text-[7px] font-bold rounded">현재</div>
                        </div>
                    </div>

                    <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-3">
                        <div className="flex items-center gap-1.5 mb-1.5">
                            <span className="text-xs">📜</span>
                            <span className="text-[10px] font-black text-amber-800 uppercase">Spiritual Significance</span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-amber-900 font-medium">
                            {(data as any).placeSpiritualMeaning || "해당 장소가 성경 전체 흐름에서 가지는 구속사적 의미를 요약합니다."}
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                <div className="space-y-4">
                    <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                        <span className="w-1 h-4 bg-primary-600 rounded-full"></span>
                        4) 역사적 상황 (Historical Context)
                    </h3>
                    <div className="flex gap-2">
                        <input type="text" value={data.historicalEvent} onChange={(e) => onChange({ historicalEvent: e.target.value })} className="flex-grow px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-bold shadow-sm focus:ring-2 focus:ring-primary-500 transition-all" placeholder="역사적 배경..." />
                        <button onClick={() => openSearch('history')} className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg border border-blue-100 hover:bg-blue-100 transition-all text-xs font-black">🔍 검색</button>
                    </div>
                </div>
                
                <div className="space-y-3 flex flex-col h-full">
                    <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                        <span className="w-1 h-4 bg-primary-600 rounded-full"></span>
                        5) 특징 (Custom Notes)
                    </h3>
                    <div className="relative flex-grow flex flex-col">
                        <textarea 
                            value={data.features} 
                            onChange={(e) => onChange({ features: e.target.value })} 
                            className="w-full min-h-[180px] flex-grow px-4 py-3 bg-gray-50 border border-gray-200 rounded-t-xl text-xs leading-relaxed focus:bg-white focus:ring-2 focus:ring-primary-500 transition-all resize-y overflow-auto"
                            placeholder="본문의 문학적 특징이나 개인적인 관찰 메모..."
                        />
                        <div className="h-4 bg-gray-100 border-x border-b border-gray-200 rounded-b-xl flex items-center justify-center cursor-ns-resize hover:bg-gray-200 transition-colors pointer-events-none">
                             <div className="w-12 h-1 bg-gray-300 rounded-full"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* 지도 확대 모달 */}
      {selectedMap && (
        <div 
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-in fade-in duration-300"
          onClick={() => setSelectedMap(null)}
        >
          <div className="relative max-w-5xl w-full flex flex-col items-center" onClick={e => e.stopPropagation()}>
            <div className="absolute -top-12 right-0 flex gap-4 items-center">
              <span className="px-3 py-1 bg-white/10 text-white rounded text-sm font-bold border border-white/20">
                {selectedMap.label}
              </span>
              <button 
                onClick={() => setSelectedMap(null)}
                className="w-8 h-8 flex items-center justify-center bg-white text-black rounded-full hover:bg-gray-200 transition-colors"
              >
                ✕
              </button>
            </div>
            <img 
              src={selectedMap.url} 
              className="max-h-[80vh] w-auto rounded-lg shadow-2xl border-4 border-white/10 object-contain"
              alt={selectedMap.label}
            />
            <div className="mt-6 text-gray-200 text-sm italic flex flex-col items-center gap-1">
              <span>본 이미지는 AI에 의해 생성된 성경 지리 참고용 이미지입니다.</span>
              <div className="flex gap-4 text-[10px] opacity-60">
                <span>참조: OpenBible.info/geo</span>
                <span>참조: BibleMapper.com</span>
                <span>참조: BibleMap.or.kr</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
