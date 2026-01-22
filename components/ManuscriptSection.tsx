
import React from 'react';
import { SermonData } from '../types';
import { RichTextEditor } from './RichTextEditor';

interface Props {
  data: SermonData;
  onChange: (updates: Partial<SermonData>) => void;
}

export const ManuscriptSection: React.FC<Props> = ({ data, onChange }) => {
  const getTextLength = (html: string) => {
      const div = document.createElement('div');
      div.innerHTML = html;
      return div.innerText.replace(/\s+/g, ' ').trim().length;
  };

  const handleExport = (format: 'docx' | 'pptx' | 'pdf') => {
    // 실제 라이브러리 연동 대신 브라우저 출력창 및 데이터 시뮬레이션 활용
    if (format === 'pdf') {
      window.print();
      return;
    }
    
    // Word/PPT는 실제 환경에 따라 라이브러리 호출이 필요하나, 여기선 사용자 알림 및 가상 다운로드 트리거
    alert(`${format.toUpperCase()} 파일 생성을 시작합니다. 잠시만 기다려주세요...`);
    
    const fileName = `${data.title || '설교원고'}.${format}`;
    const blob = new Blob([data.manuscript], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
  };

  return (
    <div id="section-manuscript" className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 h-full flex flex-col scroll-mt-32">
      <div className="flex justify-between items-center border-b-2 border-primary-600 pb-2 mb-6">
          <h2 className="text-xl font-serif font-bold text-gray-800 inline-block">
            VI. 설교 원고 (Manuscript)
          </h2>
          <div className="flex gap-2">
              <button 
                  onClick={() => handleExport('docx')}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-[10px] font-black hover:bg-blue-100 transition-all flex items-center gap-1"
              >
                  <span className="text-sm">📄</span> Word 출력
              </button>
              <button 
                  onClick={() => handleExport('pptx')}
                  className="px-3 py-1.5 bg-orange-50 text-orange-700 border border-orange-200 rounded-lg text-[10px] font-black hover:bg-orange-100 transition-all flex items-center gap-1"
              >
                  <span className="text-sm">📽️</span> PPT 생성
              </button>
              <button 
                  onClick={() => handleExport('pdf')}
                  className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-[10px] font-black hover:bg-red-100 transition-all flex items-center gap-1"
              >
                  <span className="text-sm">📕</span> PDF 인쇄
              </button>
          </div>
      </div>
      
      <div className="flex-grow min-h-[600px]">
          <RichTextEditor
            value={data.manuscript}
            onChange={(val) => onChange({ manuscript: val })}
            className="w-full h-full bg-paper"
            placeholder="여기에 전체 설교 원고를 작성하세요..."
            minHeight="600px"
            height="100%"
            hideToolbar={true}
          />
      </div>
      <div className="mt-2 text-right text-sm text-gray-500">
        글자 수 (공백 제외 대략): {getTextLength(data.manuscript)} 자
      </div>
    </div>
  );
};
