export function PageLoader() {
  return (
    <div className="page-loader">
      <span className="spinner" />
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <div className="table-wrapper">
      <table className="table">
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            // eslint-disable-next-line react/no-array-index-key
            <tr key={r}>
              {Array.from({ length: columns }).map((__, c) => (
                // eslint-disable-next-line react/no-array-index-key
                <td key={c}>
                  <div className="skeleton" style={{ width: `${60 + ((r + c) % 3) * 15}%` }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
