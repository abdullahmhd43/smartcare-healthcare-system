const DataTable = ({ columns, data, loading, pagination, onPageChange, emptyMessage = 'No records found' }) => {
  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="text-muted mt-2 mb-0">Loading data...</p>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-inbox" style={{ fontSize: 48, color: '#cbd5e1' }}></i>
        <p className="text-muted mt-2 mb-0">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      <div className="table-responsive">
        <table className="table table-custom mb-0">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key || col.label} style={col.width ? { width: col.width } : {}}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr key={row.id || rowIndex}>
                {columns.map((col) => (
                  <td key={col.key || col.label}>
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="d-flex justify-content-between align-items-center px-3 py-2 border-top">
          <small className="text-muted">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} entries
          </small>
          <nav>
            <ul className="pagination pagination-sm mb-0">
              <li className={`page-item ${!pagination.hasPreviousPage ? 'disabled' : ''}`}>
                <button className="page-link" onClick={() => onPageChange(pagination.page - 1)}>
                  <i className="bi bi-chevron-left"></i>
                </button>
              </li>
              {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                let p = i + 1;
                if (pagination.totalPages > 5 && pagination.page > 3) {
                  p = pagination.page - 2 + i;
                }
                if (p > pagination.totalPages) return null;
                return (
                  <li key={p} className={`page-item ${pagination.page === p ? 'active' : ''}`}>
                    <button className="page-link" onClick={() => onPageChange(p)}>{p}</button>
                  </li>
                );
              })}
              <li className={`page-item ${!pagination.hasNextPage ? 'disabled' : ''}`}>
                <button className="page-link" onClick={() => onPageChange(pagination.page + 1)}>
                  <i className="bi bi-chevron-right"></i>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </>
  );
};

export default DataTable;
