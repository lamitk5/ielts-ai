export const TOPIC_PACKS = [
  {
    id: 'environment',
    title: 'Môi trường & Khí hậu',
    bandRange: 'Band 7.0–8.5',
    words: [
      { word: 'mitigate', meaning: 'giảm thiểu tác động tiêu cực', example: 'Targeted carbon pricing can mitigate the disruption of phasing out coal.', skill: 'Writing' },
      { word: 'biodiversity loss', meaning: 'sự suy giảm đa dạng sinh học', example: 'Unchecked deforestation has accelerated biodiversity loss.', skill: 'Reading' },
      { word: 'ecological resilience', meaning: 'khả năng phục hồi của hệ sinh thái', example: 'Restoring mangroves strengthens ecological resilience.', skill: 'Reading' },
      { word: 'carbon-intensive', meaning: 'phát thải nhiều khí carbon', example: 'Public rail helps people leave carbon-intensive vehicles.', skill: 'Writing' },
      { word: 'irreversible degradation', meaning: 'suy thoái không thể đảo ngược', example: 'Semi-arid farmland faces irreversible degradation.', skill: 'Writing' },
      { word: 'renewable transition', meaning: 'chuyển sang năng lượng tái tạo', example: 'Battery storage makes the renewable transition reliable.', skill: 'Speaking' },
    ],
  },
  {
    id: 'education',
    title: 'Giáo dục & Tư duy học thuật',
    bandRange: 'Band 7.0–8.5',
    words: [
      { word: 'critical inquiry', meaning: 'tư duy phản biện và đặt câu hỏi', example: 'Universities should prioritise critical inquiry over rote memorisation.', skill: 'Writing' },
      { word: 'pedagogical approach', meaning: 'phương pháp sư phạm', example: 'A project-based pedagogical approach improved engagement.', skill: 'Reading' },
      { word: 'socioeconomic disparity', meaning: 'chênh lệch kinh tế – xã hội', example: 'Early funding can narrow socioeconomic disparity in literacy.', skill: 'Writing' },
      { word: 'lifelong learning', meaning: 'học tập suốt đời', example: 'Lifelong learning has become essential in automated workplaces.', skill: 'Speaking' },
      { word: 'curriculum reform', meaning: 'cải cách chương trình học', example: 'Advocates of curriculum reform want financial literacy taught earlier.', skill: 'Reading' },
      { word: 'cognitive retention', meaning: 'khả năng ghi nhớ lâu dài', example: 'Spaced repetition strengthens cognitive retention.', skill: 'Reading' },
    ],
  },
  {
    id: 'technology',
    title: 'Công nghệ & Xã hội số',
    bandRange: 'Band 7.0–8.5',
    words: [
      { word: 'algorithmic bias', meaning: 'thiên kiến thuật toán', example: 'Audits can prevent algorithmic bias in hiring.', skill: 'Writing' },
      { word: 'digital divide', meaning: 'khoảng cách tiếp cận công nghệ', example: 'Broadband helps bridge the digital divide.', skill: 'Writing' },
      { word: 'ubiquitous connectivity', meaning: 'kết nối internet hiện diện khắp nơi', example: 'Ubiquitous connectivity blurs work and rest.', skill: 'Reading' },
      { word: 'planned obsolescence', meaning: 'lỗi thời có chủ đích', example: 'Critics attack hardware designed with planned obsolescence.', skill: 'Reading' },
      { word: 'data sovereignty', meaning: 'quyền kiểm soát dữ liệu', example: 'Cloud platforms must respect data sovereignty.', skill: 'Writing' },
      { word: 'technological disruption', meaning: 'chuyển dịch đột phá do công nghệ', example: 'Retraining staff is a response to technological disruption.', skill: 'Speaking' },
    ],
  },
  {
    id: 'health',
    title: 'Sức khỏe & Chính sách cộng đồng',
    bandRange: 'Band 7.0–8.5',
    words: [
      { word: 'preventive healthcare', meaning: 'y tế dự phòng', example: 'Preventive healthcare reduces later hospital costs.', skill: 'Writing' },
      { word: 'sedentary lifestyle', meaning: 'lối sống ít vận động', example: 'A sedentary lifestyle raises metabolic disease.', skill: 'Speaking' },
      { word: 'public health intervention', meaning: 'can thiệp y tế công cộng', example: 'Plain tobacco packaging was an effective public health intervention.', skill: 'Reading' },
      { word: 'chronic ailment', meaning: 'bệnh lý mãn tính', example: 'Screening helps manage a chronic ailment earlier.', skill: 'Reading' },
      { word: 'mental wellbeing', meaning: 'sức khỏe tinh thần', example: 'Green parks support urban mental wellbeing.', skill: 'Speaking' },
      { word: 'nutritional literacy', meaning: 'hiểu biết về dinh dưỡng', example: 'Nutritional literacy helps teenagers judge food marketing.', skill: 'Writing' },
    ],
  },
]

export function findTopicPack(topicId) {
  return TOPIC_PACKS.find((pack) => pack.id === topicId) ?? TOPIC_PACKS[0]
}
