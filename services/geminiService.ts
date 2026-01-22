
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { VerseAnalysis, BackgroundImage, TimelineEvent, LogicMapNode } from "../types";

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API Key is missing. AI features will not work.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateLogicMap = async (passage: string): Promise<LogicMapNode | null> => {
  const ai = getAiClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `성경 본문 "${passage}"을 심층 분석하여 문맥적 논리 구조도(Logic Flow Map)를 생성해주세요. 
      구조 설계 지침:
      1. 최상위(Root): "본문 분석 (${passage})"
      2. 1단계(Children of Root): 본문을 2~3개의 주요 단락(A, B, C)으로 나눕니다. 제목 예: "A. [단락 제목]".
      3. 2단계(Children of Paragraphs): 각 단락 내의 핵심 구절이나 논리적 포인트를 세부 노드로 만듭니다. 제목 예: "A-1. [세부 제목]".
      4. subtitle: 각 노드에 해당 구절 범위나 핵심 요약을 짧게 넣으세요.
      5. colorTheme: 단락별로 'red', 'orange', 'green' 중 하나를 배정하세요.
      반드시 지정된 JSON 스키마를 따르세요.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            children: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  colorTheme: { type: Type.STRING, enum: ['red', 'orange', 'green', 'default'] },
                  children: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        subtitle: { type: Type.STRING },
                        colorTheme: { type: Type.STRING, enum: ['red', 'orange', 'green', 'default'] },
                        children: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: {} } }
                      }
                    }
                  }
                }
              }
            }
          },
          required: ["title", "children"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    const addIds = (node: any): LogicMapNode => ({
      ...node,
      id: crypto.randomUUID(),
      children: (node.children || []).map(addIds)
    });

    return addIds(parsed);
  } catch (error) {
    console.error("Error generating logic map:", error);
    return null;
  }
};

export const analyzeBackground = async (passage: string): Promise<any | null> => {
  const ai = getAiClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `성경 본문 "${passage}"에 대한 역사적, 지리적 배경을 분석해주세요. 
      'placeSpiritualMeaning' 필드에 해당 장소가 성경적/신학적으로 가지는 의미를 150자 내외로 요약하세요.
      반드시 지정된 JSON 형식으로 응답하세요.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            timeContext: { type: Type.STRING },
            timelineEvents: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  year: { type: Type.STRING },
                  event: { type: Type.STRING }
                },
                required: ["year", "event"]
              },
              minItems: 4,
              maxItems: 4
            },
            placeContext: { type: Type.STRING },
            placeSpiritualMeaning: { type: Type.STRING },
            historicalEvent: { type: Type.STRING },
            author: { type: Type.STRING },
            features: { type: Type.STRING }
          },
          required: ["timeContext", "timelineEvents", "placeContext", "placeSpiritualMeaning", "historicalEvent", "author", "features"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Error analyzing background:", error);
    return null;
  }
};

export const generateLocationImages = async (location: string): Promise<BackgroundImage[]> => {
  const ai = getAiClient();
  if (!ai) return [];

  // openbible.info, biblemapper 스타일을 반영한 프롬프트 강화
  const prompts = [
    { 
      type: 'ANCIENT_MAP' as any, 
      label: `고대 지형도 (OpenBible Style)`, 
      prompt: `A high-quality biblical cartography style map of ${location} showing ancient topography, mountains, and rivers. Style inspired by academic biblical atlases like BibleMapper, with clean lines, parchment texture, and traditional Hebrew region labels.` 
    },
    { 
      type: 'BIBLICAL_MAP' as any, 
      label: `성경적 경로 및 경계 (Biblical Context)`, 
      prompt: `A detailed biblical map of ${location} focused on tribal boundaries and major historical routes mentioned in the Bible. Clear labeling of cities in a style similar to the Korean Bible Society atlases, with theological significance highlighted through clean vector-like cartography.` 
    },
    { 
      type: 'MODERN_MAP' as any, 
      label: `현재 위성 지형 (Modern Terrain)`, 
      prompt: `A modern satellite high-definition terrain view map of ${location} as it looks today, emphasizing geographical changes from ancient times. High contrast, showing current elevations and water bodies, Google Earth style.` 
    }
  ];

  const images: BackgroundImage[] = [];

  for (const p of prompts) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: p.prompt }] },
        config: { imageConfig: { aspectRatio: "16:9" } }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          images.push({
            id: crypto.randomUUID(),
            type: p.type as any,
            label: p.label,
            url: `data:image/png;base64,${part.inlineData.data}`
          });
          break;
        }
      }
    } catch (error) {
      console.error(`Error generating image for ${p.label}:`, error);
    }
  }

  return images;
};

