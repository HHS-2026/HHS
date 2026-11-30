
function AdminHeader() {
  return (
    <header className="admin-header">

      {/* Page Title */}
      <div>
        <p className="admin-header-label">
          ADMINISTRATION
        </p>

        <h1>Dashboard</h1>
      </div>

      {/* Admin Information */}
      <div className="admin-header-user">

        <div className="admin-avatar">
          A
        </div>

        <div>
          <strong>Admin</strong>
          <span>Administrator</span>
        </div>

      </div>

    </header>
  );
}

export default AdminHeader;
