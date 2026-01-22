
import React from 'react';
import { SermonData } from '../types';

interface Props {
  data: SermonData;
  activeTab: 'prep' | 'manuscript';
}

const scrollTo = (id: string) => {
  const element = document.getElementById(id);
  if (element) {
    const headerOffset = 140;
    const elementPosition = element.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

    window.scrollTo({
      top: offsetPosition,
      behavior: "smooth"
    });
  }
};

interface NavItemProps {
  id: string;
  label: string;
  depth?: number;
  active?: boolean;
}

const NavItem: React.FC<NavItemProps> = ({ id, label, depth = 0, active = false }) => (
  <button 
      onClick={() => scrollTo(id)}
      className={`
          text-left w-full block py-1.5 px-2 rounded-md text-sm transition-colors truncate
          ${depth === 0 ? 'font-bold text-gray-800 mt-3 first:mt-0 hover:bg-gray-100' : ''}
          ${depth === 1 ? 'pl-6 text-gray-500 hover:text-primary-600 relative' : ''}
          ${depth === 2 ? 'pl-10 text-gray-400 text-xs hover:text-primary-600' : ''}
          ${active ? 'bg-primary-50 text-primary-700 font-medium' : ''}
      `}
      title={label}
  >
    {depth === 1 && (
        <span className="absolute left-2 top-0 bottom-0 flex items-center">
            <span className="w-3 h-px bg-gray-200"></span>
            <span className="h-full w-px bg-gray-200 absolute left-0 top-[-50%]"></span>
        </span>
    )}
    {label}
  </button>
);

export const SermonNavigation: React.FC<Props> = ({ data, activeTab }) => {
  if (activeTab === 'manuscript') {
    return (
        <div className="w-64 shrink-0 hidden lg:block h-[calc(100vh-8rem)] sticky top-32 overflow-y-auto pr-4 scrollbar-thin">
            <div className="font-serif font-bold text-gray-400 text-[10px] uppercase tracking-wider mb-4 px-2">Navigation</div>
            <NavItem id="section-meta" label="I. 설교 개요" />
            <NavItem id="section-manuscript" label="VI. 설교 원고" />
        </div>
    );
  }

  return (
    <div className="w-64 shrink-0 hidden lg:block h-[calc(100vh-8rem)] sticky top-32 overflow-y-auto pr-4 pb-10 scrollbar-thin border-r border-gray-100">
      <div className="font-serif font-bold text-gray-400 text-[10px] uppercase tracking-wider mb-4 px-2">Sermon Map</div>
      
      <NavItem id="section-meta" label="I. 설교 개요" />

      {/* II. 배경 (Context) */}
      <NavItem id="section-background" label="II. 배경 (Context)" depth={0} />
      <div className="relative ml-2">
          <NavItem id="bg-time" label="시간/타임라인" depth={1} />
          <NavItem id="bg-place" label="장소/지도" depth={1} />
      </div>

      {/* III. 본문 (Text) */}
      <NavItem id="section-text" label="III. 본문 비교 및 참고" depth={0} />
      
      {/* IV. 분석 (Analysis) */}
      <NavItem id="section-deep-analysis" label="IV. 본문 분석 워크스페이스" depth={0} />
      <div className="relative ml-2">
          <NavItem id="section-deep-analysis" label="Logic Map (구조)" depth={1} />
          <NavItem id="section-deep-analysis" label="Exegesis (심층 주해)" depth={1} />
      </div>

      {/* V. 음성 (Voice) */}
      <NavItem id="section-voice" label="V. 음성 및 묵상 (Voice)" depth={0} />

      {data.customSections.length > 0 && (
          <>
            <div className="font-serif font-bold text-gray-400 text-[10px] uppercase tracking-wider mt-6 mb-2 px-2">My Notes</div>
            {data.customSections.map((section, idx) => (
                 <NavItem 
                    key={section.id} 
                    id={`custom-section-${section.id}`} 
                    label={`${idx + 1}. ${section.title || '추가 노트'}`} 
                />
            ))}
          </>
      )}
    </div>
  );
};