export const fetchBibleVersions = async (passage: string): Promise<{ korean: string, english: string, original: string } | null> => {
  const ai = getAiClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `성경 구절 "${passage}"의 한글(개역개정), 영어(ESV), 원어(구약 히브리어 또는 신약 헬라어) 텍스트를 제공해주세요.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            korean: { type: Type.STRING },
            english: { type: Type.STRING },
            original: { type: Type.STRING }
          },
          required: ["korean", "english", "original"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Error fetching Bible versions:", error);
    return null;
  }
};

export const fetchPassageVerses = async (passage: string): Promise<VerseAnalysis[] | null> => {
  const ai = getAiClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `성경 본문 "${passage}"을 각 절별로 분리하고 간단한 단어 연구와 주해를 포함한 데이터를 생성해주세요.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              verseRef: { type: Type.STRING },
              originalText: { type: Type.STRING },
              translation: { type: Type.STRING },
              esv: { type: Type.STRING },
              wordStudies: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    meaning: { type: Type.STRING },
                    theologicalNote: { type: Type.STRING }
                  },
                  required: ["word", "meaning", "theologicalNote"]
                }
              },
              commentaries: {
                type: Type.OBJECT,
                properties: {
                  wbc: { type: Type.STRING },
                  nicotNicnt: { type: Type.STRING }
                },
                required: ["wbc", "nicotNicnt"]
              },
              exegesisNotes: { type: Type.STRING }
            },
            required: ["id", "verseRef", "originalText", "translation", "esv", "wordStudies", "commentaries", "exegesisNotes"]
          }
        }
      }
    });
    const parsed = JSON.parse(response.text || "[]");
    return parsed.map((v: any) => ({ ...v, id: v.id || crypto.randomUUID() }));
  } catch (error) {
    console.error("Error fetching passage verses:", error);
    return null;
  }
};

export const analyzeVerseDeeply = async (verseRef: string, passage: string): Promise<string | null> => {
  const ai = getAiClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `성경 구절 "${verseRef}" (전체 문맥: ${passage})에 대한 심층 주해를 작성해주세요.`,
    });
    return response.text || null;
  } catch (error) {
    console.error("Error analyzing verse deeply:", error);
    return null;
  }
};

export const suggestOutline = async (passage: string, title: string): Promise<{ intro: string, points: any[], conclusion: string } | null> => {
  const ai = getAiClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `본문 "${passage}"과 주제 "${title}"을 바탕으로 3대지 설교 개요를 작성해주세요.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intro: { type: Type.STRING },
            points: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                  subPoints: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ["title", "content", "subPoints"]
              }
            },
            conclusion: { type: Type.STRING }
          },
          required: ["intro", "points", "conclusion"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Error suggesting outline:", error);
    return null;
  }
};

export const synthesizeSpeech = async (text: string): Promise<string | null> => {
  const ai = getAiClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
      config: {
        responseModalalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("Error synthesizing speech:", error);
    return null;
  }
};

export const lookupBiblicalWord = async (word: string, language: 'hebrew' | 'greek' | 'english', context: string): Promise<{
  word: string;
  lemma: string;
  pronunciation: string;
  grammar: string;
  definition: string;
  theologicalMeaning: string;
  strongsNumber?: string;
} | null> => {
  const ai = getAiClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Word: "${word}", Context: "${context}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            word: { type: Type.STRING },
            lemma: { type: Type.STRING },
            pronunciation: { type: Type.STRING },
            grammar: { type: Type.STRING },
            definition: { type: Type.STRING },
            theologicalMeaning: { type: Type.STRING },
            strongsNumber: { type: Type.STRING }
          },
          required: ["word", "lemma", "pronunciation", "grammar", "definition", "theologicalMeaning"]
        }
      }
    });
    
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Error looking up word:", error);
    return null;
  }
};
