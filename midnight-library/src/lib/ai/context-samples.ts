export type VoiceSampleChapter = {
  id: string;
  word_count: number;
  ai_assisted: boolean;
};

export function selectVoiceSampleChapters<T extends VoiceSampleChapter>(chapters: T[]) {
  return chapters
    .filter((chapter) => !chapter.ai_assisted && chapter.word_count >= 500)
    .slice(-3);
}
