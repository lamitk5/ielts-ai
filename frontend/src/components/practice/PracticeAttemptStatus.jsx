const STATUS_LABELS = {
  IN_PROGRESS: 'Đang làm bài',
  SUBMITTED: 'Đã nộp bài',
  SCORING: 'Đang chấm điểm',
}

function PracticeAttemptStatus({ status, error }) {
  if (error) return <p className="auth-error" role="alert">{error}</p>
  if (!status) return null
  if (status === 'FEEDBACK_READY') {
    return <p className="practice-result-status" role="status">Đã nộp và sẵn sàng xem kết quả.</p>
  }
  const label = STATUS_LABELS[status] ?? status
  return <p className="practice-result-status" role="status">{`Trạng thái: ${label}`}</p>
}

export default PracticeAttemptStatus
