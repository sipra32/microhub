import { CheckCircle2, Circle, XCircle } from 'lucide-react';

const STAGES = ['Requested', 'Approved', 'Active', 'Completed'];

export default function BookingTimeline({ status }) {
  if (status === 'Rejected' || status === 'Cancelled') {
    return (
      <div className="timeline">
        <span className="timeline-step done">
          <CheckCircle2 size={13} /> Requested
        </span>
        <span className="timeline-step rejected">
          <XCircle size={13} /> {status}
        </span>
      </div>
    );
  }

  const currentIdx = STAGES.indexOf(status);

  return (
    <div className="timeline" aria-label={`Booking stage: ${status}`}>
      {STAGES.map((stage, idx) => {
        const isDone = idx < currentIdx || status === 'Completed';
        const isCurrent = idx === currentIdx && status !== 'Completed';
        return (
          <span
            key={stage}
            className={`timeline-step ${isCurrent ? 'current' : isDone ? 'done' : ''}`}
          >
            {isDone ? <CheckCircle2 size={13} /> : <Circle size={12} />}
            {stage}
          </span>
        );
      })}
    </div>
  );
}
