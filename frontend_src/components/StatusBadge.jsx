const statusConfig = {
  scheduled: { label: 'Scheduled', class: 'status-scheduled' },
  confirmed: { label: 'Confirmed', class: 'status-confirmed' },
  checked_in: { label: 'Checked In', class: 'status-checked_in' },
  waiting: { label: 'Waiting', class: 'status-waiting' },
  consultation: { label: 'In Consultation', class: 'status-consultation' },
  laboratory: { label: 'Laboratory', class: 'status-laboratory' },
  pharmacy: { label: 'Pharmacy', class: 'status-pharmacy' },
  billing: { label: 'Billing', class: 'status-billing' },
  completed: { label: 'Completed', class: 'status-completed' },
  cancelled: { label: 'Cancelled', class: 'status-cancelled' },
  no_show: { label: 'No Show', class: 'status-cancelled' },
  pending: { label: 'Pending', class: 'status-scheduled' },
  dispensed: { label: 'Dispensed', class: 'status-completed' },
  partially_dispensed: { label: 'Partial', class: 'status-checked_in' },
  paid: { label: 'Paid', class: 'status-confirmed' },
  partial: { label: 'Partial', class: 'status-checked_in' },
  active: { label: 'Active', class: 'status-confirmed' },
  inactive: { label: 'Inactive', class: 'status-cancelled' },
  normal: { label: 'Normal', class: 'status-confirmed' },
  abnormal: { label: 'Abnormal', class: 'status-checked_in' },
  critical: { label: 'Critical', class: 'status-cancelled' },
};

const StatusBadge = ({ status }) => {
  const config = statusConfig[status?.toLowerCase()] || { label: status || 'Unknown', class: 'status-scheduled' };
  return (
    <span className={`badge-status ${config.class}`}>{config.label}</span>
  );
};

export default StatusBadge;
