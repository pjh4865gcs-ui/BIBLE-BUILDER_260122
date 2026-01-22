import React from 'react';

export const GlobalToolbar: React.FC = () => {
  const execCmd = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
  };

  const insertText = (text: string) => {
    // Insert text at cursor position
    document.execCommand('insertText', false, text);
  };

  const handleMouseDown = (e: React.MouseEvent, command: string, value?: string) => {
    e.preventDefault(); // Critical: prevents focus loss from the editable area
    execCmd(command, value);
  };

  const handleInsert = (e: React.MouseEvent, text: string) => {
    e.preventDefault();
    insertText(text);
  };

  // Symbols
  const whiteCircles = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
  const blackCircles = ['❶', '❷', '❸', '❹', '❺', '❻', '❼', '❽', '❾', '❿'];

  return (
    <div className="sticky top-16 z-40 bg-white border-b border-gray-200 px-4 py-2 flex flex-col gap-2 shadow-sm overflow-x-auto no-scrollbar">
        {/* Row 1: Formatting Tools */}
        <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 shrink-0">
                <select 
                    onChange={(e) => execCmd('fontName', e.target.value)} 
                    className="text-xs border border-gray-300 rounded px-1 py-1.5 bg-white text-gray-700 w-24 cursor-pointer hover:border-gray-400 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    defaultValue="Noto Sans KR"
                    title="글꼴 선택"
                >
                    <option value="Noto Sans KR">고딕 (Sans)</option>
                    <option value="Noto Serif KR">명조 (Serif)</option>
                    <option value="Arial">Arial</option>
                    <option value="Courier New">Mono</option>
                </select>
                <select 
                    onChange={(e) => execCmd('fontSize', e.target.value)} 
                    className="text-xs border border-gray-300 rounded px-1 py-1.5 bg-white text-gray-700 w-20 cursor-pointer hover:border-gray-400 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    defaultValue="3"
                    title="글자 크기"
                >
                    <option value="1">작게</option>
                    <option value="2">조금 작게</option>
                    <option value="3">보통</option>
                    <option value="4">조금 크게</option>
                    <option value="5">크게</option>
                    <option value="6">아주 크게</option>
                </select>
            </div>

            <div className="w-px h-5 bg-gray-300 mx-1 shrink-0"></div>

            <div className="flex bg-gray-50 rounded border border-gray-200 p-0.5 gap-0.5 shrink-0">
                <button onMouseDown={(e) => handleMouseDown(e, 'bold')} className="p-1.5 hover:bg-white rounded text-gray-700 font-bold text-xs w-7 h-7 flex items-center justify-center transition-colors" title="굵게">B</button>
                <button onMouseDown={(e) => handleMouseDown(e, 'italic')} className="p-1.5 hover:bg-white rounded text-gray-700 italic text-xs w-7 h-7 flex items-center justify-center transition-colors" title="기울임">I</button>
                <button onMouseDown={(e) => handleMouseDown(e, 'underline')} className="p-1.5 hover:bg-white rounded text-gray-700 underline text-xs w-7 h-7 flex items-center justify-center transition-colors" title="밑줄">U</button>
                <button onMouseDown={(e) => handleMouseDown(e, 'strikeThrough')} className="p-1.5 hover:bg-white rounded text-gray-700 line-through text-xs w-7 h-7 flex items-center justify-center transition-colors" title="취소선">S</button>
            </div>
            
            <div className="w-px h-5 bg-gray-300 mx-1 shrink-0"></div>
            
            {/* Text Color */}
            <div className="flex gap-1 items-center bg-gray-50 rounded border border-gray-200 p-1 px-2 shrink-0">
                <span className="text-[10px] text-gray-400 mr-1 font-serif">A</span>
                {['#000000', '#dc2626', '#2563eb', '#16a34a', '#d97706'].map(color => (
                    <button 
                        key={color}
                        onMouseDown={(e) => handleMouseDown(e, 'foreColor', color)}
                        className="w-4 h-4 rounded-full border border-gray-200 hover:scale-110 transition-transform shadow-sm"
                        style={{ backgroundColor: color }}
                        title="글자 색상"
                    />
                ))}
            </div>

            <div className="w-px h-5 bg-gray-300 mx-1 shrink-0"></div>

            {/* Highlighter */}
            <div className="flex gap-1 items-center bg-gray-50 rounded border border-gray-200 p-1 px-2 shrink-0">
                <span className="text-[10px] text-gray-400 mr-1">🖌️</span>
                {['yellow', '#86efac', '#67e8f9', '#fda4af'].map(color => (
                    <button 
                        key={color}
                        onMouseDown={(e) => handleMouseDown(e, 'hiliteColor', color)}
                        className="w-4 h-4 rounded-sm border border-gray-200 hover:scale-110 transition-transform shadow-sm"
                        style={{ backgroundColor: color }}
                        title="형광펜"
                    />
                ))}
                <button 
                    onMouseDown={(e) => handleMouseDown(e, 'hiliteColor', 'transparent')}
                    className="w-4 h-4 rounded-sm border border-gray-200 hover:scale-110 transition-transform shadow-sm bg-white text-[8px] flex items-center justify-center text-red-500 font-bold"
                    title="강조 지우기"
                >
                    /
                </button>
            </div>

             <div className="w-px h-5 bg-gray-300 mx-1 shrink-0"></div>

            {/* List Controls */}
            <div className="flex bg-gray-50 rounded border border-gray-200 p-0.5 gap-0.5 shrink-0">
                <button onMouseDown={(e) => handleMouseDown(e, 'insertUnorderedList')} className="p-1.5 hover:bg-white rounded text-gray-700 text-xs w-7 h-7 flex items-center justify-center transition-colors" title="글머리 기호">
                    •
                </button>
                <button onMouseDown={(e) => handleMouseDown(e, 'insertOrderedList')} className="p-1.5 hover:bg-white rounded text-gray-700 text-xs w-7 h-7 flex items-center justify-center transition-colors" title="번호 매기기">
                    1.
                </button>
            </div>
        </div>

        {/* Row 2: Symbols */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
             <div className="flex bg-white border border-gray-200 rounded px-1 py-1 gap-1 items-center shrink-0">
                {whiteCircles.map(sym => (
                    <button 
                        key={sym} 
                        onMouseDown={(e) => handleInsert(e, sym)}
                        className="w-6 h-6 flex items-center justify-center hover:bg-gray-100 rounded text-sm font-serif leading-none"
                    >
                        {sym}
                    </button>
                ))}
             </div>
             <div className="flex bg-gray-800 border border-gray-900 rounded px-1 py-1 gap-1 items-center shrink-0">
                {blackCircles.map(sym => (
                    <button 
                        key={sym} 
                        onMouseDown={(e) => handleInsert(e, sym)}
                        className="w-6 h-6 flex items-center justify-center hover:bg-gray-700 text-white rounded text-sm font-serif leading-none"
                    >
                        {sym}
                    </button>
                ))}
             </div>
        </div>
    </div>
  );
};