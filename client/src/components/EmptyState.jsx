export default function EmptyState({ message = 'No records found.' }) {
  return (
    <div className="state-box">
      <p>{message}</p>
    </div>
  );
}
