/** Custom wordmark: the dot of the “i” is the device's status light. */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`} aria-label="Aside">
      <span aria-hidden>As</span>
      <span aria-hidden className="wordmark-i">
        ı<i />
      </span>
      <span aria-hidden>de</span>
    </span>
  );
}
