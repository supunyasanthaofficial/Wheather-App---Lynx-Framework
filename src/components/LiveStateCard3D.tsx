interface LiveStateCard3DProps {
  cityName: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function LiveStateCard3D({
  cityName,
  loading,
  error,
  onRetry,
}: LiveStateCard3DProps) {
  return (
    <view className="MetricCard3D LiveStateCard3D">
      <text className="LiveStateCard3D-icon">{loading ? '📡' : '⚠️'}</text>
      <text className="LiveStateCard3D-title">
        {loading
          ? `Fetching Live Weather for ${cityName}`
          : 'Live Weather Unavailable'}
      </text>
      <text className="LiveStateCard3D-desc">
        {loading
          ? 'Connecting to real-time atmospheric telemetry...'
          : error ||
            'Check your internet connection or BFF server and try again.'}
      </text>
      {!loading && (
        <view className="LiveStateCard3D-btn" bindtap={onRetry}>
          <text className="LiveStateCard3D-btnText">↻ Retry Live Sync</text>
        </view>
      )}
    </view>
  );
}
