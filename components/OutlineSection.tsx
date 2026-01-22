
import React, { useState, useRef } from 'react';
import { SermonData } from '../types';
import { suggestOutline } from '../services/geminiService';
import { exportToXmind } from '../services/xmindExporter';
import { RichTextEditor } from './RichTextEditor';

interface Props {
  data: SermonData;
  onChange: (updates: Partial<SermonData>) => void;
}

const Connector = () => <div className="w-8 h-0.5 bg-gray-300 shrink-0"></div>;

const BranchItem: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
    <div className="flex items-center relative">
        <div className="w-4 h-0.5 bg-gray-300 shrink-0 -ml-[18px]"></div>
        {children}
    </div>
);

const TemplateIcon: React.FC<{ type: string, active: boolean, onClick: () => void, label?: string, locked?: boolean }> = ({ type, active, onClick, label, locked }) => {
    const renderIcon = () => {
        const color = active ? "#0284c7" : "#e5e7eb";
        switch(type) {
            case 'standard':
                return (
                    <svg className="w-full h-full" viewBox="0 0 100 60" fill="none">
                        <rect x="10" y="25" width="15" height="10" rx="1" fill={color} />
                        <path d="M25 30 H40 M40 15 V45 M40 15 H60 M40 30 H60 M40 45 H60" stroke={color} strokeWidth="2" />
                    </svg>
                );
            case 'heart':
                return (
                    <svg className="w-full h-full" viewBox="0 0 100 60" fill="none">
                        <path d="M15 35 Q 15 20 25 20 Q 35 20 35 35 Q 35 50 15 50 Q -5 50 -5 35 Q -5 20 5 20 Q 15 20 15 35" fill={color} transform="scale(0.6) translate(30, 20)" />
                        <path d="M35 30 H45 M45 15 V45 M45 15 H65 M45 30 H65 M45 45 H65" stroke={color} strokeWidth="2" />
                    </svg>
                );
            case 'bracket':
                return (
                    <svg className="w-full h-full" viewBox="0 0 100 60" fill="none">
                        <rect x="10" y="25" width="15" height="10" rx="1" stroke={color} strokeWidth="1.5" />
                        <path d="M30 15 C 45 15, 45 30, 45 30 C 45 30, 45 45, 30 45" stroke={color} strokeWidth="2" fill="none" />
                        <line x1="45" y1="15" x2="65" y2="15" stroke={color} strokeWidth="1.5" />
                        <line x1="45" y1="30" x2="65" y2="30" stroke={color} strokeWidth="1.5" />
                        <line x1="45" y1="45" x2="65" y2="45" stroke={color} strokeWidth="1.5" />
                    </svg>
                );
            default:
                return (
                    <svg className="w-full h-full" viewBox="0 0 100 60" fill="none">
                         <rect x="10" y="25" width="15" height="10" rx="1" fill="#f3f4f6" />
                         <path d="M25 30 H40 M40 15 V45 M40 15 H60 M40 30 H60 M40 45 H60" stroke="#f3f4f6" strokeWidth="2" />
                    </svg>
                );
        }
    };

    return (
        <div 
            onClick={locked ? undefined : onClick}
            className={`relative flex flex-col items-center cursor-pointer transition-all group ${locked ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
        >
            <div className={`w-full aspect-[4/3] rounded-lg border-2 flex items-center justify-center p-4 bg-white transition-all ${active ? 'border-primary-600 shadow-sm ring-1 ring-primary-600' : 'border-gray-200 hover:border-gray-300'}`}>
                {renderIcon()}
                {locked && (
                    <div className="absolute top-2 left-2 bg-white/90 rounded-full p-1 shadow-sm">
                        <svg className="w-3 h-3 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" /></svg>
                    </div>
                )}
            </div>
            {label && <div className={`mt-2 text-[11px] font-bold ${active ? 'text-primary-700' : 'text-gray-500'}`}>{label}</div>}
        </div>
    );
};

export const OutlineSection: React.FC<Props> = ({ data, onChange }) => {
    const [loading, setLoading] = useState(false);
    const [showGallery, setShowGallery] = useState(true);
    const [scale, setScale] = useState(1);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const containerRef = useRef<HTMLDivElement>(null);

    const handleAutoOutline = async () => {
        if(!data.mainPassage) return alert("본문을 먼저 입력해주세요.");
        setLoading(true);
        const result = await suggestOutline(data.mainPassage, data.title || "설교 주제");
        setLoading(false);
        if(result) {
            onChange({ 
                outline: {
                    intro: result.intro,
                    points: result.points.map(p => ({ ...p, subPoints: p.subPoints || [], verseRef: '' })),
                    conclusion: result.conclusion
                }
            });
            setPosition({ x: 0, y: 0 });
            setScale(1);
        }
    };

    const updatePoint = (index: number, field: string, value: any) => {
        const newPoints = [...data.outline.points];
        newPoints[index] = { ...newPoints[index], [field]: value };
        onChange({ outline: { ...data.outline, points: newPoints } });
    };

    const handleWheel = (e: React.WheelEvent) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            setScale(s => Math.min(2, Math.max(0.4, s + delta)));
        }
    };

    const NodeBox = ({ title, children, colorClass, headerColor, actions, subtitle }: any) => {
        const shapeClass = data.flowTemplate === 'heart' ? 'rounded-2xl' : 'rounded-lg';
        return (
            <div className={`node-content relative flex flex-col shadow-md border-2 bg-white transition-all group ${colorClass} ${shapeClass}`} style={{ width: `300px` }}>
                {(title || actions) && (
                    <div className={`px-3 py-2 border-b flex flex-col gap-1 rounded-t-md ${headerColor}`}>
                        <div className="flex justify-between items-center w-full">
                            <div className="font-bold text-sm text-gray-800 flex items-center gap-2">
                                <svg className="w-3 h-3 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path d="M7 2a2 2 0 10-.001 4.001A2 2 0 007 2zm0 6a2 2 0 10-.001 4.001A2 2 0 007 8zm0 6a2 2 0 10-.001 4.001A2 2 0 007 14zm6-8a2 2 0 10-.001 4.001A2 2 0 0013 6zm0 6a2 2 0 10-.001 4.001A2 2 0 0013 12zm0 6a2 2 0 10-.001 4.001A2 2 0 0013 18z" /></svg>
                                {title}
                            </div>
                            {actions && <div className="flex items-center gap-1">{actions}</div>}
                        </div>
                        {subtitle}
                    </div>
                )}
                <div className="p-3 text-sm text-gray-700">{children}</div>
            </div>
        );
    };

    return (
        <div id="section-outline" className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-6 scroll-mt-32 flex flex-col h-[800px]">
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-white sticky top-0 z-30">
                <div className="flex items-center gap-4">
                    <button onClick={() => setShowGallery(!showGallery)} className="flex items-center gap-2 text-gray-800 hover:text-primary-600 font-bold transition-colors">
                        <span className={`text-[10px] transform transition-transform ${showGallery ? 'rotate-0' : '-rotate-90'}`}>▼</span>
                        논리흐름도 (Logic Flow Chart)
                    </button>
                    <span className="px-3 py-1 bg-primary-50 text-primary-600 text-[10px] font-black rounded-full uppercase tracking-tight">
                        {data.flowTemplate} ACTIVE
                    </span>
                </div>
                <button onClick={() => exportToXmind(data)} className="flex items-center gap-2 px-4 py-2 bg-[#22c55e] text-white rounded-lg hover:bg-emerald-600 text-xs font-bold transition-all shadow-md">
                    <span className="text-sm">🧠</span> XMind 연결
                </button>
            </div>

            {showGallery && (
                <div className="bg-gray-50/50 border-b border-gray-100 p-8 animate-in slide-in-from-top duration-300">
                    <div className="max-w-4xl mx-auto grid grid-cols-3 md:grid-cols-6 gap-6">
                        <TemplateIcon type="standard" label="표준 흐름" active={data.flowTemplate === 'standard'} onClick={() => onChange({ flowTemplate: 'standard' })} />
                        <TemplateIcon type="heart" label="유기적 흐름" active={data.flowTemplate === 'heart'} onClick={() => onChange({ flowTemplate: 'heart' })} />
                        <TemplateIcon type="bracket" label="브레이스 맵" active={data.flowTemplate === 'bracket'} onClick={() => onChange({ flowTemplate: 'bracket' })} />
                        <TemplateIcon type="custom1" locked={true} active={false} onClick={() => {}} />
                        <TemplateIcon type="custom2" locked={true} active={false} onClick={() => {}} />
                        <TemplateIcon type="custom3" locked={true} active={false} onClick={() => {}} />
                    </div>
                </div>
            )}

            <div className="bg-white border-b border-gray-100 p-3 flex items-center justify-between gap-2 z-20 shadow-sm relative px-6">
                <div className="flex items-center gap-1.5 bg-gray-50 rounded-lg border border-gray-200 p-1">
                    <button onClick={() => setScale(s => Math.max(0.4, s - 0.1))} className="p-1.5 hover:bg-white rounded-md text-gray-500 hover:shadow-sm">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 12H4" /></svg>
                    </button>
                    <span className="text-[11px] font-black w-10 text-center text-gray-600">{Math.round(scale * 100)}%</span>
                    <button onClick={() => setScale(s => Math.min(2, s + 0.1))} className="p-1.5 hover:bg-white rounded-md text-gray-500 hover:shadow-sm">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    </button>
                </div>
                <button onClick={handleAutoOutline} disabled={loading} className="px-5 py-2.5 bg-[#4f46e5] text-white rounded-xl hover:bg-indigo-700 text-xs font-black transition-all shadow-lg hover:shadow-indigo-200 disabled:opacity-50 flex items-center gap-2">
                    {loading ? <span className="animate-spin text-sm">⌛</span> : '✨'} {loading ? '흐름 설계 중...' : 'AI 자동 흐름 설계'}
                </button>
            </div>

            <div 
                ref={containerRef}
                className={`flex-grow overflow-hidden relative bg-white ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                onMouseDown={(e) => { if ((e.target as HTMLElement).closest('.node-content')) return; setIsDragging(true); setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y }); }}
                onMouseMove={(e) => { if (!isDragging) return; e.preventDefault(); setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }); }}
                onMouseUp={() => setIsDragging(false)}
                onMouseLeave={() => setIsDragging(false)}
                onWheel={handleWheel}
                style={{ backgroundImage: 'radial-gradient(#f1f5f9 2px, transparent 2px)', backgroundSize: '40px 40px' }}
            >
                <div 
                    className="absolute top-1/2 left-40 origin-center transition-transform duration-75 ease-out"
                    style={{ transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`, marginTop: '-200px' }}
                >
                    <div className="flex items-center">
                        <div className={`p-8 shadow-2xl border-4 text-center font-bold font-serif z-10 select-none min-w-[280px] ${data.flowTemplate === 'heart' ? 'rounded-[3rem] bg-pink-50 border-pink-200 text-pink-900' : 'rounded-2xl bg-[#0f172a] border-[#1e293b] text-white'}`}>
                            <div className="text-[10px] uppercase tracking-widest opacity-40 mb-2 font-black">Main Message</div>
                            <div className="text-xl tracking-tight leading-tight">{data.title || "설교 주제 (Title)"}</div>
                            {data.mainPassage && <div className="text-[11px] mt-4 opacity-50 border-t border-white/10 pt-3 italic font-sans">{data.mainPassage}</div>}
                        </div>
                        
                        <Connector />

                        <div className={`flex flex-col gap-16 pl-12 ml-2 py-12 relative ${data.flowTemplate === 'bracket' ? 'border-l-[3px] border-slate-800' : 'border-l-[3px] border-slate-100'}`}>
                            <BranchItem>
                                <NodeBox title="서론 (Introduction)" colorClass="border-red-100 bg-red-50/30" headerColor="bg-red-50/80 text-red-800">
                                    <RichTextEditor value={data.outline.intro} onChange={(val) => onChange({ outline: { ...data.outline, intro: val } })} placeholder="도입부 내용을 입력하세요..." minHeight="60px" hideToolbar={true} className="text-xs bg-transparent border-none shadow-none p-0" />
                                </NodeBox>
                            </BranchItem>

                            {data.outline.points.map((point, pIdx) => (
                                <BranchItem key={pIdx}>
                                    <div className="flex items-center">
                                        <NodeBox 
                                            colorClass="border-amber-200 bg-amber-50/20" 
                                            headerColor="bg-amber-50/80 text-amber-900"
                                            title={<input className="bg-transparent border-none focus:ring-0 p-0 w-full font-bold" value={point.title} onChange={(e) => updatePoint(pIdx, 'title', e.target.value)} placeholder={`대지 ${pIdx + 1}`} />}
                                            subtitle={<input className="bg-transparent border-none focus:ring-0 p-0 w-full text-[10px] italic text-amber-600 font-medium" value={point.verseRef || ''} onChange={(e) => updatePoint(pIdx, 'verseRef', e.target.value)} placeholder="관련 성경 구절" />}
                                        >
                                            <RichTextEditor value={point.content} onChange={(val) => updatePoint(pIdx, 'content', val)} placeholder="대지 핵심 내용을 작성하세요..." minHeight="40px" hideToolbar={true} className="text-xs bg-transparent border-none shadow-none p-0" />
                                        </NodeBox>

                                        {point.subPoints && point.subPoints.length > 0 && (
                                            <>
                                                <Connector />
                                                <div className="flex flex-col gap-6 border-l-[2px] border-amber-100 pl-10 ml-2 py-6">
                                                    {point.subPoints.map((sub, sIdx) => (
                                                        <BranchItem key={sIdx}>
                                                            <NodeBox colorClass="border-gray-100 bg-white" headerColor="bg-gray-50/50">
                                                                <RichTextEditor value={sub} onChange={(val) => { const n = [...point.subPoints]; n[sIdx] = val; updatePoint(pIdx, 'subPoints', n); }} placeholder="하위 논지 또는 구체적 적용" minHeight="30px" hideToolbar={true} className="text-xs bg-transparent border-none shadow-none p-0" />
                                                            </NodeBox>
                                                        </BranchItem>
                                                    ))}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </BranchItem>
                            ))}

                            <BranchItem>
                                <NodeBox title="결론 (Conclusion)" colorClass="border-blue-100 bg-blue-50/30" headerColor="bg-blue-50/80 text-blue-800">
                                    <RichTextEditor value={data.outline.conclusion} onChange={(val) => onChange({ outline: { ...data.outline, conclusion: val } })} placeholder="마무리 메시지..." minHeight="60px" hideToolbar={true} className="text-xs bg-transparent border-none shadow-none p-0" />
                                </NodeBox>
                            </BranchItem>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
