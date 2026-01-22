
export enum SermonSection {
  META = 'META',
  BACKGROUND = 'BACKGROUND',
  ANALYSIS = 'ANALYSIS',
  OUTLINE = 'OUTLINE',
  MANUSCRIPT = 'MANUSCRIPT'
}

export interface VerseAnalysis {
  id: string;
  verseRef: string;
  originalText: string; 
  translation: string; 
  esv: string; 
  wordStudies: Array<{
    word: string;
    meaning: string;
    theologicalNote: string;
  }>;
  commentaries: {
    wbc: string; 
    nicotNicnt: string;
  };
  exegesisNotes: string;
}

export interface BackgroundImage {
  id: string;
  type: 'ANCIENT_MAP' | 'MODERN_MAP' | 'SCENERY';
  label: string;
  url: string; 
}

export interface TimelineEvent {
  year: string;
  event: string;
}

export interface CustomSectionData {
  id: string;
  title: string;
  content: string;
}

export interface LogicMapNode {
  id: string;
  title: string;
  subtitle?: string;
  analysisContent?: string; 
  children: LogicMapNode[];
  colorTheme?: 'red' | 'orange' | 'green' | 'default';
}

export interface SermonData {
  title: string;
  mainPassage: string;
  date: string;
  speaker: string;
  
  timeContext: string;
  timelineEvents: TimelineEvent[];
  placeContext: string;
  historicalEvent: string;
  author: string;
  characters: string[];
  keywords: string[];
  features: string;
  backgroundImages: BackgroundImage[];

  textKorean: string;
  textEnglish: string;
  textOriginal: string;
  
  additionalTextVersions: Array<{ id: string; title: string; content: string }>;

  globalAnalysis: string; 
  contextualLogicMap: LogicMapNode; 
  verses: VerseAnalysis[]; 

  flowTemplate: 'standard' | 'heart' | 'organic' | 'bracket';
  outline: {
    intro: string;
    points: Array<{ 
      title: string; 
      content: string; 
      subPoints: string[];
      verseRef?: string;
    }>;
    conclusion: string;
  };

  manuscript: string;

  customSections: CustomSectionData[];
}

export const INITIAL_SERMON_DATA: SermonData = {
  title: '',
  mainPassage: '',
  date: new Date().toISOString().split('T')[0],
  speaker: '',
  timeContext: '',
  timelineEvents: [],
  placeContext: '',
  historicalEvent: '',
  author: '',
  characters: [],
  keywords: [],
  features: '',
  backgroundImages: [],
  textKorean: '',
  textEnglish: '',
  textOriginal: '',
  additionalTextVersions: [],
  globalAnalysis: '',
  contextualLogicMap: {
    id: 'root',
    title: '전체 분석',
    children: [] // 내용을 모두 삭제하여 빈 상태로 시작
  },
  verses: [],
  flowTemplate: 'standard',
  outline: {
    intro: '',
    points: [
        { title: '', content: '', subPoints: [''], verseRef: '' },
        { title: '', content: '', subPoints: [''], verseRef: '' },
        { title: '', content: '', subPoints: [''], verseRef: '' }
    ],
    conclusion: ''
  },
  manuscript: '',
  customSections: []
};
