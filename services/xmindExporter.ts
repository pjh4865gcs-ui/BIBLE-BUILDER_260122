
import JSZip from 'jszip';
import { SermonData, LogicMapNode } from '../types';

// HTML 태그 제거 및 텍스트 정규화
const stripHtml = (html: string | undefined) => {
    if (!html) return "";
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
};

// XMind 개별 토픽 객체 생성
const createTopic = (title: string, notes?: string) => ({
  id: crypto.randomUUID(),
  title: title || "내용 없음",
  ...(notes ? { notes: { plain: { content: notes } } } : {}),
  children: {
    attached: [] as any[]
  }
});

// 물리적인 .xmind 파일 패키징 및 다운로드
const generateXmindFile = async (rootTopic: any, fileName: string) => {
    const zip = new JSZip();
    
    // XMind의 핵심 데이터인 content.json 구성
    const contentJson = [
        {
          id: crypto.randomUUID(),
          class: "sheet",
          title: "Analysis Map",
          rootTopic: rootTopic,
          theme: {
            id: "theme-modern",
            centralTopic: {
                svg: { fill: "#0369a1" }
            }
          }
        }
    ];
    
    zip.file("content.json", JSON.stringify(contentJson));
    
    // XMind 파일 형식을 위한 메타데이터 및 매니페스트 설정
    const manifest = {
        "file-entries": {
            "content.json": {},
            "metadata.json": {}
        }
    };
    zip.file("manifest.json", JSON.stringify(manifest));
    zip.file("metadata.json", JSON.stringify({
        "creator": "Kerygma Builder AI",
        "timestamp": Date.now()
    }));
    
    const content = await zip.generateAsync({ type: "blob" });
    const element = document.createElement("a");
    element.href = URL.createObjectURL(content);
    element.download = `${fileName}.xmind`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
};

// LogicMapNode 구조를 XMind 토픽 구조로 재귀적 변환
const convertNodeToTopic = (node: LogicMapNode): any => {
    // subtitle이 있으면 제목에 포함하거나 노트에 넣음
    const displayTitle = node.title || "새 노드";
    const notes = node.subtitle ? `[참고/구절] ${node.subtitle}` : "";
    
    const topic = createTopic(displayTitle, notes);
    
    if (node.children && node.children.length > 0) {
        node.children.forEach(child => {
            topic.children.attached.push(convertNodeToTopic(child));
        });
    }
    return topic;
};

// 전체 설교 데이터를 기반으로 한 종합 맵 내보내기
export const exportToXmind = async (data: SermonData) => {
  const rootTopic = createTopic(data.title || "설교 프로젝트");
  
  // 본문 정보 추가
  if (data.mainPassage) {
      rootTopic.children.attached.push(createTopic(`📖 본문: ${data.mainPassage}`));
  }

  // 설교 개요(Outline) 추가
  const outlineRoot = createTopic("설교 개요 (Outline)");
  if (data.outline.intro) outlineRoot.children.attached.push(createTopic("서론", stripHtml(data.outline.intro)));
  
  data.outline.points.forEach((point, idx) => {
    const pTopic = createTopic(`${idx + 1}. ${point.title || '대지'}`, stripHtml(point.content));
    point.subPoints?.forEach(sub => {
        if (sub.trim()) pTopic.children.attached.push(createTopic(stripHtml(sub)));
    });
    outlineRoot.children.attached.push(pTopic);
  });
  
  if (data.outline.conclusion) outlineRoot.children.attached.push(createTopic("결론", stripHtml(data.outline.conclusion)));
  rootTopic.children.attached.push(outlineRoot);

  // 분석 맵(Logic Map) 추가
  if (data.contextualLogicMap && data.contextualLogicMap.children.length > 0) {
      const analysisRoot = createTopic("문맥 분석 (Logic Map)");
      data.contextualLogicMap.children.forEach(child => {
          analysisRoot.children.attached.push(convertNodeToTopic(child));
      });
      rootTopic.children.attached.push(analysisRoot);
  }

  await generateXmindFile(rootTopic, `${data.title || 'Sermon'}_Full_Map`);
};

// 분석 맵(Logic Map) 전용 내보내기
export const exportLogicMapToXmind = async (data: SermonData) => {
    if (!data.contextualLogicMap || data.contextualLogicMap.children.length === 0) {
        alert("내보낼 분석 데이터가 없습니다.");
        return;
    }

    const rootTopic = createTopic(`본문 분석: ${data.mainPassage || '미지정'}`);
    data.contextualLogicMap.children.forEach(child => {
        rootTopic.children.attached.push(convertNodeToTopic(child));
    });

    const fileName = data.mainPassage ? `${data.mainPassage}_Logic_Analysis` : "Bible_Logic_Map";
    await generateXmindFile(rootTopic, fileName);
};
