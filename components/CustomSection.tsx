import React from 'react';
import { CustomSectionData } from '../types';
import { RichTextEditor } from './RichTextEditor';

interface Props {
  section: CustomSectionData;
  onChange: (updates: Partial<CustomSectionData>) => void;
  onRemove: () => void;
  index: number;
}

export const CustomSection: React.FC<Props> = ({ section, onChange, onRemove, index }) => {
  return (
    <div 
      id={`custom-section-${section.id}`} 
      className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mt-6 scroll-mt-32 relative group transition-all hover:shadow-md"
    >
      <div className="p-4 border-b border-gray-200 bg-white flex justify-between items-center">
        <div className="flex items-center gap-2 w-full max-w-md">
            <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Note {index + 1}</span>
            <input 
                type="text" 
                value={section.title}
                onChange={(e) => onChange({ title: e.target.value })}
                className="font-serif font-bold text-lg text-gray-800 border-b border-transparent hover:border-gray-300 focus:border-primary-600 outline-none bg-transparent px-1 transition-colors w-full"
                placeholder="섹션 제목 입력 (예: 예화 모음)"
            />
        </div>
        <button 
            onClick={onRemove}
            className="text-gray-400 hover:text-red-500 p-2 rounded hover:bg-red-50 transition-colors"
            title="섹션 삭제"
        >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>

      <div className="p-6 bg-white min-h-[300px]">
        <RichTextEditor 
            value={section.content}
            onChange={(val) => onChange({ content: val })}
            className="h-full min-h-[300px]"
            placeholder="이곳에 자유롭게 내용을 작성하거나 스크랩한 내용을 붙여넣으세요..."
            hideToolbar={false}
        />
      </div>
    </div>
  );
};