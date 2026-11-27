export default function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="state-box">
      <p>{message}</p>
    </div>
  );
}
