import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import UserFormModal from '../components/users/UserFormModal.jsx';
import UsersTable from '../components/users/UsersTable.jsx';
import UsersToolbar from '../components/users/UsersToolbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  createUser,
  fetchUsers,
  updateUser,
  updateUserStatus,
} from '../services/users.service.js';

const PAGE_SIZE = 10;

const extractApiError = (error, fallbackMessage) => {
  const details = error?.response?.data?.error?.details;
  if (Array.isArray(details) && details.length > 0 && details[0]?.message) {
    return details[0].message;
  }
  return error?.response?.data?.error?.message || fallbackMessage;
};

export default function UsuariosPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadUsers = useCallback(async (pageToLoad, filters) => {
    setLoading(true);
    setPageError('');

    try {
      const data = await fetchUsers({
        page: pageToLoad,
        limit: PAGE_SIZE,
        search: filters.search,
        role: filters.role,
        active: filters.active,
      });

      setUsers(data.users || []);
      setPagination(data.pagination || { total: 0, page: pageToLoad, limit: PAGE_SIZE, totalPages: 1 });
    } catch (error) {
      setPageError(extractApiError(error, 'No se pudo cargar el listado de usuarios.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) {
        loadUsers(1, { search, role: roleFilter, active: statusFilter });
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, roleFilter, statusFilter, loadUsers]);

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages || nextPage === pagination.page) return;
    loadUsers(nextPage, { search, role: roleFilter, active: statusFilter });
  };

  const handleOpenCreate = () => {
    setModalMode('create');
    setSelectedUser(null);
    setModalError('');
    setModalOpen(true);
  };

  const handleOpenEdit = (user) => {
    setModalMode('edit');
    setSelectedUser(user);
    setModalError('');
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    if (modalSubmitting) return;
    setModalOpen(false);
    setSelectedUser(null);
    setModalError('');
  };

  const handleSubmitModal = async (payload) => {
    setModalSubmitting(true);
    setModalError('');
    setFeedback('');

    try {
      if (modalMode === 'edit' && selectedUser) {
        const res = await updateUser(selectedUser.id, payload);
        setFeedback(res.message || 'Usuario actualizado correctamente.');
      } else {
        const res = await createUser(payload);
        setFeedback(res.message || 'Usuario creado correctamente.');
      }

      setModalOpen(false);
      setSelectedUser(null);
      await loadUsers(pagination.page, { search, role: roleFilter, active: statusFilter });
    } catch (error) {
      setModalError(extractApiError(error, 'No se pudo guardar el usuario.'));
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleToggleStatus = async (targetUser) => {
    setUpdatingId(targetUser.id);
    setPageError('');
    setFeedback('');

    try {
      const nextActive = !targetUser.active;
      const res = await updateUserStatus(targetUser.id, nextActive);
      setUsers((prev) => prev.map((item) => (item.id === targetUser.id ? res.user : item)));
      setFeedback(
        res.message ||
          (nextActive ? 'Cuenta reactivada correctamente.' : 'Cuenta desactivada correctamente.')
      );
    } catch (error) {
      setPageError(extractApiError(error, 'No se pudo actualizar el estado de la cuenta.'));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-5">
      <UsersToolbar
        search={search}
        roleFilter={roleFilter}
        statusFilter={statusFilter}
        total={pagination.total}
        onSearchChange={setSearch}
        onRoleFilterChange={setRoleFilter}
        onStatusFilterChange={setStatusFilter}
        onCreateClick={handleOpenCreate}
      />

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Ocultar
          </button>
        </div>
      )}

      {pageError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{pageError}</span>
        </div>
      )}

      <UsersTable
        users={users}
        currentUserId={currentUser?.id}
        loading={loading}
        updatingId={updatingId}
        onEdit={handleOpenEdit}
        onToggleStatus={handleToggleStatus}
      />

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-xs">
          <span>
            Página <strong>{pagination.page}</strong> de <strong>{pagination.totalPages}</strong> (
            {pagination.total} usuarios)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page <= 1 || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Siguiente</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <UserFormModal
        isOpen={modalOpen}
        mode={modalMode}
        initialUser={selectedUser}
        isSelf={Boolean(selectedUser && currentUser?.id === selectedUser.id)}
        submitting={modalSubmitting}
        error={modalError}
        onClose={handleCloseModal}
        onSubmit={handleSubmitModal}
      />
    </section>
  );
}
