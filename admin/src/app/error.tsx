"use client";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div>
      <h2>Admin error</h2>
      <button type="button" onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
