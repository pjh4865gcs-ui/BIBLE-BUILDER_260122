
import React, { useState, useRef } from 'react';
import { SermonData, LogicMapNode } from '../types';
import { RichTextEditor } from './RichTextEditor';
import { generateLogicMap } from '../services/geminiService';
import { GoogleGenAI } from "@google/genai";

interface Props {
  data: SermonData;
  onChange: (updates: Partial<SermonData>) => void;
}

const MindMapNode: React.FC<{
    node: LogicMapNode;
    onUpdate: (id: string, updates: Partial<LogicMapNode>) => void;
    onAddChild: (parentId: string) => void;
    onRemove: (id: string) => void;
    depth: number;
    index: number;
    parentIndex?: string;
}> = ({ node, onUpdate, onAddChild, onRemove, depth, index, parentIndex }) => {
    const isParagraph = depth === 1;
    const labelPrefix = isParagraph ? `${String.fromCharCode(65 + index)}.` : 
                        depth === 2 ? `${parentIndex?.split('.')[0]}-${index + 1}.` : 
                        `${parentIndex}-${index + 1}.`;

    const themeColor = node.colorTheme === 'red' ? 'bg-[#ef4444]' : 
                      node.colorTheme === 'orange' ? 'bg-[#f97316]' :
                      node.colorTheme === 'green' ? 'bg-[#22c55e]' : 'bg-gray-400';

    const lightColor = node.colorTheme === 'red' ? 'bg-[#fff5f5]' : 
                      node.colorTheme === 'orange' ? 'bg-[#fff7ed]' :
                      node.colorTheme === 'green' ? 'bg-[#f0fdf4]' : 'bg-white';

    return (
        <div className="flex items-start relative py-1.5 group/node">
            <div className={`flex items-stretch shadow-sm border rounded-lg bg-white overflow-hidden ${isParagraph ? 'min-w-[200px]' : 'min-w-[150px]'} border-gray-200`}>
                <div className={`${themeColor} px-2 flex items-center justify-center text-white font-black text-[9px] min-w-[28px]`}>
                    <span>{labelPrefix}</span>
                </div>
                <div className={`flex flex-col flex-grow p-2 ${lightColor}`}>
                    <input 
                        className="bg-transparent border-none focus:ring-0 p-0 w-full text-[11px] font-bold placeholder-gray-300"
                        value={node.title}
                        onChange={(e) => onUpdate(node.id, { title: e.target.value })}
                        placeholder="논지 제목"
                    />
                    <input 
                        className="bg-transparent border-none focus:ring-0 p-0 w-full text-[8px] mt-0.5 italic opacity-50"
                        value={node.subtitle || ''}
                        onChange={(e) => onUpdate(node.id, { subtitle: e.target.value })}
                        placeholder="구절 범위"
                    />
                </div>
                <div className="flex flex-col border-l border-gray-100 opacity-0 group-hover/node:opacity-100 transition-opacity">
                    <button onClick={() => onAddChild(node.id)} className="p-1 hover:bg-gray-100 text-primary-600 border-b border-gray-100">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg>
                    </button>
                    <button onClick={() => onRemove(node.id)} className="p-1 hover:bg-red-50 text-red-400">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
            </div>
            {node.children && node.children.length > 0 && (
                <div className="flex flex-col ml-6 relative border-l border-gray-100 py-1">
                    {node.children.map((child, idx) => (
                        <div key={child.id} className="relative flex items-center pl-4">
                            <div className="absolute left-0 w-4 h-[1px] bg-gray-200"></div>
                            <MindMapNode node={child} depth={depth + 1} index={idx} parentIndex={labelPrefix} onUpdate={onUpdate} onAddChild={onAddChild} onRemove={onRemove} />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export const VerseAnalysisSection: React.FC<Props> = ({ data, onChange }) => {
  const [activeSubTab, setActiveSubTab] = useState<'map' | 'exegesis'>('map');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [commentaryRefText, setCommentaryRefText] = useState<string>('');
  const [fetchingCommentary, setFetchingCommentary] = useState<string | null>(null);
  const [exegesisHeight, setExegesisHeight] = useState(550);

  const flattenNodes = (node: LogicMapNode, depth: number = 0, parentIdx: string = ''): any[] => {
      const results: any[] = [];
      if (depth > 0) results.push({ ...node, depth, displayIdx: parentIdx });
      if (node.children) {
          node.children.forEach((child, idx) => {
              const childIdx = depth === 0 ? String.fromCharCode(65 + idx) : `${parentIdx}-${idx + 1}`;
              results.push(...flattenNodes(child, depth + 1, childIdx));
          });
      }
      return results;
  };

  const analysisNodes = flattenNodes(data.contextualLogicMap);
  const activeNode = analysisNodes.find(n => n.id === selectedNodeId) || (analysisNodes.length > 0 ? analysisNodes[0] : null);

  const handleSyncToManuscript = () => {
    let combinedContent = `<h2>${data.title || '설교 원고'}</h2><p>본문: ${data.mainPassage}</p><hr/>`;
    
    const buildContent = (nodes: LogicMapNode[], prefix = "") => {
      nodes.forEach((node, idx) => {
        const displayIdx = prefix ? `${prefix}-${idx + 1}` : String.fromCharCode(65 + idx);
        combinedContent += `<h3 style="color: #0369a1;">${displayIdx}. ${node.title || '제목 없음'}</h3>`;
        if (node.subtitle) combinedContent += `<p style="color: #64748b; font-style: italic; margin-top: -10px;">(${node.subtitle})</p>`;
        if (node.analysisContent) combinedContent += `<div>${node.analysisContent}</div>`;
        if (node.children && node.children.length > 0) buildContent(node.children, displayIdx);
        combinedContent += `<br/>`;
      });
    };

    buildContent(data.contextualLogicMap.children);
    
    onChange({ manuscript: data.manuscript ? data.manuscript + "<hr/>" + combinedContent : combinedContent });
    alert("분석 내용(제목 및 구절 포함)이 원고 하단에 복사되었습니다.");
  };

  const updateLogicNode = (id: string, updates: Partial<LogicMapNode>) => {
    const recursiveUpdate = (node: LogicMapNode): LogicMapNode => {
        if (node.id === id) return { ...node, ...updates };
        if (node.children) return { ...node, children: node.children.map(recursiveUpdate) };
        return node;
    };
    onChange({ contextualLogicMap: recursiveUpdate(data.contextualLogicMap) });
  };

  const addChildNode = (parentId: string) => {
    const recursiveAdd = (node: LogicMapNode): LogicMapNode => {
        if (node.id === parentId) {
            return { ...node, children: [...(node.children || []), { id: crypto.randomUUID(), title: '', children: [], colorTheme: node.colorTheme }] };
        }
        if (node.children) return { ...node, children: node.children.map(recursiveAdd) };
        return node;
    };
    onChange({ contextualLogicMap: recursiveAdd(data.contextualLogicMap) });
  };

  const removeNode = (id: string) => {
    if (id === 'root') return;
    const recursiveRemove = (node: LogicMapNode): LogicMapNode => ({
        ...node, children: (node.children || []).filter(c => c.id !== id).map(recursiveRemove)
    });
    onChange({ contextualLogicMap: recursiveRemove(data.contextualLogicMap) });
  };

  const fetchSpecificCommentary = async (series: 'WBC' | 'NIVAC' | 'NICOT') => {
      if (!activeNode) return;
      setFetchingCommentary(series);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      try {
          const response = await ai.models.generateContent({
              model: "gemini-3-flash-preview",
              contents: `성경 구절 "${activeNode.subtitle || activeNode.title}"에 대해 ${series} 주석의 핵심 내용을 요약해주세요. (전체 문맥: ${data.mainPassage})`,
          });
          setCommentaryRefText(`[${series} 주석 요약]\n${response.text}`);
      } catch (e) { console.error(e); } 
      finally { setFetchingCommentary(null); }
  };

  const openCommentaryLink = (series: string) => {
    if (!activeNode) return;
    const query = `${series} commentary ${activeNode.subtitle || activeNode.title} ${data.mainPassage}`;
    window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank');
  };

  const formatPassageWithVerses = (html: string) => {
    if (!html || !data.verses || data.verses.length === 0) return html;
    
    let result = html;
    data.verses.forEach((v, idx) => {
        const verseNum = idx + 1;
        const verseTag = `<span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary-100 text-primary-700 text-[10px] font-black mr-1 shadow-sm border border-primary-200">${verseNum}</span>`;
        if (v.translation && result.includes(v.translation) && !result.includes(`>${verseNum}</span>`)) {
            result = result.replace(v.translation, `${verseTag}${v.translation}`);
        }
    });
    return result;
  };

  return (
    <div id="section-deep-analysis" className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden mt-6 scroll-mt-32">
      <div className="px-6 py-3 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
        <div className="flex items-center gap-2">
            <span className="text-primary-600 font-black text-lg">IV.</span>
            <h2 className="text-base font-bold text-gray-800 tracking-tight">본문 분석 워크스페이스</h2>
        </div>
        <div className="flex bg-white p-1 rounded-lg border border-gray-200">
          <button onClick={() => setActiveSubTab('map')} className={`px-4 py-1 text-[11px] font-bold rounded-md transition-all ${activeSubTab === 'map' ? 'bg-primary-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>Logic Map (구조 설계)</button>
          <button onClick={() => setActiveSubTab('exegesis')} className={`px-4 py-1 text-[11px] font-bold rounded-md transition-all ${activeSubTab === 'exegesis' ? 'bg-primary-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>Exegesis (심층 주해)</button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row h-full">
        <div className="w-full lg:w-1/4 border-r border-gray-100 bg-gray-50/20 flex flex-col">
          <div className="px-4 py-3 border-b border-gray-100 bg-white sticky top-0 z-10">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Main Passage View</span>
          </div>
          <div className="p-5 flex-grow overflow-y-auto max-h-[600px]">
              <div 
                className="font-serif italic text-gray-600 leading-relaxed text-sm prose prose-slate mb-8" 
                dangerouslySetInnerHTML={{ __html: formatPassageWithVerses(data.textKorean) || "본문 말씀이 여기에 표시됩니다." }} 
              />
              
              <div className="mt-4 pt-4 border-t border-gray-200">
                  <span className="text-[10px] font-black text-gray-400 uppercase block mb-3 tracking-wider">Analysis Segments</span>
                  <div className="flex flex-col gap-1.5">
                      {analysisNodes.map(node => (
                          <button 
                              key={node.id} 
                              onClick={() => { setSelectedNodeId(node.id); setActiveSubTab('exegesis'); }}
                              className={`text-left px-3 py-2 rounded-lg text-[10px] font-bold border transition-all ${selectedNodeId === node.id ? 'bg-primary-600 text-white border-primary-600 shadow-sm translate-x-1' : 'bg-white text-gray-500 border-gray-100 hover:border-primary-100'}`}
                          >
                              {node.displayIdx} {node.title || "(제목 없음)"}
                          </button>
                      ))}
                  </div>
              </div>
          </div>
        </div>

        <div className="w-full lg:w-3/4 flex flex-col bg-white">
          {activeSubTab === 'map' ? (
            <div className="p-8 bg-[radial-gradient(#f1f5f9_1px,transparent_1px)] [background-size:24px_24px] min-h-[550px]">
                <div className="flex justify-between items-center mb-8 bg-white/80 backdrop-blur p-3 rounded-lg border border-gray-100 shadow-sm sticky top-2 z-20">
                    <button onClick={() => onChange({ contextualLogicMap: { ...data.contextualLogicMap, children: [...data.contextualLogicMap.children, { id: crypto.randomUUID(), title: '새 단락', children: [], colorTheme: 'red' }] }})} className="px-4 py-1.5 bg-white border border-gray-200 rounded-lg text-[10px] font-black shadow-sm hover:border-primary-300">➕ 대단락(A) 추가</button>
                    <button onClick={async () => { setIsGenerating(true); const m = await generateLogicMap(data.mainPassage); if(m) onChange({ contextualLogicMap: m }); setIsGenerating(false); }} disabled={isGenerating} className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-[10px] font-black shadow-md">{isGenerating ? "⌛ AI 설계 중..." : "✨ AI 자동 논리 설계"}</button>
                </div>
                <div className="flex flex-col gap-3 items-start ml-4">
                    {data.contextualLogicMap.children.map((child, idx) => (
                        <MindMapNode key={child.id} node={child} depth={1} index={idx} onUpdate={updateLogicNode} onAddChild={addChildNode} onRemove={removeNode} />
                    ))}
                </div>
            </div>
          ) : (
            <div className="flex flex-col" style={{ height: `${exegesisHeight}px` }}>
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white z-10 shadow-sm min-h-[80px]">
                    <div className="flex gap-4">
                        <div className="flex flex-col items-center gap-1">
                            <button onClick={() => fetchSpecificCommentary('WBC')} disabled={!activeNode} className="px-5 py-2 bg-[#d1e0ff] text-[#4b7bec] rounded-full text-[10px] font-black shadow-sm hover:brightness-95 transition-all disabled:opacity-30">WBC 분석</button>
                            <button onClick={() => openCommentaryLink('WBC')} className="text-[8px] font-bold text-gray-400 hover:text-primary-600">[직접 찾기]</button>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <button onClick={() => fetchSpecificCommentary('NIVAC')} disabled={!activeNode} className="px-5 py-2 bg-[#d1f2e1] text-[#20bf6b] rounded-full text-[10px] font-black shadow-sm hover:brightness-95 transition-all disabled:opacity-30">NIVAC 적용</button>
                            <button onClick={() => openCommentaryLink('NIVAC')} className="text-[8px] font-bold text-gray-400 hover:text-primary-600">[직접 찾기]</button>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <button onClick={() => fetchSpecificCommentary('NICOT')} disabled={!activeNode} className="px-5 py-2 bg-[#fbe5d1] text-[#eb9b4d] rounded-full text-[10px] font-black shadow-sm hover:brightness-95 transition-all disabled:opacity-30">NICOT/NT 전문</button>
                            <button onClick={() => openCommentaryLink('NICOT')} className="text-[8px] font-bold text-gray-400 hover:text-primary-600">[직접 찾기]</button>
                        </div>
                    </div>
                    {activeNode && (
                        <div className="flex flex-col items-end gap-1.5 animate-in fade-in slide-in-from-right duration-300">
                             <div className="flex items-center gap-2 px-5 py-2 bg-primary-50 rounded-full border border-primary-100 shadow-sm">
                                  <span className="text-primary-700 font-black text-xs tracking-tight">{activeNode.displayIdx}</span>
                                  <span className="text-primary-800 font-bold text-xs">{activeNode.title || '분석 노드'}</span>
                             </div>
                             {activeNode.subtitle && (
                                <span className="text-[10px] font-bold text-gray-400 italic px-2">
                                    ({activeNode.subtitle})
                                </span>
                             )}
                        </div>
                    )}
                </div>

                <div className="p-6 flex flex-col flex-grow relative overflow-y-auto no-scrollbar">
                    <div className="mb-6">
                        <div className="flex items-center gap-2 mb-2">
                             <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                             <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Logic Map Outline (Paragraph Matching)</span>
                        </div>
                        <div className="border border-emerald-100 rounded-xl overflow-hidden bg-emerald-50/30">
                            {analysisNodes.length === 0 ? (
                                <div className="p-4 text-[11px] text-gray-400 italic">
                                    Logic map is empty. Add sections to match paragraphs and verses.
                                </div>
                            ) : (
                                <div className="divide-y divide-emerald-100">
                                    {analysisNodes.map((node) => (
                                        <button
                                            key={node.id}
                                            onClick={() => setSelectedNodeId(node.id)}
                                            className={`w-full text-left px-4 py-2 transition-all ${selectedNodeId === node.id ? 'bg-emerald-600 text-white' : 'hover:bg-emerald-100'}`}
                                            style={{ paddingLeft: `${(node.depth - 1) * 14 + 16}px` }}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[9px] font-black px-2 py-0.5 rounded ${selectedNodeId === node.id ? 'bg-white/20' : 'bg-emerald-200 text-emerald-900'}`}>
                                                    {node.displayIdx}
                                                </span>
                                                <span className="text-[11px] font-bold">{node.title || '(No title)'}</span>
                                            </div>
                                            <div className={`text-[10px] ${selectedNodeId === node.id ? 'text-emerald-50' : 'text-emerald-700'} italic mt-0.5`}>
                                                {node.subtitle || 'Enter verse range for this paragraph'}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    {commentaryRefText && (
                        <div className="mb-4 p-4 bg-indigo-50 border border-indigo-100 rounded-xl text-[10px] text-indigo-900 relative shadow-sm animate-in slide-in-from-top duration-300">
                            <button onClick={() => setCommentaryRefText('')} className="absolute top-1 right-2 text-indigo-300 hover:text-indigo-600">✕</button>
                            <pre className="whitespace-pre-wrap font-sans leading-relaxed">{commentaryRefText}</pre>
                        </div>
                    )}

                    <div className="mb-4">
                        <div className="flex items-center gap-2 mb-2">
                             <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                             <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Target Verses & Cross References</span>
                        </div>
                        <input 
                            type="text" 
                            value={activeNode?.subtitle || ''}
                            onChange={(e) => activeNode && updateLogicNode(activeNode.id, { subtitle: e.target.value })}
                            className="w-full px-4 py-2 bg-amber-50/30 border border-amber-100 rounded-lg text-xs font-bold text-amber-900 placeholder-amber-200 focus:ring-0 focus:border-amber-300 transition-all"
                            placeholder="본 논지의 분석 대상 구절 및 관련 참고 구절을 입력하세요..."
                        />
                    </div>

                    <div className="flex-grow flex flex-col min-h-[300px]">
                        <div className="flex items-center gap-2 mb-2">
                             <div className="w-2 h-2 rounded-full bg-primary-600"></div>
                             <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Observation & Exegesis</span>
                        </div>
                        <div className="flex-grow flex flex-col border border-gray-200 rounded-xl overflow-hidden shadow-inner bg-[#fdfbf7]/30">
                            <RichTextEditor 
                                value={activeNode?.analysisContent || ''} 
                                onChange={(val) => activeNode && updateLogicNode(activeNode.id, { analysisContent: val })}
                                placeholder="해당 논지에 대한 관찰과 주해 내용을 자유롭게 기록하세요..."
                                className="border-none"
                                height="100%"
                                hideToolbar={false}
                            />
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end">
                        <button 
                            onClick={handleSyncToManuscript}
                            className="px-6 py-2.5 bg-primary-700 text-white rounded-xl text-xs font-black shadow-lg hover:bg-primary-800 transition-all flex items-center gap-2"
                        >
                            ✍️ 분석 내용을 원고로 가져오기
                        </button>
                    </div>
                    
                    <div 
                        className="absolute bottom-0 left-0 right-0 h-4 flex items-center justify-center cursor-ns-resize group z-20"
                        onMouseDown={(e) => {
                            const startY = e.clientY;
                            const startH = exegesisHeight;
                            const onMove = (me: MouseEvent) => setExegesisHeight(Math.max(400, startH + (me.clientY - startY)));
                            const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
                            window.addEventListener('mousemove', onMove);
                            window.addEventListener('mouseup', onUp);
                        }}
                    >
                        <div className="w-12 h-1 bg-gray-200 rounded-full group-hover:bg-primary-300 transition-all"></div>
                    </div>
                </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
