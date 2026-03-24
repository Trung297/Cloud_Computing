const TableSkeleton = ({ rows = 5, columns = 5 }) => {
    return (
        <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
                <thead>
                    <tr>
                        {[...Array(columns)].map((_, i) => (
                            <th key={i}><div className="skeleton skeleton-text" style={{ width: '60%' }}></div></th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {[...Array(rows)].map((_, rowIndex) => (
                        <tr key={rowIndex}>
                            <td>
                                <div className="d-flex align-items-center gap-3">
                                    <div className="skeleton skeleton-avatar"></div>
                                    <div className="d-flex flex-column gap-1 w-100">
                                        <div className="skeleton skeleton-text" style={{ width: '80%', marginBottom: 0 }}></div>
                                        <div className="skeleton skeleton-text" style={{ width: '50%', marginBottom: 0 }}></div>
                                    </div>
                                </div>
                            </td>
                            <td><div className="skeleton skeleton-text" style={{ width: '70%' }}></div></td>
                            <td><div className="skeleton skeleton-text" style={{ width: '50%' }}></div></td>
                            <td>
                                <div className="d-flex gap-1">
                                    <div className="skeleton skeleton-badge"></div>
                                    <div className="skeleton skeleton-badge"></div>
                                </div>
                            </td>
                            <td><div className="skeleton skeleton-badge" style={{ width: '40px' }}></div></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default TableSkeleton;