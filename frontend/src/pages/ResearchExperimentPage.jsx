import { useEffect, useState } from 'react'
import Button from '../components/common/Button'
import GlassCard from '../components/common/GlassCard'
import { ESTIMATE_DISCLAIMER } from '../features/exam-hall/examHallContract'
import {
  getResearchCorpus,
  getResearchExperiment,
  getSusSurvey,
  submitSpeakingFeedback,
  submitSusSurvey,
} from '../services/researchApi'

const SAMPLE_BANNER = 'Kết quả mẫu trên bộ chấm tất định. Không phải kết luận thí nghiệm với giảng viên hay LLM thật.'

const METRICS = [
  ['spearman', 'Spearman'],
  ['pearson', 'Pearson'],
  ['mae', 'MAE'],
  ['rmse', 'RMSE'],
  ['quadraticWeightedKappa', 'QWK'],
  ['meanFeedbackScore', 'Phản hồi'],
  ['consistencyRange', 'Độ lệch'],
]

function formatMetric(value) {
  if (value == null || Number.isNaN(Number(value))) return '—'
  return Number(value).toFixed(3)
}

export default function ResearchExperimentPage() {
  const [experiment, setExperiment] = useState(null)
  const [corpusSize, setCorpusSize] = useState(null)
  const [sus, setSus] = useState(null)
  const [answers, setAnswers] = useState(() => Array.from({ length: 10 }, () => 3))
  const [usefulness, setUsefulness] = useState(3)
  const [susMessage, setSusMessage] = useState('')
  const [transcript, setTranscript] = useState('')
  const [part, setPart] = useState('PART_2')
  const [audioPresent, setAudioPresent] = useState(false)
  const [speaking, setSpeaking] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([getResearchExperiment(), getResearchCorpus(), getSusSurvey()])
      .then(([nextExperiment, corpus, nextSus]) => {
        if (!active) return
        setExperiment(nextExperiment)
        setCorpusSize(corpus?.size ?? nextExperiment?.corpusSize ?? null)
        setSus(nextSus)
      })
      .catch((cause) => {
        if (active) setError(cause.message)
      })
      .finally(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  const submitSus = async (event) => {
    event.preventDefault()
    setBusy(true)
    setSusMessage('')
    setError('')
    try {
      const saved = await submitSusSurvey(answers.map(Number), Number(usefulness))
      setSus(saved.snapshot)
      setSusMessage(`Đã lưu phản hồi của bạn. Điểm SUS của lượt này là ${Number(saved.susScore).toFixed(1)}. Câu hữu ích không được cộng vào tổng.`)
    } catch (cause) {
      setError(cause.message)
    } finally {
      setBusy(false)
    }
  }

  const askSpeaking = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      setSpeaking(await submitSpeakingFeedback({ transcript, part, audioPresent }))
    } catch (cause) {
      setError(cause.message)
    } finally {
      setBusy(false)
    }
  }

  const size = corpusSize ?? experiment?.corpusSize

  return (
    <section className="research-page" aria-labelledby="research-title">
      <div className="search-page-header">
        <p className="eyebrow">MẪU NGHIÊN CỨU</p>
        <h1 id="research-title" className="font-display">Thí nghiệm chấm mẫu</h1>
        <p className="foundation-copy">{experiment?.banner ?? SAMPLE_BANNER}</p>
      </div>

      {error ? <div className="inline-error" role="alert">{error}</div> : null}

      <GlassCard>
        <h2 className="font-display">Writing: LLM và LLM kèm ghi chú rubric</h2>
        <p>{ESTIMATE_DISCLAIMER} Bộ chấm này là ước lượng tất định trên bài viết tổng hợp, không phải điểm giảng viên và không phải LLM thật.</p>
        <p>Cỡ bộ mẫu: <strong>{size == null ? '…' : size}</strong> bài, nguồn SYNTHETIC.</p>
        {!loaded ? <p role="status">Đang tải chỉ số mẫu…</p> : !experiment ? <p>Chưa có bảng chỉ số.</p> : (
          <div className="research-table-wrap">
            <table className="research-table">
              <caption>Chỉ số so với band tham chiếu tổng hợp</caption>
              <thead>
                <tr>
                  <th scope="col">Điều kiện</th>
                  {METRICS.map(([, label]) => <th key={label} scope="col">{label}</th>)}
                  <th scope="col">Chunk</th>
                </tr>
              </thead>
              <tbody>
                {experiment.conditions?.map((condition) => (
                  <tr key={condition.condition}>
                    <th scope="row">{condition.condition}</th>
                    {METRICS.map(([key]) => <td key={key}>{formatMetric(condition[key])}</td>)}
                    <td>{condition.scoresWithRetrievedChunks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      <GlassCard>
        <h2 className="font-display">SUS</h2>
        <p>Mười câu theo hướng đồng ý của Brooke: câu lẻ nghiêng về tích cực, câu chẵn nghiêng về tiêu cực. Câu hữu ích nằm ngoài điểm SUS.</p>
        {!loaded ? <p role="status">Đang tải phản hồi mẫu…</p> : sus ? <p className="research-mean">{sus.description}</p> : <p>Chưa có điểm SUS mẫu.</p>}
        <form className="research-form" onSubmit={submitSus}>
          {(sus?.items ?? answers.map((_, index) => ({ number: index + 1, text: `Câu ${index + 1}` }))).map((item, index) => (
            <label key={item.number} className="research-field">
              <span>{item.number}. {item.text}</span>
              <select
                aria-label={`Câu ${item.number}`}
                value={answers[index]}
                onChange={(event) => {
                  const next = answers.slice()
                  next[index] = Number(event.target.value)
                  setAnswers(next)
                }}
              >
                {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
          ))}
          <label className="research-field">
            <span>Câu thêm, không tính SUS: nhận xét mẫu này hữu ích với việc luyện viết của tôi.</span>
            <select aria-label="Mức hữu ích" value={usefulness} onChange={(event) => setUsefulness(Number(event.target.value))}>
              {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <Button type="submit" disabled={busy}>Gửi SUS</Button>
          {susMessage ? <p role="status">{susMessage}</p> : null}
        </form>
      </GlassCard>

      <GlassCard>
        <h2 className="font-display">Speaking: nhận xét từ transcript</h2>
        <p>Phát âm không phải điểm của giám khảo IELTS. Ghi chú phát âm chỉ để tham khảo, và chỉ khi có đủ âm thanh.</p>
        <form className="research-form" onSubmit={askSpeaking}>
          <label className="research-field">
            <span>Transcript tự nhập</span>
            <textarea
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              rows={5}
              placeholder="Để trống nếu muốn xem trạng thái khi chưa có transcript."
            />
          </label>
          <label className="research-field">
            <span>Phần</span>
            <select value={part} onChange={(event) => setPart(event.target.value)}>
              <option value="PART_1">Part 1</option>
              <option value="PART_2">Part 2</option>
              <option value="PART_3">Part 3</option>
            </select>
          </label>
          <label className="research-check">
            <input type="checkbox" checked={audioPresent} onChange={(event) => setAudioPresent(event.target.checked)} />
            Có tín hiệu âm thanh
          </label>
          <Button type="submit" variant="secondary" disabled={busy}>Xem nhận xét mẫu</Button>
        </form>
        {speaking ? (
          <div className="research-speaking" aria-live="polite">
            <p>Trạng thái: {speaking.status}</p>
            <p>{speaking.disclaimer}</p>
            {speaking.overallBandEstimate == null ? (
              <p>Không có band ước lượng vì chưa có transcript. Hệ thống không tự viết lời thoại.</p>
            ) : (
              <p>Band tổng ước lượng: {speaking.overallBandEstimate} ({speaking.bandLabel}).</p>
            )}
            {speaking.fluencyAndCoherence ? <p><strong>Fluency and coherence.</strong> {speaking.fluencyAndCoherence.comment}</p> : null}
            {speaking.lexicalResource ? <p><strong>Lexical resource.</strong> {speaking.lexicalResource.comment}</p> : null}
            {speaking.grammaticalRangeAccuracy ? <p><strong>Grammatical range and accuracy.</strong> {speaking.grammaticalRangeAccuracy.comment}</p> : null}
            {speaking.pronunciation ? (
              <p><strong>Pronunciation.</strong> {speaking.pronunciation.comment}{speaking.pronunciation.band == null ? '' : ` Band ước lượng ${speaking.pronunciation.band}.`}</p>
            ) : null}
          </div>
        ) : null}
      </GlassCard>
    </section>
  )
}
