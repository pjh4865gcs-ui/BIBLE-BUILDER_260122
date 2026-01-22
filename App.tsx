
import React, { useState, useEffect } from 'react';
import { SermonData, INITIAL_SERMON_DATA, CustomSectionData } from './types';
import { BackgroundSection } from './components/BackgroundSection';
import { AnalysisSection } from './components/AnalysisSection';
import { VerseAnalysisSection } from './components/VerseAnalysisSection';
import { VoiceSection } from './components/VoiceSection';
import { ManuscriptSection } from './components/ManuscriptSection';
import { CustomSection } from './components/CustomSection';
import { GlobalToolbar } from './components/GlobalToolbar';
import { SermonNavigation } from './components/SermonNavigation';
import { fetchBibleVersions, fetchPassageVerses, analyzeBackground, generateLocationImages } from './services/geminiService';

const STORAGE_KEY = 'kerygma_sermon_workspace_v2';

const App: React.FC = () => {
  const [sermon, setSermon] = useState<SermonData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { 
            ...INITIAL_SERMON_DATA, 
            ...parsed, 
            outline: { ...INITIAL_SERMON_DATA.outline, ...parsed.outline },
            contextualLogicMap: { ...INITIAL_SERMON_DATA.contextualLogicMap, ...parsed.contextualLogicMap },
            customSections: parsed.customSections || [],
            additionalTextVersions: parsed.additionalTextVersions || [],
            backgroundImages: parsed.backgroundImages || [],
            verses: parsed.verses || []
        };
      }
    } catch (e) {
      console.error("저장된 데이터를 불러오는 중 오류가 발생했습니다.", e);
    }
    return INITIAL_SERMON_DATA;
  });

  const [activeTab, setActiveTab] = useState<'prep' | 'manuscript'>('prep');
  const [isFetchingText, setIsFetchingText] = useState(false);

  useEffect(() => {
    const saveData = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sermon));
      } catch (e) {
        console.error("데이터 저장 중 오류 발생:", e);
      }
    }, 500); 
    return () => clearTimeout(saveData);
  }, [sermon]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sermon));
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [sermon]);

  const updateSermon = (updates: Partial<SermonData>) => {
    setSermon(prev => ({ ...prev, ...updates }));
  };

  const handleExport = () => {
    const element = document.createElement("a");
    const file = new Blob([JSON.stringify(sermon, null, 2)], {type: 'application/json'});
    element.href = URL.createObjectURL(file);
    element.download = `${sermon.title || '설교원고'}_${sermon.date}.json`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleReset = () => {
    if (confirm("정말로 모든 데이터를 초기화하시겠습니까?\n작성 중인 내용이 모두 영구적으로 삭제됩니다.")) {
      localStorage.removeItem(STORAGE_KEY);
      setSermon(INITIAL_SERMON_DATA);
      window.location.reload();
    }
  };

  const handlePassageKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
          const passage = sermon.mainPassage.trim();
          if (!passage) return;
          if (isFetchingText) return;
          
          setIsFetchingText(true);
          try {
              const versions = await fetchBibleVersions(passage);
              const verses = await fetchPassageVerses(passage);
              const background = await analyzeBackground(passage);

              const updates: Partial<SermonData> = {};
              if (versions) {
                  updates.textKorean = versions.korean;
                  updates.textEnglish = versions.english;
                  updates.textOriginal = versions.original;
              }
              if (verses) {
                  updates.verses = verses;
              }
              if (background) {
                  Object.assign(updates, background);
                  if (background.author) {
                    updates.speaker = background.author;
                  }
                  if (background.placeContext) {
                    const images = await generateLocationImages(background.placeContext);
                    updates.backgroundImages = images;
                  }
              }

              if (Object.keys(updates).length > 0) {
                  updateSermon(updates);
                  setTimeout(() => {
                    document.getElementById('section-background')?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
              } else {
                  alert("본문 데이터를 찾을 수 없습니다.");
              }
          } catch (err) {
              console.error(err);
              alert("데이터를 가져오는 중 오류가 발생했습니다.");
          } finally {
              setIsFetchingText(false);
          }
      }
  };

  const addCustomSection = () => {
      const newSection: CustomSectionData = {
          id: crypto.randomUUID(),
          title: `추가 노트 ${sermon.customSections.length + 1}`,
          content: ''
      };
      updateSermon({ customSections: [...sermon.customSections, newSection] });
      setTimeout(() => {
          document.getElementById(`custom-section-${newSection.id}`)?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
  };

  const updateCustomSection = (id: string, updates: Partial<CustomSectionData>) => {
      const newSections = sermon.customSections.map(s => s.id === id ? { ...s, ...updates } : s);
      updateSermon({ customSections: newSections });
  };

  const removeCustomSection = (id: string) => {
      if(confirm("이 섹션을 삭제하시겠습니까?")) {
        updateSermon({ customSections: sermon.customSections.filter(s => s.id !== id) });
      }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 pb-20">
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="bg-primary-700 text-white p-2 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
              </div>
              <span className="font-serif font-bold text-xl text-gray-800 tracking-tight">Kerygma Builder</span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={handleReset} className="text-gray-400 hover:text-red-600 text-sm font-medium px-3 py-1.5 rounded hover:bg-red-50 transition-colors">
                🗑️ 초기화
              </button>
              <div className="h-4 w-px bg-gray-300"></div>
              <button onClick={handleExport} className="text-gray-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                💾 내보내기 (JSON)
              </button>
            </div>
          </div>
        </div>
      </nav>

      <GlobalToolbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-8">
        <SermonNavigation data={sermon} activeTab={activeTab} />
        <main className="flex-grow min-w-0">
            <div id="section-meta" className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8 scroll-mt-32">
                <h2 className="text-xl font-serif font-bold text-gray-800 border-b-2 border-primary-600 pb-2 mb-4 inline-block">I. 설교 개요</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="col-span-1 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">설교 제목</label>
                        <input 
                            type="text" 
                            value={sermon.title} 
                            onChange={(e) => updateSermon({ title: e.target.value })}
                            className="w-full text-2xl font-serif font-bold border-b-2 border-gray-200 focus:border-primary-600 outline-none py-2 px-1 placeholder-gray-300"
                            placeholder="제목을 입력하세요"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">본문 말씀 (Bible Passage)</label>
                        <div className="flex gap-2 relative">
                            <input 
                                type="text" 
                                value={sermon.mainPassage} 
                                onChange={(e) => updateSermon({ mainPassage: e.target.value })}
                                onKeyDown={handlePassageKeyDown}
                                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent pr-10"
                                placeholder="예: 요한복음 3:16-18 (Enter로 자동입력)"
                            />
                            {isFetchingText && <div className="absolute right-3 top-2.5"><span className="animate-spin block text-lg">⏳</span></div>}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">저자</label>
                            <input type="text" value={sermon.speaker} onChange={(e) => updateSermon({ speaker: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2" placeholder="자동 입력됨" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">날짜</label>
                            <input type="date" value={sermon.date} onChange={(e) => updateSermon({ date: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2" />
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex border-b border-gray-200 mb-8 sticky top-[8.5rem] bg-gray-50 z-30 pt-2">
                <button
                    className={`px-6 py-3 font-medium text-sm focus:outline-none transition-colors ${activeTab === 'prep' ? 'border-b-2 border-primary-600 text-primary-700' : 'text-gray-500 hover:text-gray-700'}`}
                    onClick={() => setActiveTab('prep')}
                >
                    🛠️ 연구 및 분석 (Preparation)
                </button>
                <button
                    className={`px-6 py-3 font-medium text-sm focus:outline-none transition-colors ${activeTab === 'manuscript' ? 'border-b-2 border-primary-600 text-primary-700' : 'text-gray-500 hover:text-gray-700'}`}
                    onClick={() => setActiveTab('manuscript')}
                >
                    ✍️ 원고 작성 (Manuscript)
                </button>
            </div>

            {activeTab === 'prep' ? (
                <div className="space-y-8 animate-fade-in pb-20">
                    <BackgroundSection data={sermon} onChange={updateSermon} />
                    <AnalysisSection data={sermon} onChange={updateSermon} />
                    <VerseAnalysisSection data={sermon} onChange={updateSermon} />
                    <VoiceSection data={sermon} onChange={updateSermon} />
                    
                    {sermon.customSections.map((section, index) => (
                        <CustomSection 
                            key={section.id} 
                            index={index}
                            section={section} 
                            onChange={(updates) => updateCustomSection(section.id, updates)} 
                            onRemove={() => removeCustomSection(section.id)}
                        />
                    ))}

                    <div className="flex justify-center mt-8 pt-4 border-t border-gray-200 border-dashed">
                        <button 
                            onClick={addCustomSection}
                            className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-300 text-gray-600 rounded-full hover:bg-gray-50 hover:border-primary-300 hover:text-primary-600 transition-all shadow-sm font-medium group"
                        >
                            <span className="text-xl leading-none font-bold text-gray-400 group-hover:text-primary-600">+</span> 섹션 추가
                        </button>
                    </div>
                </div>
            ) : (
                <div className="animate-fade-in h-full">
                    <ManuscriptSection data={sermon} onChange={updateSermon} />
                </div>
            )}
        </main>
      </div>
    </div>
  );
};

export default App;
