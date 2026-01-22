
import React, { useRef, useState, useEffect } from 'react';

interface RichTextEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  minHeight?: string;
  height?: string;
  hideToolbar?: boolean;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({ 
    value, 
    onChange, 
    placeholder, 
    className = "", 
    minHeight = "100px",
    height,
    hideToolbar = false
}) => {
  const contentEditableRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (contentEditableRef.current && !isFocused && contentEditableRef.current.innerHTML !== value) {
        if (value === '' && contentEditableRef.current.innerHTML === '<br>') return;
        contentEditableRef.current.innerHTML = value;
    }
  }, [value, isFocused]);

  const execCmd = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    if(contentEditableRef.current) {
        contentEditableRef.current.focus();
        onChange(contentEditableRef.current.innerHTML); 
    }
  };

  const handleSpeak = () => {
    if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
    }
    if(!contentEditableRef.current) return;
    const text = contentEditableRef.current.innerText;
    if(!text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    if(text.match(/[가-힣]/)) utterance.lang = 'ko-KR';
    else utterance.lang = 'en-US';
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className={`border border-gray-300 rounded-md overflow-hidden bg-white ${className} focus-within:ring-2 focus-within:ring-primary-300 focus-within:border-transparent transition-all flex flex-col h-full shadow-sm relative group`}>
      {!hideToolbar && (
      <div className="flex items-center gap-1 p-1.5 bg-gray-50 border-b border-gray-200 overflow-x-auto no-scrollbar shrink-0 sticky top-0 z-10">
        <select 
            onChange={(e) => execCmd('fontName', e.target.value)} 
            className="text-[10px] border border-gray-300 rounded px-1 py-1 bg-white text-gray-700 w-20 cursor-pointer hover:border-gray-400"
            defaultValue="Noto Sans KR"
        >
            <option value="Noto Sans KR">고딕</option>
            <option value="Noto Serif KR">명조</option>
            <option value="Arial">Arial</option>
        </select>
        <select 
            onChange={(e) => execCmd('fontSize', e.target.value)} 
            className="text-[10px] border border-gray-300 rounded px-1 py-1 bg-white text-gray-700 w-12 cursor-pointer hover:border-gray-400"
            defaultValue="3"
        >
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
            <option value="5">5</option>
        </select>

        <div className="w-px h-4 bg-gray-300 mx-1"></div>

        <div className="flex bg-white rounded border border-gray-200 p-0.5">
            <button onMouseDown={(e) => { e.preventDefault(); execCmd('bold'); }} className="p-1 hover:bg-gray-100 rounded text-gray-700 font-bold text-[10px] w-6 h-6 flex items-center justify-center">B</button>
            <button onMouseDown={(e) => { e.preventDefault(); execCmd('italic'); }} className="p-1 hover:bg-gray-100 rounded text-gray-700 italic text-[10px] w-6 h-6 flex items-center justify-center">I</button>
            <button onMouseDown={(e) => { e.preventDefault(); execCmd('underline'); }} className="p-1 hover:bg-gray-100 rounded text-gray-700 underline text-[10px] w-6 h-6 flex items-center justify-center">U</button>
        </div>
        
        <div className="w-px h-4 bg-gray-300 mx-1"></div>
        
        <div className="flex gap-1 items-center bg-white rounded border border-gray-200 p-1 px-1.5">
            {['#000000', '#dc2626', '#2563eb', '#16a34a'].map(color => (
                <button 
                    key={color}
                    onMouseDown={(e) => { e.preventDefault(); execCmd('foreColor', color); }}
                    className="w-3 h-3 rounded-full border border-gray-200 hover:scale-110 transition-transform"
                    style={{ backgroundColor: color }}
                />
            ))}
        </div>

        <div className="w-px h-4 bg-gray-300 mx-1"></div>

        <div className="flex gap-1 items-center bg-white rounded border border-gray-200 p-1 px-1.5">
             {['yellow', '#86efac', '#67e8f9', '#fda4af'].map(color => (
                <button 
                    key={color}
                    onMouseDown={(e) => { e.preventDefault(); execCmd('hiliteColor', color); }}
                    className="w-3 h-3 rounded-sm border border-gray-200 hover:scale-110 transition-transform"
                    style={{ backgroundColor: color }}
                />
            ))}
            {/* 형광펜 지우개 */}
            <button 
                onMouseDown={(e) => { e.preventDefault(); execCmd('hiliteColor', 'transparent'); }}
                className="w-4 h-4 ml-0.5 bg-white border border-gray-300 rounded-sm text-[8px] font-bold text-red-500 hover:bg-gray-100 transition-colors flex items-center justify-center"
                title="형광펜 지우기"
            >
                /
            </button>
        </div>
        
        <div className="flex-grow"></div>
        <button 
            onMouseDown={(e) => { e.preventDefault(); handleSpeak(); }}
            className={`p-1.5 rounded-full w-7 h-7 flex items-center justify-center transition-all ${isSpeaking ? 'bg-green-100 text-green-600' : 'hover:bg-gray-200 text-gray-500'}`}
        >
            {isSpeaking ? '🔇' : '🔊'}
        </button>
      </div>
      )}
      
      <div className="relative flex-grow flex flex-col overflow-hidden">
          <div
            ref={contentEditableRef}
            contentEditable
            onInput={(e) => onChange(e.currentTarget.innerHTML)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            className="p-4 text-sm outline-none overflow-y-auto prose prose-sm max-w-none flex-grow"
            style={{ 
                whiteSpace: 'pre-wrap', 
                minHeight: minHeight,
                height: height && height !== 'auto' ? height : 'auto',
                fontFamily: '"Noto Sans KR", sans-serif'
            }}
          />
          
          {!value && placeholder && !isFocused && (
              <div className="absolute top-4 left-4 text-gray-400 text-sm pointer-events-none select-none italic">
                  {placeholder}
              </div>
          )}
      </div>
    </div>
  );
};
