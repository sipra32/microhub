export function AvailabilityBadge({ status }) {
  if (status === 'available') {
    return <span className="badge badge-green">Available</span>;
  }
  if (status === 'limited') {
    return <span className="badge badge-amber">Limited Space</span>;
  }
  return <span className="badge badge-red">Unavailable</span>;
}

export function VerificationBadge({ status }) {
  if (status === 'verified' || status === 1 || status === true) {
    return <span className="badge badge-teal">Verified Hub</span>;
  }
  if (status === 'rejected') {
    return <span className="badge badge-red">Rejected</span>;
  }
  return <span className="badge badge-amber">Pending Verification</span>;
}

export function BookingStatusBadge({ status }) {
  const map = {
    Requested: 'badge-amber',
    Approved: 'badge-blue',
    Active: 'badge-teal',
    Completed: 'badge-green',
    Rejected: 'badge-red',
    Cancelled: 'badge-slate'
  };
  return <span className={`badge ${map[status] || 'badge-slate'}`}>{status}</span>;
}

export function PaymentStatusBadge({ status }) {
  const map = {
    Paid: 'badge-green',
    Invoiced: 'badge-blue',
    Pending: 'badge-amber',
    Refunded: 'badge-slate'
  };
  return <span className={`badge ${map[status] || 'badge-slate'}`}>Pay: {status}</span>;
}
