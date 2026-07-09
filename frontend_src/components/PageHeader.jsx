const PageHeader = ({ title, subtitle, actions }) => (
  <div className="page-header">
    <div className="d-flex justify-content-between align-items-center">
      <div>
        <h4 className="mb-0">{title}</h4>
        {subtitle && <small className="text-muted">{subtitle}</small>}
      </div>
      {actions && <div className="d-flex gap-2">{actions}</div>}
    </div>
  </div>
);

export default PageHeader;
